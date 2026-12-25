import Dexie from 'dexie'
import type { Table } from 'dexie'
import { z } from 'zod'
import { resultSchema, sessionSchema } from '../features/assessment/model'
import type { TestResult, TestSession } from '../features/assessment/model'

export const journalSchema = z.object({
  id: z.uuid(), createdAt: z.iso.datetime(), updatedAt: z.iso.datetime(),
  mood: z.enum(['平静', '愉快', '疲惫', '紧张', '低落', '复杂']),
  event: z.string().trim().min(1).max(1000), response: z.string().trim().max(1000), reflection: z.string().trim().max(2000),
})
export type Journal = z.infer<typeof journalSchema>
export const favoriteSchema = z.object({ id: z.string(), kind: z.enum(['personality', 'article']), target: z.string(), createdAt: z.iso.datetime() })
export type Favorite = z.infer<typeof favoriteSchema>
export const profileSchema = z.object({ id: z.literal('local'), nickname: z.string().trim().max(40) })
export type LocalProfile = z.infer<typeof profileSchema>
export const backupSchema = z.object({
  version: z.literal(1), results: z.array(resultSchema), journals: z.array(journalSchema), favorites: z.array(favoriteSchema),
  profile: profileSchema.optional(),
})
export type Backup = z.infer<typeof backupSchema>
export const exportSchema = backupSchema.extend({ draft: sessionSchema.optional() })
export type LocalBackup = z.infer<typeof exportSchema>
interface Draft { key: 'active'; value: TestSession }
interface Share { id: string; resultId: string; secret: string; expiresAt: string }

export class LocalDatabase extends Dexie {
  results!: Table<TestResult, string>
  drafts!: Table<Draft, string>
  journals!: Table<Journal, string>
  favorites!: Table<Favorite, string>
  profiles!: Table<LocalProfile, string>
  shares!: Table<Share, string>

  constructor(name = 'oh-my-mbti') {
    super(name)
    this.version(1).stores({
      results: 'id,createdAt,mode', drafts: 'key', journals: 'id,createdAt,updatedAt',
      favorites: 'id,kind', profiles: 'id', shares: 'id,resultId',
    })
  }

  async saveDraft(session: TestSession, replace = false) {
    return this.transaction('rw', this.results, this.drafts, async () => {
      if (await this.results.get(session.id)) return false
      const active = await this.drafts.get('active')
      if (!replace && active?.value.id !== session.id) return false
      await this.drafts.put({ key: 'active', value: session })
      return true
    })
  }

  async complete(result: TestResult) {
    return this.transaction('rw', this.results, this.drafts, async () => {
      const saved = await this.results.get(result.id)
      if (saved) return resultSchema.parse(saved)
      await this.results.add(result)
      const active = await this.drafts.get('active')
      if (active?.value.id === result.id) await this.drafts.delete('active')
      return result
    })
  }

  async toggleFavorite(kind: Favorite['kind'], target: string) {
    const id = `${kind}:${target}`
    await this.transaction('rw', this.favorites, async () => {
      if (await this.favorites.get(id)) await this.favorites.delete(id)
      else await this.favorites.add({ id, target, kind, createdAt: new Date().toISOString() })
    })
  }

  async backup(includeDraft = true) {
    return this.transaction('r', this.results, this.journals, this.favorites, this.profiles, this.drafts, async () => {
      const [results, journals, favorites, profile, draft] = await Promise.all([
        this.results.toArray(), this.journals.toArray(), this.favorites.toArray(), this.profiles.get('local'),
        includeDraft ? this.drafts.get('active') : undefined,
      ])
      return exportSchema.parse({ version: 1, results, journals, favorites, profile, draft: draft?.value })
    })
  }

  async restore(source: LocalBackup, options: { acceptDraft?: boolean } = {}) {
    const data = exportSchema.parse(source)
    return this.transaction('rw', this.results, this.journals, this.favorites, this.profiles, this.drafts, async () => {
      const counts = { results: 0, journals: 0, favorites: 0, profile: false, draft: false }
      const active = await this.drafts.get('active')
      for (const result of data.results) {
        if (active?.value.id === result.id || await this.results.get(result.id)) continue
        await this.results.add(result)
        counts.results++
      }
      for (const entry of data.journals) {
        const local = await this.journals.get(entry.id)
        if (local && new Date(local.updatedAt) >= new Date(entry.updatedAt)) continue
        await this.journals.put(entry)
        counts.journals++
      }
      for (const favorite of data.favorites) {
        if (await this.favorites.get(favorite.id)) continue
        await this.favorites.add(favorite)
        counts.favorites++
      }
      if (data.profile && !(await this.profiles.get('local'))) {
        await this.profiles.put(data.profile)
        counts.profile = true
      }
      if (options.acceptDraft && data.draft && !active && !(await this.results.get(data.draft.id))) {
        await this.drafts.add({ key: 'active', value: data.draft })
        counts.draft = true
      }
      return counts
    })
  }

  async clearLocal() {
    await this.transaction('rw', this.tables, async () => {
      await Promise.all(this.tables.map((table) => table.clear()))
    })
  }
}

export const db = new LocalDatabase()

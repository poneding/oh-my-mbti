// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { db } from '../../lib/storage'
import type { LocalBackup } from '../../lib/storage'
import { createSession, scoreSession } from '../assessment/scoring'
import { questionBanks } from '../assessment/question-bank'
import { parseBackupFile } from './backup'
import { ProfilePage } from './page'

beforeEach(() => db.clearLocal())
afterEach(() => cleanup())

function exampleBackup(): LocalBackup {
  const reportSession = createSession('quick')
  for (const question of questionBanks.quick) reportSession.answers[question.id] = 0
  const now = new Date().toISOString()
  return {
    version: 1,
    results: [scoreSession(reportSession)],
    journals: [{
      id: crypto.randomUUID(), createdAt: now, updatedAt: now, mood: '平静', event: '在争执中提出了暂停',
      response: '先记录了事实', reflection: '可以约下次沟通时间',
    }],
    favorites: [{ id: 'personality:INFP', kind: 'personality', target: 'INFP', createdAt: now }],
    draft: createSession('deep'),
    profile: { id: 'local', nickname: '匿名观察者' },
  }
}

describe('local backup import', () => {
  it('previews the file, restores its contents and shows a balanced report in profile', async () => {
    const backup = exampleBackup()
    render(<MemoryRouter><ProfilePage /></MemoryRouter>)
    await screen.findByRole('button', { name: '导入 JSON' })
    const input = screen.getByLabelText('选择 JSON 备份文件')
    const file = Object.assign(new File([], 'oh-my-mbti-data.json'), { text: async () => JSON.stringify(backup) })
    fireEvent.change(input, { target: { files: [file] } })
    expect(await screen.findByRole('dialog', { name: '确认导入本机备份' })).toBeTruthy()
    expect(screen.getByText('一份答题草稿')).toBeTruthy()
    expect(await db.results.count()).toBe(0)
    fireEvent.click(screen.getByRole('button', { name: '确认导入' }))
    await screen.findByRole('link', { name: '倾向未定' })
    expect(await db.backup()).toEqual(backup)
  })

  it('keeps the local draft and profile, preserves reports and merges newer journals only', async () => {
    const backup = exampleBackup()
    const local = createSession('standard')
    await db.saveDraft(local, true)
    await db.profiles.put({ id: 'local', nickname: '本地昵称' })
    const first = await db.restore(backup, { acceptDraft: true })
    expect(first).toEqual({ results: 1, journals: 1, favorites: 1, profile: false, draft: false })

    const journal = backup.journals[0]
    const latest = { ...journal, updatedAt: '2099-01-02T00:00:00.000Z', reflection: '更新' }
    await db.journals.put(latest)
    expect(await db.restore(backup, { acceptDraft: true })).toEqual({ results: 0, journals: 0, favorites: 0, profile: false, draft: false })
    expect((await db.drafts.get('active'))?.value).toEqual(local)
    expect(await db.journals.get(journal.id)).toEqual(latest)
    expect((await db.profiles.get('local'))?.nickname).toBe('本地昵称')
  })

  it('rejects invalid backups before writing data', () => {
    expect(() => parseBackupFile('broken')).toThrow('JSON')
    const backup = exampleBackup()
    backup.draft!.position = 180
    expect(() => parseBackupFile(JSON.stringify(backup))).toThrow('草稿')
    expect(() => parseBackupFile(JSON.stringify({ ...backup, version: 2 }))).toThrow('版本')
  })

  it('does not import a completed copy over an active draft with the same ID', async () => {
    const backup = exampleBackup()
    const report = backup.results[0]
    const local = { ...createSession('quick'), id: report.id }
    await db.saveDraft(local, true)
    expect((await db.restore(backup, { acceptDraft: true })).results).toBe(0)
    expect(await db.results.get(local.id)).toBeUndefined()
    expect(await db.saveDraft({ ...local, position: 1 })).toBe(true)
  })
})

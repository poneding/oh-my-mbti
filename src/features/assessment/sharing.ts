import { z } from 'zod'
import { sharedSchema } from './model'
import type { SharedReport } from './model'

export function snapshotLink(report: SharedReport, origin: string) {
  const id = crypto.randomUUID()
  // Only explicit share fields enter the fragment. Fragments are excluded from HTTP requests.
  const encoded = encodeURIComponent(JSON.stringify(sharedSchema.parse(report)))
  return new URL(`/share/${id}#${encoded}`, origin).href
}

export function readSnapshot(id: string, hash: string) {
  if (!z.uuid().safeParse(id).success || hash.length > 8000 || !hash.startsWith('#')) return null
  try { return sharedSchema.safeParse(JSON.parse(decodeURIComponent(hash.slice(1)))).data ?? null }
  catch { return null }
}

export async function copyText(value: string) {
  if (!navigator.clipboard) throw new Error('无法自动复制，请选中链接后手动复制。')
  try { await navigator.clipboard.writeText(value) } catch { throw new Error('浏览器未授予剪贴板权限，请手动复制链接。') }
}

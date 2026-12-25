import { z } from 'zod'
import { sharedSchema } from '../features/assessment/model'
import type { SharedReport } from '../features/assessment/model'
import { backupSchema } from './storage'
import type { Backup } from './storage'

export const apiEnabled = typeof __API_ENABLED__ !== 'undefined' && __API_ENABLED__
const userSchema = z.object({ username: z.string() })
export type User = z.infer<typeof userSchema>
const shareLinkSchema = z.object({ id: z.uuid(), secret: z.uuid(), expiresAt: z.iso.datetime({ offset: true }) })
const errorSchema = z.object({ message: z.string() })

async function request<T>(path: string, schema: z.ZodType<T>, method = 'GET', data?: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api/${path}`, {
      method, credentials: 'same-origin',
      headers: data === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: data === undefined ? undefined : JSON.stringify(data),
    })
  } catch {
    throw new Error('无法连接服务。请检查网络后重试。')
  }
  const raw: unknown = await response.json().catch(() => null)
  if (!response.ok) throw new Error(errorSchema.safeParse(raw).data?.message || '服务暂时无法处理请求。')
  const parsed = schema.safeParse(raw)
  if (!parsed.success) throw new Error('服务器返回的数据格式不正确。')
  return parsed.data
}

export const api = {
  user: () => request('account', userSchema.nullable()),
  authenticate: (action: 'register' | 'login', credentials: { username: string; password: string }) => request(action, userSchema, 'POST', credentials),
  logout: () => request('logout', z.null(), 'POST', {}),
  deleteAccount: (password: string) => request('account', z.null(), 'DELETE', { password }),
  download: () => request('backup', backupSchema.nullable()),
  upload: (backup: Backup) => request('backup', z.null(), 'PUT', backup),
  createShare: (report: SharedReport) => request('shares', shareLinkSchema, 'POST', report),
  share: (id: string) => request(`shares/${encodeURIComponent(id)}`, sharedSchema),
  revokeShare: (id: string, secret: string) => request(`shares/${encodeURIComponent(id)}`, z.null(), 'DELETE', { secret }),
}

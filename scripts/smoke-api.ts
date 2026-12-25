import assert from 'node:assert/strict'
import { scoreSession, createSession } from '../src/features/assessment/scoring'
import { questionBanks } from '../src/features/assessment/question-bank'
import { sharedSchema } from '../src/features/assessment/model'

const origin = new URL(process.argv[2] || 'http://localhost:8080')
const username = `qa_${crypto.randomUUID().replaceAll('-', '').slice(0, 16)}`
const password = crypto.randomUUID()
let cookie = ''
let share: { id: string; secret: string } | undefined

async function call(path: string, status: number, method = 'GET', body?: unknown, auth = true) {
  const headers = new Headers({ Origin: origin.origin })
  if (auth && cookie) headers.set('Cookie', cookie)
  if (body !== undefined) headers.set('Content-Type', 'application/json')
  const response = await fetch(new URL(`/api/${path}`, origin), { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
  assert.equal(response.status, status, `${method} /api/${path}`)
  if (response.headers.has('Set-Cookie')) cookie = response.headers.getSetCookie()[0].split(';')[0]
  return response.json()
}

try {
  assert.deepEqual(await call('health', 200), { ok: true })
  assert.equal(await call('account', 200), null)
  await call('backup', 401)
  await call('register', 201, 'POST', { username, password })
  assert.deepEqual(await call('account', 200), { username })

  const session = createSession('quick')
  for (const question of questionBanks.quick) session.answers[question.id] = 0
  const result = scoreSession(session)
  const backup = { version: 1, results: [result], journals: [], favorites: [], profile: { id: 'local', nickname: 'QA' } }
  await call('backup', 200, 'PUT', backup)
  await call('logout', 200, 'POST', {})
  assert.equal(await call('account', 200), null)
  await call('login', 200, 'POST', { username, password })
  assert.deepEqual(await call('backup', 200), JSON.parse(JSON.stringify(backup)))

  const summary = sharedSchema.parse(result)
  const newShare = await call('shares', 201, 'POST', summary, false)
  share = { id: newShare.id, secret: newShare.secret }
  assert.deepEqual(await call(`shares/${share.id}`, 200, 'GET', undefined, false), summary)
  await call(`shares/${share.id}`, 403, 'DELETE', { secret: crypto.randomUUID() }, false)
  await call(`shares/${share.id}`, 200, 'DELETE', { secret: share.secret }, false)
  await call(`shares/${share.id}`, 404, 'GET', undefined, false)
  share = undefined

  await call('account', 200, 'DELETE', { password })
  assert.equal(await call('account', 200), null)
  await call('login', 401, 'POST', { username, password })

  const profile = await fetch(new URL('/personalities/INTP', origin))
  assert.equal(profile.status, 200)
  assert.match(await profile.text(), /INTP 逻辑学家.*Oh My MBTI/)
  const privateShell = await fetch(new URL('/result/local-only', origin))
  assert.equal(privateShell.status, 200)
  assert.match(await privateShell.text(), /noindex, nofollow/)
  const social = await fetch(new URL('/social-card.png', origin))
  assert.equal(social.status, 200)
  const socialImage = new Uint8Array(await social.arrayBuffer())
  assert.deepEqual([...socialImage.slice(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10])
  console.log('Go + PostgreSQL + Nginx：账号、备份、匿名分享、撤回及 SEO 验证通过。')
} finally {
  if (share) await call(`shares/${share.id}`, 200, 'DELETE', { secret: share.secret }, false).catch(() => {})
  if (cookie && cookie !== 'omm_session=') await call('account', 200, 'DELETE', { password }).catch(() => {})
}

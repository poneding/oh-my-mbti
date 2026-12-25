import { useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { BookHeart, Clock3, Download, Heart, ShieldCheck, Upload, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import { z } from 'zod'
import { Empty, Loading, Modal, PageIntro, Problem, Status, errorMessage } from '../../components/ui'
import { api, apiEnabled } from '../../lib/api'
import { db, profileSchema } from '../../lib/storage'
import type { LocalBackup } from '../../lib/storage'
import { clearInMemoryReport, flushAssessment, useAssessment } from '../../stores/assessment'
import { articles } from '../articles/data'
import { findPersonality } from '../personality/data'
import { reportIdentity, reportTypeLabel } from '../assessment/interpretation'
import { parseBackupFile } from './backup'

const credentialsSchema = z.object({
  username: z.string().trim().regex(/^[a-z0-9_-]{3,32}$/i, '用户名需为 3–32 位英文字母、数字、下划线或连字符。'),
  password: z.string().min(12, '密码至少需要 12 个字符。').max(72, '密码不能超过 72 个字符。'),
})

function Account() {
  const client = useQueryClient()
  const account = useQuery({ queryKey: ['account'], queryFn: api.user, retry: false })
  const [action, setAction] = useState<'login' | 'register'>('login')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [modal, setModal] = useState<'upload' | 'delete' | ''>('')
  const [working, setWorking] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function perform(work: () => Promise<void>) {
    setWorking(true); setMessage(''); setError('')
    try { await work() } catch (failure) { setError(errorMessage(failure, '账号操作失败。')) }
    finally { setWorking(false) }
  }

  return <section className="panel report-section">
    <h2><UserRound size={21} /> 可选账号</h2>
    {account.isPending ? <Loading>正在检查账号状态…</Loading> : account.isError ? <Problem onRetry={() => void account.refetch()}>无法检查账号状态。</Problem> : account.data ?
      <>
        <p>已登录 <strong>{account.data.username}</strong>。你可以手动上传或读取云端备份。上传包含已完成报告、日记、收藏和昵称，进行中的答题进度留在本机。</p>
        <div className="actions">
          <button className="button primary small" disabled={working} onClick={() => setModal('upload')}>上传本地备份</button>
          <button className="button outline small" disabled={working} onClick={() => void perform(async () => {
            const snapshot = await api.download()
            if (!snapshot) { setMessage('云端还没有备份。'); return }
            await db.restore(snapshot)
            setMessage('已合并云端报告、日记和收藏。')
          })}>读取云端备份</button>
          <button className="button outline small" disabled={working} onClick={() => void perform(async () => { await api.logout(); client.setQueryData(['account'], null); setMessage('已退出登录。') })}>退出登录</button>
          <button className="button ghost small" disabled={working} onClick={() => { setPassword(''); setError(''); setModal('delete') }}>删除账号</button>
        </div>
      </> :
      <form className="form-stack account-form" onSubmit={(event) => {
        event.preventDefault()
        void perform(async () => {
          const values = credentialsSchema.safeParse({ username, password })
          if (!values.success) throw new Error(values.error.issues[0].message)
          const user = await api.authenticate(action, values.data)
          client.setQueryData(['account'], user)
          setPassword('')
          setMessage(action === 'register' ? '账号已创建。' : '已登录。')
        })
      }}>
        <p>仅在需要跨设备备份时使用账号。注册只需用户名和密码。</p>
        <div className="filters"><button type="button" className={action === 'login' ? 'active' : ''} onClick={() => setAction('login')}>登录</button><button type="button" className={action === 'register' ? 'active' : ''} onClick={() => setAction('register')}>注册</button></div>
        <label>用户名<input autoComplete="username" maxLength={32} required value={username} onChange={(event) => setUsername(event.target.value)} /></label>
        <label>密码<input autoComplete={action === 'register' ? 'new-password' : 'current-password'} type="password" minLength={12} maxLength={72} required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
        <button className="button primary" disabled={working}>{working ? '处理中…' : action === 'login' ? '登录' : '创建账号'}</button>
      </form>}
    {message && <Status>{message}</Status>}
    {error && !modal && <Problem>{error}</Problem>}
    <Modal open={Boolean(modal)} onOpenChange={(open) => { if (!open && !working) setModal('') }} title={modal === 'delete' ? '删除账号和云端备份？' : '上传本地备份？'} description={modal === 'delete' ? '账号及云端备份将被永久删除。本机数据可在个人中心管理。' : '本次上传会替换该账号上一份云端备份。'}>
      <form className="form-stack" onSubmit={(event) => {
        event.preventDefault()
        void perform(async () => {
          if (modal === 'upload') {
            const { draft: _, ...snapshot } = await db.backup(false)
            await api.upload(snapshot)
            setMessage('已更新云端备份。')
          } else {
            await api.deleteAccount(password)
            client.setQueryData(['account'], null)
            setPassword('')
            setMessage('账号和云端备份已删除。')
          }
          setModal('')
        })
      }}>
        {modal === 'delete' && <label>输入密码确认<input type="password" required autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} /></label>}
        <div className="actions"><button className="button outline" type="button" disabled={working} onClick={() => setModal('')}>取消</button><button className={`button ${modal === 'delete' ? 'danger' : 'primary'}`} disabled={working}>{working ? '处理中…' : modal === 'upload' ? '上传备份' : '删除账号'}</button></div>
        {error && <Problem>{error}</Problem>}
      </form>
    </Modal>
  </section>
}

export function ProfilePage() {
  const [name, setName] = useState<string>()
  const [modal, setModal] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [importPreview, setImportPreview] = useState<{ name: string; backup: LocalBackup }>()
  const [importing, setImporting] = useState(false)
  const [importError, setImportError] = useState('')
  const importInput = useRef<HTMLInputElement>(null)
  const local = useLiveQuery(async () => {
    try {
      const [profile, results, journals, favorites, links] = await Promise.all([
        db.profiles.get('local'), db.results.orderBy('createdAt').reverse().limit(3).toArray(),
        db.journals.count(), db.favorites.toArray(), db.shares.toArray(),
      ])
      return { profile, results, journals, favorites, links }
    } catch { return null }
  }, [])

  async function clear() {
    setBusy(true); setError('')
    try {
      useAssessment.getState().clear()
      await flushAssessment()
      if (apiEnabled && local?.links.length) {
        for (const link of local.links) await api.revokeShare(link.id, link.secret)
      }
      await db.clearLocal()
      clearInMemoryReport()
      setName(undefined)
      setMessage('本机数据已删除。')
      setModal(false)
    } catch (failure) { setError(errorMessage(failure, '无法删除本地数据。')) }
    finally { setBusy(false) }
  }

  async function previewImport(file: File) {
    setImporting(true); setError(''); setMessage(''); setImportError('')
    try {
      const backup = parseBackupFile(await file.text())
      setImportPreview({ name: file.name, backup })
    } catch (failure) { setError(errorMessage(failure, '无法打开备份文件。')) }
    finally { setImporting(false) }
  }

  async function importBackup() {
    if (!importPreview) return
    setImporting(true); setImportError(''); setMessage('')
    try {
      await flushAssessment()
      const backup = importPreview.backup
      const imported = await db.restore(backup, { acceptDraft: !useAssessment.getState().session })
      const draft = backup.draft ? imported.draft ? '。已恢复答题草稿' : '。文件中的草稿已有对应本地记录，或本机已有进行中的测试' : ''
      setMessage(`导入完成。新增 ${imported.results} 份报告、${imported.favorites} 项收藏，新增或更新 ${imported.journals} 条日记${imported.profile ? '，已恢复昵称' : ''}${draft}。`)
      setImportPreview(undefined)
    } catch { setImportError('无法保存导入内容。请检查浏览器存储空间后重试。') }
    finally { setImporting(false) }
  }

  return <div className="wrap page">
    <PageIntro label="个人中心" title={local?.profile?.nickname || '我的探索记录'}>管理本地报告、收藏、日记和隐私设置。</PageIntro>
    {local === undefined && <Loading>正在读取个人记录…</Loading>}
    {local === null && <Problem>无法读取浏览器本地数据。</Problem>}
    {local && <>
      <div className="grid two">
        <section className="panel report-section"><h2><UserRound size={22} /> 本机资料</h2>
          <form className="form-stack" onSubmit={async (event) => {
            event.preventDefault(); setMessage(''); setError('')
            const parsed = profileSchema.safeParse({ id: 'local', nickname: name ?? local.profile?.nickname ?? '' })
            if (!parsed.success) { setError('昵称最多 40 个字符。'); return }
            try { await db.profiles.put(parsed.data); setMessage('昵称已保存。') } catch { setError('无法保存昵称。') }
          }}><label>昵称（可选）<input maxLength={40} value={name ?? local.profile?.nickname ?? ''} onChange={(event) => setName(event.target.value)} /></label><button className="button outline small">保存资料</button></form>
        </section>
        <section className="panel report-section"><h2><BookHeart size={22} /> 人格日记</h2><p>本机已保存 {local.journals} 条反思记录。</p><Link className="button outline small" to="/journal">查看日记</Link></section>
      </div>
      <section className="panel report-section"><h2><Clock3 size={22} /> 最近的测试报告</h2>
        {local.results.length ? <ul className="profile-list">{local.results.map((report) => {
          const personality = findPersonality(reportIdentity(report.dimensions).clearType)
          const label = reportTypeLabel(report.dimensions)
          return <li key={report.id}><Link to={`/result/${report.id}`}>{personality ? `${label} · ${personality.name}` : label}</Link><time dateTime={report.createdAt}>{new Date(report.createdAt).toLocaleDateString('zh-CN')}</time></li>
        })}</ul> : <p>完成一次测试后，报告会出现在这里。</p>}
        <Link className="button outline small" to="/history">查看测试历史</Link>
      </section>
      <section className="panel report-section"><h2><Heart size={21} /> 收藏</h2>
        {local.favorites.length ? <ul className="profile-list">{local.favorites.map((favorite) => {
          const isType = favorite.kind === 'personality'
          const title = isType ? findPersonality(favorite.target)?.name : articles.find((article) => article.slug === favorite.target)?.title
          return <li key={favorite.id}><Link to={`/${isType ? 'personalities' : 'articles'}/${favorite.target}`}>{title ?? favorite.target}</Link><span className="muted">{isType ? '人格' : '文章'}</span></li>
        })}</ul> : <Empty title="尚未收藏">浏览人格详情和文章时可以收藏。</Empty>}
      </section>
      <section className="panel report-section"><h2><ShieldCheck size={22} /> 数据与隐私</h2><p>可导出或导入报告、答题草稿、昵称、日记与收藏。JSON 文件可能包含私人内容，请妥善保存。</p>
        <input ref={importInput} type="file" accept=".json,application/json" aria-label="选择 JSON 备份文件" hidden onChange={(event) => {
          const file = event.currentTarget.files?.[0]
          event.currentTarget.value = ''
          if (file) void previewImport(file)
        }} />
        <div className="actions"><button className="button outline small" onClick={async () => {
          setMessage(''); setError('')
          try {
            await flushAssessment()
            const snapshot = await db.backup()
            const { downloadFile } = await import('../assessment/report-files')
            downloadFile(new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' }), 'oh-my-mbti-data.json')
            setMessage('本地数据已导出。')
          } catch { setError('无法导出本地数据。') }
        }}><Download size={17} />导出 JSON</button><button className="button outline small" disabled={importing} onClick={() => importInput.current?.click()}><Upload size={17} />{importing ? '正在读取…' : '导入 JSON'}</button><button className="button danger small" onClick={() => { setError(''); setModal(true) }}>删除本地数据</button><Link className="button ghost small" to="/privacy">隐私政策</Link></div>
        {apiEnabled && local.links.length > 0 && <><h3>可撤回的分享链接</h3><ul className="profile-list">{local.links.map((link) => <li key={link.id}>
          <Link to={`/share/${link.id}`}>分享报告 · 到期 {new Date(link.expiresAt).toLocaleDateString('zh-CN')}</Link>
          <button className="button outline small" disabled={busy} onClick={async () => {
            setBusy(true); setError('')
            try { await api.revokeShare(link.id, link.secret); await db.shares.delete(link.id); setMessage('链接已撤回。') }
            catch (failure) { setError(errorMessage(failure, '无法撤回链接。')) } finally { setBusy(false) }
          }}>撤回链接</button>
        </li>)}</ul></>}
      </section>
    </>}
    {message && <Status>{message}</Status>}
    {!modal && error && <Problem>{error}</Problem>}
    {apiEnabled && <Account />}
    <Modal open={Boolean(importPreview)} onOpenChange={(open) => { if (!open && !importing) setImportPreview(undefined) }} title="确认导入本机备份" description="文件在当前浏览器处理。相同报告和收藏保留本地记录，日记取较新版本。本机已有的草稿和昵称优先。">
      {importPreview && <div className="backup-preview">
        <p><strong>{importPreview.name}</strong></p>
        <ul>
          <li>{importPreview.backup.results.length} 份报告</li>
          <li>{importPreview.backup.journals.length} 条日记</li>
          <li>{importPreview.backup.favorites.length} 项收藏</li>
          {importPreview.backup.draft && <li>一份答题草稿</li>}
          {importPreview.backup.profile && <li>一份昵称资料</li>}
        </ul>
      </div>}
      <div className="actions"><button className="button outline" disabled={importing} onClick={() => setImportPreview(undefined)}>取消</button><button className="button primary" disabled={importing} onClick={() => void importBackup()}>{importing ? '正在导入…' : '确认导入'}</button></div>
      {importError && <Problem>{importError}</Problem>}
    </Modal>
    <Modal open={modal} onOpenChange={(open) => { if (!busy) setModal(open) }} title="清除本地数据？" description="将删除这台设备的答题草稿、报告、日记、收藏和昵称，并撤回记录在此设备的服务器分享链接。云端账号和快照分享独立管理。">
      <div className="actions"><button className="button outline" disabled={busy} onClick={() => setModal(false)}>取消</button><button className="button danger" disabled={busy} onClick={() => void clear()}>{busy ? '正在清除…' : '清除本地数据'}</button></div>
      {error && <Problem>{error}</Problem>}
    </Modal>
  </div>
}

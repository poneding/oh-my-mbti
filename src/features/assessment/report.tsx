import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, CheckCircle2, Download, FileText, Link2, Printer, RotateCcw, Share2 } from 'lucide-react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { Back, Empty, Loading, Modal, Problem, Status, errorMessage } from '../../components/ui'
import { PersonalityMark } from '../../components/personality'
import { api, apiEnabled } from '../../lib/api'
import { db } from '../../lib/storage'
import { retrieveInMemoryReport } from '../../stores/assessment'
import { findPersonality, groups, lifeSections, sections } from '../personality/data'
import type { Personality } from '../personality/data'
import { characterNames } from '../personality/portraits'
import { axes, resultSchema, sharedSchema } from './model'
import type { Dimension, SharedReport, TestResult } from './model'
import { dimensionInfo } from './dimensions'
import { modes } from './question-bank'
import { axisPractices, reportHighlights, reportIdentity } from './interpretation'
import { copyText, readSnapshot, snapshotLink } from './sharing'

export function DimensionBar({ dimension, detail = true }: { dimension: Dimension; detail?: boolean }) {
  const { axis, positive, negative, leaning, strength, answered, total } = dimension
  const info = dimensionInfo[axis]
  const preferred = leaning === axis[0] ? 0 : 1
  const close = strength === '接近平衡' || !leaning
  return <div className={`dimension-bar tone-${info.tone}`}>
    <div className="bar-caption"><strong>{info.name}</strong><span className="pill">{close ? strength : `${info.labels[preferred]} · ${strength}`}</span></div>
    <div className="bar-values"><span><b>{axis[0]} {positive}%</b> {info.labels[0]}</span><span>{info.labels[1]} <b>{negative}% {axis[1]}</b></span></div>
    <div className="bar-track" aria-hidden="true"><div style={{ width: `${positive}%` }} /><span /></div>
    {detail && <div className="bar-description"><p>{close ? `此维度的两端很接近。你可能会随情境调整：${info.example[0]}${info.example[1]}` : `${info.meaning[preferred]}例如，${info.example[preferred]}在其他场景中你也可能换一种方式：${info.example[1 - preferred]}`}</p><p className="muted">{info.myth} 已回答 {answered} / {total} 题。</p></div>}
  </div>
}

function ReportHeader({ dimensions, label }: { dimensions: SharedReport['dimensions']; label: string }) {
  const identity = reportIdentity(dimensions)
  const personality = findPersonality(identity.clearType)
  if (!personality) return <div className="report-hero tone-violet mixed-report">
    <div><span className="eyebrow">{label}</span><h1>{identity.title}</h1><p className="report-motto">{identity.note}</p></div>
  </div>
  const group = groups[personality.group]
  return <div className={`report-hero tone-${group.tone}`}>
    <div><span className="eyebrow">{label} · {group.name}</span><h1>{personality.code} <span>{personality.name}</span></h1>
      <p className="report-english">{personality.en} · {characterNames[personality.code]}</p><p className="report-motto">{personality.motto}</p></div>
    <PersonalityMark entry={personality} large decorative />
  </div>
}

function ShareDialog({ result, open, setOpen }: { result: TestResult; open: boolean; setOpen: (open: boolean) => void }) {
  const [link, setLink] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [working, setWorking] = useState(false)
  const existing = useLiveQuery(async () => {
    try { return await db.shares.where('resultId').equals(result.id).toArray() }
    catch { return [] }
  }, [result.id], [])

  async function generate(server: boolean) {
    setWorking(true)
    setMessage('')
    setError('')
    try {
      const shared = sharedSchema.parse(result)
      if (server) {
        const share = await api.createShare(shared)
        try {
          await db.shares.put({ ...share, resultId: result.id })
        } catch {
          await api.revokeShare(share.id, share.secret)
          throw new Error('浏览器无法保存撤回凭据，已撤回刚创建的链接。')
        }
        setLink(new URL(`/share/${share.id}`, location.origin).href)
      } else {
        setLink(snapshotLink(shared, location.origin))
      }
      setMessage('分享链接已生成。')
    } catch (failure) {
      setError(errorMessage(failure, '无法生成分享链接。'))
    } finally { setWorking(false) }
  }

  return <Modal open={open} onOpenChange={setOpen} title="分享我的人格报告" description="拥有链接的人可以查看本次的四维偏好和画像解读。">
    <p className="muted">{apiEnabled ? '可撤回链接在 30 天后到期。离线快照可以在静态站点使用，发出后无法撤回。' : '离线快照可以在静态站点使用，发出后无法撤回。'}</p>
    <div className="actions">
      {apiEnabled && <button className="button primary" onClick={() => void generate(true)} disabled={working}>生成可撤回链接</button>}
      <button className={`button ${apiEnabled ? 'outline' : 'primary'}`} onClick={() => void generate(false)} disabled={working}>生成快照链接</button>
    </div>
    {link && <div className="share-field"><input aria-label="分享链接" readOnly value={link} onFocus={(event) => event.target.select()} /><button className="button outline" onClick={async () => {
      try { await copyText(link); setMessage('链接已复制。'); setError('') } catch (failure) { setError(errorMessage(failure, '请手动复制链接。')) }
    }}><Link2 size={17} />复制链接</button></div>}
    {existing.map((share) => <div className="share-entry" key={share.id}><span>到期 {new Date(share.expiresAt).toLocaleDateString('zh-CN')}</span><button className="button small outline" disabled={working} onClick={async () => {
      setWorking(true)
      setError('')
      try {
        await api.revokeShare(share.id, share.secret)
        await db.shares.delete(share.id)
        if (link.endsWith(share.id)) setLink('')
        setMessage('链接已撤回。')
      } catch (failure) { setError(errorMessage(failure, '无法撤回链接。')) }
      finally { setWorking(false) }
    }}>撤回链接</button></div>)}
    {message && <Status>{message}</Status>}
    {error && <Problem>{error}</Problem>}
  </Modal>
}

function Chapters({ personality, titles, prefix, startOpen = false }: {
  personality: Personality; titles: readonly (keyof Personality['chapters'])[]; prefix: string; startOpen?: boolean;
}) {
  return <div className="chapters">{titles.map((title, index) => <details key={title} id={`${prefix}-${index}`} open={startOpen && index === 0 ? true : undefined}>
    <summary><span>{title}</span></summary><p>{personality.chapters[title]}</p>
  </details>)}</div>
}

function Profiles({ dimensions, prefix }: { dimensions: SharedReport['dimensions']; prefix: string }) {
  const identity = reportIdentity(dimensions)
  const personality = findPersonality(identity.clearType)
  if (personality) return <>
    <section className="panel report-section" id="portrait"><h2>深度画像</h2><p>结合你的四维分数阅读。可以留意哪些描述贴近你，哪些只在特定情境出现。</p><Chapters personality={personality} titles={sections} prefix={prefix} startOpen /></section>
    <section className="panel report-section" id="domains"><h2>生活领域</h2><Chapters personality={personality} titles={lifeSections} prefix={`${prefix}-life`} startOpen /></section>
  </>
  return <section id="portrait" className="panel report-section">
    {identity.close.length <= 2 ? <>
      <h2>并排阅读相邻画像</h2><p>这些画像共享本次比较清楚的偏好。可以用最近一次真实经历对照它们。</p>
      <div className="grid two adjacent-profiles">{identity.candidates.map((code) => {
        const candidate = findPersonality(code)!
        return <article className="panel step" key={code}>
          <div className="adjacent-heading"><PersonalityMark entry={candidate} decorative /><h3>{code} · {candidate.name}</h3></div>
          <p>{candidate.chapters['你是谁']}</p>
          <Link className="button outline small" to={`/personalities/${code}`}>查看 {code} 画像 <ArrowRight size={15} /></Link>
        </article>
      })}</div>
    </> : <>
      <h2>从日常选择继续探索</h2><p>可以挑一个维度试试下面的方法，记下实际体验。</p>
      <div className="grid two">{axisPractices.map((item) => <article className="panel step" key={item.axis}><h3>{item.title}</h3><p>{item.text}</p></article>)}</div>
      <div className="actions no-print"><Link className="button outline small" to="/personalities">浏览人格百科 <ArrowRight size={15} /></Link></div>
    </>}
  </section>
}

function PrivateReport({ report, saved }: { report: TestResult; saved: boolean }) {
  const identity = reportIdentity(report.dimensions)
  const personality = findPersonality(identity.clearType)
  const [share, setShare] = useState(false)
  const [file, setFile] = useState<'png' | 'pdf' | ''>('')
  const [error, setError] = useState('')
  const [saveStatus, setSaveStatus] = useState(false)
  async function download(kind: 'png' | 'pdf') {
    setFile(kind)
    setError('')
    try {
      const { exportCard, exportPdf } = await import('./report-files')
      if (kind === 'png') await exportCard(report)
      else await exportPdf(report)
    } catch (failure) { setError(errorMessage(failure, '导出失败，请重试。')) }
    finally { setFile('') }
  }

  return <div className="wrap page report">
    <Back to="/history">测试历史</Back>
    <ReportHeader dimensions={report.dimensions} label="你的探索报告" />
    <div className="report-actions actions no-print">
      <button className="button primary small" onClick={() => setShare(true)}><Share2 size={16} /> 分享报告</button>
      <button className="button outline small" onClick={() => void download('png')} disabled={Boolean(file)}><Download size={16} /> {file === 'png' ? '正在生成…' : '下载 PNG'}</button>
      <button className="button outline small" onClick={() => void download('pdf')} disabled={Boolean(file)}><FileText size={16} /> {file === 'pdf' ? '正在生成…' : '导出 PDF'}</button>
      <button className="button outline small" onClick={() => window.print()}><Printer size={16} /> 打印</button>
      {saved || saveStatus ? <span className="saved-label"><CheckCircle2 size={17} /> 已保存到本机</span> : <button className="button outline small" onClick={async () => {
        try { await db.complete(report); setSaveStatus(true); setError('') }
        catch { setError('无法保存到此浏览器。可以将报告导出为 PDF。') }
      }}>保存报告</button>}
    </div>
    {error && <Problem>{error}</Problem>}
    {!saved && !saveStatus && <Problem>浏览器未能保存这份报告。离开前可以下载 PDF。</Problem>}
    <div className="report-layout">
      <aside className="report-index panel no-print"><strong>在这份报告中</strong>
        <a href="#highlights">本次作答摘要</a><a href="#preferences">四维偏好</a><a href="#portrait">{personality ? '深度画像' : identity.close.length <= 2 ? '相邻画像' : '探索练习'}</a>{personality && <a href="#domains">生活领域</a>}{report.mode === 'deep' && <a href="#scenes">情境回顾</a>}
        <Link to={personality ? `/personalities/${personality.code}` : '/personalities'}>浏览人格百科 <ArrowRight size={15} /></Link>
      </aside>
      <div className="report-body">
        <div className="notice soft"><div><strong>{modes[report.mode].name} · {report.completeness}% 作答完整度 · {report.confidence}</strong><p>已作答 {report.answered} / {report.total} 题。分数表示这次问卷中的相对倾向。</p></div></div>
        <section id="highlights" className="panel report-section highlight-section"><h2>本次作答摘要</h2>
          <dl>{reportHighlights(report).map((item) => <div key={item.title}><dt>{item.title}</dt><dd>{item.text}</dd></div>)}</dl>
          <div className="actions no-print"><Link to="/journal" className="button outline small">把观察写入日记 <ArrowRight size={15} /></Link>
            <Link to={identity.close.length ? '/articles/reading-balanced-results' : '/articles/what-a-test-score-can-tell'} className="button ghost small">{identity.close.length ? '接近 50% 的分数怎么读' : '人格测试的百分比能说明什么'} <ArrowRight size={15} /></Link></div>
        </section>
        <section className="panel report-section" id="preferences"><h2>四维偏好</h2>{axes.map((axis) => <DimensionBar key={axis} dimension={report.dimensions[axis]} />)}</section>
        <Profiles dimensions={report.dimensions} prefix="portrait" />
        {report.mode === 'deep' && <section className="panel report-section" id="scenes">
          <h2>情境回顾</h2>
          {report.contexts && <>
            <p>查看你在三个场景组里的作答。每列展示维度第一端得分和有效回答数量。场景分数适合用来提问，例如熟悉的环境和压力下的表现是否不同。</p>
            <div className="table-scroll"><table><thead><tr><th>情境</th>{axes.map((axis) => <th key={axis}>{axis[0]} 端</th>)}</tr></thead><tbody>
              {report.contexts.map((context) => <tr key={context.label}><th scope="row">{context.label}</th>{axes.map((axis) => {
                const score = context.dimensions[axis]
                return <td key={axis}>{score.answered >= 2 ? `${score.positive}% · ${score.answered} 题` : '作答不足'}</td>
              })}</tr>)}
            </tbody></table></div>
          </>}
          <h3>作答覆盖度</h3><p>挑一个有出入的情境，记下最近发生的一次类似事件以及你的实际选择。</p>
          <div className="scene-list">{report.scenes.map((scene) => <div key={scene.category}><strong>{scene.category}</strong><progress max={scene.total} value={scene.answered} aria-label={`${scene.category}作答进度`} /><span>{scene.answered}/{scene.total}</span></div>)}</div>
        </section>}
        <div className="actions no-print"><Link to="/test" className="button outline"><RotateCcw size={17} /> 重新测试</Link><Link to={personality ? `/compatibility?a=${personality.code}` : '/compatibility'} className="button outline">探索人格配对 <ArrowRight size={17} /></Link></div>
      </div>
    </div>
    <ShareDialog result={report} open={share} setOpen={setShare} />
  </div>
}

export function ReportPage() {
  const { id = '' } = useParams()
  const lookup = useLiveQuery(async () => {
    try { return { value: resultSchema.safeParse(await db.results.get(id)).data } }
    catch { return { value: undefined, failed: true } }
  }, [id])
  const memory = retrieveInMemoryReport(id)
  if (!lookup && !memory) return <div className="wrap page"><Loading>正在读取本地报告…</Loading></div>
  const report = lookup?.value ?? memory
  return report ? <PrivateReport key={report.id} report={report} saved={Boolean(lookup?.value)} /> : <div className="wrap page"><Empty title={lookup?.failed ? '无法读取本地报告' : '找不到这份报告'} action={<Link className="button primary" to="/test">开始测试</Link>}>私人报告在生成它的浏览器中查看。跨设备查看请使用主动创建的分享链接。</Empty></div>
}

export function SharedPage() {
  const { id = '' } = useParams()
  const { hash } = useLocation()
  const snapshot = readSnapshot(id, hash)
  const lookup = useQuery({
    queryKey: ['share', id], queryFn: () => api.share(id), enabled: apiEnabled && !hash, retry: false,
  })
  const report = snapshot ?? lookup.data
  if (lookup.isFetching && !report) return <div className="wrap page"><Loading>正在读取分享报告…</Loading></div>
  if (!report) return <div className="wrap page"><Empty title="分享链接无法打开" action={<Link className="button primary" to="/test">开始自己的测试</Link>}>{lookup.error ? errorMessage(lookup.error, '请检查链接是否完整。') : '链接可能不完整、已过期或已撤回。'}</Empty></div>
  return <div className="wrap page report">
    <ReportHeader dimensions={report.dimensions} label="分享的人格报告" />
    <div className="notice soft">此快照显示测试当时的相对倾向。作答完整度 {report.completeness}%。</div>
    <section className="panel report-section"><h2>四维偏好</h2>{axes.map((axis) => <DimensionBar key={axis} dimension={report.dimensions[axis]} />)}</section>
    <Profiles dimensions={report.dimensions} prefix="shared-portrait" />
    <Link className="button primary" to="/test">开始自己的测试 <ArrowRight size={18} /></Link>
  </div>
}

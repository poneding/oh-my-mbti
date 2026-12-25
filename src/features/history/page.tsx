import { lazy, Suspense, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowRight, Clock3 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Empty, Loading, Modal, PageIntro, Problem } from '../../components/ui'
import { db } from '../../lib/storage'
import { axes, modeSchema } from '../assessment/model'
import type { Mode } from '../assessment/model'
import { modes } from '../assessment/question-bank'
import { findPersonality } from '../personality/data'
import { reportIdentity, reportTypeLabel } from '../assessment/interpretation'

const Chart = lazy(() => import('./chart'))
const formatTime = (date: string) => new Date(date).toLocaleString('zh-CN', { dateStyle: 'medium', timeStyle: 'short' })

export function HistoryPage() {
  const [mode, setMode] = useState<Mode | ''>('')
  const [trendMode, setTrendMode] = useState<Mode>()
  const [chosen, setChosen] = useState<string[]>([])
  const [remove, setRemove] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const snapshot = useLiveQuery(async () => {
    try { return { items: await db.results.orderBy('createdAt').reverse().toArray() } }
    catch { return { items: [], failed: true } }
  }, [])
  const reports = snapshot?.items.filter((report) => !mode || report.mode === mode) ?? []
  const selected = reports.filter((report) => chosen.includes(report.id))
  const trendModes = [...new Set(reports.map((report) => report.mode))]
  const currentTrend = trendMode && trendModes.includes(trendMode) ? trendMode : reports[0]?.mode
  const trend = reports.filter((report) => report.mode === currentTrend)
  const sameMode = selected.length === 2 && selected[0].mode === selected[1].mode && selected[0].version === selected[1].version

  return <div className="wrap page">
    <PageIntro label="个人记录" title="测试历史">沿着时间线观察你的回答怎样随经历和情境变化。</PageIntro>
    <div className="filter-bar"><label className="select-label">历史筛选<select value={mode} onChange={(event) => { setMode(modeSchema.safeParse(event.target.value).data ?? ''); setTrendMode(undefined); setChosen([]) }}>
      <option value="">全部模式</option>{Object.entries(modes).map(([key, meta]) => <option key={key} value={key}>{meta.name}</option>)}</select></label>
      <Link className="button primary" to="/test">开始新测试 <ArrowRight size={17} /></Link></div>
    {!snapshot && <Loading>正在读取本地历史…</Loading>}
    {snapshot?.failed && <Problem>无法读取本地记录。请检查浏览器是否允许本地存储。</Problem>}
    {snapshot && !snapshot.failed && !reports.length && <Empty title={mode ? '没有这个模式的报告' : '还没有测试记录'} action={mode ? <button className="button outline" onClick={() => setMode('')}>查看全部模式</button> : <Link to="/test" className="button primary">完成第一次测试</Link>}>提交测试后，报告会自动保存到这个浏览器。</Empty>}
    {reports.length > 0 && <>
      <section className="panel report-section"><h2>四维得分走势</h2>
        <p>查看同一套题里每个维度第一端的得分。可以结合当时的情境理解波动。</p>
        {!!currentTrend && <div className="filter-bar"><label className="select-label">走势模式<select value={currentTrend} onChange={(event) => setTrendMode(modeSchema.parse(event.target.value))}>
          {trendModes.map((item) => <option value={item} key={item}>{modes[item].name}</option>)}
        </select></label></div>}
        {trend.length > 1 ? <Suspense fallback={<Loading>正在加载图表…</Loading>}><Chart results={trend} /></Suspense> : <p className="muted">同一模式完成至少两次后可查看趋势。</p>}
        <details><summary>查看走势数据</summary><div className="table-scroll"><table><thead><tr><th>测试时间</th><th>类型</th>{axes.map((axis) => <th key={axis}>{axis[0]}</th>)}</tr></thead><tbody>{trend.map((report) => <tr key={report.id}><td>{formatTime(report.createdAt)}</td><td>{reportTypeLabel(report.dimensions)}</td>{axes.map((axis) => <td key={axis}>{report.dimensions[axis].positive}%</td>)}</tr>)}</tbody></table></div></details>
      </section>
      <section className="panel report-section"><h2>报告对比</h2>
        <p>{selected.length === 2
          ? sameMode ? '下表按时间从早到晚计算同一套题的分数变化。' : '两次采用了不同题组。分数可并列查阅，观察随时间的变化请使用同一模式复测。'
          : '从时间线选择两份报告查看得分。'}</p>
        {selected.length === 2 && <div className="table-scroll"><table><thead><tr><th>维度</th><th>较早 · {modes[selected[1].mode].name}<br />{reportTypeLabel(selected[1].dimensions)}</th><th>较晚 · {modes[selected[0].mode].name}<br />{reportTypeLabel(selected[0].dimensions)}</th>{sameMode && <th>变化</th>}</tr></thead><tbody>
          {axes.map((axis) => {
            const difference = selected[0].dimensions[axis].positive - selected[1].dimensions[axis].positive
            return <tr key={axis}><th scope="row">{axis[0]} 端</th><td>{selected[1].dimensions[axis].positive}%</td><td>{selected[0].dimensions[axis].positive}%</td>{sameMode && <td>{difference > 0 ? '+' : ''}{difference} 个百分点</td>}</tr>
          })}</tbody></table></div>}
        <div className="actions"><Link className="button ghost small" to="/articles/comparing-two-test-results">两次结果不同，怎么比较？ <ArrowRight size={15} /></Link></div>
      </section>
      <section className="panel report-section"><h2>时间线</h2><ul className="history-list">{reports.map((report) => <li key={report.id}>
        <label className="history-check"><input type="checkbox" checked={chosen.includes(report.id)} onChange={() => setChosen(chosen.includes(report.id) ? chosen.filter((id) => id !== report.id) : [...chosen.slice(-1), report.id])} aria-label={`选择 ${formatTime(report.createdAt)} 的报告参与对比`} /></label>
        <div><div><strong>{reportTypeLabel(report.dimensions)}</strong> {findPersonality(reportIdentity(report.dimensions).clearType)?.name}</div><p><Clock3 size={14} /> {formatTime(report.createdAt)} · {modes[report.mode].name}</p></div>
        <div className="actions"><Link className="button outline small" to={`/result/${report.id}`}>查看报告</Link><button className="button ghost small" onClick={() => { setError(''); setRemove(report.id) }}>删除</button></div>
      </li>)}</ul></section>
    </>}
    <Modal open={Boolean(remove)} onOpenChange={(open) => { if (!open && !busy) setRemove('') }} title="删除这份本地报告？" description="报告会从测试历史中移除。已创建的分享链接可在个人中心单独撤回。">
      <div className="actions"><button className="button outline" disabled={busy} onClick={() => setRemove('')}>取消</button><button className="button danger" disabled={busy} onClick={async () => {
        setBusy(true)
        try { await db.results.delete(remove); setChosen((values) => values.filter((id) => id !== remove)); setRemove('') }
        catch { setError('删除失败，请重试。') } finally { setBusy(false) }
      }}>删除报告</button></div>{error && <Problem>{error}</Problem>}
    </Modal>
  </div>
}

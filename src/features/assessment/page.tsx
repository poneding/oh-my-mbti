import { useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Check, ChevronLeft, ChevronRight, ClipboardList, Clock3, Layers3, LockKeyhole, Zap } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Loading, Modal, PageIntro, Problem, errorMessage } from '../../components/ui'
import { db } from '../../lib/storage'
import { useAssessment } from '../../stores/assessment'
import { axes, choiceLabels, choices, sessionSchema } from './model'
import type { Mode } from './model'
import { dimensionInfo } from './dimensions'
import { modes, questionBanks } from './question-bank'
import { inspectSession } from './scoring'

const modeIcons = { quick: Zap, standard: ClipboardList, deep: Layers3 }
const modeKeys = ['quick', 'standard', 'deep'] as const

export function TestPage() {
  const navigate = useNavigate()
  const { session, saving, persistenceError, start, resume, move, answerAndAdvance, reviewUnanswered, complete } = useAssessment()
  const [pendingMode, setPendingMode] = useState<Mode | null>(null)
  const [chooser, setChooser] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const questionText = useRef<HTMLLegendElement>(null)
  const reviewTitle = useRef<HTMLHeadingElement>(null)
  const reducedMotion = useReducedMotion()
  const saved = useLiveQuery(async () => {
    try { return { value: sessionSchema.safeParse((await db.drafts.get('active'))?.value).data } }
    catch { return { value: undefined, failed: true } }
  }, [])

  const current = chooser ? null : session
  const questions = current ? questionBanks[current.mode] : []
  const question = current ? questions[current.position] : undefined
  const stats = current ? inspectSession(current) : null
  const existing = session ?? saved?.value

  function startMode(mode: Mode) {
    if (existing) setPendingMode(mode)
    else { start(mode); setChooser(false) }
  }

  useEffect(() => {
    if (!question || !current) return
    const listener = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return
      const target = event.target
      if (target instanceof HTMLElement && target.closest('select, textarea, [contenteditable], [role="dialog"]')) return
      if (/^[1-5]$/.test(event.key)) {
        event.preventDefault()
        answerAndAdvance(current, choices[Number(event.key) - 1])
      } else if (!(target instanceof HTMLInputElement) && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
        event.preventDefault()
        if (current.review) {
          if (event.key === 'ArrowRight') answerAndAdvance(current, null)
          else move(questions.length)
        } else move(current.position + (event.key === 'ArrowLeft' ? -1 : 1))
      }
    }
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [current, question, questions.length, answerAndAdvance, move])

  useEffect(() => {
    const heading = questionText.current ?? reviewTitle.current
    heading?.focus({ preventScroll: true })
  }, [current?.id, question])

  async function submit() {
    setSubmitting(true)
    setError('')
    try {
      const id = await complete()
      if (id) navigate(`/result/${id}`, { replace: true })
    } catch (failure) {
      setError(errorMessage(failure, '无法生成报告。'))
      setSubmitting(false)
    }
  }

  if (!current || !stats) return <div className="wrap page">
    <PageIntro label="MBTI 人格测试" title="选择测试模式">按平常的自己作答。可以随时暂停，进度会保存在这台设备上。</PageIntro>
    {saved === undefined && !session && <Loading>正在检查答题进度…</Loading>}
    {saved?.failed && <Problem>浏览器无法读取本地进度。仍可在当前页面完成测试。</Problem>}
    {existing && <div className="notice resume-banner"><Clock3 size={22} /><div><strong>继续上次的{modes[existing.mode].name}</strong><p>已完成 {inspectSession(existing).answered} / {modes[existing.mode].count} 题</p></div><button className="button primary small" onClick={() => { resume(existing); setChooser(false) }}>继续答题 <ArrowRight size={16} /></button></div>}
    <div className="grid three">
      {modeKeys.map((mode) => {
        const meta = modes[mode]
        const Icon = modeIcons[mode]
        return <article className={`panel mode-card${mode === 'standard' ? ' recommended' : ''}`} key={mode}>
          <div className="card-top"><span className="tile-icon"><Icon size={23} /></span>{mode === 'standard' && <span className="pill">推荐</span>}</div>
          <h2>{meta.name}</h2><div className="mode-meta"><span><ClipboardList size={16} /> {meta.count} 道题</span><span><Clock3 size={16} /> {meta.time}</span></div>
          <p>{meta.description}</p>
          <button className={`button ${mode === 'standard' ? 'primary' : 'outline'}`} disabled={saved === undefined && !session} onClick={() => startMode(mode)}>开始{meta.name} <ArrowRight size={17} /></button>
        </article>
      })}
    </div>
    <div className="notice soft"><LockKeyhole size={19} /><div>无需注册，三种模式和完整报告均免费。原创问题用于探索个人偏好，问卷未经临床或心理测量验证。</div></div>
    <Modal open={pendingMode !== null} onOpenChange={(open) => { if (!open) setPendingMode(null) }} title="开始新的测试？" description="开始后会替换当前未提交的进度。已生成的报告仍保留在历史记录中。">
      <div className="actions"><button className="button outline" onClick={() => setPendingMode(null)}>返回</button><button className="button primary" onClick={() => { if (pendingMode) start(pendingMode); setPendingMode(null); setChooser(false) }}>开始新测试</button></div>
    </Modal>
  </div>

  const answered = stats.answered
  const total = questions.length
  const selected = question ? current.answers[question.id] : undefined
  const position = current.position

  return <div className="wrap page assessment">
    <div className="assessment-heading">
      <button className="back" onClick={() => setChooser(true)}><ArrowLeft size={17} /> 测试模式</button>
      <span className="pill">{modes[current.mode].name}</span>
      <button className="back overview-link" onClick={() => move(total)}><ClipboardList size={17} /> 答题概览</button>
    </div>
    <div className="progress-label"><span>答题进度</span><span className="save-progress" role="status">{persistenceError ? '进度未保存' : saving ? '正在保存…' : '进度已保存'}</span><strong>{answered} / {total} 已完成</strong></div>
    <progress className="test-progress" value={answered} max={total} aria-label="已完成题数" />
    {persistenceError && <Problem>这台设备无法保存答题进度。保持页面打开可以继续并获取报告。</Problem>}
    {question ? <div className="panel question-panel">
      <motion.div key={question.id} initial={reducedMotion ? false : { opacity: 0.65, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.14 }}>
        <div className="question-number"><span>第 {position + 1} 题</span><span> / {total}</span>{current.review && <span> · 本轮待看 {current.review.length} 题</span>}</div>
        <fieldset className="choice-fieldset">
          <legend ref={questionText} tabIndex={-1}>{question.prompt}</legend>
          <div className="choices">{choices.map((choice, index) => <label key={choice} className={`choice choice-${index}${selected === choice ? ' selected' : ''}`}>
            <input type="radio" name={question.id} checked={selected === choice} value={choice}
              onChange={() => answerAndAdvance(current, choice)}
              onClick={() => { if (selected === choice) answerAndAdvance(current, choice) }}
              onKeyDown={(event) => {
                if (event.key !== 'Enter') return
                event.preventDefault()
                if (!event.repeat) answerAndAdvance(current, choice)
              }} />
            <span className="choice-circle" aria-hidden="true">{selected === choice && <Check size={25} strokeWidth={2.5} />}</span>
            <span className="choice-label">{choiceLabels[index]}</span><kbd aria-hidden="true">{index + 1}</kbd>
          </label>)}</div>
        </fieldset>
      </motion.div>
      {current.review ? <div className="question-actions">
        <button className="button outline" onClick={() => move(total)}><ChevronLeft size={18} /> 返回概览</button>
        <button className="button ghost" onClick={() => answerAndAdvance(current, null)}>稍后再答 <ChevronRight size={18} /></button>
      </div> : <div className="question-actions">
        <button className="button outline" disabled={position === 0} onClick={() => move(position - 1)}><ChevronLeft size={18} /> 上一题</button>
        <button className="button ghost" onClick={() => answerAndAdvance(current, null)}>跳过</button>
        <button className="button primary" disabled={selected === undefined} onClick={() => move(position + 1)}>{position === total - 1 ? '查看概览' : '下一题'} <ChevronRight size={18} /></button>
      </div>}
      <p className="test-help">{current.review ? '仅补未答。选完会跳至下一道未答题，本轮结束后回到概览。' : '点击选项或按数字键 1–5 作答后自动前进。可以返回上一题修改。'}</p>
    </div> : <div className="panel review-panel">
      <h1 ref={reviewTitle} tabIndex={-1}>答题概览</h1><p>已回答 {answered} 题，跳过或尚未回答 {total - answered} 题。选择题号可回去修改。</p>
      <ul className="review-axes" aria-label="各维度作答进度">{axes.map((axis) => {
        const score = stats.dimensions[axis]
        const missing = Math.max(0, Math.ceil(score.total / 2) - score.answered)
        return <li key={axis}><strong>{dimensionInfo[axis].name}</strong><span>{score.answered}/{score.total} 题</span>{missing > 0 && <small>至少再答 {missing} 题</small>}</li>
      })}</ul>
      <div className="review-grid">{questions.map((item, index) => {
        const done = current.answers[item.id] !== undefined
        return <button className={done ? 'done' : ''} key={item.id} aria-label={`第 ${index + 1} 题，${done ? '已回答' : '未回答'}`} onClick={() => move(index)}>{index + 1}</button>
      })}</div>
      {!stats.canSubmit && <Problem>生成报告需要至少回答 {stats.minimum} 题{answered < stats.minimum ? `（总数还差 ${stats.minimum - answered} 题）` : ''}，并完成每个维度至少一半的题目。</Problem>}
      {stats.canSubmit && answered < total && <div className="notice soft">跳过题目不会计分，缺失较多时请谨慎解读结果。</div>}
      {error && <Problem>{error}</Problem>}
      <div className="actions">{answered < total
        ? <button className="button outline" onClick={reviewUnanswered}>仅补未答（{total - answered} 题）</button>
        : <button className="button outline" onClick={() => move(total - 1)}>返回最后一题</button>}
      <button className="button primary" disabled={submitting || !stats.canSubmit} onClick={() => void submit()}>{submitting ? '正在生成…' : '生成我的报告'} <ArrowRight size={17} /></button></div>
    </div>}
  </div>
}

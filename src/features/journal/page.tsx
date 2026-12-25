import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useForm } from 'react-hook-form'
import { BookHeart, Plus } from 'lucide-react'
import { Empty, Loading, Modal, PageIntro, Problem, Status } from '../../components/ui'
import { db, journalSchema } from '../../lib/storage'
import type { Journal } from '../../lib/storage'

const moods = journalSchema.shape.mood.options
type Fields = Pick<Journal, 'mood' | 'event' | 'response' | 'reflection'>

export function JournalPage() {
  const { register, reset, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<Fields>({ defaultValues: { mood: '平静', event: '', response: '', reflection: '' } })
  const [editing, setEditing] = useState<Journal>()
  const [remove, setRemove] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [problem, setProblem] = useState('')
  const history = useLiveQuery(async () => {
    try { return { items: await db.journals.orderBy('createdAt').reverse().toArray() } }
    catch { return { items: [], failed: true } }
  }, [])

  const save = handleSubmit(async (values) => {
    const now = new Date().toISOString()
    const parsed = journalSchema.safeParse({ ...values, id: editing?.id ?? crypto.randomUUID(), createdAt: editing?.createdAt ?? now, updatedAt: now })
    if (!parsed.success) {
      setError('event', { message: '请写下发生的事，并检查各字段字数。' })
      return
    }
    setProblem('')
    try {
      await db.journals.put(parsed.data)
      setEditing(undefined)
      reset({ mood: '平静', event: '', response: '', reflection: '' })
      setMessage('记录已保存在这台设备。')
    } catch { setProblem('保存失败，请检查浏览器的本地存储。') }
  })

  return <div className="wrap page">
    <PageIntro label="个人成长" title="人格日记">记下发生的事、你的反应和新的观察。你可以回头对照情境之间的差异。</PageIntro>
    <div className="journal-grid">
      <form className="panel report-section form-stack" id="journal-form" onSubmit={save}>
        <h2><BookHeart size={23} /> {editing ? '编辑记录' : '写一条记录'}</h2>
        <label>今天的情绪<select {...register('mood')}>{moods.map((mood) => <option key={mood}>{mood}</option>)}</select></label>
        <label>遇到了什么事？<textarea rows={3} maxLength={1000} {...register('event', { required: '请写下发生的事。' })} /></label>
        {errors.event?.message && <Problem>{errors.event.message}</Problem>}
        <label>你当时如何反应？<textarea rows={3} maxLength={1000} {...register('response')} /></label>
        <label>现在回想，有什么发现？<textarea rows={4} maxLength={2000} {...register('reflection')} /></label>
        <div className="actions"><button className="button primary" type="submit" disabled={isSubmitting}><Plus size={18} />{isSubmitting ? '正在保存…' : '保存记录'}</button>
          {editing && <button className="button outline" type="button" onClick={() => { reset(); setEditing(undefined) }}>取消编辑</button>}</div>
        {message && <Status>{message}</Status>}{problem && <Problem>{problem}</Problem>}
      </form>
      <section><h2>日记历史</h2>
        {!history && <Loading />}
        {history?.failed && <Problem>无法读取本地日记。</Problem>}
        {history && !history.failed && !history.items.length && <Empty title="暂无记录">写下最近让你停下来想了一下的一件事。</Empty>}
        {history?.items.map((item) => <article className="panel journal-entry" key={item.id}>
          <div className="card-top"><span className="pill">{item.mood}</span><time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleDateString('zh-CN')}</time></div>
          <h3>{item.event}</h3>{item.response && <p><strong>反应</strong> {item.response}</p>}{item.reflection && <p><strong>反思</strong> {item.reflection}</p>}
          <div className="actions"><button className="button outline small" onClick={() => {
            setEditing(item); reset(item); setMessage(''); document.getElementById('journal-form')?.scrollIntoView()
          }}>编辑</button><button className="button ghost small" onClick={() => { setProblem(''); setRemove(item.id) }}>删除</button></div>
        </article>)}
      </section>
    </div>
    <Modal open={Boolean(remove)} onOpenChange={(open) => { if (!open && !busy) setRemove('') }} title="删除日记记录？" description="这条记录将从当前浏览器中移除。">
      <div className="actions"><button className="button outline" disabled={busy} onClick={() => setRemove('')}>取消</button><button className="button danger" disabled={busy} onClick={async () => {
        setBusy(true)
        try {
          await db.journals.delete(remove)
          if (editing?.id === remove) { setEditing(undefined); reset() }
          setRemove(''); setMessage('日记已删除。')
        } catch { setProblem('无法删除日记。') } finally { setBusy(false) }
      }}>删除</button></div>{problem && <Problem>{problem}</Problem>}
    </Modal>
  </div>
}

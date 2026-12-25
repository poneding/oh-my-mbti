import { useState } from 'react'
import { ArrowRight, GitCompareArrows, Search } from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Empty, PageIntro, Back } from '../../components/ui'
import { FavoriteButton } from '../profile/favorite'
import { PersonalityCard, PersonalityMark } from '../../components/personality'
import { encyclopediaSections, findPersonality, groups, lifeSections, personalities, sections } from './data'
import type { Group } from './data'
import { stacks } from '../cognitive-functions/data'
import { characterNames, portraitSource } from './portraits'

export function PersonalityDirectory() {
  const [search, setSearch] = useState('')
  const [group, setGroup] = useState<Group | 'all'>('all')
  const [sort, setSort] = useState('group')
  const value = search.trim().toLowerCase()
  const filtered = personalities.filter((entry) => (group === 'all' || entry.group === group) &&
    `${entry.code} ${entry.name} ${entry.en} ${characterNames[entry.code]} ${entry.motto}`.toLowerCase().includes(value))
  const ordered = sort === 'alpha' ? [...filtered].sort((a, b) => a.code.localeCompare(b.code)) : filtered
  return <div className="wrap page">
    <PageIntro label="人格百科" title="探索 16 型人格">聚焦每种类型理解信息、做决定和与人相处的方式。</PageIntro>
    <div className="filter-bar">
      <label className="search-field"><Search size={18} /><input aria-label="搜索人格" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="搜索类型、名称或昵称" /></label>
      <label className="select-label">排序<select value={sort} onChange={(e) => setSort(e.target.value)}><option value="group">按类别</option><option value="alpha">按字母</option></select></label>
      <Link className="button outline" to="/compare"><GitCompareArrows size={18} /> 人格比较</Link>
    </div>
    <div className="filters" aria-label="按人格类别筛选">
      <button className={group === 'all' ? 'active' : ''} aria-pressed={group === 'all'} onClick={() => setGroup('all')}>全部人格</button>
      {Object.entries(groups).map(([key, item]) => <button key={key} className={group === key ? 'active' : ''} aria-pressed={group === key} onClick={() => setGroup(key as Group)}>{item.name}</button>)}
    </div>
    {!ordered.length && <Empty title="没有符合条件的人格" action={<button className="button outline" onClick={() => { setSearch(''); setGroup('all') }}>清除筛选</button>}>试试其他代码或名称。</Empty>}
    {sort === 'alpha' ? <div className="grid four">{ordered.map((entry) => <PersonalityCard entry={entry} key={entry.code} />)}</div> :
      Object.entries(groups).map(([key, meta]) => {
        const items = ordered.filter((entry) => entry.group === key)
        return items.length > 0 && <section className={`group-block tone-${meta.tone}`} key={key}>
          <div className="group-title"><h2>{meta.name}</h2><p>{meta.description}</p></div>
          <div className="grid four">{items.map((entry) => <PersonalityCard entry={entry} key={entry.code} />)}</div>
        </section>
      })}
  </div>
}

export function PersonalityPage() {
  const { type } = useParams()
  const [params] = useSearchParams()
  const entry = findPersonality(type)
  if (!entry) return <div className="wrap page"><Empty title="找不到这个人格类型" action={<Link to="/personalities" className="button primary">返回人格百科</Link>}>请选择 16 种类型之一。</Empty></div>
  const group = groups[entry.group]
  const candidate = findPersonality(params.get('from') ?? undefined)
  const compareTo = candidate && candidate.code !== entry.code ? candidate.code : entry.code === 'INTJ' ? 'INTP' : 'INTJ'
  return <div className="wrap page report">
    <Back to="/personalities">16 型人格</Back>
    <section className={`report-hero tone-${group.tone}`}><div><div className="eyebrow">{group.name} · {characterNames[entry.code]}</div><h1>{entry.code} <span>{entry.name}</span></h1><p className="report-english">{entry.en}</p><p className="report-motto">{entry.motto}</p></div><PersonalityMark entry={entry} large decorative /></section>
    <div className="actions"><FavoriteButton kind="personality" target={entry.code} /><Link className="button outline small" to={`/compare?a=${entry.code}&b=${compareTo}`}><GitCompareArrows size={16} /> 比较人格</Link><Link className="button outline small" to={`/compatibility?a=${entry.code}&b=${compareTo}`}>探索人格配对</Link><Link className="button primary small" to="/test">探索我的偏好 <ArrowRight size={16} /></Link><a className="portrait-credit" href={portraitSource(entry.code)} target="_blank" rel="noreferrer">头像来源</a></div>
    <div className="report-layout">
      <aside className="panel report-index"><strong>目录</strong><a href="#overview">人格画像</a><a href="#life">生活领域</a><a href="#model">认知功能</a><a href="#examples">例子与误解</a></aside>
      <div className="report-body">
        <section className="panel report-section" id="overview"><h2>人格画像</h2><p>{entry.chapters['你是谁']}</p><div className="chapters">{sections.slice(1).map((title) => <details key={title}><summary>{title}</summary><p>{entry.chapters[title]}</p></details>)}</div></section>
        <section className="panel report-section" id="life"><h2>生活领域</h2><div className="chapters">{lifeSections.map((title) => <details key={title}><summary>{title}</summary><p>{entry.chapters[title]}</p></details>)}</div></section>
        <section className="panel report-section" id="model"><h2>认知功能</h2><p>传统解释框架中的四个功能位置。</p><div className="actions">{stacks[entry.code].map((code) => <Link className="button outline small" key={code} to={`/cognitive-functions#${code}`}>{code} <ArrowRight size={14} /></Link>)}</div></section>
        <section className="panel report-section" id="examples"><h2>例子与误解</h2>{encyclopediaSections.map((title) => <div key={title}><h3>{title}</h3><p>{entry.chapters[title]}</p></div>)}</section>
        <p className="muted">这份资料描述理论偏好和生活例子。对照实际体验时，也请考虑经历、所处环境和选择的变化。</p>
      </div>
    </div>
  </div>
}

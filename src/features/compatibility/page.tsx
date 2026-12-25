import { useState } from 'react'
import { ArrowLeftRight, ArrowRight, BookOpen, HeartHandshake, Link2, Search } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { PersonalityMark } from '../../components/personality'
import { PageIntro, Status } from '../../components/ui'
import { axes, typeCodes } from '../assessment/traits'
import type { TypeCode } from '../assessment/traits'
import { dimensionInfo } from '../assessment/dimensions'
import { copyText } from '../assessment/sharing'
import { findPersonality, groups, personalities } from '../personality/data'
import type { Personality } from '../personality/data'
import { characterNames } from '../personality/portraits'
import { getPairing, pairUrl, relationshipModes } from './data'
import { findPairCase, pairCases } from './cases'
import type { RelationshipMode } from './data'

const compareRows = ['思维模式', '决策方式', '行为习惯', '沟通风格', '核心优势', '潜在盲点'] as const
const modeKeys = Object.keys(relationshipModes) as RelationshipMode[]

function readType(value: string | null, fallback: TypeCode) {
  const code = value?.toUpperCase()
  return typeCodes.find((type) => type === code) ?? fallback
}

function usePair(relation: boolean) {
  const [params, setParams] = useSearchParams()
  const a = readType(params.get('a'), relation ? 'ENTP' : 'INTJ')
  const b = readType(params.get('b'), relation ? (a === 'INFP' ? 'ENTP' : 'INFP') : 'INTP')
  const mode = modeKeys.find((key) => key === params.get('rel')) ?? 'friends'
  const left = findPersonality(a)!
  const right = findPersonality(b)!

  function select(nextA: TypeCode, nextB: TypeCode, nextMode = mode) {
    setParams({ a: nextA, b: nextB, ...(relation ? { rel: nextMode } : {}) }, { replace: true })
  }
  return { a, b, mode, left, right, select }
}

function TypeSelect({ label, entry, onSelect, portrait = false }: { label: string; entry: Personality; onSelect: (code: TypeCode) => void; portrait?: boolean }) {
  return <div className={portrait ? `pair-person tone-${groups[entry.group].tone}` : 'compare-person'}>
    {portrait && <Link to={`/personalities/${entry.code}`} className="pair-portrait" aria-label={`查看 ${entry.code} 人格百科`}><PersonalityMark entry={entry} large decorative /></Link>}
    <label className="select-label">{label}<select value={entry.code} onChange={(event) => onSelect(readType(event.target.value, entry.code))}>
      {personalities.map((item) => <option key={item.code} value={item.code}>{item.code} · {characterNames[item.code]}</option>)}
    </select></label>
    {portrait && <span className="pair-person-name">{entry.name}</span>}
  </div>
}

function Swap({ onClick }: { onClick: () => void }) {
  return <button className="icon-button swap" aria-label="交换两种人格" title="交换两种人格" onClick={onClick}><ArrowLeftRight size={22} /></button>
}

function AxisChart({ a, b }: { a: TypeCode; b: TypeCode }) {
  return <section className="panel report-section"><h2>四维偏好对照</h2><div className="compare-chart">
    {axes.map((axis, axisIndex) => <div key={axis} className="compare-row">
      <h3>{dimensionInfo[axis].name}</h3>
      <div>{[0, 1].map((index) => <div className="compare-pole" key={index}>
        <span>{axis[index]} · {dimensionInfo[axis].labels[index]}</span>
        <span>{[a, b].map((type, column) => type[axisIndex] === axis[index] && <b key={column} className={column ? 'tag-b' : 'tag-a'}>{column ? 'B' : 'A'} · {type}</b>)}</span>
      </div>)}</div>
    </div>)}
  </div></section>
}

export function ComparePage() {
  const { a, b, left, right, select } = usePair(false)
  return <div className="wrap page">
    <PageIntro label="人格比较" title="并排看见人格差异">比较两种类型的沟通、决策与行为习惯。个人的倾向强度需结合实际作答理解。</PageIntro>
    <section className="panel pair-panel">
      <TypeSelect label="人格 A" entry={left} onSelect={(code) => select(code, b)} />
      <Swap onClick={() => select(b, a)} />
      <TypeSelect label="人格 B" entry={right} onSelect={(code) => select(a, code)} />
    </section>
    <div className="actions context-links">
      <Link className="button outline small" to={`/personalities/${a}?from=${b}`}>{a} 百科</Link>
      {a !== b && <Link className="button outline small" to={`/personalities/${b}?from=${a}`}>{b} 百科</Link>}
      <Link className="button outline small" to={pairUrl(a, b)}>查看人格配对 <ArrowRight size={16} /></Link>
    </div>
    <AxisChart a={a} b={b} />
    <section className="panel report-section"><h2>特征与实际表现</h2><div className="table-scroll">
      <table className="compare-table"><thead><tr><th>比较维度</th><th>{a} · {left.name}</th><th>{b} · {right.name}</th></tr></thead><tbody>
        {compareRows.map((row) => <tr key={row}><th scope="row">{row}</th><td>{left.chapters[row]}</td><td>{right.chapters[row]}</td></tr>)}
      </tbody></table>
    </div></section>
  </div>
}

function PairLink({ a, b, mode }: { a: TypeCode; b: TypeCode; mode: RelationshipMode }) {
  const [status, setStatus] = useState<'copied' | 'manual' | ''>('')
  const relative = pairUrl(a, b, mode)
  return <div className="pair-link">
    <button className="button outline small" onClick={async () => {
      try { await copyText(new URL(relative, location.origin).href); setStatus('copied') }
      catch { setStatus('manual') }
    }}><Link2 size={16} />复制配对链接</button>
    {status === 'copied' && <Status>链接已复制。</Status>}
    {status === 'manual' && <label className="share-field"><span>请手动复制配对链接</span><input readOnly value={new URL(relative, location.origin).href} onFocus={(event) => event.target.select()} /></label>}
  </div>
}

function PairCatalog({ a, b, mode }: { a: TypeCode; b: TypeCode; mode: RelationshipMode }) {
  const [query, setQuery] = useState('')
  const matches = personalities.filter((item) => `${item.code} ${item.name} ${characterNames[item.code]}`.toLowerCase().includes(query.trim().toLowerCase()))
  return <section className="panel report-section pair-catalog">
    <h2>{a} 还可以和谁配对？</h2>
    <label className="search-field"><Search size={17} /><input type="search" aria-label="查找配对人格" placeholder="搜索类型、名称或昵称" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
    {matches.length === 0 ? <p role="status">没有找到符合条件的人格。</p> : <ul className="pair-catalog-list">
      {matches.map((entry) => <li key={entry.code}>
        <Link to={pairUrl(a, entry.code, mode) + '#pair-result'} aria-label={`${entry.code} ${characterNames[entry.code]}`} aria-current={entry.code === b ? 'true' : undefined}>
          <PersonalityMark entry={entry} decorative /><span><strong>{entry.code}</strong><small>{characterNames[entry.code]}</small></span>
        </Link>
      </li>)}
    </ul>}
  </section>
}

export function CompatibilityPage() {
  const { a, b, left, right, mode, select } = usePair(true)
  const summary = getPairing(a, b, mode)
  const shared = summary.filter((item) => item.same)
  const differences = summary.filter((item) => !item.same)
  const active = relationshipModes[mode]
  const example = findPairCase(a, b, mode)
  const sameOrder = example?.types[0] === a
  const profiles = a === b ? [left] : [left, right]

  return <div className="wrap page compatibility">
    <PageIntro label="人格关系" title="看看两种人格如何相处">选择两种人格，看看哪些时候容易有共识，遇到分歧时又能怎样沟通。</PageIntro>
    <section className="panel pair-picker" aria-label="选择配对人格">
      <TypeSelect label="人格 A" entry={left} onSelect={(code) => select(code, b)} portrait />
      <Swap onClick={() => select(b, a)} />
      <TypeSelect label="人格 B" entry={right} onSelect={(code) => select(a, code)} portrait />
    </section>
    <div className="pair-controls">
      <div className="filters" role="group" aria-label="关系场景">{modeKeys.map((key) => <button className={mode === key ? 'active' : ''} aria-pressed={mode === key} key={key} onClick={() => select(a, b, key)}>{relationshipModes[key].name}</button>)}</div>
      <PairLink key={`${a}-${b}-${mode}`} a={a} b={b} mode={mode} />
    </div>

    <section id="pair-result" className="pair-result" aria-labelledby="pair-heading">
      <div className="section-heading"><div><span className="eyebrow"><HeartHandshake size={17} />{active.heading}</span><h2 id="pair-heading">{a} × {b}</h2></div><p>{active.question}</p></div>
      {example && <article className="panel report-section pair-case">
        <h2><HeartHandshake size={20} />{example.title}</h2><p>{example.situation}</p>
        <div className="grid two">{[a, b].map((code, index) => <div key={index}>
          <h3>{code}{a === b && (index === 0 ? ' · 一方' : ' · 另一方')}</h3>
          <p>{example.perspectives[sameOrder ? index : 1 - index]}</p>
        </div>)}</div>
        <h3>容易误读的地方</h3><p>{example.misunderstanding}</p>
        <h3>一句可以直接说的话</h3><blockquote>「{example.line}」</blockquote>
      </article>}
      <div className="grid two pair-overview">
        <article className="panel report-section"><h3>容易有共识的地方</h3>
          {shared.length ? <ul>{shared.map((item) => <li key={item.axis}><strong>{item.sharedLetter} · {dimensionInfo[item.axis].name}</strong><span>{item.sides[0]}</span></li>)}</ul>
            : <p>四条轴上的字母各不相同。可以从最近一次配合顺利的经历入手，找出当时共同在意的事。</p>}
        </article>
        <article className="panel report-section"><h3>值得提前聊清楚的差异</h3>
          {differences.length ? <ul>{differences.map((item) => <li key={item.axis}><strong>{dimensionInfo[item.axis].name}</strong><span>{item.moment}</span></li>)}</ul>
            : <p>类型相同也会有不同需要。可以各自描述最近一次想独处、求支持或调整安排的具体情境。</p>}
        </article>
      </div>

      <section className="panel report-section pair-scenarios"><h2>具体情境与相处建议</h2>
        {summary.map((item, index) => <article key={item.axis} className="pair-situation">
          <h3><span>{dimensionInfo[item.axis].name}</span>{item.moment}</h3>
          <div className="grid two">
            {item.same ? <p><strong>共同倾向</strong>{item.sides[0]}</p> : <>
              <p><strong>{a} · {a[index]}</strong>{item.sides[0]}</p>
              <p><strong>{b} · {b[index]}</strong>{item.sides[1]}</p>
            </>}
          </div>
          <p className="pair-agreement"><strong>可以试试</strong>{item.agreement}</p>
        </article>)}
      </section>
      <section className="panel report-section"><h2><BookOpen size={20} />两种人格的相处视角</h2>
        <div className={profiles.length === 2 ? 'grid two' : undefined}>{profiles.map((profile) => <div key={profile.code}>
          <h3>{profile.code} · {characterNames[profile.code]}</h3><p>{profile.chapters[active.chapter]}</p>
        </div>)}</div>
        <div className="actions"><Link className="button outline small" to={`/compare?a=${a}&b=${b}`}>查看完整人格比较 <ArrowRight size={16} /></Link></div>
      </section>
      <p className="pair-note">每个建议都可以用真实经历来验证。关系质量还受到价值观、沟通方式和共同经历的影响。</p>
    </section>
    <div className="actions pair-reading"><Link className="button outline small" to={mode === 'friends' || mode === 'partners' ? '/articles/listen-or-solve' : '/articles/using-preferences-in-a-team'}>
      {mode === 'friends' || mode === 'partners' ? '继续练习倾听与给建议' : '把沟通差异写成协作约定'} <ArrowRight size={16} />
    </Link></div>

    <PairCatalog a={a} b={b} mode={mode} />
    <section className="pair-examples">
      <div className="section-heading"><div><h2>{active.heading}案例</h2></div></div>
      <div className="grid four">{pairCases.filter((item) => item.mode === mode && item !== example).map((item) => <Link className="panel pair-example" key={item.title} to={pairUrl(item.types[0], item.types[1], item.mode) + '#pair-result'}>
        <div className="pair-example-portraits">{item.types.map((type) => <PersonalityMark entry={findPersonality(type)!} key={type} decorative />)}</div>
        <span className="small-code">{item.types.join(' × ')}</span><h3>{item.title}</h3><span className="reading-time">阅读案例 <ArrowRight size={15} /></span>
      </Link>)}</div>
    </section>
  </div>
}

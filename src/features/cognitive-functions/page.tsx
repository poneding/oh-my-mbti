import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PageIntro } from '../../components/ui'
import { typeCodes } from '../assessment/model'
import type { TypeCode } from '../assessment/model'
import { cognitiveFunctions, functionRoles, stacks } from './data'

export function CognitivePage() {
  const [left, setLeft] = useState<TypeCode>('INTJ')
  const [right, setRight] = useState<TypeCode>('INTP')
  return <div className="wrap page">
    <PageIntro label="认知功能" title="思考与感知的八种视角">了解传统类型动力学怎样描述注意、信息处理和判断的偏好。</PageIntro>
    <div className="notice soft">下列功能与堆栈属于理论解释模型，科学验证有限。这些描述不对应已证实的神经机制，测试也不直接测量功能强度。</div>
    <nav className="actions function-nav" aria-label="认知功能索引">{cognitiveFunctions.map((f) => <a className="button outline small" key={f.code} href={`#${f.code}`}>{f.code} · {f.name}</a>)}</nav>
    <div className="grid two">{cognitiveFunctions.map((f) => <article id={f.code} className="panel report-section function-card" key={f.code}>
      <span className="function-code">{f.code}</span><h2>{f.name}</h2><p>{f.definition}</p>
      <dl><dt>关注点</dt><dd>{f.focus}</dd><dt>信息处理</dt><dd>{f.process}</dd><dt>如何参与决策</dt><dd>{f.decision}</dd><dt>实际表现</dt><dd>{f.behavior}</dd><dt>优势</dt><dd>{f.strength}</dd><dt>局限</dt><dd>{f.limit}</dd><dt>生活案例</dt><dd>{f.example}</dd></dl>
    </article>)}</div>
    <section className="home-section"><div className="section-heading"><div><h2>四个功能位置</h2></div></div><div className="grid four">
      {functionRoles.map(([title, content]) => <article className="panel step" key={title}><h3>{title}</h3><p>{content}</p></article>)}
    </div></section>
    <section className="panel report-section"><h2>比较功能堆栈</h2><div className="filter-bar">
      <label className="select-label">人格 A<select value={left} onChange={(event) => setLeft(event.target.value as TypeCode)}>{typeCodes.map((code) => <option key={code}>{code}</option>)}</select></label>
      <label className="select-label">人格 B<select value={right} onChange={(event) => setRight(event.target.value as TypeCode)}>{typeCodes.map((code) => <option key={code}>{code}</option>)}</select></label>
    </div><div className="table-scroll"><table><thead><tr><th>功能位置</th><th>{left}</th><th>{right}</th></tr></thead><tbody>{functionRoles.map(([label], index) => <tr key={label}><th scope="row">{label}</th>{[left, right].map((code, column) => <td key={column}><a href={`#${stacks[code][index]}`}>{stacks[code][index]}</a></td>)}</tr>)}</tbody></table></div></section>
    <section className="panel report-section"><h2>16 型人格功能堆栈</h2><div className="table-scroll"><table><thead><tr><th>类型</th>{functionRoles.map(([title]) => <th key={title}>{title}</th>)}</tr></thead><tbody>{typeCodes.map((code) => <tr key={code}><th scope="row"><Link to={`/personalities/${code}`}>{code}</Link></th>{stacks[code].map((fn) => <td key={fn}><a href={`#${fn}`}>{fn}</a></td>)}</tr>)}</tbody></table></div></section>
  </div>
}

import { ArrowDown, ArrowRight, Asterisk, BookOpen, Clock3, Compass, ListChecks, LockKeyhole, Map, ScanFace, Sparkles, Target, Zap } from 'lucide-react'
import { Link } from 'react-router-dom'
import { axes } from '../features/assessment/traits'
import { dimensionInfo } from '../features/assessment/dimensions'
import { groups, personalities } from '../features/personality/data'
import { PersonalityCard } from '../components/personality'
import { articles } from '../features/articles/data'

const icons = [Zap, ScanFace, Target, Map]
const faqs = [
  ['测试真的免费吗？', '三种测试、四维分析和完整报告都可以免费使用。完成测试无需注册。'],
  ['测试结果有多准确？', '题目能帮助你有条理地观察自述偏好，但这套原创问卷和计分规则尚未经过心理测量验证。结果适合用于反思和讨论。'],
  ['为什么两次测出的类型不同？', '题目、生活情境、近期状态和对问题的理解都会影响结果。先比较连续的四维分数，再回想哪些场景发生了变化。'],
  ['我的回答保存在哪里？', '答题进度和报告默认存在当前浏览器。公开分享需要你主动生成链接，你也可以在个人中心导出或删除本地数据。'],
]
const steps = [
  ['按平常的自己作答', '根据你常遇到的情境选择同意程度。拿不准时，可以选择中立或跳过。', ListChecks],
  ['查看四维偏好', '正反向题分别折算为四条连续的偏好轴。报告同时显示分数、作答覆盖度和接近五五开的维度。', Target],
  ['把发现带回生活', '从沟通、学习和压力应对中选一个实际场景，观察不同做法给你带来的体验。', Compass],
] as const

function HeroArt() {
  return <div className="hero-art" aria-hidden="true">
    <div className="hero-grid" />
    <span className="art-orbit orbit-one" /><span className="art-orbit orbit-two" />
    <span className="art-spark spark-one">✧</span><span className="art-spark spark-two">✦</span><span className="art-spark spark-three">+</span>
    <span className="art-index top"><span /> THE PREFERENCE MAP</span>
    <div className="art-deck">
      <div className="art-card art-card-4"><span>04 / PACE</span><b>J<span>·</span>P</b></div>
      <div className="art-card art-card-3"><span>03 / DECISION</span><b>T<span>·</span>F</b></div>
      <div className="art-card art-card-2"><span>02 / INFORMATION</span><b>S<span>·</span>N</b></div>
      <div className="art-card art-card-1"><span>01 / ENERGY <Asterisk size={21} /></span><b>E<span>·</span>I</b><i /><small>EXTRAVERSION / INTROVERSION</small></div>
    </div>
    <span className="art-index bottom">01 — 04 <span /></span>
  </div>
}

export function HomePage() {
  return <>
    <section className="home-hero wrap">
      <div className="hero-copy">
        <div className="eyebrow hero-tag"><Sparkles size={15} /> 免费人格探索平台</div>
        <h1>探索真实的<span>自己。</span></h1>
        <p>了解你的性格偏好、思维方式、行为模式，以及你与世界相处的方式。</p>
        <div className="actions hero-actions"><Link to="/test" className="button primary big">开始免费测试 <ArrowRight size={19} /></Link><a href="#dimensions" className="button ghost big">先了解 MBTI <ArrowDown size={17} /></a></div>
        <div className="hero-facts"><span><Clock3 />最快 5 分钟</span><span><ListChecks />40 / 80 / 120 题</span><span><LockKeyhole />永久免费 · 无需注册</span></div>
      </div>
      <HeroArt />
    </section>

    <section className="wrap home-section" id="dimensions">
      <div className="section-heading"><div><span className="eyebrow">认识 MBTI</span><h2>理解自己的四个维度</h2></div><p>每个维度都是一个连续的光谱。你可以在不同情境中使用两端的方式。</p></div>
      <div className="grid four">
        {axes.map((axis, index) => {
          const info = dimensionInfo[axis]
          const Icon = icons[index]
          return <article key={axis} className={`dimension-tile tone-${info.tone}`}>
            <div className="dimension-top"><span className="tile-icon"><Icon size={21} /></span><span className="small-code">{axis[0]} / {axis[1]}</span></div>
            <h3>{info.name}</h3><p>{info.question}</p>
            <details><summary>{info.labels.join('与')}</summary><div className="dimension-detail">
              {info.labels.map((label, pole) => <div key={label}><strong>{axis[pole]} · {label}</strong><p>{info.meaning[pole]}例如，{info.example[pole]}</p></div>)}
              <p>{info.myth}</p>
            </div></details>
          </article>
        })}
      </div>
    </section>

    <section className="home-section tint-section"><div className="wrap">
      <div className="section-heading"><div><span className="eyebrow">人格百科</span><h2>认识 16 种人格偏好</h2></div><div className="actions"><Link className="button outline" to="/personalities">浏览人格百科 <ArrowRight size={17} /></Link><Link className="button outline" to="/compatibility">探索人格配对 <ArrowRight size={17} /></Link></div></div>
      {Object.entries(groups).map(([group, meta]) => <div key={group} className={`group-block tone-${meta.tone}`}>
        <div className="group-title"><span>{meta.name}</span><p>{meta.description}</p></div>
        <div className="grid four">{personalities.filter((item) => item.group === group).map((item) => <PersonalityCard entry={item} key={item.code} />)}</div>
      </div>)}
    </div></section>

    <section className="wrap home-section">
      <div className="section-heading"><div><span className="eyebrow">测试原理</span><h2>从一次探索开始</h2></div><p>给习以为常的选择一个名字，有助于理解自己的需要，也让沟通更具体。</p></div>
      <div className="grid three">{steps.map(([title, description, Icon]) => <article className="panel step" key={title}><Icon size={25} /><h3>{title}</h3><p>{description}</p></article>)}</div>
    </section>

    <section className="wrap home-section">
      <div className="section-heading"><div><span className="eyebrow">知识中心</span><h2>了解偏好背后的理论</h2></div><Link className="button outline" to="/articles">全部文章 <ArrowRight size={17} /></Link></div>
      <div className="grid three">{articles.slice(0, 3).map((article) => <Link className="panel list-card" key={article.slug} to={`/articles/${article.slug}`}><BookOpen size={22} /><span className="muted">{article.category}</span><h3>{article.title}</h3><p>{article.summary}</p></Link>)}</div>
    </section>

    <section className="wrap home-section faq">
      <div><span className="eyebrow">使用说明</span><h2>常见问题</h2></div>
      <div>{faqs.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}</div>
    </section>
    <section className="wrap final-cta"><Sparkles /><h2>想了解自己的偏好？</h2><p>从适合你的测试模式开始。</p><Link to="/test" className="button primary">开始免费测试 <ArrowRight size={18} /></Link></section>
  </>
}

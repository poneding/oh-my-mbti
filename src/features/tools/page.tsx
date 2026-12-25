import { useState } from 'react'
import { ArrowRight, BookHeart, Check, Compass, Gamepad2, Lightbulb, RotateCcw, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageIntro } from '../../components/ui'
import { axes } from '../assessment/model'
import { dimensionInfo } from '../assessment/dimensions'

const situations = [
  ['聚会结束后，你最想怎样过接下来的一小时？', '找朋友继续聊写在心里的事。', '一个人整理刚才收到的信息。'],
  ['拿到一把新工具，你更想先做什么？', '完成一个说明书上的实际操作。', '想想它还能帮助解决哪些问题。'],
  ['两人都希望同一天休息，你先看什么？', '一直以来适用的排班原则。', '两个人这一回具体遇到的困难。'],
  ['空出一个假日时，你通常偏好什么？', '提前决定去哪儿和何时出发。', '留到当天再选最想做的事。'],
  ['难题刚出现时，你会怎样处理新想法？', '和别人聊一轮，听自己怎样讲。', '留一点时间，自己写下几个想法。'],
  ['读完几段访谈后，什么更吸引你？', '带有具体动作和时间的经历。', '几个谈话之间的共同线索。'],
  ['两个方案的成本相当时，你常先考虑什么？', '哪个符合我们说好的一组条件。', '哪个更尊重实际受影响的人。'],
  ['做一件可能调整的事时，你更喜欢？', '先定一个会收尾的节点。', '先试试，再决定什么时候收尾。'],
] as const

const guess = [
  ['聚会回来，阿禾觉得开心，也想独处一小时恢复精力。最贴近哪个倾向？', ['内向 I', '感知 P', '情感 F'], 0, '能量来源是这段描述的重点。是否喜欢和人相处，需要看更多实际信息。'],
  ['老周看完几个不同客户的反馈，最想弄清背后有什么共同趋势。最贴近哪个倾向？', ['实感 S', '直觉 N', '外向 E'], 1, '关注几个具体反馈之间的模式与可能发展，是 N 的一个例子。'],
  ['小路分摊费用时，先问怎样让相同条件适用相同规则。最贴近哪个倾向？', ['判断 J', '感知 P', '思考 T'], 2, '先检查评价规则是否一致，对应 T/F 中的思考取向。任务时间表没有出现在情境中。'],
  ['晓明选好行程日期，却希望当天再决定路线。路线部分更像哪种偏好？', ['感知 P', '判断 J', '内向 I'], 0, '为当天的新信息保留选择，是 P 在这一情境的表现。一个人在不同领域可以使用不同的安排。'],
] as const

const knowledge = [
  ['四维报告里的 70% 表示什么？', ['在人群里比 70% 的人更突出', '该维度当前题库里的相对倾向', '人格诊断的准确率'], 1, '分数来自题库和作答的换算。它是相对得分，没有人群百分位或诊断概率的含义。'],
  ['INTJ 和 INTP 的字母差异在哪条轴？', ['能量来源', '决策方式', '生活方式'], 2, '两个代码共享 I、N、T，最后一位对照 J/P，即实行计划与应对变化的偏好。'],
  ['理论中，Ti 常关注什么？', ['解释是否前后一致', '当下环境的声音', '在场成员的共同需要'], 0, 'Ti 描述内倾思考，常用检查前提、反例和概念边界整理解释。'],
  ['哪项描述更符合认知功能堆栈的用途？', ['测量已证实的神经机制', '为类型叙述提供传统解释框架', '为伴侣关系打科学分数'], 1, '功能堆栈是理论解释框架，关系质量和个人能力需要实践与证据来认识。'],
] as const

type Game = 'tendency' | 'guess' | 'knowledge'
const gameInfo = {
  tendency: { label: '人格倾向', description: '比较八个日常做法，看看你在什么场景更倾向于同一端。', icon: Compass },
  guess: { label: '人格猜测', description: '读情境，挑选最符合其中行为的维度，再看解释。', icon: Gamepad2 },
  knowledge: { label: '知识测验', description: '检验你对得分、四字母和认知功能的理解。', icon: Lightbulb },
}

function Tendency() {
  const [answers, setAnswers] = useState<number[]>([])
  const current = situations[answers.length]
  return <section className="panel report-section game-panel">
    {current ? <>
      <span className="eyebrow">情境 {answers.length + 1} / {situations.length}</span><h2>{current[0]}</h2>
      <div className="form-stack">{[current[1], current[2], '两种都会，视情境而定。'].map((option, index) => <button className="button outline" key={option} onClick={() => setAnswers([...answers, index])}>{option}</button>)}</div>
      <button className="button ghost small" disabled={!answers.length} onClick={() => setAnswers(answers.slice(0, -1))}>返回上一项</button>
    </> : <>
      <h2>回看你的选择</h2><p>这是日常情境探索练习。每个维度只有两个观察点，适合用来想一想场景之间的不同。</p>
      <div className="grid two">{axes.map((axis, index) => {
        const [a, b] = [answers[index], answers[index + 4]]
        const info = dimensionInfo[axis]
        return <article className="panel step" key={axis}><h3>{info.name}</h3><p>{a === b && a !== 2 ? `这两题都选择了${info.labels[a]}方向的做法。` : '你的两次选择呈现混合或视情境而定的倾向。'}</p><p>可以记下一个实际例子，再观察在另一种场合会怎样选。</p></article>
      })}</div><div className="actions"><button className="button outline" onClick={() => setAnswers([])}><RotateCcw size={17} />重新探索</button><Link to="/test" className="button primary">开始完整测试 <ArrowRight size={16} /></Link></div>
    </>}
  </section>
}

function Quiz({ kind }: { kind: 'guess' | 'knowledge' }) {
  const bank = kind === 'guess' ? guess : knowledge
  const [answers, setAnswers] = useState<number[]>([])
  const [position, setPosition] = useState(0)
  const current = bank[position]
  const choice = answers[position]

  return <section className="panel report-section game-panel">{current ? <>
    <span className="eyebrow">第 {position + 1} 题 / {bank.length}</span><h2>{current[0]}</h2>
    <div className="form-stack">{current[1].map((option, index) => <button className={`button ${choice === index ? 'primary' : 'outline'}`} disabled={choice !== undefined} key={option} onClick={() => setAnswers([...answers, index])}>{option}</button>)}</div>
    {choice !== undefined && <><div className="notice soft" role="status">{choice === current[2] ? <Check size={20} /> : <X size={20} />}<div><strong>{choice === current[2] ? '回答正确' : `参考答案：${current[1][current[2]]}`}</strong><p>{current[3]}</p></div></div>
      <button className="button primary" onClick={() => setPosition(position + 1)}>{position === bank.length - 1 ? '查看成绩' : '下一题'} <ArrowRight size={17} /></button></>}
  </> : <><h2>答对 {answers.filter((value, index) => value === bank[index][2]).length} / {bank.length} 题</h2><p>你可以在知识中心继续阅读这些主题。</p>
    <div className="actions"><button className="button outline" onClick={() => { setAnswers([]); setPosition(0) }}><RotateCcw size={17} />再玩一次</button><Link className="button primary" to="/articles">去知识中心</Link></div></>}</section>
}

export function ToolsPage() {
  const [mode, setMode] = useState<Game | null>(null)
  return <div className="wrap page"><PageIntro label="探索工具" title="用小练习认识人格偏好">在情境、游戏和日记中练习观察，让四个字母落回实际生活。</PageIntro>
    <div className="grid four">{Object.entries(gameInfo).map(([key, item]) => <button className={`panel tool-button ${mode === key ? 'active' : ''}`} key={key} aria-pressed={mode === key} onClick={() => setMode(key as Game)}><item.icon size={24} /><strong>{item.label}</strong><span>{item.description}</span></button>)}
      <Link className="panel tool-button" to="/journal"><BookHeart size={24} /><strong>人格日记</strong><span>记录情绪、事件和反应，回看真实的行为模式。</span></Link>
    </div>
    {mode === 'tendency' && <Tendency />}
    {mode && mode !== 'tendency' && <Quiz kind={mode} key={mode} />}
  </div>
}

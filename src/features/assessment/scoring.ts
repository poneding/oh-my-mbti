import { axes, choices, resultSchema } from './model'
import type { Answer, Axis, Dimension, Mode, Question, TestResult, TestSession } from './model'
import { modes, questionBanks } from './question-bank'

export function createSession(mode: Mode): TestSession {
  return { id: crypto.randomUUID(), mode, version: 1, position: 0, answers: {}, startedAt: new Date().toISOString() }
}

const contexts = [
  { label: '学习与工作', categories: ['工作学习', '团队合作', '信息获取', '思考决策'] },
  { label: '社交与压力', categories: ['日常社交', '人际关系', '冲突处理', '压力应对'] },
  { label: '日常与变化', categories: ['生活规划', '环境适应', '兴趣注意', '个人独处'] },
]

function scoreAxis(axis: Axis, answers: TestSession['answers'], questions: Question[]): Dimension {
  const items = questions.filter((question) => question.axis === axis)
  let sum = 0
  let possible = 0
  let answered = 0
  for (const question of items) {
    const answer: Answer | undefined = answers[question.id]
    const index = choices.findIndex((choice) => choice === answer)
    if (index < 0) continue
    sum += question.optionWeights[index] * question.weight * question.direction
    possible += 2 * question.weight
    answered++
  }
  const positive = possible ? Math.round(50 + 50 * sum / possible) : 50
  const distance = Math.abs(50 - positive)
  const strength = !answered ? '未判定' : distance <= 5 ? '接近平衡' : distance <= 15 ? '轻度' : distance <= 30 ? '中度' : '较明显'
  return { axis, positive, negative: 100 - positive, leaning: positive === 50 ? '' : axis[positive > 50 ? 0 : 1], strength, answered, total: items.length }
}

function scoreDimensions(answers: TestSession['answers'], questions: Question[]) {
  return Object.fromEntries(axes.map((axis) => [axis, scoreAxis(axis, answers, questions)])) as Record<Axis, Dimension>
}

export function inspectSession(session: TestSession) {
  const dimensions = scoreDimensions(session.answers, questionBanks[session.mode])
  const total = modes[session.mode].count
  const answered = axes.reduce((count, axis) => count + dimensions[axis].answered, 0)
  const minimum = Math.ceil(total * modes[session.mode].minimum)
  const shortAxes = axes.filter((axis) => dimensions[axis].answered < Math.ceil(dimensions[axis].total * 0.5))
  return { dimensions, total, answered, minimum, shortAxes, canSubmit: answered >= minimum && shortAxes.length === 0 }
}

export function scoreSession(session: TestSession, date = new Date()): TestResult {
  const { dimensions, total, answered, canSubmit, shortAxes } = inspectSession(session)
  if (!canSubmit) throw new Error(shortAxes.length ? '每个维度至少需要回答一半题目。' : '当前作答数量还不足以生成报告。')

  // Ties use the first pole solely as a stable index for the exploration reading.
  const type = axes.map((axis) => dimensions[axis].leaning || axis[0]).join('')
  const coverage = answered / total
  const close = axes.filter((axis) => dimensions[axis].strength === '接近平衡').length
  const thinnest = Math.min(...axes.map((axis) => dimensions[axis].answered / dimensions[axis].total))
  const confidence = coverage < 0.85 || thinnest < 0.75 ? '作初步参考' : close || coverage < 0.95 ? '需结合情境' : '资料较完整'

  const scenes = new Map<string, { category: string; total: number; answered: number }>()
  for (const question of questionBanks[session.mode]) {
    const current = scenes.get(question.category) ?? { category: question.category, total: 0, answered: 0 }
    current.total++
    if (choices.some((choice) => choice === session.answers[question.id])) current.answered++
    scenes.set(question.category, current)
  }
  const byContext = session.mode === 'deep' ? contexts.map(({ label, categories }) => ({
    label,
    dimensions: scoreDimensions(session.answers, questionBanks.deep.filter((question) => categories.includes(question.category))),
  })) : undefined

  return resultSchema.parse({
    id: session.id, mode: session.mode, version: session.version, createdAt: date.toISOString(),
    type, dimensions, answered, total, confidence, completeness: Math.round(100 * answered / total), scenes: [...scenes.values()], contexts: byContext,
  })
}

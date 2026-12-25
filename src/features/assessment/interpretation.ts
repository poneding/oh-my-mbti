import { dimensionInfo } from './dimensions'
import { axes, typeCodes } from './traits'
import type { Axis, TypeCode } from './traits'
import type { SharedReport, TestResult } from './model'

type Dimensions = SharedReport['dimensions']
const axisDistance = (dimensions: Dimensions, axis: Axis) => Math.abs(dimensions[axis].positive - 50)

const practice: Record<Axis, string> = {
  EI: '下一次密集交流结束后，分别试试独处十分钟和与熟人短聊，记下哪种方式更能恢复精力。',
  SN: '学习一个新概念时，先找一个具体例子，再写下一条可能迁移到别处的规律，观察哪个步骤帮你理解得更多。',
  TF: '遇到一次共同决定时，写下一个可核对的标准，再问受影响的人最在意什么，观察决定是否因此改变。',
  JP: '安排下一次周末时，只提前锁定必须确定的一件事，其余留到当天。记录这样的安排让你自在还是分心。',
}

export function reportIdentity(dimensions: Dimensions) {
  const close = axes.filter((axis) => axisDistance(dimensions, axis) <= 5)
  const letters = axes.map((axis) => dimensions[axis].positive >= 50 ? axis[0] : axis[1])
  const pattern = axes.map((axis, index) => close.includes(axis) ? '？' : letters[index]).join('')
  const candidates = typeCodes.filter((type) =>
    axes.every((axis, index) => close.includes(axis) || type[index] === letters[index]),
  )
  const clearType: TypeCode | undefined = close.length === 0 ? candidates[0] : undefined
  const title = close.length === 4 ? '本次未显示明确偏好' : close.length >= 3 ? '本次未显示明确类型' : pattern
  const note = close.length === 4
    ? '四个维度都接近五五开。可以从日常情境入手，看看什么时候更常使用每个维度的两种方式。'
    : close.length
      ? `${close.map((axis) => `${axis[0]}/${axis[1]}`).join('、')} 两端接近。问号表示这个维度可以保留两种解释。`
      : ''
  return { close, pattern, title, clearType, candidates, note }
}

export const reportTypeLabel = (dimensions: Dimensions) => {
  const identity = reportIdentity(dimensions)
  return identity.clearType ?? (identity.close.length <= 2 ? identity.pattern : '倾向未定')
}

function poleLabel(axis: Axis, score: number) {
  const index = score >= 50 ? 0 : 1
  return `${axis[index]} ${dimensionInfo[axis].labels[index]} ${Math.max(score, 100 - score)}%`
}

export function contextContrast(report: TestResult) {
  let best: { axis: Axis; high: NonNullable<TestResult['contexts']>[number]; low: NonNullable<TestResult['contexts']>[number]; gap: number } | undefined
  for (const axis of axes) {
    const eligible = (report.contexts ?? []).filter(({ dimensions }) =>
      dimensions[axis].answered >= Math.max(3, Math.ceil(dimensions[axis].total / 2)),
    ).sort((a, b) => a.dimensions[axis].positive - b.dimensions[axis].positive)
    const low = eligible[0]
    const high = eligible.at(-1)
    if (!low || !high || low === high) continue
    const gap = high.dimensions[axis].positive - low.dimensions[axis].positive
    if (gap >= 12 && (!best || gap > best.gap)) best = { axis, high, low, gap }
  }
  return best
}

export function reportHighlights(report: TestResult) {
  const { dimensions } = report
  const ordered = [...axes].sort((a, b) => axisDistance(dimensions, b) - axisDistance(dimensions, a))
  const strongest = ordered[0]
  const weakest = ordered.at(-1)!
  const leastSeparated = ordered.filter((axis) => axisDistance(dimensions, axis) === axisDistance(dimensions, weakest))
  const mostSeparated = ordered.filter((axis) => axisDistance(dimensions, axis) === axisDistance(dimensions, strongest))
  const contrast = contextContrast(report)
  const highlight = dimensions[strongest]
  const close = reportIdentity(dimensions).close
  const comparison = contrast ? {
    title: '两个情境里的差别',
    text: `${dimensionInfo[contrast.axis].name}的 ${contrast.axis[0]} 端得分，在「${contrast.high.label}」为 ${contrast.high.dimensions[contrast.axis].positive}%（${contrast.high.dimensions[contrast.axis].answered} 题），在「${contrast.low.label}」为 ${contrast.low.dimensions[contrast.axis].positive}%（${contrast.low.dimensions[contrast.axis].answered} 题）。可以回想一次类似经历，看看有哪些条件影响了选择。`,
  } : {
    title: leastSeparated.length > 1 ? '对照两端的分数' : '最接近中点的维度',
    text: leastSeparated.length === axes.length
      ? '四条轴和中点的距离相同。可以挑一个最想理解的维度，比较两个真实的生活片段。'
      : `${leastSeparated.map((axis) => `${dimensionInfo[axis].name} ${axis[0]} ${dimensions[axis].positive}% / ${axis[1]} ${dimensions[axis].negative}%`).join('，')}。${close.length ? '试着各找一个贴近两端的生活片段。' : '可以记录哪种条件会让你试试另一端的做法。'}`,
  }
  return [{
    title: close.length === axes.length ? '四个维度都接近中点' : mostSeparated.length > 1 ? '这次并列的倾向' : '这次最明显的倾向',
    text: close.length === axes.length
      ? `四个维度都落在 45%–55% 区间（共回答 ${report.answered} 题）。选择一个熟悉的情境具体观察，可能比选定一个类型更容易帮你回顾。`
      : mostSeparated.length > 1
        ? `${mostSeparated.map((axis) => `${poleLabel(axis, dimensions[axis].positive)}（${dimensions[axis].answered}/${dimensions[axis].total} 题）`).join('、')}。可以挑其中一个维度和真实经历对照。`
        : `${dimensionInfo[strongest].name}的分差最大（${poleLabel(strongest, highlight.positive)}，作答 ${highlight.answered}/${highlight.total} 题）。例如，${dimensionInfo[strongest].example[highlight.positive >= 50 ? 0 : 1]}`,
  }, comparison, {
    title: '接下来可以试一次',
    text: practice[contrast?.axis ?? leastSeparated[0]],
  }]
}

export const axisPractices = axes.map((axis) => ({ axis, title: dimensionInfo[axis].name, text: practice[axis] }))

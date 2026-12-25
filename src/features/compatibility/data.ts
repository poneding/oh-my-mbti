import { axes, typeCodes } from '../assessment/traits'
import type { Axis, TypeCode } from '../assessment/traits'

export const relationshipModes = {
  friends: { name: '朋友', heading: '朋友相处', question: '怎么联系、相约和互相支持？', chapter: '人际关系' },
  partners: { name: '亲密关系', heading: '亲密关系', question: '怎么沟通需要、一起决定和修复分歧？', chapter: '亲密关系' },
  coworkers: { name: '同事', heading: '同事合作', question: '怎么交流反馈、划定责任和推进工作？', chapter: '职业发展' },
  team: { name: '团队协作', heading: '团队协作', question: '怎么组织讨论、分工和处理变化？', chapter: '行为习惯' },
} as const
export type RelationshipMode = keyof typeof relationshipModes

type Situation = { moment: string; sides: [string, string]; agreement: string; shared: [string, string] }
type Situations = Record<RelationshipMode, Record<Axis, Situation>>

const situations: Situations = {
  friends: {
    EI: { moment: '聚会散场以后', sides: ['可能想续摊，或趁有话题时接着聊。', '可能已经很尽兴，希望回家慢慢消化。'], agreement: '约见时把主活动和可选续摊分开。结束时问一句「想继续聊一会儿，还是下次再约？」', shared: ['都想继续聊时，把时间也留给想休息的朋友。', '都等对方先联系时，可以约一个彼此舒服的见面频率。'] },
    SN: { moment: '分享周末的事', sides: ['可能想讲具体发生了什么。', '可能更想聊这件事让自己想到了什么。'], agreement: '各问对方一个不同角度的问题，例如「当时发生了什么？」和「那让你想到了什么？」', shared: ['一起做活动时，也可以问问它对彼此有什么意义。', '把聊得最起劲的一个点子变成能约到日期的小行动。'] },
    TF: { moment: '朋友来吐槽', sides: ['可能先寻找起因，想帮忙修正问题。', '可能先留意对方是不是感到委屈。'], agreement: '开口先问「你希望我听听，还是一起想办法？」对方想听建议时，再给一个具体选择。', shared: ['给建议前多问一句对方现在有没有心力处理。', '互相理解之后，可以问有没有一件现在就能帮忙的小事。'] },
    JP: { moment: '安排一次见面', sides: ['可能希望早点确定去哪儿和几点见。', '可能更乐于见面时看天气和心情再决定。'], agreement: '先锁定日期和集合点，其余活动一起临场选。改动关键安排时提前告知。', shared: ['安排完行程后留一段空闲时间。', '约的内容可以临时选，至少先约好最晚确认的时间。'] },
  },
  partners: {
    EI: { moment: '发生分歧后的第一小时', sides: ['可能希望尽快说清楚，减轻悬着的感觉。', '可能需要安静下来，想清楚想表达什么。'], agreement: '把暂停和重新沟通的时间一起说清楚，例如「我想静十五分钟，八点半回来继续聊」。', shared: ['都想马上谈时，轮流讲完一段，再确认自己听到了什么。', '给彼此空间之余，可以约定由谁在什么时候重新开启话题。'] },
    SN: { moment: '商量一件共同生活的大事', sides: ['可能先问现在的预算、时间和手边条件。', '可能先想几年后希望过什么样的生活。'], agreement: '先轮流说想要的生活图景，再列出今天能确认的条件，最后找一个低成本的下一步。', shared: ['核对预算或日程后，也谈谈这项决定的长期意义。', '共同愿景成形后，约定具体检查哪三项现实条件。'] },
    TF: { moment: '重新分配家务', sides: ['可能先算耗时和共同适用的规则。', '可能先谈两人近期的压力和被照顾感。'], agreement: '一起列出耗时与隐形负担，各说一条最在意的标准。试行一周后再调整。', shared: ['约好规则时问彼此怎样才有被体谅的感觉。', '说出感受之后写下实际分工，避免各自猜测。'] },
    JP: { moment: '筹备两人的周末', sides: ['可能希望提前定下重要安排。', '可能想给当天状态和变化留下空间。'], agreement: '提前定好一项共同承诺，另留半天可自由安排。需要改动时直接给出备选。', shared: ['排完计划后，各预留一段可以独处或休息的时间。', '让活动有弹性，同时明确什么时候必须给对方答复。'] },
  },
  coworkers: {
    EI: { moment: '第一次收到复杂的工作反馈', sides: ['可能倾向约个短会现场确认。', '可能需要先看书面例子，再整理问题。'], agreement: '先发反馈要点和案例，约一个短时间答疑，结束后更新共识和待确认项。', shared: ['讨论结束时写下最终约定，方便之后核对。', '如果文字交流卡住，约十分钟直接解决一个明确的问题。'] },
    SN: { moment: '把一项任务交给对方', sides: ['可能需要看到真实样例、现状和检查方法。', '可能想先知道目标、背景和可调整空间。'], agreement: '交接同时给一个合格样例和一句任务目标，再解释哪些做法可由接手人调整。', shared: ['把交接变简单的同时，注明这项工作服务的目标。', '设想说清楚之后，确认一个验收样例和可用资源。'] },
    TF: { moment: '同事提出了不同方案', sides: ['可能先比较指标、证据和取舍。', '可能先问实际使用者会受到什么影响。'], agreement: '共同写下至少一条可复核的指标和一条当事人反馈，再用它们评估两个方案。', shared: ['评价方法已经一致时，多收集一线使用体验。', '听完受影响方的意见后，用同一标准核对备选方案。'] },
    JP: { moment: '截止前出现有吸引力的新需求', sides: ['可能先核对会损失哪些已承诺的交付。', '可能希望留一点时间验证需求的价值。'], agreement: '把交付底线和试验范围写清。无法在约定节点前拿到证据，就把新需求放到下一版。', shared: ['固定交付日期后补一个可以合理调整优先级的窗口。', '允许探索的同时，约定谁在什么时候拍板。'] },
  },
  team: {
    EI: { moment: '团队第一次收集创意', sides: ['可能在讨论中不断补充和改写想法。', '可能更擅长在独立准备后交出完整观点。'], agreement: '先让所有人写三分钟，再轮流各讲一个点子。讨论完邀请成员补充遗漏的建议。', shared: ['分轮次发言并指定记录者，让提案能被复查。', '先让成员异步写，再安排一次短会确认冲突点。'] },
    SN: { moment: '旧方案连续两次失效', sides: ['可能先还原实际过程，寻找哪个环节偏离。', '可能会追问是否有更大的共同问题。'], agreement: '一人整理两个可核对的例子，另一人提出一个可以由例子推翻的解释，下次复盘时对照。', shared: ['确认具体问题后，试着把重复出现的细节连在一起。', '挑一个最容易观察到结果的假设来做小试验。'] },
    TF: { moment: '人手紧张时重新分工', sides: ['可能先按能力、时间和关键任务排优先级。', '可能先确认成员能承受什么、谁需要支援。'], agreement: '先列不能耽搁的工作，再请每个成员确认可承担的量，并给重任务配一位支援者。', shared: ['在排班表里给临时负担留一个反馈渠道。', '把照顾成员的共识落实为具体职责和回访日期。'] },
    JP: { moment: '第一次项目评审', sides: ['可能希望先定负责人、交付节点与验收标准。', '可能更想保留测试新做法的机会。'], agreement: '把项目分成固定承诺和可逆试验。每种试验设结束日期、负责人及停止条件。', shared: ['预留一个复查节点，处理立项时无法知道的条件。', '尽早指定负责人，明确探索到哪一天会收束。'] },
  },
}

export function pairUrl(a: TypeCode, b?: TypeCode, mode?: RelationshipMode) {
  const params = new URLSearchParams({ a })
  if (b) params.set('b', b)
  if (mode) params.set('rel', mode)
  return `/compatibility?${params}`
}

export function getPairing(a: TypeCode, b: TypeCode, mode: RelationshipMode) {
  return axes.map((axis, index) => {
    const moment = situations[mode][axis]
    const same = a[index] === b[index]
    const left = a[index] === axis[0] ? 0 : 1
    const right = b[index] === axis[0] ? 0 : 1
    return {
      axis, same, moment: moment.moment,
      sides: [moment.sides[left], moment.sides[right]] as const,
      agreement: same ? moment.shared[left] : moment.agreement,
      sharedLetter: same ? a[index] : undefined,
    }
  })
}

export const allPairings = typeCodes.flatMap((left, index) =>
  typeCodes.slice(index).map((right) => [left, right] as const),
)

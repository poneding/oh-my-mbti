import type { Axis } from './traits'

export const dimensionInfo = {
  EI: {
    name: '能量来源', labels: ['外向', '内向'],
    question: '什么样的互动让你恢复精力？',
    meaning: ['通过互动梳理想法，从交流中获得动力。', '通过独处梳理想法，需要留出低刺激的空间。'],
    example: ['忙完一周，约朋友聊聊最近的事。', '活动散场后散一会儿步，让思绪慢慢安静。'],
    myth: '内向和社交焦虑是不同的概念。外向的人也会希望独处。', icon: 'energy', tone: 'violet',
  },
  SN: {
    name: '信息获取', labels: ['实感', '直觉'],
    question: '你首先留意事实，还是背后的可能性？',
    meaning: ['优先留意可观察到的细节，并参照已有经验。', '优先留意信息之间的模式，并推想可能的发展。'],
    example: ['试用新工具时，先把最常用的操作练熟。', '刚试用新工具，就想它能否替代某个旧流程。'],
    myth: '实感者可以很有创意。直觉指这里对模式和可能性的偏好。', icon: 'input', tone: 'blue',
  },
  TF: {
    name: '决策方式', labels: ['思考', '情感'],
    question: '需要取舍时，你会先考虑什么？',
    meaning: ['优先检查规则、证据和推理是否一致。', '优先考虑价值观及决定对当事人的影响。'],
    example: ['分配排班时，先约定一套适用于每个人的规则。', '分配排班时，先了解各人最近的实际处境。'],
    myth: '两端都会使用理性，也都会感受情绪。这个维度讲的是判断起点。', icon: 'choice', tone: 'rose',
  },
  JP: {
    name: '生活方式', labels: ['判断', '感知'],
    question: '你更喜欢提前确定，还是保持弹性？',
    meaning: ['较早明确安排，通过节点和收尾建立掌控感。', '倾向于延后决定，为新信息和变化保留余地。'],
    example: ['旅行前先订好路线的几个关键节点。', '旅行只订住宿，每天看天气和心情选路线。'],
    myth: '计划偏好与执行能力是不同的。喜欢变通的人也能遵守期限。', icon: 'pace', tone: 'amber',
  },
} satisfies Record<Axis, {
  name: string; labels: [string, string]; question: string; meaning: [string, string];
  example: [string, string]; myth: string; icon: string; tone: string;
}>

import type { TypeCode } from '../assessment/model'

export const cognitiveFunctions = [
  { code: 'Se', name: '外倾感觉', focus: '当下的现场信息', definition: '借助感官和即时反馈，留意正在发生的变化。', process: '先观察位置、速度、声音等现场细节，再根据尝试结果调整。', decision: '为决定提供当前可观察的证据，也让反馈来得更快。', behavior: '路况突然改变时，先核实眼前的标志和可通行路口。', strength: '能快速识别即时机会和物理环境的约束。', limit: '容易被眼前最突出的刺激吸引，需要补看延迟出现的结果。', example: '做陶艺时，通过手感和泥坯变化调整用力，记下有效的操作。' },
  { code: 'Si', name: '内倾感觉', focus: '经验中的熟悉模式', definition: '以个人经验为参照，留意当前情境与过去的相同和不同。', process: '把当前细节与过去的记录、感受和做法对照。', decision: '为选择提供可复用的经验和经过实践的检查点。', behavior: '根据以往几次交接遇到的问题补订一份清单。', strength: '有助于保留有效细节、维持可靠和稳定的做法。', limit: '当新情境的条件已经变化，原来的经验可能不再适用。', example: '同样做面包，这次室温更低。你记录发酵变化，再修改定时安排。' },
  { code: 'Ne', name: '外倾直觉', focus: '不同线索之间的新连接', definition: '从当前事物联想到多种可探索的可能性。', process: '把不同领域的材料重新组合，试着替换问题的一个前提。', decision: '在定案前增加备选解释和可验证的办法。', behavior: '看到空置书架，想到可以做物品交换、展陈或借阅点。', strength: '容易发散选项、跨领域借鉴并打破固有思路。', limit: '选项不断增加时，可能难以保持同一计划或推进交付。', example: '用三种方式改造课程开场，各做一段两分钟的小样，再选择一种。' },
  { code: 'Ni', name: '内倾直觉', focus: '线索背后的整体走向', definition: '把零散事件收束成一个解释或可能的发展方向。', process: '留意重复出现的线索，形成可用来组织其他信息的整体模型。', decision: '帮助考虑一个选择对长期走向的影响。', behavior: '注意到多个小失误来自同一种交接方式。', strength: '适合处理复杂线索，指出值得持续观察的关键变量。', limit: '整体解释过于连贯时容易忽略与之冲突的细节。', example: '观察客户许多不同抱怨，提出共同原因是假期后响应太慢，再核对数据。' },
  { code: 'Te', name: '外倾思考', focus: '标准、资源与有效执行', definition: '用可检验的条件组织外部事务，比较怎样达成约定目标。', process: '把方案拆成指标、分工、进度和结果反馈。', decision: '优先考虑能否实现目标、代价是否清楚、责任是否可跟踪。', behavior: '约定一条所有备选方案都能用的评估规则。', strength: '能让协作清晰，把抽象目标转换为可执行工作。', limit: '不易量化的质量和情境因素需要额外留出讨论时间。', example: '把配送调整做成一周试验，用准时率和客户投诉同时衡量。' },
  { code: 'Ti', name: '内倾思考', focus: '解释和规则的一致性', definition: '通过区分概念、检查前提和测试反例整理理解。', process: '提出一条解释，换几个输入条件，看能否自洽地解释结果。', decision: '倾向先找逻辑上可说明的理由，然后比较方案是否真的解决了问题。', behavior: '用一组边界样本检验日常概括是否太宽。', strength: '有助于发现矛盾和无效前提，建立可迁移的理解。', limit: '追求完整解释可能延后现实中足够可用的决策。', example: '用带空格、缺字段和重复数据的三行样本检查导入规则。' },
  { code: 'Fe', name: '外倾情感', focus: '关系中的共同需要', definition: '将人与群体的感受、表达和相互期待纳入判断。', process: '留意谁得以发言、谁承受后果，主动询问哪里需要调整。', decision: '衡量选择能否被有关的人理解和共同承担。', behavior: '在气氛紧张时邀请每个人先说希望照顾的需求。', strength: '有助于促进对话、理解群体视角和建立合作。', limit: '为了缓和气氛可能过早追求一致，需要为不同意见留空间。', example: '改动排班前先问一轮特殊情况，再解释哪些安排可以变动。' },
  { code: 'Fi', name: '内倾情感', focus: '内在价值和真实体验', definition: '对照个人重视的原则，辨认自己和他人体验里的差异。', process: '回想具体感受和受到影响的人，确认选择符合怎样的承诺。', decision: '给内在认同、个人边界和尊重独特处境较高的权重。', behavior: '接受一项请求前，分清自己愿意帮忙的部分和不可承受的部分。', strength: '有助于保护个体差异、保持价值一致并理解真实感受。', limit: '如果很少说明内心依据，别人可能难以理解明确的取舍。', example: '拒绝推广自己无法认同的宣传，再提议改用可核实的说明。' },
] as const
export type FunctionCode = typeof cognitiveFunctions[number]['code']

export const functionRoles = [
  ['主导功能', '在经典类型描述中，经常用于组织体验的偏好。'],
  ['辅助功能', '与主导功能配合，补充判断或信息获取的另一面。'],
  ['第三功能', '传统模型中的第三位置，不同学派对外倾或内倾方向的解释有差异。'],
  ['劣势功能', '模型中相对不熟悉的偏好位置，标签与实际能力测量无关。'],
] as const

export const stacks = {
  INTJ: ['Ni', 'Te', 'Fi', 'Se'], INTP: ['Ti', 'Ne', 'Si', 'Fe'], ENTJ: ['Te', 'Ni', 'Se', 'Fi'], ENTP: ['Ne', 'Ti', 'Fe', 'Si'],
  INFJ: ['Ni', 'Fe', 'Ti', 'Se'], INFP: ['Fi', 'Ne', 'Si', 'Te'], ENFJ: ['Fe', 'Ni', 'Se', 'Ti'], ENFP: ['Ne', 'Fi', 'Te', 'Si'],
  ISTJ: ['Si', 'Te', 'Fi', 'Ne'], ISFJ: ['Si', 'Fe', 'Ti', 'Ne'], ESTJ: ['Te', 'Si', 'Ne', 'Fi'], ESFJ: ['Fe', 'Si', 'Ne', 'Ti'],
  ISTP: ['Ti', 'Se', 'Ni', 'Fe'], ISFP: ['Fi', 'Se', 'Ni', 'Te'], ESTP: ['Se', 'Ti', 'Fe', 'Ni'], ESFP: ['Se', 'Fi', 'Te', 'Ni'],
} satisfies Record<TypeCode, [FunctionCode, FunctionCode, FunctionCode, FunctionCode]>

import type { TypeCode } from '../assessment/traits'
import type { RelationshipMode } from './data'

interface PairCase {
  types: [TypeCode, TypeCode]
  mode: RelationshipMode
  title: string
  situation: string
  perspectives: [string, string]
  misunderstanding: string
  line: string
}

export const pairCases: PairCase[] = [
  {
    types: ['ENTP', 'INFP'], mode: 'friends', title: '朋友吐槽时，先听还是先辩？',
    situation: 'INFP 说团队里一个创意被否决了，ENTP 很快提出三种解释，并试着替拒绝的一方说话。',
    perspectives: ['在讨论不同解释，想帮朋友摆脱第一种最挫败的理解。', '冒着被评价的风险说出失望，此时更想确认自己的经历被听见。'],
    misunderstanding: 'ENTP 可能把沉默读成对分析的反对，INFP 则可能把反问读成站在别人那边。',
    line: '我听出来你挺失望的。你想让我先听一会儿，还是一起拆解事情的经过？',
  },
  {
    types: ['ISFJ', 'ESFP'], mode: 'friends', title: '临时加人之前先问一句',
    situation: 'ISFJ 给两个人预订了餐馆。路上 ESFP 遇到共同好友，想把对方也叫来。',
    perspectives: ['提前留意座位、预算和朋友的忌口，临时变化可能让这些照顾落空。', '发现可以把熟悉的人聚在一起，直觉上觉得机会难得。'],
    misunderstanding: '拒绝加人可能被理解为对来客有意见，热情邀请则可能让已经准备好的人觉得被忽略。',
    line: '我很愿意下次三个人一起约。今天先按预订走，可以饭后问他要不要喝杯茶。',
  },
  {
    types: ['INTJ', 'ENFP'], mode: 'friends', title: '主动联络用一个可兑现的小约定',
    situation: 'ENFP 连续发了几个周末活动链接。INTJ 挑了一个真正想去的活动，却迟迟没回其他消息。',
    perspectives: ['考虑时间和精力后再答应，希望答应的事都能做成。', '分享活动就是在想到朋友，也想收到一点当下的回应。'],
    misunderstanding: '一个人以为保留沉默能免去无谓承诺，另一个人可能以为对方不希望被邀请。',
    line: '我看到啦，前两个这周不行。最后那个我很感兴趣，周日三点要不要一起去？',
  },
  {
    types: ['ISTP', 'ISTP'], mode: 'friends', title: '能亲手帮忙，也能直接开口',
    situation: '两人一向靠骑车或做手工聚在一起。其中一人最近减少了活动，另一人只在群里留了句「需要工具找我」。',
    perspectives: ['想留空间，不希望追问让对方觉得被逼着交代。', '还没想好怎么说明困境，可能希望有人给一个具体、低压力的邀请。'],
    misunderstanding: '双方都在等一个清楚的求助信号，关心可能一直没能传到对方那里。',
    line: '明天下午我会去修车，你想过来一起坐会儿吗？不想聊近况也没关系。',
  },
  {
    types: ['INFJ', 'ENFP'], mode: 'partners', title: '靠近和独处都可以提前讲好',
    situation: '两人刚度过一个安排很满的周末。ENFP 想顺势约下一场活动，INFJ 计划周一晚上独处。',
    perspectives: ['周末很充实，也想留一晚整理体验、恢复精力。', '想延续刚刚建立的亲密感，并分享一个正有兴致的新安排。'],
    misunderstanding: '一个人的休息可能被听成关系在降温，另一个人的邀请也可能被听成额外要求。',
    line: '今天我想自己待一晚。明晚我们一起吃饭，晚饭时再商量下周去哪儿，好吗？',
  },
  {
    types: ['ESTJ', 'INFP'], mode: 'partners', title: '家务清单加上看不见的负担',
    situation: '两人在重分家务。ESTJ 把每件事的耗时列成表，INFP 关注一直在提醒、囤耗材和照顾访客的那部分。',
    perspectives: ['想让职责平衡有可复核的依据，并且知道谁会完成什么。', '希望日程管理以外的心力也被看见，特别是经常被默认承担的工作。'],
    misunderstanding: '表格可能被听成只承认易计算的部分，谈感受也可能被听成不愿明确职责。',
    line: '先把提醒和采购也写成任务，再试一周。周日我们各说一件比预想更累的事。',
  },
  {
    types: ['ISTJ', 'ESFP'], mode: 'partners', title: '出游先锁定两件事',
    situation: '一方已经存好三天的路线，另一方想根据天气临时决定第二天的活动。',
    perspectives: ['提前确认交通和住宿，让两个人减少手忙脚乱的时间。', '想保留对现场的好奇心，并根据当日的状况调整。'],
    misunderstanding: '坚持预订可能听起来像控制时间，改变路线则可能让另一方觉得付出的准备被丢在一边。',
    line: '住宿和回程车先定。第二天下午不订票，到时一起选天气最合适的活动。',
  },
  {
    types: ['ENFJ', 'ISTP'], mode: 'partners', title: '先说彼此想怎样被关心',
    situation: '一方谈到工作挫折，另一方默默修好了对方一直坏着的台灯，吃饭时没有再追问。',
    perspectives: ['想通过对话确认双方理解了同一件事，也希望情绪可以公开说出来。', '用能看见的行动减轻负担，把继续谈不谈留给对方选择。'],
    misunderstanding: '实际帮忙可能没有被识别为关心，邀请对话也可能被理解为必须立即讲清楚。',
    line: '谢谢你帮我修灯。还有一件我想让你知道的事，饭后能听我讲十分钟吗？',
  },
  {
    types: ['INTJ', 'INTP'], mode: 'coworkers', title: '研究到什么时候就能决定？',
    situation: '两人要选一个数据方案。INTJ 希望用已经满足条件的选项，INTP 想先查一个足以推翻前提的反例。',
    perspectives: ['担心一直研究会挤掉实施时间，希望把决定和后续计划锁定。', '担心一个隐藏的边界条件会导致重做，想先查证关键假设。'],
    misunderstanding: '一个人可能把继续追问听成推迟，另一个人也可能把按时决定听成忽略风险。',
    line: '周三前只查这个反例。它成立就切换方案，它未出现就按原计划推进，并记下剩余未知。',
  },
  {
    types: ['ENTJ', 'ISFJ'], mode: 'coworkers', title: '交接速度和服务连续性一起查',
    situation: 'ENTJ 觉得流程可以马上合并。ISFJ 提醒，新人遇到例外时一直依赖那个看似多余的检查。',
    perspectives: ['想减少重复步骤和负责人之间的等待，把时间还给真正影响结果的事。', '记得检查曾经帮谁解决过具体问题，希望保留应对特殊情况的支持。'],
    misunderstanding: '提出删减可能听起来像否定过去的工作，提出保留可能听起来像抗拒任何调整。',
    line: '先留一张例外清单，只在两类常见任务试行合并。下一次交接时核对漏掉的事项和处理时间。',
  },
  {
    types: ['INFJ', 'ESTP'], mode: 'coworkers', title: '用一个现场试验检查长期担忧',
    situation: 'ESTP 从当天的客户反馈里发现一个机会，INFJ 担心临时改动会让新客户长期误解服务范围。',
    perspectives: ['在看多次沟通可能形成的长期期待，希望尽早预防反复解释。', '已经看到一个真实机会，想在条件仍适合时验证它。'],
    misunderstanding: '提长期影响可能被理解为拖延，立即动手也可能被理解为忽略之后由谁收尾。',
    line: '先只对一位客户试，说明这是临时安排。星期五一起回顾客户理解了什么，再决定要不要扩大。',
  },
  {
    types: ['ISFP', 'ESFJ'], mode: 'coworkers', title: '给反馈时先说作品要服务谁',
    situation: 'ISFP 提交了新的活动海报。ESFJ 担心一些参与者看不懂信息，建议大幅调整版式。',
    perspectives: ['在细节中表达活动的真实氛围，希望知道哪些地方确实造成阅读问题。', '先代入参与者的处境，希望关键信息能被容易找到和理解。'],
    misunderstanding: '笼统说「大家会看不懂」可能听起来像否定个人风格，保护版式也可能被听成不愿接纳用户反馈。',
    line: '请两位没看过海报的人找集合时间。我们只先改他们都找不到的信息，再看风格怎样保留。',
  },
  {
    types: ['INTP', 'ENTP'], mode: 'team', title: '把脑暴收束成两次验证',
    situation: '项目会议原定收敛方案。ENTP 在最后十分钟提出一个新方向，INTP 开始逐条检验它的定义。',
    perspectives: ['注意到建议之间的逻辑缝隙，想确认什么情况下它才能成功。', '发现一个之前都没考虑过的做法，希望大家至少看到这项选择。'],
    misunderstanding: '提出新路线容易让人误以为要推翻先前的决定，追问细节也可能被听成在阻止脑暴。',
    line: '各留一个最值得测的假设，写出两天内拿得到的结果。今天先确定负责人和收结果的时间。',
  },
  {
    types: ['ESTP', 'ISTJ'], mode: 'team', title: '现场调整有一条明确边界',
    situation: '活动入口临时改了位置。ESTP 已找到一条备选路线，ISTJ 要确认指引、到场清单和后续交班。',
    perspectives: ['看到现场可用资源，希望尽快试能解决拥堵的路线。', '知道换方案会影响多个岗位，希望参与者能接到一致的信息。'],
    misunderstanding: '快速试行可能被听成未经确认就改流程，核对也可能被误以为对紧急状况反应慢。',
    line: '你先确认新路线能走通，我同步改指引。入口还未核实时，请大家继续在旧集合点等待。',
  },
  {
    types: ['ENFP', 'ESTJ'], mode: 'team', title: '把新点子放进可退出的试验区',
    situation: '交付只剩一周，ENFP 想加入更能吸引参与者的新环节，ESTJ 已安排好各人负责的内容。',
    perspectives: ['从参与者反馈想到可提高体验的改动，想抓住还有调整时间的窗口。', '负责确保承诺能兑现，希望其他环节可以按交付和协作条件推进。'],
    misunderstanding: '一个人可能把追问资源听成否定创意，另一个人可能把新增想法听成已经承诺的工作。',
    line: '保留原交付，由我用两小时做个不占队友时间的小样。周四前拿不到反馈就放到下一版。',
  },
  {
    types: ['ENFJ', 'INTP'], mode: 'team', title: '让异议在决定之前被听见',
    situation: '团队多数人赞成现行方案。ENFJ 想归纳共识，INTP 还在考虑一个投票时没有说出的疑问。',
    perspectives: ['希望把不同人的声音转成可执行的共同决定，并给参与者一个明确答复。', '希望先区分对目标的赞成和对手段的认可，需要一点准备时间才能表达。'],
    misunderstanding: '默认沉默等于赞成会错过具体异议，决定后才提反例也容易被理解成推翻共识。',
    line: '决定前先各写一条方案可能失效的条件。每个人都能补充一句，再确定怎么做。',
  },
]

export function findPairCase(a: TypeCode, b: TypeCode, mode: RelationshipMode) {
  return pairCases.find((entry) => {
    const [first, second] = entry.types
    return entry.mode === mode && ((first === a && second === b) || (first === b && second === a))
  })
}

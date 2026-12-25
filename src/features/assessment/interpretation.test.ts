import { describe, expect, it } from 'vitest'
import { reportHighlights, reportIdentity, reportTypeLabel } from './interpretation'
import { questionBanks } from './question-bank'
import { createSession, scoreSession } from './scoring'

describe('report interpretation', () => {
  it('keeps neutral and near-neutral results separate from the stored type index', () => {
    const session = createSession('quick')
    for (const q of questionBanks.quick) session.answers[q.id] = 0
    const result = scoreSession(session)
    expect(result.type).toBe('ESTJ')
    expect(reportIdentity(result.dimensions)).toMatchObject({
      clearType: undefined, title: '本次未显示明确偏好',
    })
    expect(reportTypeLabel(result.dimensions)).toBe('倾向未定')
    for (const axis of ['EI', 'TF', 'JP'] as const) result.dimensions[axis].positive = 20
    result.dimensions.SN.positive = 55
    expect(reportIdentity(result.dimensions)).toMatchObject({
      clearType: undefined, candidates: ['INFP', 'ISFP'], pattern: 'I？FP',
    })
    result.dimensions.SN.positive = 56
    expect(reportIdentity(result.dimensions).clearType).toBe('ISFP')
  })

  it('uses measured context differences only when both groups have enough answers', () => {
    const session = createSession('deep')
    for (const q of questionBanks.deep) session.answers[q.id] = 0
    const report = scoreSession(session)
    expect(reportHighlights(report)[1].title).toBe('对照两端的分数')
    const [work, social] = report.contexts!
    work.dimensions.EI.positive = 70
    social.dimensions.EI.positive = 30
    expect(reportHighlights(report)[1]).toMatchObject({ title: '两个情境里的差别', text: expect.stringContaining('70%') })
    work.dimensions.EI.answered = 1
    social.dimensions.EI.answered = 1
    expect(reportHighlights(report)[1].title).toBe('对照两端的分数')
  })
})

import { describe, expect, it } from 'vitest'
import { axes } from './model'
import type { Answer, Mode, TestSession } from './model'
import { modes, questionBanks } from './question-bank'
import { createSession, inspectSession, scoreSession } from './scoring'
import { readSnapshot, snapshotLink } from './sharing'

const allModes = ['quick', 'standard', 'deep'] as const

function filled(mode: Mode, preference: (id: string) => Answer = () => 0): TestSession {
  const session = createSession(mode)
  for (const item of questionBanks[mode]) session.answers[item.id] = preference(item.id)
  return session
}

describe('original question banks', () => {
  it('uses unique prompts and IDs across all three modes and balances both poles', () => {
    const all = Object.values(questionBanks).flat()
    expect(all.length).toBe(240)
    expect(new Set(all.map((item) => item.prompt)).size).toBe(240)
    expect(new Set(all.map((item) => item.id)).size).toBe(240)
    for (const mode of allModes) {
      const bank = questionBanks[mode]
      expect(bank.length).toBe(modes[mode].count)
      expect(new Set(bank.map((item) => item.category)).size).toBeGreaterThanOrEqual(10)
      for (const axis of axes) {
        const items = bank.filter((item) => item.axis === axis)
        expect(items.length).toBe(bank.length / 4)
        const weight = (direction: number) => items.filter((item) => item.direction === direction).reduce((sum, item) => sum + item.weight, 0)
        expect(weight(1)).toBe(weight(-1))
      }
    }
  })
})

describe('assessment scoring', () => {
  it.each(allModes)('normalizes the full range of all dimensions in the %s mode', (mode) => {
    const items = questionBanks[mode]
    const maximum = scoreSession(filled(mode, (id) => items.find((item) => item.id === id)?.direction === 1 ? 2 : -2))
    const minimum = scoreSession(filled(mode, (id) => items.find((item) => item.id === id)?.direction === 1 ? -2 : 2))
    expect(maximum.type).toBe('ESTJ')
    expect(minimum.type).toBe('INFP')
    for (const axis of axes) {
      expect(maximum.dimensions[axis]).toMatchObject({ positive: 100, negative: 0, leaning: axis[0], strength: '较明显' })
      expect(minimum.dimensions[axis]).toMatchObject({ positive: 0, negative: 100, leaning: axis[1], strength: '较明显' })
    }
    expect(maximum.completeness).toBe(100)
    expect(maximum.confidence).toBe('资料较完整')
  })

  it('applies reverse coding, question weights, and stable ties without claiming a preference', () => {
    const session = filled('quick')
    session.answers['quick-EI-1'] = 2
    session.answers['quick-EI-2'] = 2
    expect(scoreSession(session).dimensions.EI).toMatchObject({ positive: 50, negative: 50, leaning: '', strength: '接近平衡' })
    session.answers['quick-EI-2'] = 0
    session.answers['quick-EI-4'] = 2
    const report = scoreSession(session)
    expect(report.dimensions.EI).toMatchObject({ positive: 51, negative: 49, strength: '接近平衡' })
    expect(report.confidence).toBe('需结合情境')
    expect(report.type).toBe('ESTJ')
  })

  it('distinguishes neutral, skipped and unrelated answers and flags reduced coverage', () => {
    const session = filled('quick')
    for (const axis of axes) {
      for (let i = 8; i <= 10; i++) delete session.answers[`quick-${axis}-${i}`]
    }
    session.answers['standard-EI-1'] = 2
    const result = scoreSession(session)
    expect(result).toMatchObject({ completeness: 70, answered: 28, confidence: '作初步参考' })
    expect(result.dimensions.EI).toMatchObject({ answered: 7, positive: 50 })
    expect(result.scenes.reduce((sum, scene) => sum + scene.answered, 0)).toBe(28)
    delete session.answers['quick-EI-1']
    expect(() => scoreSession(session)).toThrow('作答数量')
  })

  it('requires coverage on each individual axis, even when total coverage passes', () => {
    const session = filled('quick')
    for (let i = 1; i <= 10; i++) delete session.answers[`quick-SN-${i}`]
    expect(inspectSession(session)).toMatchObject({ answered: 30, shortAxes: ['SN'], canSubmit: false })
    expect(() => scoreSession(session)).toThrow('每个维度')
  })

  it('derives deep context views from disjoint sets of real answers', () => {
    const result = scoreSession(filled('deep', () => 1))
    expect(result.contexts?.map((context) => context.label)).toEqual(['学习与工作', '社交与压力', '日常与变化'])
    for (const axis of axes) {
      expect(result.contexts?.reduce((count, context) => count + context.dimensions[axis].answered, 0)).toBe(30)
    }
    expect(scoreSession(filled('standard')).contexts).toBeUndefined()
  })

  it('shares an independent snapshot without private report identifiers', () => {
    const result = scoreSession(filled('standard'))
    const first = new URL(snapshotLink(result, 'https://example.test'))
    const second = new URL(snapshotLink(result, 'https://example.test'))
    expect(first.pathname).not.toBe(second.pathname)
    expect(first.href).not.toContain(result.id)
    expect(readSnapshot(first.pathname.split('/')[2], first.hash)).toMatchObject({ type: result.type, completeness: 100 })
    expect(readSnapshot('bad', first.hash)).toBeNull()
    expect(readSnapshot(first.pathname.split('/')[2], '#broken')).toBeNull()
  })
})

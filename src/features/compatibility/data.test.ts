import { describe, expect, it } from 'vitest'
import { typeCodes } from '../assessment/traits'
import { characterNames, portraitPath, portraitSource } from '../personality/portraits'
import { allPairings, getPairing, relationshipModes } from './data'
import { findPairCase, pairCases } from './cases'
import type { RelationshipMode } from './data'

describe('relationship pairings', () => {
  it('provides four distinct editorial cases for each relationship and resolves both type orders', () => {
    for (const mode of Object.keys(relationshipModes)) {
      expect(pairCases.filter((item) => item.mode === mode)).toHaveLength(4)
    }
    expect(new Set(pairCases.map(({ mode, types }) => `${mode}:${[...types].sort().join('/')}`)).size).toBe(16)
    for (const entry of pairCases) {
      const [a, b] = entry.types
      expect(findPairCase(b, a, entry.mode)).toBe(entry)
      expect(entry.perspectives[0]).not.toBe(entry.perspectives[1])
    }
  })
  it('covers all 136 pairings in every scene and preserves both viewpoints', () => {
    expect(new Set(allPairings.map((pair) => pair.join('/'))).size).toBe(136)
    for (const mode of Object.keys(relationshipModes) as RelationshipMode[]) {
      for (const [a, b] of allPairings) {
        const first = getPairing(a, b, mode)
        const switched = getPairing(b, a, mode)
        expect(first).toHaveLength(4)
        for (const [index, item] of first.entries()) {
          expect(item.same).toBe(a[index] === b[index])
          expect(item.agreement.length).toBeGreaterThan(10)
          expect(switched[index]).toMatchObject({ moment: item.moment, agreement: item.agreement, sides: [...item.sides].reverse() })
        }
      }
    }
  })

  it('uses supplied nicknames and one distinct avatar path per type', () => {
    expect(characterNames).toMatchObject({ INTJ: '紫老头', ENTP: '骨折眉毛', INFP: '小蝴蝶', INTP: '药水姐' })
    expect(new Set(typeCodes.map(portraitPath)).size).toBe(16)
    expect(new Set(typeCodes.map(portraitSource)).size).toBe(16)
  })
})

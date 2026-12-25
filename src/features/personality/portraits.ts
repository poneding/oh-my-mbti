import type { TypeCode } from '../assessment/traits'

export const characterNames = {
  INTJ: '紫老头', INTP: '药水姐', ENTJ: '大姐头', ENTP: '骨折眉毛',
  INFJ: '绿老头', INFP: '小蝴蝶', ENFJ: '大剑哥', ENFP: '快乐小狗',
  ISTJ: '蓝老头', ISFJ: '小护士', ESTJ: '尺子姐', ESFJ: '男妈妈',
  ISTP: '电钻哥', ISFP: '小画家', ESTP: '墨镜哥', ESFP: '沙锤姐',
} satisfies Record<TypeCode, string>

export const portraitPath = (type: TypeCode) => `/portraits/${type.toLowerCase()}.webp`

const sourceNumbers = {
  INTJ: 11, INTP: 12, ENTJ: 13, ENTP: 14,
  INFJ: 21, INFP: 22, ENFJ: 23, ENFP: 24,
  ISTJ: 31, ISFJ: 32, ESTJ: 33, ESFJ: 34,
  ISTP: 41, ISFP: 42, ESTP: 43, ESFP: 44,
} satisfies Record<TypeCode, number>

export const portraitSource = (type: TypeCode) =>
  `https://commons.wikimedia.org/wiki/File:${sourceNumbers[type]}_${type}_Illustration.png`

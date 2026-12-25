import { z } from 'zod'
import { axes, typeCodes } from './traits'
export { axes, typeCodes } from './traits'
export type { Axis, TypeCode } from './traits'

export const axisSchema = z.enum(axes)
export const modeSchema = z.enum(['quick', 'standard', 'deep'])
export type Mode = z.infer<typeof modeSchema>
export const answerSchema = z.union([z.literal(-2), z.literal(-1), z.literal(0), z.literal(1), z.literal(2)])
export type Answer = z.infer<typeof answerSchema>
export const choiceLabels = ['非常不同意', '比较不同意', '视情况而定', '比较同意', '非常同意'] as const
export const choices = [-2, -1, 0, 1, 2] as const

export const typeSchema = z.enum(typeCodes)

export const questionSchema = z.object({
  id: z.string(), axis: axisSchema, prompt: z.string().min(10),
  direction: z.union([z.literal(-1), z.literal(1)]),
  weight: z.number().positive(),
  optionWeights: z.tuple([z.literal(-2), z.literal(-1), z.literal(0), z.literal(1), z.literal(2)]),
  category: z.string(), key: z.boolean(),
})
export type Question = z.infer<typeof questionSchema>

export const sessionSchema = z.object({
  id: z.uuid(), mode: modeSchema, version: z.literal(1), position: z.number().int().nonnegative(),
  answers: z.record(z.string(), answerSchema), startedAt: z.iso.datetime(),
  review: z.array(z.number().int().nonnegative()).min(1).max(120).optional(),
})
export type TestSession = z.infer<typeof sessionSchema>

export const dimensionSchema = z.object({
  axis: axisSchema, positive: z.number().min(0).max(100), negative: z.number().min(0).max(100),
  strength: z.enum(['接近平衡', '轻度', '中度', '较明显', '未判定']),
  leaning: z.string(), answered: z.number().int().nonnegative(), total: z.number().int().positive(),
})
export const dimensionsSchema = z.record(axisSchema, dimensionSchema)
export type Dimension = z.infer<typeof dimensionSchema>
export const resultSchema = z.object({
  id: z.uuid(), mode: modeSchema, version: z.literal(1), createdAt: z.iso.datetime(),
  type: typeSchema, dimensions: dimensionsSchema,
  answered: z.number().int().nonnegative(), total: z.number().int().positive(),
  completeness: z.number().min(0).max(100),
  confidence: z.enum(['资料较完整', '需结合情境', '作初步参考']),
  scenes: z.array(z.object({ category: z.string(), answered: z.number(), total: z.number() })),
  contexts: z.array(z.object({ label: z.string(), dimensions: dimensionsSchema })).optional(),
})
export type TestResult = z.infer<typeof resultSchema>
export const sharedSchema = resultSchema.pick({ type: true, dimensions: true, mode: true, completeness: true }).refine((report) => {
  let answered = 0
  const count = { quick: 10, standard: 20, deep: 30 }[report.mode]
  for (const [index, axis] of axes.entries()) {
    const dimension = report.dimensions[axis]
    const letter = dimension.positive >= 50 ? axis[0] : axis[1]
    if (dimension.axis !== axis || dimension.positive + dimension.negative !== 100 || report.type[index] !== letter ||
      dimension.total !== count || dimension.answered < count / 2 || dimension.answered > count) return false
    answered += dimension.answered
  }
  const minimum = report.mode === 'deep' ? 0.75 : 0.7
  return answered >= 4 * count * minimum && report.completeness === Math.round(100 * answered / (4 * count))
})
export type SharedReport = z.infer<typeof sharedSchema>

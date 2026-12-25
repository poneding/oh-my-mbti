import { axes, sharedSchema, typeSchema } from '../assessment/model'
import { questionBanks } from '../assessment/question-bank'
import { exportSchema } from '../../lib/storage'
import type { LocalBackup } from '../../lib/storage'

export function parseBackupFile(text: string): LocalBackup {
  let content: unknown
  try { content = JSON.parse(text.replace(/^\uFEFF/, '')) }
  catch { throw new Error('文件无法读取为 JSON。请选择从 Oh My MBTI 导出的备份。') }

  const parsed = exportSchema.safeParse(content)
  if (!parsed.success) throw new Error('备份结构不完整或版本不兼容。请选择从 Oh My MBTI 导出的备份。')
  const { results, favorites, journals, draft } = parsed.data
  for (const collection of [results, favorites, journals]) {
    if (new Set(collection.map((item) => item.id)).size !== collection.length) throw new Error('备份中有重复的记录标识。')
  }
  for (const result of results) {
    const answered = axes.reduce((sum, axis) => sum + result.dimensions[axis].answered, 0)
    if (!sharedSchema.safeParse(result).success || result.total !== questionBanks[result.mode].length || result.answered !== answered) {
      throw new Error('备份中有一份报告的得分或题数不一致。')
    }
  }
  for (const favorite of favorites) {
    const valid = favorite.kind === 'personality' ? typeSchema.safeParse(favorite.target).success : /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(favorite.target)
    if (!valid || favorite.id !== `${favorite.kind}:${favorite.target}`) throw new Error('备份中有一条收藏的目标无效。')
  }
  if (draft) {
    const bank = questionBanks[draft.mode]
    const ids = new Set(bank.map((question) => question.id))
    if (draft.position > bank.length || Object.keys(draft.answers).some((id) => !ids.has(id))) throw new Error('答题草稿与测试模式不一致。')
    if (draft.review && (draft.review[0] !== draft.position || draft.review.some((position, index, review) =>
      !bank[position] || draft.answers[bank[position].id] !== undefined || (index > 0 && position <= review[index - 1]),
    ))) throw new Error('备份中的补答进度不完整。')
  }
  return parsed.data
}

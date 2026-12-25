import { axes } from './model'
import type { SharedReport, TestResult } from './model'
import { dimensionInfo } from './dimensions'
import { findPersonality, groups, lifeSections, sections } from '../personality/data'
import { portraitPath } from '../personality/portraits'
import { axisPractices, reportHighlights, reportIdentity } from './interpretation'

const font = '"Segoe UI", "Microsoft YaHei", "PingFang SC", sans-serif'

export function downloadFile(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function surface(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('当前浏览器无法绘制导出文件。')
  ctx.fillStyle = '#faf8ff'
  ctx.fillRect(0, 0, width, height)
  return { canvas, ctx }
}

function text(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, size: number, color = '#231d38', weight = 400) {
  ctx.fillStyle = color
  ctx.font = `${weight} ${size}px ${font}`
  ctx.fillText(value, x, y)
}

function lines(ctx: CanvasRenderingContext2D, value: string, size: number, maxWidth: number) {
  ctx.font = `400 ${size}px ${font}`
  const words = new Intl.Segmenter('zh-CN', { granularity: 'grapheme' }).segment(value)
  const rows = ['']
  for (const { segment } of words) {
    const last = rows.length - 1
    if (rows[last] && ctx.measureText(rows[last] + segment).width > maxWidth) rows.push(segment)
    else rows[last] += segment
  }
  return rows
}

export async function exportCard(report: SharedReport) {
  const identity = reportIdentity(report.dimensions)
  const personality = findPersonality(identity.clearType)
  const { canvas, ctx } = surface(1080, 960)
  ctx.fillStyle = '#6946df'
  ctx.fillRect(0, 0, canvas.width, 16)
  text(ctx, '✦ OH MY MBTI', 74, 100, 30, '#6544db', 700)
  if (personality) {
    const portrait = new Image()
    portrait.src = portraitPath(personality.code)
    await portrait.decode()
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(773, 91, 230, 230, 27)
    ctx.clip()
    ctx.drawImage(portrait, 773, 91, 230, 230)
    ctx.restore()
    text(ctx, personality.code, 70, 266, 146, '#231d38', 700)
    text(ctx, `${personality.name} · ${groups[personality.group].name}`, 74, 330, 41, '#3a2d59', 700)
    text(ctx, personality.motto, 74, 398, 31, '#534969')
  } else {
    text(ctx, identity.title, 74, 244, identity.close.length <= 2 ? 104 : 65, '#231d38', 700)
    lines(ctx, identity.note, 32, 900).forEach((line, index) => text(ctx, line, 74, 326 + index * 48, 32, '#534969'))
  }
  axes.forEach((axis, index) => {
    const item = report.dimensions[axis]
    const y = 485 + index * 91
    text(ctx, `${axis[0]} ${dimensionInfo[axis].labels[0]} ${item.positive}%`, 74, y, 28)
    ctx.textAlign = 'right'
    text(ctx, `${item.negative}% ${dimensionInfo[axis].labels[1]} ${axis[1]}`, 1006, y, 28)
    ctx.textAlign = 'left'
    ctx.fillStyle = '#dfd3ff'
    ctx.fillRect(74, y + 18, 932, 10)
    ctx.fillStyle = '#6946df'
    ctx.fillRect(74, y + 18, item.positive * 9.32, 10)
  })
  text(ctx, '人格偏好探索 · 百分比是相对倾向', 74, 905, 25, '#635971')
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('未能生成图片。')
  downloadFile(blob, `oh-my-mbti-${identity.clearType ?? 'preferences'}.png`)
}

export async function exportPdf(report: TestResult) {
  const identity = reportIdentity(report.dimensions)
  const personality = findPersonality(identity.clearType)
  const { jsPDF } = await import('jspdf')
  const pdf = new jsPDF({ compress: true })
  const width = 1120
  const height = 1584
  const margin = 76
  let sheet = surface(width, height)
  let page = 1
  let y = 0

  function begin() {
    text(sheet.ctx, '✦ OH MY MBTI  /  人格探索报告', margin, 102, 28, '#6544db', 700)
    y = 180
  }

  function finish() {
    text(sheet.ctx, `人格偏好探索  ·  ${page}`, margin, 1520, 24, '#5d5272')
    pdf.addImage(sheet.canvas, 'PNG', 0, 0, 210, 297, undefined, 'FAST')
  }

  function block(title: string, paragraph: string) {
    const rows = lines(sheet.ctx, paragraph, 29, width - margin * 2)
    const required = 78 + rows.length * 46
    if (y + required > 1420) {
      finish()
      pdf.addPage()
      page++
      sheet = surface(width, height)
      begin()
    }
    text(sheet.ctx, title, margin, y, 34, '#3a2d59', 700)
    for (const row of rows) {
      y += 46
      text(sheet.ctx, row, margin, y, 29)
    }
    y += 78
  }

  begin()
  if (personality) block(`${personality.code} · ${personality.name}`, `${personality.en} · ${groups[personality.group].name}。 ${personality.motto}`)
  else block(identity.title, identity.note)
  block('解读提示', `已回答 ${report.answered} / ${report.total} 题。解读建议：${report.confidence}。四维百分比代表本题库中的相对倾向。此报告用于自我反思。`)
  for (const item of reportHighlights(report)) block(item.title, item.text)
  for (const axis of axes) {
    const dimension = report.dimensions[axis]
    const info = dimensionInfo[axis]
    const index = dimension.positive >= 50 ? 0 : 1
    const meaning = dimension.strength === '接近平衡' ? '两端接近，可以对照两种方式观察不同情境。' : `${info.meaning[index]}例如，${info.example[index]}`
    block(`${info.name} · ${axis[0]} ${dimension.positive}% / ${axis[1]} ${dimension.negative}%`, `${dimension.strength} · ${dimension.answered} / ${dimension.total} 题。 ${meaning} ${info.myth}`)
  }
  if (personality) {
    for (const section of [...sections, ...lifeSections]) block(section, personality.chapters[section])
  } else if (identity.close.length <= 2) {
    for (const code of identity.candidates) {
      const candidate = findPersonality(code)!
      block(`相邻画像 · ${code} ${candidate.name}`, candidate.chapters['你是谁'])
    }
  } else {
    for (const item of axisPractices) block(item.title, item.text)
  }
  for (const context of report.contexts ?? []) {
    block(`情境回顾 · ${context.label}`, axes.map((axis) => {
      const item = context.dimensions[axis]
      return `${axis[0]} 端 ${item.answered >= 2 ? `${item.positive}%（${item.answered} 题）` : '作答不足'}`
    }).join(' · '))
  }
  if (report.mode === 'deep') block('情境覆盖', report.scenes.map((scene) => `${scene.category} ${scene.answered}/${scene.total}`).join(' · '))
  finish()
  pdf.save(`oh-my-mbti-${identity.clearType ?? 'preferences'}-report.pdf`)
}

import { articles } from '../features/articles/data'
import { findPersonality, personalities } from '../features/personality/data'

export const siteUrl = typeof __SITE_URL__ === 'undefined' ? 'http://localhost:5173' : __SITE_URL__
const pages: Record<string, [string, string]> = {
  '/': ['免费 MBTI 人格测试', '探索真实的自己。免费完成 40、80 或 120 题人格探索，获得四维偏好和完整报告，无需注册。'],
  '/test': ['开始免费测试', '选择 40、80 或 120 题人格测试。本机保存答题进度，适时回来继续。'],
  '/personalities': ['16 型人格百科', '浏览分析家、外交家、守护者和探险家，认识 16 型人格的思维、关系、工作与成长。'],
  '/cognitive-functions': ['认知功能与堆栈', '理解八种认知功能和四个功能位置，对比 16 种类型的传统认知功能堆栈。'],
  '/compatibility': ['人格关系配对', '从 16 种人格中选择两位，查看朋友、亲密关系、同事和团队协作的相处方式与具体建议。'],
  '/compare': ['人格比较', '并排比较两种人格的四维偏好、沟通、思维与决策方式。'],
  '/articles': ['知识中心', '阅读四维偏好、认知功能、人际关系、职业和自我成长相关文章。'],
  '/tools': ['人格探索工具', '通过倾向练习、情境猜测和人格知识测验学习四维偏好。'],
  '/privacy': ['隐私政策与使用说明', '了解答题数据、本地记录、可选云端备份及报告分享的处理方式。'],
}
const privatePages: Record<string, string> = {
  '/result': '本地探索报告', '/share': '分享的人格报告', '/profile': '个人中心',
  '/history': '测试历史', '/journal': '人格日记',
}

export function getMeta(url: string) {
  const path = url.replace(/\/+$/, '') || '/'
  const entry = pages[path]
  const type = path.match(/^\/personalities\/([^/]+)$/)
  const personality = type ? findPersonality(type[1]) : null
  const article = articles.find((item) => path === `/articles/${item.slug}`)
  const privatePage = privatePages['/' + path.split('/')[1]]
  if (entry) return { path, title: `${entry[0]} | Oh My MBTI`, description: entry[1], private: false }
  if (personality) return { path: `/personalities/${personality.code}`, title: `${personality.code} ${personality.name} | Oh My MBTI`, description: personality.motto, private: false }
  if (article) return { path, title: `${article.title} | Oh My MBTI`, description: article.summary, private: false }
  return { path, title: `${privatePage || '页面未找到'} | Oh My MBTI`, description: 'Oh My MBTI 人格探索平台。', private: true }
}

export const publicPaths = [
  ...Object.keys(pages),
  ...personalities.map((entry) => `/personalities/${entry.code}`),
  ...articles.map((entry) => `/articles/${entry.slug}`),
]

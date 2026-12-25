import { Component, lazy, Suspense } from 'react'
import type { ComponentType, ErrorInfo, ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Link, Route, Routes } from 'react-router-dom'
import { Empty, Loading, PageIntro } from '../components/ui'
import { HomePage } from './home'
import { Layout } from './shell'

const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 45_000, refetchOnWindowFocus: false } } })

const routeDefinitions = [
  { path: 'test', load: () => import('../features/assessment/page').then((module) => module.TestPage) },
  { path: 'result/:id', load: () => import('../features/assessment/report').then((module) => module.ReportPage) },
  { path: 'share/:id', load: () => import('../features/assessment/report').then((module) => module.SharedPage) },
  { path: 'personalities', load: () => import('../features/personality/pages').then((module) => module.PersonalityDirectory) },
  { path: 'personalities/:type', load: () => import('../features/personality/pages').then((module) => module.PersonalityPage) },
  { path: 'cognitive-functions', load: () => import('../features/cognitive-functions/page').then((module) => module.CognitivePage) },
  { path: 'compatibility', load: () => import('../features/compatibility/page').then((module) => module.CompatibilityPage) },
  { path: 'compare', load: () => import('../features/compatibility/page').then((module) => module.ComparePage) },
  { path: 'history', load: () => import('../features/history/page').then((module) => module.HistoryPage) },
  { path: 'journal', load: () => import('../features/journal/page').then((module) => module.JournalPage) },
  { path: 'tools', load: () => import('../features/tools/page').then((module) => module.ToolsPage) },
  { path: 'profile', load: () => import('../features/profile/page').then((module) => module.ProfilePage) },
  { path: 'articles', load: () => import('../features/articles/pages').then((module) => module.ArticlesPage) },
  { path: 'articles/:slug', load: () => import('../features/articles/pages').then((module) => module.ArticlePage) },
]
const routeComponents = routeDefinitions.map(({ path, load }) => ({
  path,
  Page: lazy(async () => ({ default: await load() })),
}))

export async function preparePages(): Promise<Record<string, ComponentType>> {
  return Object.fromEntries(await Promise.all(routeDefinitions.map(async ({ path, load }) => [path, await load()])))
}

function PrivacyPage() {
  return <div className="wrap page article-page"><PageIntro label="使用说明" title="隐私政策">在匿名状态下，测试和报告可以在当前浏览器中完成。</PageIntro>
    <div className="article-body">
      <section><h2>留在本机的数据</h2><p>本站使用 IndexedDB 保存进行中的答案和已提交的报告，也保存你创建的昵称、收藏和日记。提交后历史保留分数与报告信息，逐题答卷从草稿中移除。外观偏好保存在浏览器设置中。本项目没有集成行为跟踪或广告服务。</p></section>
      <section><h2>账号与云端备份</h2><p>启用账号的部署可以选择注册。服务保存用户名、密码哈希和登录会话。手动上传时会发送已完成报告、日记、收藏与昵称。读取备份时会合并至当前浏览器。账号可以在个人中心验证密码后删除。</p></section>
      <section><h2>分享范围与有效期</h2><p>私人报告仅从设备存储读取。生成分享时，你主动授权持有链接的人看到类型、作答覆盖度和四维结果。账号标识、内部报告 ID、昵称、日记和逐题答案不进入链接。图片和快照被转发后无法撤回。服务器分享链接可手动撤回，30 天后到期。</p></section>
      <section><h2>导出、导入和删除</h2><p>在个人中心可导出 JSON、预览并导入备份，或清除本地内容。导入文件只在当前浏览器处理。在测试历史中可逐条删除报告。浏览器清除网站数据也会移除本地记录和保存的撤回凭据。</p><Link to="/profile" className="button outline">管理个人数据</Link></section>
      <section><h2>测评使用边界</h2><p>Oh My MBTI 是独立项目。本站的人格问卷、算法和文案由本项目编写，未获得官方 MBTI 认证，未进行心理测量验证。请将结果用于探索偏好，避免用于临床诊断、招聘筛选、歧视或判定一段关系。</p></section>
    </div>
  </div>
}

function NotFoundPage() {
  return <div className="wrap page"><Empty title="这个页面走丢了" action={<Link className="button primary" to="/">返回首页</Link>}>可通过顶部导航或搜索继续探索。</Empty></div>
}

class AppBoundary extends Component<{ children: ReactNode }, { error: boolean }> {
  state = { error: false }
  static getDerivedStateFromError() { return { error: true } }
  componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env?.DEV) console.error(error, info.componentStack)
  }
  render() {
    if (this.state.error) return <main className="wrap page"><Empty title="页面遇到问题" action={<button className="button primary" onClick={() => window.location.reload()}>重新加载</button>}>刷新后可继续访问。已保存的数据仍可在个人中心查看。</Empty></main>
    return this.props.children
  }
}

export function App({ staticPages }: { staticPages?: Record<string, ComponentType> } = {}) {
  return <AppBoundary><QueryClientProvider client={queryClient}><Routes>
    <Route element={<Layout />}>
      <Route index element={<HomePage />} />
      {routeComponents.map(({ path, Page }) => {
        const ResolvedPage = staticPages?.[path] ?? Page
        return <Route key={path} path={path} element={<Suspense fallback={<div className="wrap page"><Loading /></div>}><ResolvedPage /></Suspense>} />
      })}
      <Route path="privacy" element={<PrivacyPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Route>
  </Routes></QueryClientProvider></AppBoundary>
}

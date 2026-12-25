import { useEffect, useMemo, useState } from 'react'
import { ArrowUpRight, History, Menu, Moon, Search, Sun, UserRound, X } from 'lucide-react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Brand, Modal } from '../components/ui'
import { personalities } from '../features/personality/data'
import { characterNames } from '../features/personality/portraits'
import { cognitiveFunctions } from '../features/cognitive-functions/data'
import { articles } from '../features/articles/data'
import { usePreferences } from '../stores/preferences'
import { getMeta, siteUrl } from './metadata'

const mainLinks = [
  ['/', '首页'], ['/test', '开始测试'], ['/personalities', '16 型人格'],
  ['/cognitive-functions', '认知功能'], ['/compatibility', '人格配对'], ['/articles', '知识中心'],
] as const

function updateMeta(name: string, content: string, attribute = 'name') {
  let element = document.head.querySelector(`meta[${attribute}="${name}"]`)
  if (!element) {
    element = document.createElement('meta')
    element.setAttribute(attribute, name)
    document.head.append(element)
  }
  element.setAttribute('content', content)
}

function PageMetadata() {
  const { pathname, hash, search } = useLocation()
  const anchorSearch = hash ? search : ''
  useEffect(() => {
    const meta = getMeta(pathname)
    const url = new URL(meta.path, siteUrl).href
    const image = new URL('/social-card.png', siteUrl).href
    document.title = meta.title
    updateMeta('description', meta.description)
    updateMeta('robots', meta.private ? 'noindex, nofollow' : 'index, follow')
    updateMeta('og:title', meta.title, 'property')
    updateMeta('og:description', meta.description, 'property')
    updateMeta('og:url', url, 'property')
    updateMeta('og:type', 'website', 'property')
    updateMeta('og:image', image, 'property')
    updateMeta('twitter:card', 'summary_large_image')
    updateMeta('twitter:title', meta.title)
    updateMeta('twitter:description', meta.description)
    updateMeta('twitter:image', image)
    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel=canonical]')
    if (!canonical) {
      canonical = document.createElement('link')
      canonical.rel = 'canonical'
      document.head.append(canonical)
    }
    canonical.href = url
  }, [pathname])
  useEffect(() => {
    if (!hash || pathname.startsWith('/share/')) {
      window.scrollTo(0, 0)
      return
    }
    const target = hash.slice(1)
    const scroll = () => {
      const element = document.getElementById(target)
      if (!element) return false
      element.scrollIntoView()
      return true
    }
    if (scroll()) return
    const observer = new MutationObserver(() => { if (scroll()) observer.disconnect() })
    observer.observe(document.getElementById('content') ?? document.body, { childList: true, subtree: true })
    const timeout = window.setTimeout(() => observer.disconnect(), 5000)
    return () => { observer.disconnect(); window.clearTimeout(timeout) }
  }, [pathname, hash, anchorSearch])
  return null
}

const searchItems = [
  ...personalities.map((p) => ({ title: `${p.code} · ${p.name} · ${characterNames[p.code]}`, text: `${p.motto} ${Object.values(p.chapters).join(' ')}`, url: `/personalities/${p.code}`, kind: '人格' })),
  ...cognitiveFunctions.map((f) => ({ title: `${f.code} · ${f.name}`, text: Object.values(f).join(' '), url: `/cognitive-functions#${f.code}`, kind: '功能' })),
  ...articles.map((a) => ({ title: a.title, text: `${a.summary} ${a.tags.join(' ')} ${a.body.flat().join(' ')}`, url: `/articles/${a.slug}`, kind: '文章' })),
]

function SearchDialog({ open, setOpen }: { open: boolean; setOpen: (value: boolean) => void }) {
  const [term, setTerm] = useState('')
  const results = useMemo(() => {
    const needle = term.trim().toLowerCase()
    if (!needle) return []
    return searchItems.filter((item) => `${item.title} ${item.text}`.toLowerCase().includes(needle))
      .sort((a, b) => Number(b.title.toLowerCase().includes(needle)) - Number(a.title.toLowerCase().includes(needle)))
  }, [term])
  return <Modal open={open} onOpenChange={setOpen} title="全站搜索" description="查找人格、认知功能或知识文章。">
    <label className="search-field"><Search size={18} /><input type="search" autoFocus placeholder="例如 INTP、内倾直觉、沟通" value={term} onChange={(event) => setTerm(event.target.value)} aria-label="搜索关键词" /></label>
    <div className="search-results">
      {!term.trim() && <p className="muted">输入关键词开始搜索。</p>}
      {term.trim() && !results.length && <p role="status">没有找到相关内容，试试其他关键词。</p>}
      {results.map((result) => <Link key={result.url} onClick={() => setOpen(false)} to={result.url}><span className="pill">{result.kind}</span>{result.title}<ArrowUpRight size={16} /></Link>)}
    </div>
  </Modal>
}

export function Layout() {
  const [search, setSearch] = useState(false)
  const [menu, setMenu] = useState(false)
  const { pathname } = useLocation()
  const { theme, setTheme } = usePreferences()

  useEffect(() => {
    const match = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && match.matches)
      document.documentElement.dataset.theme = dark ? 'dark' : 'light'
      updateMeta('theme-color', dark ? '#151222' : '#f9f8fc')
    }
    apply()
    match.addEventListener('change', apply)
    return () => match.removeEventListener('change', apply)
  }, [theme])
  useEffect(() => { setMenu(false) }, [pathname])
  useEffect(() => {
    const listen = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setSearch((value) => !value)
      }
    }
    window.addEventListener('keydown', listen)
    return () => window.removeEventListener('keydown', listen)
  }, [])

  return <>
    <PageMetadata />
    <a className="skip-link" href="#content">跳转到正文</a>
    <header className="site-header">
      <div className="wrap site-header-inner">
        <Brand />
        <nav className="main-nav" aria-label="主导航">
          {mainLinks.map(([to, name]) => <NavLink end={to === '/'} to={to} key={to}>{name}</NavLink>)}
        </nav>
        <div className="header-tools">
          <button className="icon-button" aria-label="搜索（Ctrl 或 Command + K）" title="搜索" onClick={() => setSearch(true)}><Search size={19} /></button>
          <Link className="icon-button desktop-only" aria-label="测试历史" title="测试历史" to="/history"><History size={19} /></Link>
          <Link className="icon-button desktop-only" aria-label="个人中心" title="个人中心" to="/profile"><UserRound size={19} /></Link>
          <button className="icon-button mobile-menu" aria-expanded={menu} aria-label={menu ? '关闭菜单' : '打开菜单'} onClick={() => setMenu(!menu)}>{menu ? <X size={23} /> : <Menu size={23} />}</button>
        </div>
      </div>
      {menu && <nav className="wrap mobile-nav" aria-label="移动导航">{[...mainLinks, ['/history', '测试历史'], ['/profile', '个人中心'], ['/tools', '探索工具']].map(([to, name]) => <NavLink onClick={() => setMenu(false)} end={to === '/'} to={to} key={to}>{name}</NavLink>)}</nav>}
    </header>
    <main id="content" tabIndex={-1}><Outlet /></main>
    <footer className="site-footer"><div className="wrap">
      <div className="footer-main">
        <div><Brand /><p>用人格偏好认识自己，理解彼此。</p></div>
        <nav aria-label="页脚导航"><Link to="/tools">探索工具</Link><Link to="/journal">人格日记</Link><Link to="/compare">人格比较</Link><Link to="/privacy">隐私与使用</Link></nav>
        <label className="theme-control">{theme === 'dark' ? <Moon size={17} /> : <Sun size={17} />}<select aria-label="外观主题" value={theme} onChange={(event) => setTheme(event.target.value as typeof theme)}><option value="system">跟随系统</option><option value="light">浅色模式</option><option value="dark">深色模式</option></select></label>
      </div>
      <div className="footer-bottom"><span>© {new Date().getFullYear()} Oh My MBTI</span><span>独立人格探索项目 · 结果用于自我反思</span></div>
    </div></footer>
    <SearchDialog open={search} setOpen={setSearch} />
  </>
}

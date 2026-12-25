import { useState } from 'react'
import { ArrowRight, BookOpen, Clock3, Link2, Route, Search } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { Back, Empty, PageIntro, Status } from '../../components/ui'
import { FavoriteButton } from '../profile/favorite'
import { copyText } from '../assessment/sharing'
import { articles, readingPaths } from './data'

const articleBySlug = new Map(articles.map((article) => [article.slug, article]))
const practiceLinks: Record<string, { label: string; href: string }> = {
  'reading-balanced-results': { label: '查看我的测试历史', href: '/history' },
  'listen-or-solve': { label: '看看 ENTP 与 INFP 的朋友案例', href: '/compatibility?a=ENTP&b=INFP&rel=friends#pair-result' },
  'comparing-two-test-results': { label: '写下一次实际观察', href: '/journal' },
}

export function ArticlesPage() {
  const [category, setCategory] = useState('')
  const [query, setQuery] = useState('')
  const matching = articles.filter((article) => (!category || article.category === category) &&
    `${article.title} ${article.summary} ${article.tags.join(' ')} ${article.body.flat().join(' ')}`.toLowerCase().includes(query.trim().toLowerCase()))
  return <div className="wrap page">
    <PageIntro label="知识中心" title="把人格知识用到生活里">从四个维度入门，探索认知功能、人际沟通、职业环境与自我成长。</PageIntro>
    <section className="reading-paths" aria-labelledby="reading-paths">
      <div className="section-heading"><h2 id="reading-paths">阅读路线</h2></div>
      <div className="grid three">{readingPaths.map((path) => <article className="panel report-section reading-path" key={path.id}>
        <h3><Route size={18} />{path.title}</h3><p>{path.description}</p>
        <ol>{path.articles.map((slug) => <li key={slug}><Link to={`/articles/${slug}`}>{articleBySlug.get(slug)?.title}<ArrowRight size={15} /></Link></li>)}</ol>
      </article>)}</div>
    </section>
    <h2 className="all-articles-heading">全部文章</h2>
    <div className="filter-bar"><label className="search-field"><Search size={18} /><input aria-label="搜索文章" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索标题、标签和正文" /></label>
      <label className="select-label">分类<select value={category} onChange={(event) => setCategory(event.target.value)}><option value="">全部分类</option>{[...new Set(articles.map((a) => a.category))].map((value) => <option key={value}>{value}</option>)}</select></label></div>
    {matching.length ? <div className="grid three">{matching.map((a) => <Link className="panel list-card" key={a.slug} to={`/articles/${a.slug}`}>
      <BookOpen size={25} /><span className="pill">{a.category}</span><h2>{a.title}</h2><p>{a.summary}</p><span className="reading-time"><Clock3 size={15} /> {a.minutes} 分钟 <ArrowRight size={15} /></span>
    </Link>)}</div> : <Empty title="没有找到相关文章" action={<button className="button outline" onClick={() => { setCategory(''); setQuery('') }}>清除筛选</button>}>试试更简短的关键词。</Empty>}
  </div>
}

export function ArticlePage() {
  const { slug } = useParams()
  const article = slug ? articleBySlug.get(slug) : undefined
  if (!article) return <div className="wrap page"><Empty title="找不到这篇文章" action={<Link className="button primary" to="/articles">返回知识中心</Link>}>试着通过文章搜索查找相关内容。</Empty></div>
  return <ArticleDetail key={article.slug} article={article} />
}

function ArticleDetail({ article }: { article: typeof articles[number] }) {
  const [message, setMessage] = useState('')
  const [manualLink, setManualLink] = useState('')
  const path = readingPaths.find((item) => item.articles.some((slug) => slug === article.slug))
  const next = path?.articles.find((_, index) => index > 0 && path.articles[index - 1] === article.slug)
  const nextArticle = next ? articleBySlug.get(next) : undefined
  const score = (candidate: typeof article) => Number(candidate.category === article.category) + candidate.tags.filter((tag) => article.tags.includes(tag)).length
  const related = articles.filter((item) => item.slug !== article.slug && item.slug !== next && score(item) > 0)
    .sort((a, b) => score(b) - score(a)).slice(0, 3)
  const practice = practiceLinks[article.slug]
  return <div className="wrap page article-page">
    <Back to="/articles">知识中心</Back>
    <article><PageIntro label={article.category} title={article.title}>{article.summary}</PageIntro>
      <div className="actions article-meta"><span className="reading-time"><Clock3 size={16} /> {article.minutes} 分钟阅读</span>{article.tags.map((tag) => <span className="pill" key={tag}>{tag}</span>)}</div>
      <div className="actions"><FavoriteButton kind="article" target={article.slug} /><button className="button outline small" onClick={async () => {
        setMessage('')
        try { await copyText(location.href); setManualLink(''); setMessage('文章链接已复制。') }
        catch { setManualLink(location.href) }
      }}><Link2 size={17} />分享文章</button></div>
      {message && <Status>{message}</Status>}
      {manualLink && <label className="select-label">请手动复制链接 <input readOnly value={manualLink} onFocus={(event) => event.target.select()} /></label>}
      <div className="article-body">{article.body.map(([heading, paragraph]) => <section key={heading}><h2>{heading}</h2><p>{paragraph}</p></section>)}</div>
    </article>
    {practice && <Link className="button outline" to={practice.href}>{practice.label}<ArrowRight size={17} /></Link>}
    {path && <section className="panel report-section reading-next"><h2><Route size={20} />{path.title}</h2>
      {nextArticle ? <Link className="related-item" to={`/articles/${nextArticle.slug}`}><span>下一篇 · {nextArticle.title}</span><ArrowRight size={17} /></Link> : <Link className="related-item" to="/articles#reading-paths">查看其他阅读路线 <ArrowRight size={17} /></Link>}
    </section>}
    {related.length > 0 && <section className="related"><h2>相关阅读</h2>{related.map((a) => <Link className="related-item" to={`/articles/${a.slug}`} key={a.slug}>{a.title}<ArrowRight size={17} /></Link>)}</section>}
  </div>
}

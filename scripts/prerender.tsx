import React from 'react'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import { loadEnv } from 'vite'
import { App, preparePages } from '../src/app/app'
import { getMeta, publicPaths } from '../src/app/metadata'

const production = loadEnv('production', process.cwd(), '')
const origin = new URL(production.VITE_SITE_URL || 'http://localhost:5173').origin
const template = await readFile('dist/index.html', 'utf8')
const pages = await preparePages()

function escape(value: string) {
  return value.replace(/[&"<>'']/g, (char) => ({ '&': '&amp;', '"': '&quot;', '<': '&lt;', '>': '&gt;', "'": '&#39;' })[char] ?? char)
}

function head(path: string) {
  const meta = getMeta(path)
  const url = new URL(meta.path, origin).href
  const image = new URL('/social-card.png', origin).href
  return [
    `<title>${escape(meta.title)}</title>`,
    `<meta name="description" content="${escape(meta.description)}">`,
    `<meta name="robots" content="${meta.private ? 'noindex, nofollow' : 'index, follow'}">`,
    `<link rel="canonical" href="${escape(url)}">`,
    ...Object.entries({ title: meta.title, description: meta.description, url, type: 'website', image, locale: 'zh_CN' }).map(([key, value]) => `<meta property="og:${key}" content="${escape(value)}">`),
    ...Object.entries({ card: 'summary_large_image', title: meta.title, description: meta.description, image }).map(([key, value]) => `<meta name="twitter:${key}" content="${escape(value)}">`),
  ].join('\n    ')
}

function page(html: string, metadata: string) {
  const marker = '<!-- page-meta -->'
  const withMeta = template.includes(marker) ? template.replace(marker, () => metadata) : template.replace('</head>', () => `${metadata}\n  </head>`)
  return withMeta.replace('<div id="root"></div>', () => `<div id="root">${html}</div>`)
}

await Promise.all([
  ...publicPaths.map(async (path) => {
    const directory = join('dist', path.slice(1))
    await mkdir(directory, { recursive: true })
    const html = renderToString(<StaticRouter location={path}><App staticPages={pages} /></StaticRouter>)
    await writeFile(join(directory, 'index.html'), page(html, head(path)))
  }),
  writeFile('dist/spa.html', page('', '<title>Oh My MBTI</title><meta name="robots" content="noindex, nofollow">')),
  writeFile('dist/_redirects', '/* /spa.html 200\n'),
  writeFile('dist/robots.txt', `User-agent: *\nDisallow: /api/\nSitemap: ${origin}/sitemap.xml\n`),
  writeFile('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${publicPaths.map((path) => `  <url><loc>${escape(new URL(path, origin).href)}</loc></url>`).join('\n')}\n</urlset>\n`),
])
console.log(`预渲染 ${publicPaths.length} 个公开页面。`)

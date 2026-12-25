// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { App } from './app'
import { createSession, scoreSession } from '../features/assessment/scoring'
import { questionBanks } from '../features/assessment/question-bank'
import { snapshotLink } from '../features/assessment/sharing'

beforeEach(() => {
  vi.stubGlobal('scrollTo', vi.fn())
  vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })))
})
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

function route(path: string) {
  return render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>)
}

describe('navigation and exploration', () => {
  it('finds a personality by a keyword and navigates to its full profile', async () => {
    route('/personalities')
    fireEvent.change(await screen.findByRole('searchbox', { name: '搜索人格' }), { target: { value: 'ISTP' } })
    const matching = screen.getByRole('link', { name: /ISTP/ })
    expect(screen.queryByRole('link', { name: /INTP/ })).toBeNull()
    fireEvent.click(matching)
    expect(await screen.findByRole('heading', { name: /ISTP 鉴赏家/ })).toBeTruthy()
    expect(screen.getByText('常见误解')).toBeTruthy()
    expect(document.title).toContain('ISTP')
  })

  it('shows type comparison for query-selected types and supports a swap', async () => {
    route('/compare?a=INFP&b=ENTJ')
    const table = await screen.findByRole('table')
    expect(within(table).getByRole('columnheader', { name: 'INFP · 调停者' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: '交换两种人格' }))
    expect((screen.getByRole('combobox', { name: '人格 A' }) as HTMLSelectElement).value).toBe('ENTJ')
  })

  it('finds character nicknames and displays the corresponding portrait and title', async () => {
    route('/personalities')
    const search = await screen.findByRole('searchbox', { name: '搜索人格' })
    fireEvent.change(search, { target: { value: '紫老头' } })
    expect(screen.getByRole('link', { name: /INTJ.*紫老头.*架构师/ })).toBeTruthy()
    fireEvent.change(search, { target: { value: '骨折眉' } })
    const card = screen.getByRole('link', { name: /ENTP.*骨折眉毛.*辩论家/ })
    expect(card.getAttribute('href')).toBe('/personalities/ENTP')
    expect(within(card).getByRole('presentation').getAttribute('src')).toBe('/portraits/entp.webp')
    fireEvent.click(card)
    expect(await screen.findByRole('heading', { name: 'ENTP 辩论家' })).toBeTruthy()
    expect(screen.getByRole('link', { name: '头像来源' }).getAttribute('href')).toContain('14_ENTP_Illustration.png')
  })

  it('switches relationship context, swaps roles and supports a same-type pairing', async () => {
    route('/compatibility?a=ENTP&b=INFP')
    expect(await screen.findByRole('heading', { name: 'ENTP × INFP' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: '朋友吐槽时，先听还是先辩？' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: '一句可以直接说的话' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: '亲密关系' }))
    expect(screen.getByRole('heading', { name: /发生分歧后的第一小时/ })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: '交换两种人格' }))
    expect(screen.getByRole('heading', { name: 'INFP × ENTP' })).toBeTruthy()
    fireEvent.change(screen.getByRole('combobox', { name: '人格 B' }), { target: { value: 'INFP' } })
    expect(screen.getByRole('heading', { name: 'INFP × INFP' })).toBeTruthy()
    expect(screen.getByText(/类型相同也会有不同需要/)).toBeTruthy()
    fireEvent.change(screen.getByRole('searchbox', { name: '查找配对人格' }), { target: { value: '药水姐' } })
    expect(screen.getByRole('link', { name: 'INTP 药水姐' }).getAttribute('href')).toBe('/compatibility?a=INFP&b=INTP&rel=partners#pair-result')
  })

  it('shows adjacent profiles in a share snapshot around a balanced axis', async () => {
    const session = createSession('quick')
    for (const item of questionBanks.quick) session.answers[item.id] = item.axis === 'JP' ? 0 : item.direction === 1 ? -2 : 2
    const report = scoreSession(session)
    const url = new URL(snapshotLink(report, 'https://example.test'))
    route(url.pathname + url.hash)
    expect(await screen.findByRole('heading', { name: 'INF？' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: '并排阅读相邻画像' })).toBeTruthy()
    expect(screen.getByRole('link', { name: '查看 INFJ 画像' })).toBeTruthy()
    expect(screen.getByRole('link', { name: '查看 INFP 画像' })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: '深度画像' })).toBeNull()
  })

  it('links each reading path to an article and offers a next article', async () => {
    route('/articles')
    const paths = await screen.findByRole('region', { name: '阅读路线' })
    expect(within(paths).getAllByRole('list')).toHaveLength(3)
    fireEvent.click(within(paths).getByRole('link', { name: '四维都接近 50%，具体可以看什么？' }))
    expect(await screen.findByRole('heading', { name: '四维都接近 50%，具体可以看什么？', level: 1 })).toBeTruthy()
    expect(screen.getByRole('link', { name: /下一篇.*百分比/ }).getAttribute('href')).toBe('/articles/what-a-test-score-can-tell')
  })

  it('handles an invalid route with a home link', async () => {
    route('/invalid')
    expect(await screen.findByRole('heading', { name: '这个页面走丢了' })).toBeTruthy()
    expect(screen.getByRole('link', { name: '返回首页' }).getAttribute('href')).toBe('/')
    expect(document.head.querySelector('meta[name=robots]')?.getAttribute('content')).toBe('noindex, nofollow')
  })
})

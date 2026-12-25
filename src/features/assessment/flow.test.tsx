// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { flushAssessment, useAssessment } from '../../stores/assessment'
import { db } from '../../lib/storage'
import { questionBanks } from './question-bank'
import { TestPage } from './page'
import { ReportPage } from './report'
import { createSession } from './scoring'

function visit(url = '/test') {
  return render(<MemoryRouter initialEntries={[url]}><Routes>
    <Route path="/test" element={<TestPage />} />
    <Route path="/result/:id" element={<ReportPage />} />
  </Routes></MemoryRouter>)
}

beforeEach(async () => {
  await db.clearLocal()
  vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: true, addListener: vi.fn(), removeListener: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn() })))
  useAssessment.getState().clear()
})
afterEach(async () => {
  cleanup()
  await flushAssessment()
  vi.unstubAllGlobals()
})

describe('anonymous test flow', () => {
  it('starts, saves, restores, revises and submits a full report', async () => {
    const bank = questionBanks.quick
    const display = visit()
    const start = screen.getByRole('button', { name: '开始快速测试' }) as HTMLButtonElement
    await waitFor(() => expect(start.disabled).toBe(false))
    fireEvent.click(start)
    await screen.findByText(bank[0].prompt)
    fireEvent.keyDown(window, { key: '5' })
    await screen.findByText(bank[1].prompt)
    await flushAssessment()
    expect((await db.drafts.get('active'))?.value).toMatchObject({ position: 1, answers: { [bank[0].id]: 2 } })

    display.unmount()
    useAssessment.getState().clear()
    visit()
    fireEvent.click(await screen.findByRole('button', { name: '继续答题' }))
    await screen.findByText(bank[1].prompt)
    fireEvent.click(screen.getByRole('button', { name: '上一题' }))
    await screen.findByText(bank[0].prompt)
    const savedChoice = screen.getByRole('radio', { name: '非常同意' }) as HTMLInputElement
    expect(savedChoice.checked).toBe(true)
    fireEvent.click(savedChoice)
    await screen.findByText(bank[1].prompt)
    fireEvent.click(screen.getByRole('button', { name: '上一题' }))
    await screen.findByText(bank[0].prompt)
    fireEvent.click(screen.getByRole('radio', { name: '比较不同意' }))

    for (let i = 1; i < bank.length; i++) {
      await screen.findByText(bank[i].prompt)
      fireEvent.keyDown(window, { key: '3' })
    }
    const overview = await screen.findByRole('heading', { name: '答题概览' })
    expect(document.activeElement).toBe(overview)
    await flushAssessment()
    expect((await db.drafts.get('active'))?.value.answers[bank[0].id]).toBe(-1)
    fireEvent.click(screen.getByRole('button', { name: '生成我的报告' }))
    await screen.findByRole('heading', { name: '本次未显示明确偏好' })
    expect(screen.getByRole('heading', { name: '本次作答摘要' })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: '深度画像' })).toBeNull()
    const results = await db.results.toArray()
    expect(results).toHaveLength(1)
    expect(results[0]).toMatchObject({ mode: 'quick', answered: 40, completeness: 100 })
    expect(results[0].dimensions.EI.positive).toBeLessThan(50)
    expect(await db.drafts.get('active')).toBeUndefined()
  }, 18000)

  it('marks unanswered questions and prevents submitting an empty session', async () => {
    visit()
    const start = screen.getByRole('button', { name: '开始标准测试' }) as HTMLButtonElement
    await waitFor(() => expect(start.disabled).toBe(false))
    fireEvent.click(start)
    fireEvent.click(screen.getByRole('button', { name: '跳过' }))
    await screen.findByText(questionBanks.standard[1].prompt)
    fireEvent.click(screen.getByRole('button', { name: '答题概览' }))
    expect((screen.getByRole('button', { name: '生成我的报告' }) as HTMLButtonElement).disabled).toBe(true)
    expect(screen.getByRole('button', { name: '第 1 题，未回答' })).toBeTruthy()
    expect(screen.getByRole('alert').textContent).toContain('至少回答 56 题')
  })

  it('resumes a review pass, skips answered items and only retries deferred items on a new pass', async () => {
    const draft = createSession('quick')
    const bank = questionBanks.quick
    draft.position = bank.length
    draft.answers = Object.fromEntries(bank.filter((_, index) => ![1, 4, 9].includes(index)).map((item) => [item.id, 0]))
    await db.saveDraft(draft, true)
    const display = visit()
    fireEvent.click(await screen.findByRole('button', { name: '继续答题' }))
    fireEvent.click(screen.getByRole('button', { name: '仅补未答（3 题）' }))
    await screen.findByText(bank[1].prompt)
    fireEvent.click(screen.getByRole('radio', { name: '比较同意' }))
    await screen.findByText(bank[4].prompt)
    await flushAssessment()
    display.unmount()
    useAssessment.getState().clear()
    visit()
    fireEvent.click(await screen.findByRole('button', { name: '继续答题' }))
    await screen.findByText(bank[4].prompt)
    fireEvent.click(screen.getByRole('button', { name: '稍后再答' }))
    await screen.findByText(bank[9].prompt)
    fireEvent.click(screen.getByRole('radio', { name: '比较同意' }))
    expect(await screen.findByRole('button', { name: '仅补未答（1 题）' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: '第 2 题，已回答' }))
    await screen.findByText(bank[1].prompt)
    expect(screen.queryByRole('button', { name: '稍后再答' })).toBeNull()
  })

  it('shows a recoverable state for an unknown private report', async () => {
    visit('/result/unknown')
    expect(await screen.findByRole('heading', { name: '找不到这份报告' })).toBeTruthy()
    expect(screen.getByRole('link', { name: '开始测试' }).getAttribute('href')).toBe('/test')
  })

  it('keeps a replaced draft from being overwritten by another tab', async () => {
    const earlier = createSession('quick')
    const latest = createSession('standard')
    await db.saveDraft(earlier, true)
    await db.saveDraft(latest, true)
    expect(await db.saveDraft({ ...earlier, position: 5 })).toBe(false)
    expect((await db.drafts.get('active'))?.value.id).toBe(latest.id)
  })

  it('ignores duplicate events from a question that has already advanced', async () => {
    const store = useAssessment.getState()
    store.start('quick')
    const original = useAssessment.getState().session!
    store.answerAndAdvance(original, 1)
    store.answerAndAdvance(original, 2)
    await flushAssessment()
    expect((await db.drafts.get('active'))?.value).toMatchObject({
      position: 1, answers: { [questionBanks.quick[0].id]: 1 },
    })
  })
})

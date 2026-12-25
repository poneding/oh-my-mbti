// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { db } from '../../lib/storage'
import type { Mode } from '../assessment/model'
import { questionBanks } from '../assessment/question-bank'
import { createSession, scoreSession } from '../assessment/scoring'
import { HistoryPage } from './page'

vi.mock('./chart', () => ({
  default: ({ results }: { results: { mode: Mode }[] }) => <div data-testid="trend">{results.map((report) => report.mode).join(',')}</div>,
}))

beforeEach(() => db.clearLocal())
afterEach(() => cleanup())

async function saveReport(mode: Mode, time: string) {
  const session = createSession(mode)
  for (const question of questionBanks[mode]) session.answers[question.id] = 0
  await db.results.add(scoreSession(session, new Date(time)))
}

describe('test history', () => {
  it('uses one mode for the trend and omits raw deltas across different test modes', async () => {
    await saveReport('quick', '2026-12-10T06:00:00Z')
    await saveReport('standard', '2026-12-11T06:00:00Z')
    await saveReport('quick', '2026-12-12T06:00:00Z')
    render(<MemoryRouter><HistoryPage /></MemoryRouter>)
    expect((await screen.findByTestId('trend')).textContent).toBe('quick,quick')
    fireEvent.change(screen.getByRole('combobox', { name: '走势模式' }), { target: { value: 'standard' } })
    expect(screen.queryByTestId('trend')).toBeNull()
    const checks = screen.getAllByRole('checkbox')
    fireEvent.click(checks[0])
    fireEvent.click(checks[1])
    expect(screen.getByText(/两次采用了不同题组/)).toBeTruthy()
    expect(screen.queryByRole('columnheader', { name: '变化' })).toBeNull()
    fireEvent.click(checks[1])
    fireEvent.click(checks[2])
    expect(screen.getByRole('columnheader', { name: '变化' })).toBeTruthy()
    expect(screen.queryByText('ESTJ')).toBeNull()
  })
})

import { create } from 'zustand'
import { db } from '../lib/storage'
import type { Answer, Mode, TestSession } from '../features/assessment/model'
import { questionBanks } from '../features/assessment/question-bank'
import { createSession, scoreSession } from '../features/assessment/scoring'

interface AssessmentStore {
  session: TestSession | null
  persistenceError: boolean
  saving: boolean
  resume: (session: TestSession) => void
  start: (mode: Mode) => void
  answerAndAdvance: (session: TestSession, answer: Answer | null) => void
  reviewUnanswered: () => void
  move: (position: number) => void
  clear: () => void
  complete: () => Promise<string | null>
}

let pending = Promise.resolve()
let inMemoryReport: ReturnType<typeof scoreSession> | undefined
export const retrieveInMemoryReport = (id: string) => id === inMemoryReport?.id ? inMemoryReport : undefined
export const clearInMemoryReport = () => { inMemoryReport = undefined }

export const useAssessment = create<AssessmentStore>((set, get) => {
  function save(session: TestSession, replace = false) {
    set({ session, saving: true })
    pending = pending.then(async () => {
      try {
        const saved = await db.saveDraft(session, replace)
        if (get().session === session) set({ persistenceError: !saved, saving: false })
      } catch {
        if (get().session === session) set({ persistenceError: true, saving: false })
      }
    })
  }

  return {
    session: null,
    persistenceError: false,
    saving: false,
    resume: (session) => set({ session }),
    start: (mode) => save(createSession(mode), true),
    reviewUnanswered() {
      const session = get().session
      if (!session) return
      const questions = questionBanks[session.mode]
      const review = questions.flatMap((question, index) => session.answers[question.id] === undefined ? [index] : [])
      if (review.length) save({ ...session, review, position: review[0] })
    },
    answerAndAdvance(session, answer) {
      if (session !== get().session) return
      const question = questionBanks[session.mode][session.position]
      if (!question) return
      const answers = { ...session.answers }
      if (answer === null) delete answers[question.id]
      else answers[question.id] = answer
      const next = session.review?.slice(1)
      const review = next?.length ? next : undefined
      const position = session.review ? review?.[0] ?? questionBanks[session.mode].length : session.position + 1
      save({ ...session, answers, position, review })
    },
    move(position) {
      const session = get().session
      if (session) save({ ...session, review: undefined, position: Math.max(0, Math.min(questionBanks[session.mode].length, position)) })
    },
    clear() {
      set({ session: null, saving: false, persistenceError: false })
    },
    async complete() {
      const session = get().session
      if (!session) return null
      const result = scoreSession(session)
      await pending
      try {
        await db.complete(result)
        inMemoryReport = undefined
      } catch {
        inMemoryReport = result
      }
      set({ session: null, saving: false, persistenceError: false })
      return result.id
    },
  }
})

export const flushAssessment = () => pending

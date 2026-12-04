import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getPublishedResults } from '../src/features/results/publishedResults'
import {
  calculateClosedContestResults,
  publishClosedContestResults,
  ResultsDataError,
  undoResultsPublication,
} from '../src/features/results/resultsData'

const firestoreMocks = vi.hoisted(() => {
  const initialVersion = { seconds: 100, nanoseconds: 0 }
  const state = {
    status: 'closed',
    contestExists: true,
    contestReference: null as string | null,
    updatedAt: initialVersion,
    transactionStatus: 'closed',
    transactionUpdatedAt: initialVersion,
    transactionReference: null as string | null,
    resultsExists: false,
    members: [] as { id: string; data: unknown }[],
    ballots: [] as { id: string; data: unknown }[],
    writes: [] as { reference: unknown; value: unknown }[],
    updates: [] as { reference: unknown; value: unknown }[],
  }
  const doc = vi.fn((parent: unknown, ...path: string[]) =>
    typeof parent === 'string' ? [parent, ...path].join('/') : path.join('/'),
  )
  const collection = vi.fn((parent: unknown, ...path: string[]) =>
    typeof parent === 'string' ? [parent, ...path].join('/') : path.join('/'),
  )
  const getDoc = vi.fn(async (reference: unknown) => {
    state.contestReference = String(reference)
    return {
      exists: () => state.contestExists,
      data: () => ({ status: state.status, updatedAt: state.updatedAt }),
    }
  })
  const getDocs = vi.fn(async (reference: unknown) => {
    const documents = String(reference).endsWith('/members') ? state.members : state.ballots
    return {
      docs: documents.map(({ id, data }) => ({ id, data: () => data })),
    }
  })
  const getDocFromServer = vi.fn(async (reference: string) => {
    if (reference === 'contests/2026') {
      return { exists: () => state.contestExists, data: () => ({ status: state.status }) }
    }

    const stored = state.writes.find(({ reference: path }) => path === reference)
    return { exists: () => stored !== undefined, data: () => stored?.value }
  })
  const transactionGet = vi.fn(async (reference: unknown) => {
    state.transactionReference = String(reference)
    const isContest = String(reference) === 'contests/2026'
    return {
      exists: () => (isContest ? state.contestExists : state.resultsExists),
      data: () =>
        isContest ? { status: state.transactionStatus, updatedAt: state.transactionUpdatedAt } : {},
    }
  })
  const transactionSet = vi.fn((reference: unknown, value: unknown) => {
    state.writes.push({ reference, value })
  })
  const transactionUpdate = vi.fn((reference: unknown, value: unknown) => {
    state.updates.push({ reference, value })
  })
  const transactionDelete = vi.fn((reference: unknown) => {
    state.resultsExists = false
    state.writes.push({ reference, value: 'deleted' })
  })
  const transaction = {
    get: transactionGet,
    set: transactionSet,
    update: transactionUpdate,
    delete: transactionDelete,
  }
  const runTransaction = vi.fn(
    async (_firestore: unknown, operation: (transaction: typeof transaction) => Promise<unknown>) =>
      operation(transaction),
  )

  return {
    state,
    doc,
    collection,
    getDoc,
    getDocs,
    getDocFromServer,
    transactionGet,
    transactionSet,
    transactionUpdate,
    transactionDelete,
    runTransaction,
    reset() {
      state.status = 'closed'
      state.contestExists = true
      state.contestReference = null
      state.updatedAt = initialVersion
      state.transactionStatus = 'closed'
      state.transactionUpdatedAt = initialVersion
      state.transactionReference = null
      state.resultsExists = false
      state.members = []
      state.ballots = []
      state.writes = []
      state.updates = []
      doc.mockClear()
      collection.mockClear()
      getDoc.mockClear()
      getDocs.mockClear()
      getDocFromServer.mockClear()
      transactionGet.mockClear()
      transactionSet.mockClear()
      transactionUpdate.mockClear()
      transactionDelete.mockClear()
      runTransaction.mockClear()
    },
  }
})

vi.mock('../src/services/firebase', () => ({
  getFirebaseContestId: () => '2026',
  getFirebaseFirestore: async () => ({}),
}))

vi.mock('firebase/firestore', () => ({
  collection: firestoreMocks.collection,
  doc: firestoreMocks.doc,
  getDoc: firestoreMocks.getDoc,
  getDocs: firestoreMocks.getDocs,
  getDocFromServer: firestoreMocks.getDocFromServer,
  getDocsFromServer: firestoreMocks.getDocs,
  runTransaction: firestoreMocks.runTransaction,
  serverTimestamp: () => 'server-time',
}))

describe('calculateClosedContestResults', () => {
  beforeEach(() => firestoreMocks.reset())

  function seedContest() {
    firestoreMocks.state.members = [
      { id: 'p1', data: { role: 'admin', active: true, displayNameSnapshot: 'Persona A' } },
      { id: 'p2', data: { role: 'participant', active: true, displayNameSnapshot: 'Persona B' } },
      { id: 'p3', data: { role: 'participant', active: true, displayNameSnapshot: 'Persona C' } },
      { id: 'p4', data: { role: 'participant', active: true, displayNameSnapshot: 'Persona D' } },
    ]
    firestoreMocks.state.ballots = [
      {
        id: 'p1',
        data: {
          voterId: 'p1',
          mode: 'ranking',
          selections: [
            { targetUserId: 'p2', value: 5 },
            { targetUserId: 'p3', value: 3 },
            { targetUserId: 'p4', value: 1 },
          ],
        },
      },
    ]
  }

  it('reads and aggregates ballots only while closed, including zero-vote active members', async () => {
    seedContest()
    firestoreMocks.state.members.push({
      id: 'p5',
      data: { role: 'participant', active: false, displayNameSnapshot: 'Inactive' },
    })

    const result = await calculateClosedContestResults()

    expect(result.totalBallots).toBe(1)
    expect(result.ranking).toHaveLength(4)
    expect(result.ranking.find(({ userId }) => userId === 'p1')?.points).toBe(0)
    expect(result.ranking.some(({ userId }) => userId === 'p5')).toBe(false)
    expect(firestoreMocks.state.contestReference).toBe('contests/2026')
    expect(firestoreMocks.collection).toHaveBeenCalledWith({}, 'contests', '2026', 'votes')
  })

  it('does not query ballots before the contest is closed', async () => {
    firestoreMocks.state.status = 'voting'

    await expect(calculateClosedContestResults()).rejects.toThrow(
      'Solo se pueden calcular resultados con la votación cerrada.',
    )
    expect(firestoreMocks.getDocs).not.toHaveBeenCalled()
  })

  it('rejects ballot documents whose ID does not match their voter ID', async () => {
    seedContest()
    firestoreMocks.state.ballots = [
      {
        id: 'another-user',
        data: {
          voterId: 'p1',
          mode: 'ranking',
          selections: [
            { targetUserId: 'p2', value: 5 },
            { targetUserId: 'p3', value: 3 },
            { targetUserId: 'p4', value: 1 },
          ],
        },
      },
    ]

    await expect(calculateClosedContestResults()).rejects.toThrow(ResultsDataError)
  })

  it('publishes the aggregate and results status in one transaction', async () => {
    seedContest()

    await publishClosedContestResults()

    expect(firestoreMocks.transactionGet).toHaveBeenCalledWith('contests/2026')
    expect(firestoreMocks.transactionSet).toHaveBeenCalledWith(
      'contests/2026/results/final',
      expect.objectContaining({
        totalBallots: 1,
        votingMode: 'ranking',
        computedAt: 'server-time',
        publishedAt: 'server-time',
      }),
    )
    expect(firestoreMocks.transactionUpdate).toHaveBeenCalledWith('contests/2026', {
      status: 'results',
      updatedAt: 'server-time',
    })
  })

  it('only reads the published aggregate after publication and returns the expected scores', async () => {
    seedContest()
    firestoreMocks.state.ballots.push({
      id: 'p2',
      data: {
        voterId: 'p2',
        mode: 'ranking',
        selections: [
          { targetUserId: 'p1', value: 5 },
          { targetUserId: 'p3', value: 3 },
          { targetUserId: 'p4', value: 1 },
        ],
      },
    })

    for (const status of ['voting', 'closed']) {
      firestoreMocks.state.status = status
      await expect(getPublishedResults()).resolves.toBeNull()
    }
    expect(firestoreMocks.getDocFromServer.mock.calls).toEqual([
      ['contests/2026'],
      ['contests/2026'],
    ])
    expect(firestoreMocks.getDocs).not.toHaveBeenCalled()

    await publishClosedContestResults()
    const [contestUpdate] = firestoreMocks.state.updates
    expect(contestUpdate).toEqual({
      reference: 'contests/2026',
      value: { status: 'results', updatedAt: 'server-time' },
    })
    Object.assign(firestoreMocks.state, contestUpdate.value)
    firestoreMocks.getDocs.mockClear()

    const results = await getPublishedResults()
    expect(results?.totalBallots).toBe(2)
    expect(results?.ranking.map(({ name, points, position }) => [name, points, position])).toEqual([
      ['Persona C', 6, 1],
      ['Persona A', 5, 2],
      ['Persona B', 5, 2],
      ['Persona D', 2, 4],
    ])
    expect(firestoreMocks.getDocFromServer).toHaveBeenLastCalledWith('contests/2026/results/final')
    expect(firestoreMocks.getDocs.mock.calls).toEqual([['contests/2026/members']])
  })

  it('rejects publication if the contest changed after the aggregate was calculated', async () => {
    seedContest()
    firestoreMocks.state.transactionUpdatedAt = { seconds: 101, nanoseconds: 0 }

    await expect(publishClosedContestResults()).rejects.toThrow(
      'La votación cambió durante el recuento.',
    )
    expect(firestoreMocks.transactionSet).not.toHaveBeenCalled()
    expect(firestoreMocks.transactionUpdate).not.toHaveBeenCalled()
  })

  it('rejects publication if the transaction no longer sees a closed contest', async () => {
    seedContest()
    firestoreMocks.state.transactionStatus = 'voting'

    await expect(publishClosedContestResults()).rejects.toThrow(
      'La votación cambió durante el recuento.',
    )
    expect(firestoreMocks.transactionSet).not.toHaveBeenCalled()
    expect(firestoreMocks.transactionUpdate).not.toHaveBeenCalled()
  })

  it('removes the published aggregate and returns the contest to closed atomically', async () => {
    firestoreMocks.state.transactionStatus = 'results'
    firestoreMocks.state.resultsExists = true

    await undoResultsPublication()

    expect(firestoreMocks.transactionGet).toHaveBeenNthCalledWith(1, 'contests/2026')
    expect(firestoreMocks.transactionGet).toHaveBeenNthCalledWith(2, 'contests/2026/results/final')
    expect(firestoreMocks.transactionDelete).toHaveBeenCalledWith('contests/2026/results/final')
    expect(firestoreMocks.transactionUpdate).toHaveBeenCalledWith('contests/2026', {
      status: 'closed',
      updatedAt: 'server-time',
    })
  })

  it('treats a repeated unpublish request in closed as a no-op', async () => {
    firestoreMocks.state.transactionStatus = 'closed'

    await undoResultsPublication()

    expect(firestoreMocks.transactionGet).toHaveBeenCalledOnce()
    expect(firestoreMocks.transactionDelete).not.toHaveBeenCalled()
    expect(firestoreMocks.transactionUpdate).not.toHaveBeenCalled()
  })
})

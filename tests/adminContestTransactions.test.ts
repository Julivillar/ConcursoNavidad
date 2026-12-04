import { beforeEach, describe, expect, it, vi } from 'vitest'
import { changeVotingStatus } from '../src/features/admin/adminContest'
import { saveRankingBallot } from '../src/features/voting/votingData'

const firestoreMocks = vi.hoisted(() => {
  const state = {
    status: 'voting',
    reads: [] as unknown[],
    updates: [] as unknown[],
    writes: [] as unknown[],
  }
  const transactionGet = vi.fn(async (reference: unknown) => {
    state.reads.push(reference)
    return {
      exists: () => true,
      data: () => ({ status: state.status }),
    }
  })
  const transactionUpdate = vi.fn((reference: unknown, update: { status: string }) => {
    state.updates.push({ reference, update })
    state.status = update.status
  })
  const transactionSet = vi.fn((reference: unknown, value: unknown) => {
    state.writes.push({ reference, value })
  })
  const transaction = {
    get: transactionGet,
    update: transactionUpdate,
    set: transactionSet,
  }
  const runTransaction = vi.fn(
    async (_firestore: unknown, operation: (transaction: typeof transaction) => Promise<unknown>) =>
      operation(transaction),
  )

  return {
    state,
    transactionGet,
    transactionUpdate,
    transactionSet,
    transaction,
    runTransaction,
    reset() {
      state.status = 'voting'
      state.reads.length = 0
      state.updates.length = 0
      state.writes.length = 0
      transactionGet.mockClear()
      transactionUpdate.mockClear()
      transactionSet.mockClear()
      runTransaction.mockClear()
    },
  }
})

vi.mock('../src/services/firebase', () => ({
  getFirebaseContestId: () => '2026',
  getFirebaseFirestore: async () => ({}),
}))

vi.mock('firebase/firestore', () => ({
  doc: vi.fn((...path: unknown[]) => path),
  runTransaction: firestoreMocks.runTransaction,
  serverTimestamp: vi.fn(() => 'server-time'),
}))

describe('admin contest transactions', () => {
  beforeEach(() => firestoreMocks.reset())

  it('treats a repeated close as an idempotent no-op', async () => {
    await changeVotingStatus('voting', 'closed')
    await changeVotingStatus('voting', 'closed')

    expect(firestoreMocks.state.status).toBe('closed')
    expect(firestoreMocks.transactionUpdate).toHaveBeenCalledOnce()
  })

  it('accepts a ballot before closure and rejects one after closure', async () => {
    const selection = ['target-1', 'target-2', 'target-3']

    await saveRankingBallot('voter-1', selection, selection)
    expect(firestoreMocks.transactionSet).toHaveBeenCalledTimes(2)

    await changeVotingStatus('voting', 'closed')
    await expect(saveRankingBallot('voter-1', selection, selection)).rejects.toThrow(
      'La votación ya no está abierta.',
    )

    expect(firestoreMocks.transactionSet).toHaveBeenCalledTimes(2)
  })

  it('rejects a ballot when a transaction retry observes that closure won', async () => {
    const selection = ['target-1', 'target-2', 'target-3']
    firestoreMocks.runTransaction.mockImplementationOnce(async (_firestore, operation) => {
      await operation(firestoreMocks.transaction)
      firestoreMocks.state.status = 'closed'
      return operation(firestoreMocks.transaction)
    })

    await expect(saveRankingBallot('voter-1', selection, selection)).rejects.toThrow(
      'La votación ya no está abierta.',
    )
    expect(firestoreMocks.transactionGet).toHaveBeenCalledTimes(2)
  })
})

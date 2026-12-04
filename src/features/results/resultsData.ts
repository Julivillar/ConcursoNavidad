import type { Firestore } from 'firebase/firestore'
import { BallotSchema } from '../../schemas/vote'
import { ContestStatusSchema } from '../../schemas/contest'
import { MemberSchema } from '../../schemas/member'
import { getFirebaseContestId, getFirebaseFirestore } from '../../services/firebase'
import {
  aggregateRankingResults,
  RankingAggregationError,
  type RankingAggregate,
} from './rankingResults'

export class ResultsDataError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ResultsDataError'
  }
}

interface ContestVersion {
  seconds: number
  nanoseconds: number
}

interface ClosedContestCalculation {
  aggregate: RankingAggregate
  contestVersion: ContestVersion
}

function parseContestVersion(value: unknown): ContestVersion {
  if (
    typeof value !== 'object' ||
    value === null ||
    !('seconds' in value) ||
    !('nanoseconds' in value) ||
    typeof value.seconds !== 'number' ||
    typeof value.nanoseconds !== 'number' ||
    !Number.isInteger(value.seconds) ||
    !Number.isInteger(value.nanoseconds) ||
    value.nanoseconds < 0 ||
    value.nanoseconds >= 1_000_000_000
  ) {
    throw new ResultsDataError('La edición no tiene una versión de cierre válida.')
  }

  return { seconds: value.seconds, nanoseconds: value.nanoseconds }
}

function sameContestVersion(left: ContestVersion, right: ContestVersion): boolean {
  return left.seconds === right.seconds && left.nanoseconds === right.nanoseconds
}

async function loadClosedContestCalculation(
  firestore: Firestore,
  contestId: string,
): Promise<ClosedContestCalculation> {
  const { collection, doc, getDoc, getDocs } = await import('firebase/firestore')
  const contestSnapshot = await getDoc(doc(firestore, 'contests', contestId))

  if (!contestSnapshot.exists()) {
    throw new ResultsDataError('No se encontró la edición configurada.')
  }

  const status = ContestStatusSchema.safeParse(contestSnapshot.data().status)

  if (!status.success) {
    throw new ResultsDataError('El estado del concurso tiene un formato inválido.')
  }

  if (status.data !== 'closed') {
    throw new ResultsDataError('Solo se pueden calcular resultados con la votación cerrada.')
  }

  const contestVersion = parseContestVersion(contestSnapshot.data().updatedAt)
  const [membersSnapshot, ballotsSnapshot] = await Promise.all([
    getDocs(collection(firestore, 'contests', contestId, 'members')),
    getDocs(collection(firestore, 'contests', contestId, 'votes')),
  ])
  const participantIds = membersSnapshot.docs.flatMap((document) => {
    const member = MemberSchema.safeParse(document.data())

    if (!member.success) {
      throw new ResultsDataError('Una membresía tiene un formato inválido.')
    }

    return member.data.active ? [document.id] : []
  })
  const ballots = ballotsSnapshot.docs.map((document) => {
    const ballot = BallotSchema.safeParse(document.data())

    if (!ballot.success || ballot.data.voterId !== document.id) {
      throw new ResultsDataError('Una papeleta tiene un formato o autor inválido.')
    }

    return ballot.data
  })

  try {
    return {
      aggregate: aggregateRankingResults(ballots, participantIds),
      contestVersion,
    }
  } catch (error) {
    if (error instanceof RankingAggregationError) {
      throw new ResultsDataError(error.message)
    }

    throw error
  }
}

export async function calculateClosedContestResults(): Promise<RankingAggregate> {
  const firestore = await getFirebaseFirestore()
  const calculation = await loadClosedContestCalculation(firestore, getFirebaseContestId())
  return calculation.aggregate
}

export async function publishClosedContestResults(): Promise<void> {
  const firestore = await getFirebaseFirestore()
  const contestId = getFirebaseContestId()
  const calculation = await loadClosedContestCalculation(firestore, contestId)
  const { doc, runTransaction, serverTimestamp } = await import('firebase/firestore')
  const contestRef = doc(firestore, 'contests', contestId)
  const resultsRef = doc(firestore, 'contests', contestId, 'results', 'final')

  await runTransaction(firestore, async (transaction) => {
    const contestSnapshot = await transaction.get(contestRef)

    if (!contestSnapshot.exists()) {
      throw new ResultsDataError('No se encontró la edición configurada.')
    }

    const status = ContestStatusSchema.safeParse(contestSnapshot.data().status)

    if (!status.success || status.data !== 'closed') {
      throw new ResultsDataError(
        'La votación cambió durante el recuento. Vuelve a calcular los resultados.',
      )
    }

    const currentVersion = parseContestVersion(contestSnapshot.data().updatedAt)

    if (!sameContestVersion(calculation.contestVersion, currentVersion)) {
      throw new ResultsDataError(
        'La votación cambió durante el recuento. Vuelve a calcular los resultados.',
      )
    }

    transaction.set(resultsRef, {
      ...calculation.aggregate,
      computedAt: serverTimestamp(),
      publishedAt: serverTimestamp(),
      votingMode: 'ranking',
    })
    transaction.update(contestRef, { status: 'results', updatedAt: serverTimestamp() })
  })
}

export async function undoResultsPublication(): Promise<void> {
  const firestore = await getFirebaseFirestore()
  const contestId = getFirebaseContestId()
  const { doc, runTransaction, serverTimestamp } = await import('firebase/firestore')
  const contestRef = doc(firestore, 'contests', contestId)
  const resultsRef = doc(firestore, 'contests', contestId, 'results', 'final')

  await runTransaction(firestore, async (transaction) => {
    const contestSnapshot = await transaction.get(contestRef)

    if (!contestSnapshot.exists()) {
      throw new ResultsDataError('No se encontró la edición configurada.')
    }

    const status = ContestStatusSchema.safeParse(contestSnapshot.data().status)

    if (!status.success) {
      throw new ResultsDataError('El estado del concurso tiene un formato inválido.')
    }

    if (status.data === 'closed') {
      return
    }

    if (status.data !== 'results') {
      throw new ResultsDataError('Solo se puede retirar una publicación de resultados.')
    }

    const resultsSnapshot = await transaction.get(resultsRef)

    if (!resultsSnapshot.exists()) {
      throw new ResultsDataError('No se encontró la publicación que se quiere retirar.')
    }

    transaction.delete(resultsRef)
    transaction.update(contestRef, { status: 'closed', updatedAt: serverTimestamp() })
  })
}

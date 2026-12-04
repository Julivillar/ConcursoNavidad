import { getContestGallery, type GalleryParticipant } from '../entries/galleryData'
import { getFirebaseContestId, getFirebaseFirestore } from '../../services/firebase'
import { BallotSchema, type Ballot } from '../../schemas/vote'
import type { ContestStatus } from '../../schemas/contest'
import { createRankingBallot, validateRankingSelection } from './ranking'

export interface VotingPageData {
  contest: { name: string; year: number } | null
  status: ContestStatus | null
  candidates: GalleryParticipant[]
  ballot: Ballot | null
}

export class VotingDataError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'VotingDataError'
  }
}

export async function getVotingPageData(voterId: string): Promise<VotingPageData> {
  const gallery = await getContestGallery()

  if (gallery.status !== 'voting') {
    return {
      contest: gallery.contest,
      status: gallery.status,
      candidates: gallery.participants,
      ballot: null,
    }
  }

  const firestore = await getFirebaseFirestore()
  const contestId = getFirebaseContestId()
  const { doc, getDoc } = await import('firebase/firestore')
  const voteSnapshot = await getDoc(doc(firestore, 'contests', contestId, 'votes', voterId))

  if (!voteSnapshot.exists()) {
    return {
      contest: gallery.contest,
      status: gallery.status,
      candidates: gallery.participants,
      ballot: null,
    }
  }

  const ballot = BallotSchema.safeParse(voteSnapshot.data())

  if (!ballot.success || ballot.data.voterId !== voterId) {
    throw new VotingDataError('Tu papeleta guardada tiene un formato inválido.')
  }

  return {
    contest: gallery.contest,
    status: gallery.status,
    candidates: gallery.participants,
    ballot: ballot.data,
  }
}

export async function saveRankingBallot(
  voterId: string,
  eligibleCandidateIds: string[],
  selection: unknown,
): Promise<void> {
  const errors = validateRankingSelection(voterId, eligibleCandidateIds, selection)

  if (errors.length > 0) {
    throw new VotingDataError(errors[0])
  }

  const firestore = await getFirebaseFirestore()
  const contestId = getFirebaseContestId()
  const { doc, runTransaction, serverTimestamp } = await import('firebase/firestore')
  const contestRef = doc(firestore, 'contests', contestId)
  const ballotRef = doc(firestore, 'contests', contestId, 'votes', voterId)
  const progressRef = doc(firestore, 'contests', contestId, 'votingProgress', voterId)
  const ballot = createRankingBallot(voterId, selection)

  await runTransaction(firestore, async (transaction) => {
    const contestSnapshot = await transaction.get(contestRef)

    if (!contestSnapshot.exists() || contestSnapshot.data().status !== 'voting') {
      throw new VotingDataError('La votación ya no está abierta.')
    }

    transaction.set(ballotRef, { ...ballot, updatedAt: serverTimestamp() })
    transaction.set(progressRef, { submitted: true })
  })
}

import { z } from 'zod'
import { MemberSchema } from '../../schemas/member'
import { ContestStatusSchema, type ContestStatus } from '../../schemas/contest'
import { getFirebaseContestId, getFirebaseFirestore } from '../../services/firebase'
import { getParticipantPhotoSources } from '../entries/participantPhotos'
import type { FirestoreDocumentData } from '../entries/galleryData'

const AdminContestSchema = z.object({
  name: z.string().trim().min(1).max(120),
  year: z.number().int().min(2000),
  status: ContestStatusSchema,
})

const VotingProgressSchema = z.object({ submitted: z.literal(true) })

export interface AdminContestOverview {
  contest: { name: string; year: number; status: ContestStatus } | null
  participants: { userId: string; displayName: string; hasVoted: boolean | null }[]
  eligibleParticipantCount: number
  activeMemberCount: number
  submittedVoteCount: number
  pendingVoteCount: number
  readyToOpen: boolean
}

export class AdminContestError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AdminContestError'
  }
}

export function parseAdminContestOverview(
  contestData: unknown | null,
  memberDocuments: FirestoreDocumentData[],
  progressDocuments: FirestoreDocumentData[] = [],
): AdminContestOverview {
  if (contestData === null) {
    return {
      contest: null,
      participants: [],
      eligibleParticipantCount: 0,
      activeMemberCount: 0,
      submittedVoteCount: 0,
      pendingVoteCount: 0,
      readyToOpen: false,
    }
  }

  const contest = AdminContestSchema.safeParse(contestData)

  if (!contest.success) {
    throw new AdminContestError('El documento del concurso tiene un formato inválido.')
  }

  const members = memberDocuments.map(({ id, data }) => {
    const result = MemberSchema.safeParse(data)
    if (!result.success) {
      throw new AdminContestError('Una membresía tiene un formato inválido.')
    }
    return { id, ...result.data }
  })
  const activeMembers = members.filter((member) => member.active)
  const eligibleCandidates = activeMembers.filter(
    (member) => getParticipantPhotoSources(member.displayNameSnapshot).length > 0,
  )
  const progress = new Set(
    progressDocuments.map(({ id, data }) => {
      if (!VotingProgressSchema.safeParse(data).success) {
        throw new AdminContestError(
          'Un registro de progreso de votación tiene un formato inválido.',
        )
      }

      return id
    }),
  )
  const submittedVoteCount = activeMembers.filter((member) => progress.has(member.id)).length
  const canReadProgress = contest.data.status === 'voting' || contest.data.status === 'closed'
  const readyToOpen =
    activeMembers.length > 0 &&
    activeMembers.every(
      (member) => eligibleCandidates.filter((candidate) => candidate.id !== member.id).length >= 3,
    )

  return {
    contest: contest.data,
    participants: activeMembers
      .map((member) => ({
        userId: member.id,
        displayName: member.displayNameSnapshot,
        hasVoted: canReadProgress ? progress.has(member.id) : null,
      }))
      .sort((left, right) => left.displayName.localeCompare(right.displayName, 'es')),
    eligibleParticipantCount: eligibleCandidates.length,
    activeMemberCount: activeMembers.length,
    submittedVoteCount,
    pendingVoteCount: activeMembers.length - submittedVoteCount,
    readyToOpen,
  }
}

export async function getAdminContestOverview(): Promise<AdminContestOverview> {
  const firestore = await getFirebaseFirestore()
  const contestId = getFirebaseContestId()
  const { collection, doc, getDoc, getDocs } = await import('firebase/firestore')
  const contestSnapshot = await getDoc(doc(firestore, 'contests', contestId))

  if (!contestSnapshot.exists()) {
    return parseAdminContestOverview(null, [])
  }

  const membersSnapshot = await getDocs(collection(firestore, 'contests', contestId, 'members'))
  const status = ContestStatusSchema.parse(contestSnapshot.data().status)
  const progressSnapshot =
    status === 'voting' || status === 'closed'
      ? await getDocs(collection(firestore, 'contests', contestId, 'votingProgress'))
      : null

  return parseAdminContestOverview(
    contestSnapshot.data(),
    membersSnapshot.docs.map((document) => ({ id: document.id, data: document.data() })),
    progressSnapshot?.docs.map((document) => ({ id: document.id, data: document.data() })) ?? [],
  )
}

export async function openVoting(): Promise<void> {
  const firestore = await getFirebaseFirestore()
  const contestId = getFirebaseContestId()
  const { collection, doc, getDocs, runTransaction, serverTimestamp } =
    await import('firebase/firestore')
  const contestRef = doc(firestore, 'contests', contestId)
  const membersSnapshot = await getDocs(collection(firestore, 'contests', contestId, 'members'))
  const members = membersSnapshot.docs.map((document) => {
    const parsedMember = MemberSchema.safeParse(document.data())

    if (!parsedMember.success) {
      throw new AdminContestError('Una membresía tiene un formato inválido.')
    }

    return { id: document.id, ...parsedMember.data }
  })
  await runTransaction(firestore, async (transaction) => {
    const contestSnapshot = await transaction.get(contestRef)

    if (!contestSnapshot.exists() || contestSnapshot.data().status !== 'submission') {
      throw new AdminContestError('El concurso ya no está en la fase de preparación.')
    }

    const readiness = parseAdminContestOverview(
      contestSnapshot.data(),
      members.map(({ id, role, active, displayNameSnapshot }) => ({
        id,
        data: { role, active, displayNameSnapshot },
      })),
    )

    if (!readiness.readyToOpen) {
      throw new AdminContestError(
        'Para abrir la votación, cada miembro debe tener al menos tres participantes distintos con fotos.',
      )
    }

    transaction.update(contestRef, { status: 'voting', updatedAt: serverTimestamp() })
  })
}

export async function startPreparation(): Promise<void> {
  await transitionContestStatus('draft', 'submission')
}

export async function changeVotingStatus(
  currentStatus: 'voting' | 'closed',
  nextStatus: 'voting' | 'closed',
): Promise<void> {
  await transitionContestStatus(currentStatus, nextStatus)
}

async function transitionContestStatus(
  currentStatus: ContestStatus,
  nextStatus: ContestStatus,
): Promise<void> {
  const firestore = await getFirebaseFirestore()
  const contestId = getFirebaseContestId()
  const { doc, runTransaction, serverTimestamp } = await import('firebase/firestore')
  const contestRef = doc(firestore, 'contests', contestId)

  await runTransaction(firestore, async (transaction) => {
    const contestSnapshot = await transaction.get(contestRef)

    if (!contestSnapshot.exists()) {
      throw new AdminContestError(
        'El estado del concurso cambió. Actualiza la página e inténtalo de nuevo.',
      )
    }

    const actualStatus = contestSnapshot.data().status
    if (nextStatus === 'closed' && actualStatus === 'closed') {
      return
    }

    if (actualStatus !== currentStatus) {
      throw new AdminContestError(
        'El estado del concurso cambió. Actualiza la página e inténtalo de nuevo.',
      )
    }

    transaction.update(contestRef, { status: nextStatus, updatedAt: serverTimestamp() })
  })
}

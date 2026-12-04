import { z } from 'zod'
import { MemberSchema } from '../../schemas/member'
import { ContestStatusSchema, type ContestStatus } from '../../schemas/contest'
import { getFirebaseContestId, getFirebaseFirestore } from '../../services/firebase'
import { getParticipantPhotoSources } from './participantPhotos'

export interface GalleryParticipant {
  userId: string
  displayName: string
  photoSources: string[]
}

export interface ContestGallery {
  contest: { name: string; year: number } | null
  status: ContestStatus | null
  participants: GalleryParticipant[]
}

export interface FirestoreDocumentData {
  id: string
  data: unknown
}

export class GalleryDataError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'GalleryDataError'
  }
}

const ContestPhaseSchema = z.object({
  name: z.string().trim().min(1).max(120),
  year: z.number().int().min(2000),
  status: ContestStatusSchema,
})

export function buildGalleryParticipants(
  status: ContestStatus,
  memberDocuments: FirestoreDocumentData[],
): GalleryParticipant[] {
  const isVotingOrLater = status === 'voting' || status === 'closed' || status === 'results'

  return memberDocuments
    .map((document) => {
      const member = MemberSchema.safeParse(document.data)

      if (!member.success) {
        throw new GalleryDataError('Una membresía tiene un formato inválido.')
      }

      if (!member.data.active) {
        return null
      }

      const photoSources = getParticipantPhotoSources(member.data.displayNameSnapshot)

      if (isVotingOrLater && photoSources.length === 0) {
        return null
      }

      return {
        userId: document.id,
        displayName: member.data.displayNameSnapshot,
        photoSources,
      }
    })
    .filter((participant) => participant !== null)
    .sort((left, right) => left.displayName.localeCompare(right.displayName, 'es'))
}

export async function getContestGallery(): Promise<ContestGallery> {
  const firestore = await getFirebaseFirestore()
  const contestId = getFirebaseContestId()
  const { collection, doc, getDoc, getDocs } = await import('firebase/firestore')
  const contestSnapshot = await getDoc(doc(firestore, 'contests', contestId))

  if (!contestSnapshot.exists()) {
    return { contest: null, status: null, participants: [] }
  }

  const parsedContest = ContestPhaseSchema.safeParse(contestSnapshot.data())

  if (!parsedContest.success) {
    throw new GalleryDataError('El documento del concurso tiene un estado inválido.')
  }

  const membersSnapshot = await getDocs(collection(firestore, 'contests', contestId, 'members'))
  const memberDocuments = membersSnapshot.docs.map((document) => ({
    id: document.id,
    data: document.data(),
  }))

  return {
    contest: { name: parsedContest.data.name, year: parsedContest.data.year },
    status: parsedContest.data.status,
    participants: buildGalleryParticipants(parsedContest.data.status, memberDocuments),
  }
}

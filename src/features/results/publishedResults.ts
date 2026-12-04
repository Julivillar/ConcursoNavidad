import { z } from 'zod'
import { ContestStatusSchema } from '../../schemas/contest'
import { MemberSchema } from '../../schemas/member'
import { getFirebaseContestId, getFirebaseFirestore } from '../../services/firebase'
import { getParticipantPhotoSources } from '../entries/participantPhotos'

const publishedResultsSchema = z.object({
  votingMode: z.literal('ranking'),
  totalBallots: z.number().int().min(0).max(7),
  ranking: z
    .array(
      z.object({
        userId: z.string().min(1),
        points: z.number().int().min(0).max(30),
        position: z.number().int().min(1).max(7),
      }),
    )
    .max(7),
})

export async function getPublishedResults() {
  const { collection, doc, getDocFromServer, getDocsFromServer } =
    await import('firebase/firestore')
  const firestore = await getFirebaseFirestore()
  const contestRef = doc(firestore, 'contests', getFirebaseContestId())
  const contest = await getDocFromServer(contestRef)

  if (!contest.exists() || ContestStatusSchema.parse(contest.data().status) !== 'results') {
    return null
  }

  const [results, members] = await Promise.all([
    getDocFromServer(doc(contestRef, 'results', 'final')),
    getDocsFromServer(collection(contestRef, 'members')),
  ])
  const { totalBallots, ranking } = publishedResultsSchema.parse(results.data())
  const namesById = new Map(
    members.docs.map((member) => [
      member.id,
      MemberSchema.parse(member.data()).displayNameSnapshot,
    ]),
  )

  return {
    totalBallots,
    ranking: ranking
      .sort((left, right) => left.position - right.position)
      .map((row) => {
        const name = namesById.get(row.userId)
        return {
          ...row,
          name: name ?? 'Participante',
          photos: name ? getParticipantPhotoSources(name) : [],
        }
      }),
  }
}

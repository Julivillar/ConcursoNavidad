import { BallotSchema, type Ballot } from '../../schemas/vote'
import type { VotingStrategy } from '../voting/strategy'

export interface RankingResultEntry {
  userId: string
  points: number
  count5: number
  count3: number
  count1: number
  position: number
}

export interface RankingAggregate {
  totalBallots: number
  ranking: RankingResultEntry[]
}

export class RankingAggregationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'RankingAggregationError'
  }
}

export function isValidRankingBallot(
  ballot: unknown,
  voterId: string,
  participantIds: readonly string[],
): ballot is Ballot {
  const parsed = BallotSchema.safeParse(ballot)

  if (!parsed.success || parsed.data.voterId !== voterId) {
    return false
  }

  const targets = parsed.data.selections.map(({ targetUserId }) => targetUserId)

  return (
    participantIds.includes(voterId) &&
    new Set(targets).size === targets.length &&
    !targets.includes(voterId) &&
    targets.every((targetId) => participantIds.includes(targetId))
  )
}

export function compareRankingEntries(left: RankingResultEntry, right: RankingResultEntry): number {
  return right.points - left.points || right.count5 - left.count5 || right.count3 - left.count3
}

export function aggregateRankingResults(
  ballots: readonly unknown[],
  participantIds: readonly string[],
): RankingAggregate {
  const participants = new Set(participantIds)

  if (participants.size !== participantIds.length || participantIds.some((id) => !id)) {
    throw new RankingAggregationError('La lista de miembros del concurso no es válida.')
  }

  const scores = new Map(
    participantIds.map((userId) => [
      userId,
      { userId, points: 0, count5: 0, count3: 0, count1: 0, position: 0 },
    ]),
  )
  const voterIds = new Set<string>()

  for (const ballotData of ballots) {
    const parsed = BallotSchema.safeParse(ballotData)

    if (!parsed.success || !participants.has(parsed.data.voterId)) {
      throw new RankingAggregationError('Una papeleta tiene un formato o autor inválido.')
    }

    const ballot = parsed.data

    if (
      voterIds.has(ballot.voterId) ||
      !isValidRankingBallot(ballot, ballot.voterId, participantIds)
    ) {
      throw new RankingAggregationError('Una papeleta incumple las reglas del ranking.')
    }

    voterIds.add(ballot.voterId)

    for (const selection of ballot.selections) {
      const score = scores.get(selection.targetUserId)

      if (!score) {
        throw new RankingAggregationError('Una papeleta contiene un destinatario no válido.')
      }

      score.points += selection.value
      if (selection.value === 5) score.count5 += 1
      if (selection.value === 3) score.count3 += 1
      if (selection.value === 1) score.count1 += 1
    }
  }

  const orderedScores = [...scores.values()].sort(
    (left, right) => compareRankingEntries(left, right) || left.userId.localeCompare(right.userId),
  )
  let position = 1

  for (let index = 0; index < orderedScores.length; index += 1) {
    if (index > 0 && compareRankingEntries(orderedScores[index - 1], orderedScores[index]) !== 0) {
      position = index + 1
    }

    orderedScores[index].position = position
  }

  return { totalBallots: voterIds.size, ranking: orderedScores }
}

export const rankingStrategy: VotingStrategy<Ballot, RankingAggregate, RankingResultEntry> = {
  mode: 'ranking',
  validateBallot: isValidRankingBallot,
  aggregate: aggregateRankingResults,
  compareResults: compareRankingEntries,
}

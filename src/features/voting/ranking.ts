import { z } from 'zod'
import { BallotSchema, type Ballot } from '../../schemas/vote'

export const RankingSelectionSchema = z.tuple([
  z.string().min(1),
  z.string().min(1),
  z.string().min(1),
])

export function validateRankingSelection(
  voterId: string,
  candidateIds: string[],
  selection: unknown,
): string[] {
  const parsedSelection = RankingSelectionSchema.safeParse(selection)

  if (!parsedSelection.success) {
    return ['Selecciona tres participantes para completar la papeleta.']
  }

  const selectedIds = parsedSelection.data

  if (new Set(selectedIds).size !== selectedIds.length) {
    return ['Cada posición debe corresponder a una persona distinta.']
  }

  if (selectedIds.includes(voterId)) {
    return ['No puedes votarte a ti.']
  }

  if (selectedIds.some((userId) => !candidateIds.includes(userId))) {
    return ['Solo puedes votar por participantes con fotos disponibles.']
  }

  return []
}

export function createRankingBallot(voterId: string, selection: unknown): Ballot {
  const selectedIds = RankingSelectionSchema.parse(selection)

  return BallotSchema.parse({
    voterId,
    mode: 'ranking',
    selections: [
      { targetUserId: selectedIds[0], value: 5 },
      { targetUserId: selectedIds[1], value: 3 },
      { targetUserId: selectedIds[2], value: 1 },
    ],
  })
}

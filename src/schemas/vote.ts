import { z } from 'zod'

export const VoteSelectionSchema = z.object({
  targetUserId: z.string().min(1),
  value: z.union([z.literal(5), z.literal(3), z.literal(1)]),
})

export const BallotSchema = z.object({
  voterId: z.string().min(1),
  mode: z.literal('ranking'),
  selections: z.tuple([
    VoteSelectionSchema.extend({ value: z.literal(5) }),
    VoteSelectionSchema.extend({ value: z.literal(3) }),
    VoteSelectionSchema.extend({ value: z.literal(1) }),
  ]),
})

export type Ballot = z.infer<typeof BallotSchema>
export type VoteSelection = z.infer<typeof VoteSelectionSchema>

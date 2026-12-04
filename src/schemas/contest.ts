import { z } from 'zod'

export const ContestStatusSchema = z.enum(['draft', 'submission', 'voting', 'closed', 'results'])

export const ContestSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    year: z.number().int().min(2000),
    status: ContestStatusSchema,
    votingMode: z.literal('ranking'),
    maxParticipants: z.literal(7),
    maxPhotosPerUser: z.literal(2),
    rankingPoints: z.tuple([z.literal(5), z.literal(3), z.literal(1)]),
    allowSelfVoting: z.literal(false),
    allowVoteEditing: z.literal(true),
  })
  .strict()

export type ContestStatus = z.infer<typeof ContestStatusSchema>
export type Contest = z.infer<typeof ContestSchema>

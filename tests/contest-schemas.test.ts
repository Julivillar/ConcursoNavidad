import { describe, expect, it } from 'vitest'
import { ContestSchema } from '../src/schemas/contest'

const contest = {
  name: 'Concursazo navideño',
  year: 2026,
  status: 'draft',
  votingMode: 'ranking',
  maxParticipants: 7,
  maxPhotosPerUser: 2,
  rankingPoints: [5, 3, 1],
  allowSelfVoting: false,
  allowVoteEditing: true,
} as const

describe('ContestSchema', () => {
  it('accepts the configured 2026 ranking contest', () => {
    expect(ContestSchema.safeParse(contest).success).toBe(true)
  })

  it('rejects unsupported statuses and changed ranking rules', () => {
    expect(ContestSchema.safeParse({ ...contest, status: 'published' }).success).toBe(false)
    expect(ContestSchema.safeParse({ ...contest, rankingPoints: [3, 2, 1] }).success).toBe(false)
  })
})

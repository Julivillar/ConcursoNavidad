import { describe, expect, it } from 'vitest'
import { createRankingBallot, validateRankingSelection } from '../src/features/voting/ranking'

describe('ranking ballot', () => {
  const candidates = ['candidate-1', 'candidate-2', 'candidate-3', 'candidate-4']

  it('creates a complete ballot with exact 5/3/1 point values', () => {
    expect(createRankingBallot('voter-1', candidates.slice(0, 3))).toEqual({
      voterId: 'voter-1',
      mode: 'ranking',
      selections: [
        { targetUserId: 'candidate-1', value: 5 },
        { targetUserId: 'candidate-2', value: 3 },
        { targetUserId: 'candidate-3', value: 1 },
      ],
    })
  })

  it('rejects missing, duplicate, self, and ineligible choices', () => {
    expect(
      validateRankingSelection('voter-1', candidates, ['', 'candidate-2', 'candidate-3']),
    ).not.toHaveLength(0)
    expect(
      validateRankingSelection('voter-1', candidates, [
        'candidate-1',
        'candidate-1',
        'candidate-3',
      ]),
    ).not.toHaveLength(0)
    expect(
      validateRankingSelection('voter-1', candidates, ['voter-1', 'candidate-2', 'candidate-3']),
    ).not.toHaveLength(0)
    expect(
      validateRankingSelection('voter-1', candidates, ['candidate-1', 'candidate-2', 'unknown']),
    ).not.toHaveLength(0)
  })
})

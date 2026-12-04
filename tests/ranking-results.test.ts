import { describe, expect, it } from 'vitest'
import {
  aggregateRankingResults,
  compareRankingEntries,
  isValidRankingBallot,
  RankingAggregationError,
  rankingStrategy,
} from '../src/features/results/rankingResults'

const participants = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7']

function ballot(voterId: string, targets: [string, string, string]) {
  return {
    voterId,
    mode: 'ranking',
    selections: [
      { targetUserId: targets[0], value: 5 },
      { targetUserId: targets[1], value: 3 },
      { targetUserId: targets[2], value: 1 },
    ],
  }
}

describe('ranking results', () => {
  it('aggregates seven complete ballots into 63 points with a 30-point maximum', () => {
    const ballots = [
      ballot('p1', ['p2', 'p3', 'p4']),
      ballot('p2', ['p1', 'p3', 'p4']),
      ballot('p3', ['p1', 'p2', 'p4']),
      ballot('p4', ['p1', 'p2', 'p3']),
      ballot('p5', ['p1', 'p2', 'p3']),
      ballot('p6', ['p1', 'p2', 'p3']),
      ballot('p7', ['p1', 'p2', 'p3']),
    ]

    const result = aggregateRankingResults(ballots, participants)
    const totalPoints = result.ranking.reduce((total, entry) => total + entry.points, 0)

    expect(result.totalBallots).toBe(7)
    expect(totalPoints).toBe(63)
    expect(Math.max(...result.ranking.map(({ points }) => points))).toBe(30)
    expect(result.ranking.find(({ userId }) => userId === 'p1')).toMatchObject({
      points: 30,
      count5: 6,
      position: 1,
    })
  })

  it('includes members with zero points and shares their ranking position', () => {
    const result = aggregateRankingResults([], participants)

    expect(result.totalBallots).toBe(0)
    expect(result.ranking).toHaveLength(7)
    expect(
      result.ranking.every(
        ({ points, count5, count3, count1, position }) =>
          points === 0 && count5 === 0 && count3 === 0 && count1 === 0 && position === 1,
      ),
    ).toBe(true)
  })

  it('breaks ties by count5, then count3, and shares unresolved positions', () => {
    const count5Result = aggregateRankingResults(
      [
        ballot('p1', ['p6', 'p2', 'p3']),
        ballot('p2', ['p3', 'p4', 'p6']),
        ballot('p3', ['p1', 'p7', 'p2']),
        ballot('p4', ['p1', 'p7', 'p2']),
        ballot('p5', ['p1', 'p2', 'p3']),
      ],
      participants,
    )
    const p6ByCount5 = count5Result.ranking.find(({ userId }) => userId === 'p6')
    const p7ByCount5 = count5Result.ranking.find(({ userId }) => userId === 'p7')
    expect(p6ByCount5).toMatchObject({ points: 6, count5: 1 })
    expect(p7ByCount5).toMatchObject({ points: 6, count5: 0 })
    expect(p6ByCount5?.position).toBeLessThan(p7ByCount5?.position ?? 0)

    const count3Result = aggregateRankingResults(
      [
        ballot('p1', ['p6', 'p2', 'p7']),
        ballot('p2', ['p3', 'p6', 'p7']),
        ballot('p3', ['p7', 'p1', 'p2']),
        ballot('p4', ['p1', 'p2', 'p7']),
      ],
      participants,
    )
    const p1 = count3Result.ranking.find(({ userId }) => userId === 'p1')
    const p6 = count3Result.ranking.find(({ userId }) => userId === 'p6')
    const p7 = count3Result.ranking.find(({ userId }) => userId === 'p7')
    expect(p1).toMatchObject({ points: 8, count5: 1, count3: 1, position: 1 })
    expect(p6).toMatchObject({ points: 8, count5: 1, count3: 1, position: 1 })
    expect(p7).toMatchObject({ points: 8, count5: 1, count3: 0, position: 3 })
  })

  it('rejects incomplete or invalid ballots instead of silently counting them', () => {
    expect(() =>
      aggregateRankingResults(
        [{ voterId: 'p1', mode: 'ranking', selections: [{ targetUserId: 'p2', value: 5 }] }],
        participants,
      ),
    ).toThrow(RankingAggregationError)

    expect(isValidRankingBallot(ballot('p1', ['p1', 'p2', 'p3']), 'p1', participants)).toBe(false)
    expect(isValidRankingBallot(ballot('p1', ['p2', 'p2', 'p3']), 'p1', participants)).toBe(false)
    expect(isValidRankingBallot(ballot('p1', ['p2', 'p3', 'unknown']), 'p1', participants)).toBe(
      false,
    )
    expect(rankingStrategy.mode).toBe('ranking')
    expect(
      compareRankingEntries(
        { userId: 'a', points: 8, count5: 1, count3: 1, count1: 0, position: 0 },
        { userId: 'b', points: 8, count5: 1, count3: 0, count1: 3, position: 0 },
      ),
    ).toBeLessThan(0)
  })
})

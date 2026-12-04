import { describe, expect, it, vi } from 'vitest'
import { parseAdminContestOverview } from '../src/features/admin/adminContest'

vi.mock('../src/features/entries/participantPhotos', () => ({
  getParticipantPhotoSources: (name: string) => (name === 'without-photo' ? [] : ['/photo']),
}))

const contest = { name: 'Concurso', year: 2026, status: 'submission' }
const members = ['juli', 'malu', 'marco', 'andrea'].map((name) => ({
  id: name,
  data: { role: 'participant', active: true, displayNameSnapshot: name },
}))

describe('parseAdminContestOverview', () => {
  it('requires three other participants with photos for every active voter', () => {
    const overview = parseAdminContestOverview(contest, members)
    expect(overview.readyToOpen).toBe(true)
    expect(overview.participants.every(({ hasVoted }) => hasVoted === null)).toBe(true)

    const oneWithoutPhotos = members.map((member, index) =>
      index === 0
        ? { ...member, data: { ...member.data, displayNameSnapshot: 'without-photo' } }
        : member,
    )
    expect(parseAdminContestOverview(contest, oneWithoutPhotos).readyToOpen).toBe(false)
  })

  it('counts completed voting progress only for active members', () => {
    const overview = parseAdminContestOverview({ ...contest, status: 'voting' }, members, [
      { id: 'juli', data: { submitted: true } },
      { id: 'malu', data: { submitted: true } },
      { id: 'not-a-member', data: { submitted: true } },
    ])

    expect(overview.submittedVoteCount).toBe(2)
    expect(overview.pendingVoteCount).toBe(2)
    expect(overview.participants.find(({ userId }) => userId === 'juli')).toMatchObject({
      displayName: 'juli',
      hasVoted: true,
    })
    expect(overview.participants.find(({ userId }) => userId === 'marco')?.hasVoted).toBe(false)
    expect(overview.participants.some(({ userId }) => userId === 'not-a-member')).toBe(false)
  })
})

import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AdminPage } from '../src/pages/AdminPage'

const { changeVotingStatusMock, getAdminContestOverviewMock, openVotingMock } = vi.hoisted(() => ({
  changeVotingStatusMock: vi.fn(),
  getAdminContestOverviewMock: vi.fn(),
  openVotingMock: vi.fn(),
}))

vi.mock('../src/features/admin/adminContest', () => ({
  changeVotingStatus: changeVotingStatusMock,
  getAdminContestOverview: getAdminContestOverviewMock,
  openVoting: openVotingMock,
}))

describe('AdminPage', () => {
  beforeEach(() => {
    changeVotingStatusMock.mockReset().mockResolvedValue(undefined)
    getAdminContestOverviewMock.mockReset()
    openVotingMock.mockReset().mockResolvedValue(undefined)
  })

  it('keeps voting open until the administrator confirms closure with a pending-vote warning', async () => {
    getAdminContestOverviewMock
      .mockResolvedValueOnce({
        contest: { name: 'Concurso', year: 2026, status: 'voting' },
        eligibleParticipantCount: 6,
        activeMemberCount: 7,
        submittedVoteCount: 3,
        pendingVoteCount: 4,
        readyToOpen: true,
      })
      .mockResolvedValueOnce({
        contest: { name: 'Concurso', year: 2026, status: 'closed' },
        eligibleParticipantCount: 6,
        activeMemberCount: 7,
        submittedVoteCount: 3,
        pendingVoteCount: 4,
        readyToOpen: true,
      })
    const confirmation = vi.spyOn(window, 'confirm').mockReturnValue(true)

    render(<AdminPage />)

    await userEvent.click(await screen.findByRole('button', { name: 'Cerrar votación' }))

    expect(confirmation).toHaveBeenCalledWith(
      '4 de 7 miembros aún no han votado. ¿Quieres cerrar la votación?',
    )
    expect(changeVotingStatusMock).toHaveBeenCalledWith('voting', 'closed')
    expect(await screen.findByRole('button', { name: 'Reabrir votación' })).toBeInTheDocument()

    confirmation.mockRestore()
  })

  it('does not open voting until there are enough eligible candidates', async () => {
    getAdminContestOverviewMock.mockResolvedValue({
      contest: { name: 'Concurso', year: 2026, status: 'submission' },
      eligibleParticipantCount: 2,
      activeMemberCount: 7,
      submittedVoteCount: 0,
      pendingVoteCount: 7,
      readyToOpen: false,
    })

    render(<AdminPage />)

    expect(await screen.findByRole('button', { name: 'Abrir votación' })).toBeDisabled()
  })
})

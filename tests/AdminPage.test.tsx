import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AdminPage } from '../src/pages/AdminPage'

const {
  changeVotingStatusMock,
  getAdminContestOverviewMock,
  openVotingMock,
  publishClosedContestResultsMock,
  startPreparationMock,
  undoResultsPublicationMock,
} = vi.hoisted(() => ({
  changeVotingStatusMock: vi.fn(),
  getAdminContestOverviewMock: vi.fn(),
  openVotingMock: vi.fn(),
  publishClosedContestResultsMock: vi.fn(),
  startPreparationMock: vi.fn(),
  undoResultsPublicationMock: vi.fn(),
}))

vi.mock('../src/features/admin/adminContest', () => ({
  changeVotingStatus: changeVotingStatusMock,
  getAdminContestOverview: getAdminContestOverviewMock,
  openVoting: openVotingMock,
  startPreparation: startPreparationMock,
}))

vi.mock('../src/features/results/resultsData', () => ({
  publishClosedContestResults: publishClosedContestResultsMock,
  undoResultsPublication: undoResultsPublicationMock,
}))

describe('AdminPage', () => {
  beforeEach(() => {
    changeVotingStatusMock.mockReset().mockResolvedValue(undefined)
    getAdminContestOverviewMock.mockReset()
    openVotingMock.mockReset().mockResolvedValue(undefined)
    publishClosedContestResultsMock.mockReset().mockResolvedValue(undefined)
    startPreparationMock.mockReset().mockResolvedValue(undefined)
    undoResultsPublicationMock.mockReset().mockResolvedValue(undefined)
  })

  it('starts preparation from the initial draft phase', async () => {
    getAdminContestOverviewMock
      .mockResolvedValueOnce({
        contest: { name: 'Concurso', year: 2026, status: 'draft' },
        participants: [],
        eligibleParticipantCount: 7,
        activeMemberCount: 7,
        submittedVoteCount: 0,
        pendingVoteCount: 7,
        readyToOpen: false,
      })
      .mockResolvedValueOnce({
        contest: { name: 'Concurso', year: 2026, status: 'submission' },
        participants: [],
        eligibleParticipantCount: 7,
        activeMemberCount: 7,
        submittedVoteCount: 0,
        pendingVoteCount: 7,
        readyToOpen: true,
      })

    render(<AdminPage />)

    await userEvent.click(await screen.findByRole('button', { name: 'Iniciar preparativos' }))

    expect(startPreparationMock).toHaveBeenCalledOnce()
    expect(await screen.findByRole('button', { name: 'Abrir votación' })).toBeInTheDocument()
  })

  it('keeps voting open until the administrator confirms closure with a pending-vote warning', async () => {
    getAdminContestOverviewMock
      .mockResolvedValueOnce({
        contest: { name: 'Concurso', year: 2026, status: 'voting' },
        participants: [
          { userId: 'member-a', displayName: 'Miembro A', hasVoted: true },
          { userId: 'member-b', displayName: 'Miembro B', hasVoted: false },
        ],
        eligibleParticipantCount: 6,
        activeMemberCount: 7,
        submittedVoteCount: 3,
        pendingVoteCount: 4,
        readyToOpen: true,
      })
      .mockResolvedValueOnce({
        contest: { name: 'Concurso', year: 2026, status: 'closed' },
        participants: [
          { userId: 'member-a', displayName: 'Miembro A', hasVoted: true },
          { userId: 'member-b', displayName: 'Miembro B', hasVoted: false },
        ],
        eligibleParticipantCount: 6,
        activeMemberCount: 7,
        submittedVoteCount: 3,
        pendingVoteCount: 4,
        readyToOpen: true,
      })
    const confirmation = vi.spyOn(window, 'confirm').mockReturnValue(true)

    render(<AdminPage />)

    expect(await screen.findByText('Miembro A')).toBeInTheDocument()
    expect(screen.getByText('Ha votado')).toBeInTheDocument()
    expect(screen.getByText('Sin votar')).toBeInTheDocument()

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
      participants: [],
      eligibleParticipantCount: 2,
      activeMemberCount: 7,
      submittedVoteCount: 0,
      pendingVoteCount: 7,
      readyToOpen: false,
    })

    render(<AdminPage />)

    expect(await screen.findByRole('button', { name: 'Abrir votación' })).toBeDisabled()
  })

  it('publishes the results only after confirmation', async () => {
    getAdminContestOverviewMock
      .mockResolvedValueOnce({
        contest: { name: 'Concurso', year: 2026, status: 'closed' },
        participants: [],
        eligibleParticipantCount: 7,
        activeMemberCount: 7,
        submittedVoteCount: 7,
        pendingVoteCount: 0,
        readyToOpen: true,
      })
      .mockResolvedValueOnce({
        contest: { name: 'Concurso', year: 2026, status: 'results' },
        participants: [],
        eligibleParticipantCount: 7,
        activeMemberCount: 7,
        submittedVoteCount: 7,
        pendingVoteCount: 0,
        readyToOpen: true,
      })
    const confirmation = vi
      .spyOn(window, 'confirm')
      .mockReturnValueOnce(false)
      .mockReturnValueOnce(true)

    render(<AdminPage />)

    await userEvent.click(await screen.findByRole('button', { name: 'Ver resultados' }))

    expect(publishClosedContestResultsMock).not.toHaveBeenCalled()

    await userEvent.click(screen.getByRole('button', { name: 'Ver resultados' }))

    expect(confirmation).toHaveBeenCalledWith(
      '¿Publicar los resultados? Después podrás retirar la publicación desde administración.',
    )
    expect(confirmation).toHaveBeenCalledTimes(2)
    expect(publishClosedContestResultsMock).toHaveBeenCalledOnce()
    expect(await screen.findByRole('button', { name: 'Deshacer publicación' })).toBeInTheDocument()

    confirmation.mockRestore()
  })

  it('can undo publication and return to closed before reopening voting', async () => {
    getAdminContestOverviewMock
      .mockResolvedValueOnce({
        contest: { name: 'Concurso', year: 2026, status: 'results' },
        participants: [],
        eligibleParticipantCount: 7,
        activeMemberCount: 7,
        submittedVoteCount: 7,
        pendingVoteCount: 0,
        readyToOpen: true,
      })
      .mockResolvedValueOnce({
        contest: { name: 'Concurso', year: 2026, status: 'closed' },
        participants: [],
        eligibleParticipantCount: 7,
        activeMemberCount: 7,
        submittedVoteCount: 7,
        pendingVoteCount: 0,
        readyToOpen: true,
      })
    const confirmation = vi
      .spyOn(window, 'confirm')
      .mockReturnValueOnce(false)
      .mockReturnValueOnce(true)

    render(<AdminPage />)

    await userEvent.click(await screen.findByRole('button', { name: 'Deshacer publicación' }))
    expect(undoResultsPublicationMock).not.toHaveBeenCalled()

    await userEvent.click(screen.getByRole('button', { name: 'Deshacer publicación' }))

    expect(confirmation).toHaveBeenCalledWith(
      'Se retirará la clasificación publicada y la edición volverá a cerrada. Después podrás reabrir la votación. ¿Continuar?',
    )
    expect(undoResultsPublicationMock).toHaveBeenCalledOnce()
    expect(await screen.findByRole('button', { name: 'Reabrir votación' })).toBeInTheDocument()

    confirmation.mockRestore()
  })
})

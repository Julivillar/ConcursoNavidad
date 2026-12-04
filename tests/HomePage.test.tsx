import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { HomePage } from '../src/pages/HomePage'

const { getVotingPageDataMock, saveRankingBallotMock, useAuthMock } = vi.hoisted(() => ({
  getVotingPageDataMock: vi.fn(),
  saveRankingBallotMock: vi.fn(),
  useAuthMock: vi.fn(),
}))

vi.mock('../src/features/voting/votingData', () => ({
  getVotingPageData: getVotingPageDataMock,
  saveRankingBallot: saveRankingBallotMock,
}))

vi.mock('../src/features/auth/authContext', () => ({
  useAuth: useAuthMock,
}))

const participants = [
  { userId: 'voter', displayName: 'Tú', photoSources: ['/you.png'] },
  { userId: 'one', displayName: 'Ana', photoSources: ['/ana.png'] },
  { userId: 'two', displayName: 'Beto', photoSources: ['/beto.png'] },
  { userId: 'three', displayName: 'Clara', photoSources: ['/clara.png'] },
]
const contest = { name: 'Concursazo navideño', year: 2026 }
const submissionData = { contest, status: 'submission', candidates: participants, ballot: null }

describe('HomePage', () => {
  beforeEach(() => {
    getVotingPageDataMock.mockReset()
    saveRankingBallotMock.mockReset().mockResolvedValue(undefined)
    useAuthMock.mockReturnValue({
      user: { uid: 'voter' },
      profile: { name: 'Tú' },
      member: { displayNameSnapshot: 'Tú' },
    })
  })

  it('shows the participant carousel on home without candidature actions', async () => {
    getVotingPageDataMock.mockResolvedValue(submissionData)

    render(<HomePage />)

    expect(await screen.findByText('Preparativos')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Tú' })).toBeInTheDocument()
    expect(screen.queryByText(/candidatura/i)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /confirmar candidatura/i })).not.toBeInTheDocument()
  })

  it('shows a placeholder for a participant without a configured photo', async () => {
    getVotingPageDataMock.mockResolvedValue({
      ...submissionData,
      candidates: [{ userId: 'voter', displayName: 'Tú', photoSources: [] }],
    })

    render(<HomePage />)

    expect(await screen.findByRole('img', { name: 'Foto pendiente de Tú' })).toBeInTheDocument()
  })

  it('wraps to the last and first participants at either end of the carousel', async () => {
    getVotingPageDataMock.mockResolvedValue(submissionData)
    const user = userEvent.setup()

    render(<HomePage />)

    await screen.findByText('Preparativos')
    await user.click(screen.getByRole('button', { name: 'Participante anterior' }))
    expect(screen.getByRole('heading', { name: 'Clara' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Participante siguiente' }))
    expect(screen.getByRole('heading', { name: 'Tú' })).toBeInTheDocument()
  })

  it('assigns points while browsing and saves only after explicit confirmation', async () => {
    getVotingPageDataMock.mockResolvedValue({
      ...submissionData,
      status: 'voting',
    })
    const user = userEvent.setup()

    render(<HomePage />)

    await screen.findByText('Votación abierta')
    await user.click(screen.getByRole('button', { name: 'Participante siguiente' }))
    await user.click(screen.getByRole('button', { name: '5 puntos' }))
    await user.click(screen.getByRole('button', { name: 'Participante siguiente' }))
    await user.click(screen.getByRole('button', { name: '3 puntos' }))
    await user.click(screen.getByRole('button', { name: 'Participante siguiente' }))
    await user.click(screen.getByRole('button', { name: '1 punto' }))
    await user.click(screen.getByRole('button', { name: 'Revisar papeleta' }))

    expect(saveRankingBallotMock).not.toHaveBeenCalled()
    expect(screen.getByRole('heading', { name: 'Confirma tu papeleta' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Confirmar y enviar' }))

    expect(saveRankingBallotMock).toHaveBeenCalledWith(
      'voter',
      ['one', 'two', 'three'],
      ['one', 'two', 'three'],
    )
    expect(await screen.findByRole('status')).toHaveTextContent('Papeleta guardada.')
  })

  it('lets a voter replace an existing ballot while voting remains open', async () => {
    getVotingPageDataMock.mockResolvedValue({
      ...submissionData,
      status: 'voting',
      ballot: {
        voterId: 'voter',
        mode: 'ranking',
        selections: [
          { targetUserId: 'one', value: 5 },
          { targetUserId: 'two', value: 3 },
          { targetUserId: 'three', value: 1 },
        ],
      },
    })
    const user = userEvent.setup()

    render(<HomePage />)

    await screen.findByText('Votación abierta')
    await user.click(screen.getByRole('button', { name: 'Participante siguiente' }))
    await user.click(screen.getByRole('button', { name: '5 puntos ✓' }))
    await user.click(screen.getByRole('button', { name: '3 puntos' }))
    await user.click(screen.getByRole('button', { name: 'Participante siguiente' }))
    await user.click(screen.getByRole('button', { name: '5 puntos' }))
    await user.click(screen.getByRole('button', { name: 'Revisar cambios' }))
    await user.click(screen.getByRole('button', { name: 'Confirmar cambios' }))

    expect(saveRankingBallotMock).toHaveBeenCalledWith(
      'voter',
      ['one', 'two', 'three'],
      ['two', 'one', 'three'],
    )
  })

  it('retries loading after an error', async () => {
    getVotingPageDataMock
      .mockRejectedValueOnce(new Error('Firestore unavailable'))
      .mockResolvedValueOnce(submissionData)

    render(<HomePage />)

    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo cargar el concurso.')
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByText('Preparativos')).toBeInTheDocument()
    expect(getVotingPageDataMock).toHaveBeenCalledTimes(2)
  })
})

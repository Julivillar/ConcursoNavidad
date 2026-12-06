import { fireEvent, render, screen } from '@testing-library/react'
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

  it('selects the next card on a horizontal drag and exposes only its photo', async () => {
    getVotingPageDataMock.mockResolvedValue(submissionData)
    render(<HomePage />)

    const track = await screen.findByRole('list', { name: 'Fotos de participantes' })
    const photo = screen.getByRole('button', { name: 'Ampliar foto 1 de Tú' })
    const pointer = { pointerId: 1, isPrimary: true, button: 0 }
    Object.defineProperty(track, 'setPointerCapture', { value: vi.fn() })
    fireEvent.pointerDown(photo, { ...pointer, clientX: 180 })
    fireEvent.pointerMove(photo, { ...pointer, clientX: 100 })
    fireEvent.lostPointerCapture(photo, pointer)
    fireEvent.pointerUp(track, { ...pointer, clientX: 100 })

    expect(screen.getByRole('heading', { name: 'Ana' })).toBeVisible()
    expect(screen.getAllByRole('img')).toHaveLength(1)
    expect(screen.getByRole('img')).toHaveAttribute('src', '/ana.png')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('opens the selected photo in a dialog and closes it from the dialog button', async () => {
    getVotingPageDataMock.mockResolvedValue(submissionData)
    const user = userEvent.setup()
    const { container } = render(<HomePage />)

    const expand = await screen.findByRole('button', { name: 'Ampliar foto 1 de Tú' })
    const dialog = container.querySelector('dialog')!
    Object.defineProperties(dialog, {
      showModal: {
        value: () => {
          dialog.open = true
        },
      },
      close: {
        value: () => {
          dialog.open = false
          fireEvent(dialog, new Event('close'))
        },
      },
    })
    await user.click(expand)

    expect(screen.getByRole('dialog', { name: 'Foto ampliada' })).toBeVisible()
    expect(screen.getByRole('dialog').querySelector('img')).toHaveAttribute('src', '/you.png')

    await user.click(screen.getByRole('button', { name: 'Cerrar foto' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('keeps the ballot visible and saves the first vote directly', async () => {
    getVotingPageDataMock.mockResolvedValue({
      ...submissionData,
      status: 'voting',
    })
    const user = userEvent.setup()

    render(<HomePage />)

    await screen.findByText('Votación abierta')
    expect(screen.getByRole('button', { name: 'Votar' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Participante siguiente' }))
    await user.click(screen.getByRole('button', { name: '5 puntos' }))
    await user.click(screen.getByRole('button', { name: 'Participante siguiente' }))
    await user.click(screen.getByRole('button', { name: '3 puntos' }))
    await user.click(screen.getByRole('button', { name: 'Participante siguiente' }))
    await user.click(screen.getByRole('button', { name: '1 punto' }))
    expect(saveRankingBallotMock).not.toHaveBeenCalled()
    expect(screen.getByRole('region', { name: 'Tu papeleta' })).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Votar' }))

    expect(saveRankingBallotMock).toHaveBeenCalledWith(
      'voter',
      ['one', 'two', 'three'],
      ['one', 'two', 'three'],
    )
    expect(await screen.findByRole('status')).toHaveTextContent('Papeleta guardada.')
  })

  it('replaces an existing ballot only after confirmation on the page', async () => {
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
    await user.click(screen.getByRole('button', { name: 'Votar' }))
    expect(saveRankingBallotMock).not.toHaveBeenCalled()
    expect(screen.getByRole('region', { name: 'Tu papeleta' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Confirmar reemplazo' })).toHaveFocus()

    await user.click(screen.getByRole('button', { name: '5 puntos ✓' }))
    expect(screen.queryByRole('button', { name: 'Confirmar reemplazo' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '5 puntos' }))
    await user.click(screen.getByRole('button', { name: 'Votar' }))
    await user.click(screen.getByRole('button', { name: 'Confirmar reemplazo' }))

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

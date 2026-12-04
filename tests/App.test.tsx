import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import App from '../src/App'

vi.mock('../src/features/voting/votingData', () => ({
  getVotingPageData: vi.fn().mockResolvedValue({
    contest: { name: 'Concursazo navideño', year: 2026 },
    status: 'submission',
    candidates: [],
    ballot: null,
  }),
  saveRankingBallot: vi.fn(),
}))

vi.mock('../src/features/auth/authContext', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/features/auth/authContext')>()

  return {
    ...actual,
    useAuth: () => ({
      user: { uid: 'participant-uid', email: 'participant@example.test' },
      profile: { name: 'Test User', active: true },
      member: { role: 'participant', active: true, displayNameSnapshot: 'Test User' },
      status: 'authenticated',
      error: null,
      signIn: vi.fn(),
      signOut: vi.fn(),
    }),
  }
})

describe('Concursazo navideño', () => {
  it('muestra el layout básico y la navegación', () => {
    render(<App />)

    expect(screen.getByRole('link', { name: /Concursazo navideño/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /Hola, Test User/i })).toBeInTheDocument()
  })

  it('centraliza las fotos y el voto en Inicio', () => {
    render(<App />)

    expect(screen.getByRole('link', { name: 'Inicio' })).toHaveAttribute('href', '/')
    expect(screen.queryByRole('link', { name: 'Galería' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Votar' })).not.toBeInTheDocument()
  })
})

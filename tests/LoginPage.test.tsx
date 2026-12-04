import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { LoginPage } from '../src/pages/LoginPage'

const { signInMock } = vi.hoisted(() => ({ signInMock: vi.fn() }))

vi.mock('../src/features/auth/authContext', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/features/auth/authContext')>()

  return {
    ...actual,
    useAuth: () => ({
      user: null,
      profile: null,
      member: null,
      status: 'unauthenticated',
      error: null,
      signIn: signInMock,
      signOut: vi.fn(),
    }),
  }
})

describe('LoginPage', () => {
  beforeEach(() => {
    signInMock.mockReset()
  })

  it('submits the email and password without exposing a registration flow', async () => {
    const user = userEvent.setup()
    signInMock.mockResolvedValue(undefined)

    render(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<p>Inicio privado</p>} />
        </Routes>
      </MemoryRouter>,
    )

    await user.type(screen.getByLabelText('Correo electrónico'), 'juli@example.com')
    await user.type(screen.getByLabelText('Contraseña'), 'not-a-real-password')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(signInMock).toHaveBeenCalledWith('juli@example.com', 'not-a-real-password')
    expect(await screen.findByText('Inicio privado')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /registr/i })).not.toBeInTheDocument()
  })

  it('shows a safe error when sign-in fails', async () => {
    const user = userEvent.setup()
    signInMock.mockRejectedValue({ code: 'auth/invalid-credential' })

    render(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
        </Routes>
      </MemoryRouter>,
    )

    await user.type(screen.getByLabelText('Correo electrónico'), 'juli@example.com')
    await user.type(screen.getByLabelText('Contraseña'), 'wrong')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudo iniciar sesión. Revisa el correo y la contraseña.',
    )
  })
})

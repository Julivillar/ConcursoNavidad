import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { RequireAuth } from '../src/features/auth/RequireAuth'
import { useAuth } from '../src/features/auth/authContext'

vi.mock('../src/features/auth/authContext', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/features/auth/authContext')>()

  return { ...actual, useAuth: vi.fn() }
})

const mockedUseAuth = vi.mocked(useAuth)

function renderProtectedRoute() {
  return render(
    <MemoryRouter initialEntries={['/private']}>
      <Routes>
        <Route path="/login" element={<p>Acceso</p>} />
        <Route element={<RequireAuth />}>
          <Route path="/private" element={<p>Contenido privado</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}

describe('RequireAuth', () => {
  beforeEach(() => {
    mockedUseAuth.mockReturnValue({
      user: null,
      profile: null,
      member: null,
      status: 'unauthenticated',
      error: null,
      signIn: vi.fn(),
      signOut: vi.fn(),
    })
  })

  it('redirige a login cuando no existe una sesión', () => {
    renderProtectedRoute()

    expect(screen.getByText('Acceso')).toBeInTheDocument()
  })

  it('muestra la vista protegida cuando hay una sesión', () => {
    mockedUseAuth.mockReturnValue({
      user: { email: 'participant@example.test' } as NonNullable<
        ReturnType<typeof useAuth>['user']
      >,
      profile: { name: 'Test User', active: true },
      member: { role: 'participant', active: true, displayNameSnapshot: 'Test User' },
      status: 'authenticated',
      error: null,
      signIn: vi.fn(),
      signOut: vi.fn(),
    })

    renderProtectedRoute()

    expect(screen.getByText('Contenido privado')).toBeInTheDocument()
  })

  it('redirige al login cuando la cuenta no está autorizada por Firestore', () => {
    mockedUseAuth.mockReturnValue({
      user: { email: 'participant@example.test' } as NonNullable<
        ReturnType<typeof useAuth>['user']
      >,
      profile: null,
      member: null,
      status: 'unauthorized',
      error: 'Esta cuenta no está autorizada.',
      signIn: vi.fn(),
      signOut: vi.fn(),
    })

    renderProtectedRoute()

    expect(screen.getByText('Acceso')).toBeInTheDocument()
  })

  it('no muestra la ruta protegida mientras verifica la sesión', () => {
    mockedUseAuth.mockReturnValue({
      user: null,
      profile: null,
      member: null,
      status: 'loading',
      error: null,
      signIn: vi.fn(),
      signOut: vi.fn(),
    })

    renderProtectedRoute()

    expect(screen.getByRole('status')).toHaveTextContent('Comprobando la sesión...')
  })
})

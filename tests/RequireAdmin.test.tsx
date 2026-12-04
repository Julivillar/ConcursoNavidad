import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { RequireAdmin } from '../src/features/auth/RequireAdmin'
import { useAuth } from '../src/features/auth/authContext'

vi.mock('../src/features/auth/authContext', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/features/auth/authContext')>()

  return { ...actual, useAuth: vi.fn() }
})

const mockedUseAuth = vi.mocked(useAuth)

function renderAdminRoute() {
  return render(
    <MemoryRouter initialEntries={['/admin']}>
      <Routes>
        <Route path="/" element={<p>Inicio</p>} />
        <Route element={<RequireAdmin />}>
          <Route path="/admin" element={<p>Administración</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}

describe('RequireAdmin', () => {
  beforeEach(() => {
    mockedUseAuth.mockReturnValue({
      user: null,
      profile: null,
      member: { role: 'participant', active: true, displayNameSnapshot: 'Test User' },
      status: 'authenticated',
      error: null,
      signIn: vi.fn(),
      signOut: vi.fn(),
    })
  })

  it('redirige a participantes fuera de la ruta de administración', () => {
    renderAdminRoute()

    expect(screen.getByText('Inicio')).toBeInTheDocument()
  })

  it('permite al miembro con rol admin llegar a administración', () => {
    mockedUseAuth.mockReturnValue({
      user: null,
      profile: null,
      member: { role: 'admin', active: true, displayNameSnapshot: 'Test Admin' },
      status: 'authenticated',
      error: null,
      signIn: vi.fn(),
      signOut: vi.fn(),
    })

    renderAdminRoute()

    expect(screen.getByText('Administración')).toBeInTheDocument()
  })
})

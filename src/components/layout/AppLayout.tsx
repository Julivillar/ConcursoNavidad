import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { CalendarDays, House, LogIn, LogOut, ShieldCheck } from 'lucide-react'
import { useAuth } from '../../features/auth/authContext'
import { getSignInErrorMessage } from '../../features/auth/authErrors'
import { ErrorState } from '../common/ErrorState'

const navigation = [
  { to: '/', label: 'Inicio', icon: House },
  { to: '/results', label: 'Resultados', icon: CalendarDays },
]

export function AppLayout() {
  const { user, member, status, signOut } = useAuth()
  const navigate = useNavigate()
  const [signOutError, setSignOutError] = useState<string | null>(null)

  async function handleSignOut() {
    setSignOutError(null)

    try {
      await signOut()
      navigate('/login', { replace: true })
    } catch (error) {
      setSignOutError(getSignInErrorMessage(error))
    }
  }

  return (
    <div className="min-h-screen bg-[#f7f3e8] text-[#173f35]">
      <header className="border-b border-[#173f35]/10 bg-[#173f35] text-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <NavLink to="/" className="text-lg font-bold tracking-tight">
            <span aria-hidden="true">🎄 </span>Concursazo navideño
          </NavLink>
          {status === 'authenticated' && user ? (
            <div className="flex items-center gap-2">
              {member?.role === 'admin' && (
                <NavLink
                  to="/admin"
                  className="rounded-full p-2 text-white/80 hover:bg-white/10 hover:text-white"
                  aria-label="Administración"
                >
                  <ShieldCheck size={20} aria-hidden="true" />
                </NavLink>
              )}
              <span className="hidden max-w-40 truncate text-sm text-white/80 sm:inline">
                {user.email}
              </span>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex min-h-10 items-center gap-2 rounded-full bg-[#c94b43] px-3 py-2 text-sm font-semibold"
              >
                <LogOut size={16} aria-hidden="true" />
                Salir
              </button>
            </div>
          ) : (
            <NavLink
              to="/login"
              className="inline-flex items-center gap-2 rounded-full bg-[#c94b43] px-3 py-2 text-sm font-semibold"
            >
              <LogIn size={16} aria-hidden="true" />
              Entrar
            </NavLink>
          )}
        </div>
      </header>

      <main className="mx-auto min-h-[calc(100vh-8rem)] max-w-5xl px-4 py-8">
        {signOutError && <ErrorState message={signOutError} />}
        <Outlet />
      </main>

      {status === 'authenticated' && (
        <nav
          className="sticky bottom-0 border-t border-[#173f35]/10 bg-white/95 px-2 py-2 backdrop-blur sm:hidden"
          aria-label="Navegación principal"
        >
          <div className="grid grid-cols-2">
            {navigation.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg text-xs ${
                    isActive ? 'bg-[#173f35] text-white' : 'text-[#173f35]/75'
                  }`
                }
              >
                <Icon size={18} aria-hidden="true" />
                {label}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </div>
  )
}

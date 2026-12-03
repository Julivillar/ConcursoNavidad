import { NavLink, Outlet } from 'react-router-dom'
import { CalendarDays, GalleryHorizontalEnd, House, Vote, ShieldCheck, LogIn } from 'lucide-react'

const navigation = [
  { to: '/', label: 'Inicio', icon: House },
  { to: '/gallery', label: 'Galería', icon: GalleryHorizontalEnd },
  { to: '/vote', label: 'Votar', icon: Vote },
  { to: '/results', label: 'Resultados', icon: CalendarDays },
]

export function AppLayout() {
  return (
    <div className="min-h-screen bg-[#f7f3e8] text-[#173f35]">
      <header className="border-b border-[#173f35]/10 bg-[#173f35] text-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <NavLink to="/" className="text-lg font-bold tracking-tight">
            <span aria-hidden="true">🎄 </span>Concursazo navideño
          </NavLink>
          <div className="flex items-center gap-2">
            <NavLink
              to="/admin"
              className="rounded-full p-2 text-white/80 hover:bg-white/10 hover:text-white"
              aria-label="Administración"
            >
              <ShieldCheck size={20} aria-hidden="true" />
            </NavLink>
            <NavLink
              to="/login"
              className="inline-flex items-center gap-2 rounded-full bg-[#c94b43] px-3 py-2 text-sm font-semibold"
            >
              <LogIn size={16} aria-hidden="true" />
              Entrar
            </NavLink>
          </div>
        </div>
      </header>

      <main className="mx-auto min-h-[calc(100vh-8rem)] max-w-5xl px-4 py-8">
        <Outlet />
      </main>

      <nav
        className="sticky bottom-0 border-t border-[#173f35]/10 bg-white/95 px-2 py-2 backdrop-blur sm:hidden"
        aria-label="Navegación principal"
      >
        <div className="grid grid-cols-4">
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
    </div>
  )
}

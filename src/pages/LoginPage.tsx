import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../features/auth/authContext'
import { getSignInErrorMessage } from '../features/auth/authErrors'
import { PageHeader } from '../components/common/PageHeader'
import { ErrorState } from '../components/common/ErrorState'
import { LoadingState } from '../components/common/LoadingState'

function getReturnPath(state: unknown) {
  if (
    typeof state === 'object' &&
    state !== null &&
    'from' in state &&
    typeof state.from === 'object' &&
    state.from !== null &&
    'pathname' in state.from &&
    typeof state.from.pathname === 'string' &&
    state.from.pathname.startsWith('/') &&
    !state.from.pathname.startsWith('//')
  ) {
    return state.from.pathname
  }

  return '/'
}

export function LoginPage() {
  const { user, status, error: authError, signIn, signOut } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const returnPath = getReturnPath(location.state)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [signOutError, setSignOutError] = useState<string | null>(null)

  if (user && status === 'authenticated') {
    return <Navigate to={returnPath} replace />
  }

  if (user && status === 'loading') {
    return <LoadingState label="Verificando que tu cuenta pertenece a esta edición..." />
  }

  if (user) {
    async function handleUnauthorizedSignOut() {
      setSignOutError(null)

      try {
        await signOut()
      } catch (signOutFailure) {
        setSignOutError(getSignInErrorMessage(signOutFailure))
      }
    }

    return (
      <>
        <PageHeader
          title="No se pudo validar el acceso"
          description="Revisa el estado de tu cuenta."
        />
        <div className="max-w-md space-y-4 rounded-3xl border border-[#173f35]/10 bg-white p-6 shadow-sm">
          <ErrorState
            message={
              signOutError ??
              authError ??
              'Tu cuenta no está activa o no pertenece a esta edición. Contacta con la organización.'
            }
          />
          <button
            type="button"
            onClick={handleUnauthorizedSignOut}
            className="min-h-12 w-full rounded-xl bg-[#173f35] px-4 py-3 font-semibold text-white"
          >
            Cerrar sesión
          </button>
        </div>
      </>
    )
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setIsSubmitting(true)

    try {
      await signIn(email.trim(), password)
      navigate(returnPath, { replace: true })
    } catch (signInError) {
      setError(getSignInErrorMessage(signInError))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Acceso privado"
        description="Inicia sesión con la cuenta que te ha facilitado la organización."
      />
      <div className="max-w-md rounded-3xl border border-[#173f35]/10 bg-white p-6 shadow-sm">
        <form className="space-y-5" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="email" className="mb-2 block text-sm font-semibold">
              Correo electrónico
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="min-h-12 w-full rounded-xl border border-[#173f35]/20 px-4 outline-none focus:border-[#173f35] focus:ring-2 focus:ring-[#173f35]/20"
            />
          </div>
          <div>
            <label htmlFor="password" className="mb-2 block text-sm font-semibold">
              Contraseña
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="min-h-12 w-full rounded-xl border border-[#173f35]/20 px-4 outline-none focus:border-[#173f35] focus:ring-2 focus:ring-[#173f35]/20"
            />
          </div>
          {(error || (status === 'error' && authError)) && (
            <ErrorState message={error ?? authError ?? 'No se pudo conectar con Firebase.'} />
          )}
          <button
            type="submit"
            disabled={isSubmitting}
            className="min-h-12 w-full rounded-xl bg-[#c94b43] px-4 py-3 font-semibold text-white hover:bg-[#a93c35] disabled:cursor-wait disabled:opacity-60"
          >
            {isSubmitting ? 'Entrando...' : 'Entrar'}
          </button>
          <p className="text-sm text-[#173f35]/70">
            Esta aplicación no ofrece registro. Si todavía no tienes cuenta, contacta con la
            organización.
          </p>
        </form>
      </div>
    </>
  )
}

import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { ErrorState } from '../../components/common/ErrorState'
import { LoadingState } from '../../components/common/LoadingState'
import { useAuth } from './authContext'

export function RequireAuth() {
  const { user, status, error } = useAuth()
  const location = useLocation()

  if (status === 'loading') {
    return <LoadingState label="Comprobando la sesión..." />
  }

  if (status === 'error') {
    if (user) {
      return <Navigate to="/login" replace state={{ accessCheckFailed: true }} />
    }

    return (
      <ErrorState
        message={error ?? 'No se pudo comprobar la sesión. Inténtalo de nuevo más tarde.'}
      />
    )
  }

  if (status === 'unauthorized') {
    return <Navigate to="/login" replace state={{ accessDenied: true }} />
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return <Outlet />
}

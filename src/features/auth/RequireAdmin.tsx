import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from './authContext'

export function RequireAdmin() {
  const { member } = useAuth()

  if (member?.role !== 'admin') {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}

import { createContext, useContext } from 'react'
import type { User } from 'firebase/auth'
import type { Member } from '../../schemas/member'
import type { UserProfile } from '../../schemas/user'

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated' | 'unauthorized' | 'error'

export interface AuthContextValue {
  user: User | null
  profile: UserProfile | null
  member: Member | null
  status: AuthStatus
  error: string | null
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth debe usarse dentro de AuthProvider.')
  }

  return context
}

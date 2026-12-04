import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth'
import { AuthContext, type AuthStatus } from './authContext'
import { getFirebaseAuth, getFirebaseConfigurationError } from '../../services/firebase'
import { isFirestorePermissionDenied } from './authErrors'
import type { Member } from '../../schemas/member'
import type { UserProfile } from '../../schemas/user'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [configurationError] = useState(getFirebaseConfigurationError)
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [member, setMember] = useState<Member | null>(null)
  const [status, setStatus] = useState<AuthStatus>(configurationError ? 'error' : 'loading')
  const [error, setError] = useState<string | null>(configurationError)
  const authorizationRequestId = useRef(0)

  const verifyUserAccess = useCallback(async (currentUser: User) => {
    const requestId = ++authorizationRequestId.current
    setUser(currentUser)
    setProfile(null)
    setMember(null)
    setStatus('loading')
    setError(null)

    try {
      const { getMemberAccess } = await import('./memberAccess')
      const access = await getMemberAccess(currentUser.uid)

      if (requestId !== authorizationRequestId.current) {
        return
      }

      if (!access) {
        setStatus('unauthorized')
        setError('Esta cuenta no está activa o no pertenece a esta edición.')
        return
      }

      setProfile(access.profile)
      setMember(access.member)
      setStatus('authenticated')
    } catch (accessError) {
      if (requestId !== authorizationRequestId.current) {
        return
      }

      setStatus(isFirestorePermissionDenied(accessError) ? 'unauthorized' : 'error')
      setError(
        isFirestorePermissionDenied(accessError)
          ? 'Esta cuenta no está autorizada para acceder a esta edición.'
          : 'No se pudo verificar el acceso en Firestore. Inténtalo de nuevo más tarde.',
      )
    }
  }, [])

  useEffect(() => {
    if (configurationError) {
      return
    }

    return onAuthStateChanged(
      getFirebaseAuth(),
      (currentUser) => {
        if (currentUser) {
          void verifyUserAccess(currentUser)
          return
        }

        authorizationRequestId.current += 1
        setUser(null)
        setProfile(null)
        setMember(null)
        setStatus('unauthenticated')
        setError(null)
      },
      () => {
        authorizationRequestId.current += 1
        setUser(null)
        setProfile(null)
        setMember(null)
        setStatus('error')
        setError('No se pudo comprobar la sesión. Comprueba la conexión e inténtalo de nuevo.')
      },
    )
  }, [configurationError, verifyUserAccess])

  const signIn = useCallback(
    async (email: string, password: string) => {
      const credential = await signInWithEmailAndPassword(getFirebaseAuth(), email, password)
      await verifyUserAccess(credential.user)
    },
    [verifyUserAccess],
  )

  const signOut = useCallback(async () => {
    await firebaseSignOut(getFirebaseAuth())
    authorizationRequestId.current += 1
    setUser(null)
    setProfile(null)
    setMember(null)
    setStatus('unauthenticated')
    setError(null)
  }, [])

  const value = useMemo(
    () => ({ user, profile, member, status, error, signIn, signOut }),
    [user, profile, member, status, error, signIn, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

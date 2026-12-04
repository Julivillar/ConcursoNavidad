import { FirebaseConfigurationError } from '../../services/firebase'

export function getSignInErrorMessage(error: unknown) {
  if (error instanceof FirebaseConfigurationError) {
    return error.message
  }

  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = error.code

    if (code === 'auth/invalid-credential' || code === 'auth/invalid-login-credentials') {
      return 'No se pudo iniciar sesión. Revisa el correo y la contraseña.'
    }

    if (code === 'auth/too-many-requests') {
      return 'Se han realizado demasiados intentos. Espera un momento e inténtalo de nuevo.'
    }

    if (code === 'auth/network-request-failed') {
      return 'No se pudo conectar con Firebase. Comprueba tu conexión e inténtalo de nuevo.'
    }

    if (code === 'auth/operation-not-allowed') {
      return 'El acceso con correo y contraseña no está habilitado en Firebase Auth.'
    }
  }

  return 'No se pudo iniciar sesión. Inténtalo de nuevo.'
}

export function isFirestorePermissionDenied(error: unknown) {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'permission-denied'
  )
}

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getSignInErrorMessage } from '../src/features/auth/authErrors'
import { FirebaseConfigurationError, getFirebaseConfigurationError } from '../src/services/firebase'

afterEach(() => {
  vi.unstubAllEnvs()
})

beforeEach(() => {
  vi.stubEnv('VITE_FIREBASE_API_KEY', '')
  vi.stubEnv('VITE_FIREBASE_AUTH_DOMAIN', '')
  vi.stubEnv('VITE_FIREBASE_PROJECT_ID', 'concursonavidad')
  vi.stubEnv('VITE_FIREBASE_APP_ID', '')
  vi.stubEnv('VITE_FIREBASE_CONTEST_ID', '2026')
})

describe('getSignInErrorMessage', () => {
  it('uses the same message for invalid credentials', () => {
    expect(getSignInErrorMessage({ code: 'auth/invalid-credential' })).toBe(
      'No se pudo iniciar sesión. Revisa el correo y la contraseña.',
    )
  })

  it('explains missing Firebase configuration', () => {
    expect(getSignInErrorMessage(new FirebaseConfigurationError('Configuración incompleta.'))).toBe(
      'Configuración incompleta.',
    )
  })

  it('reports absent Firebase settings before attempting authentication', () => {
    expect(getFirebaseConfigurationError()).toMatch(/Falta configurar Firebase/)
  })

  it('refuses to connect to a project other than the approved production project', () => {
    vi.stubEnv('VITE_FIREBASE_API_KEY', 'public-test-key')
    vi.stubEnv('VITE_FIREBASE_AUTH_DOMAIN', 'example.test')
    vi.stubEnv('VITE_FIREBASE_PROJECT_ID', 'another-project')
    vi.stubEnv('VITE_FIREBASE_APP_ID', 'test-app')

    expect(getFirebaseConfigurationError()).toMatch(/solo puede conectarse al proyecto Firebase/)
  })

  it('does not expose unexpected error details', () => {
    expect(getSignInErrorMessage(new Error('private provider response'))).toBe(
      'No se pudo iniciar sesión. Inténtalo de nuevo.',
    )
  })
})

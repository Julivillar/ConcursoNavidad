import { getApp, getApps, initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { z } from 'zod'

const FirebaseClientConfigSchema = z
  .object({
    apiKey: z.string().min(1),
    authDomain: z.string().min(1),
    projectId: z.string().min(1),
    appId: z.string().min(1),
    contestId: z.string().min(1),
  })
  .strict()

type FirebaseClientConfig = z.infer<typeof FirebaseClientConfigSchema>

export class FirebaseConfigurationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'FirebaseConfigurationError'
  }
}

function getFirebaseConfig(): FirebaseClientConfig {
  const parsedConfig = FirebaseClientConfigSchema.safeParse({
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
    contestId: import.meta.env.VITE_FIREBASE_CONTEST_ID || '2026',
  })

  if (!parsedConfig.success) {
    throw new FirebaseConfigurationError(
      'Falta configurar Firebase. Completa las variables públicas de Firebase en .env.local.',
    )
  }

  if (parsedConfig.data.projectId !== 'concursonavidad') {
    throw new FirebaseConfigurationError(
      'La aplicación solo puede conectarse al proyecto Firebase concursonavidad.',
    )
  }

  return parsedConfig.data
}

export function getFirebaseConfigurationError() {
  try {
    getFirebaseConfig()
    return null
  } catch (error) {
    if (error instanceof FirebaseConfigurationError) {
      return error.message
    }

    throw error
  }
}

function getFirebaseApp() {
  const config = getFirebaseConfig()
  const firebaseConfig = {
    apiKey: config.apiKey,
    authDomain: config.authDomain,
    projectId: config.projectId,
    appId: config.appId,
  }
  return getApps().length > 0 ? getApp() : initializeApp(firebaseConfig)
}

export function getFirebaseAuth() {
  return getAuth(getFirebaseApp())
}

export async function getFirebaseFirestore() {
  const { getFirestore } = await import('firebase/firestore')
  return getFirestore(getFirebaseApp())
}

export function getFirebaseContestId() {
  return getFirebaseConfig().contestId
}

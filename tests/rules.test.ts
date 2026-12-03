import { readFileSync } from 'node:fs'
import {
  initializeTestEnvironment,
  assertFails,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

let testEnv: RulesTestEnvironment

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: 'demo-concursazo-navideno-test',
    firestore: {
      rules: readFileSync('firestore.rules', 'utf8'),
    },
    storage: {
      rules: readFileSync('storage.rules', 'utf8'),
    },
  })

  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), 'contests/example'), {
      name: 'Concurso de prueba',
    })
  })
})

afterAll(async () => {
  await testEnv.cleanup()
})

describe('reglas restrictivas iniciales', () => {
  it('deniega lecturas Firestore a usuarios no autenticados', async () => {
    await assertFails(getDoc(doc(testEnv.unauthenticatedContext().firestore(), 'contests/example')))
  })

  it('deniega escrituras Firestore a usuarios autenticados', async () => {
    await assertFails(
      setDoc(doc(testEnv.authenticatedContext('user-1').firestore(), 'contests/example'), {
        name: 'Prueba',
      }),
    )
  })

  it('deniega lecturas Storage a usuarios no autenticados', async () => {
    const storage = testEnv
      .unauthenticatedContext()
      .storage('gs://demo-concursazo-navideno-test.appspot.com')

    await expect(storage.ref('contests/example/photo.webp').getBytes()).rejects.toHaveProperty(
      'code',
      'storage/unauthorized',
    )
  })

  it('deniega escrituras Storage a usuarios autenticados', async () => {
    const storage = testEnv
      .authenticatedContext('user-1')
      .storage('gs://demo-concursazo-navideno-test.appspot.com')

    await expect(
      storage.ref('temporary/user-1/photo.webp').put(new Uint8Array([1, 2, 3])),
    ).rejects.toHaveProperty('code', 'storage/unauthorized')
  })
})

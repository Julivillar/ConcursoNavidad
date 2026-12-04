import { readFileSync } from 'node:fs'
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import {
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

let testEnv: RulesTestEnvironment

const contestPath = 'contests/example'
const votingStatus = 'voting'
const closedStatus = 'closed'

function ballot(voterId: string, targets = ['target-1', 'target-2', 'target-3']) {
  return {
    voterId,
    mode: 'ranking',
    selections: [
      { targetUserId: targets[0], value: 5 },
      { targetUserId: targets[1], value: 3 },
      { targetUserId: targets[2], value: 1 },
    ],
    updatedAt: serverTimestamp(),
  }
}

async function seed(status = votingStatus) {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const firestore = context.firestore()
    const userIds = ['voter-1', 'voter-2', 'admin-1', 'target-1', 'target-2', 'target-3']

    await setDoc(doc(firestore, contestPath), {
      name: 'Concurso de prueba',
      status,
    })

    for (const userId of userIds) {
      await setDoc(doc(firestore, `users/${userId}`), { active: true })
      await setDoc(doc(firestore, `${contestPath}/members/${userId}`), {
        active: true,
        role: userId === 'admin-1' ? 'admin' : 'participant',
      })
    }
  })
}

async function seedExistingBallot(voterId = 'voter-1') {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const firestore = context.firestore()
    await setDoc(doc(firestore, `${contestPath}/votes/${voterId}`), {
      voterId,
      mode: 'ranking',
      selections: [
        { targetUserId: 'target-1', value: 5 },
        { targetUserId: 'target-2', value: 3 },
        { targetUserId: 'target-3', value: 1 },
      ],
      updatedAt: new Date(),
    })
    await setDoc(doc(firestore, `${contestPath}/votingProgress/${voterId}`), { submitted: true })
  })
}

async function seedPublishedResults() {
  await seed('results')
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), `${contestPath}/results/final`), {
      totalBallots: 1,
      votingMode: 'ranking',
      ranking: [],
    })
  })
}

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
})

beforeEach(async () => {
  await testEnv.clearFirestore()
  await seed()
})

afterAll(async () => {
  await testEnv.cleanup()
})

describe('reglas de papeletas', () => {
  it('permite votar por miembros activos sin candidatura en Firestore y editar mientras siga abierto', async () => {
    const firestore = testEnv.authenticatedContext('voter-1').firestore()
    const voteRef = doc(firestore, `${contestPath}/votes/voter-1`)
    const progressRef = doc(firestore, `${contestPath}/votingProgress/voter-1`)

    const firstSubmission = writeBatch(firestore)
    firstSubmission.set(voteRef, ballot('voter-1'))
    firstSubmission.set(progressRef, { submitted: true })
    await assertSucceeds(firstSubmission.commit())
    await assertSucceeds(getDoc(voteRef))

    const replacement = writeBatch(firestore)
    replacement.set(voteRef, ballot('voter-1', ['target-2', 'target-3', 'target-1']))
    replacement.set(progressRef, { submitted: true })
    await assertSucceeds(replacement.commit())
  })

  it('rechaza una papeleta que no se escribe junto con el progreso', async () => {
    const firestore = testEnv.authenticatedContext('voter-1').firestore()

    await assertFails(setDoc(doc(firestore, `${contestPath}/votes/voter-1`), ballot('voter-1')))
  })

  it('rechaza votos inválidos o el autovoto', async () => {
    const firestore = testEnv.authenticatedContext('voter-1').firestore()
    const batch = writeBatch(firestore)
    batch.set(
      doc(firestore, `${contestPath}/votes/voter-1`),
      ballot('voter-1', ['voter-1', 'target-2', 'target-3']),
    )
    batch.set(doc(firestore, `${contestPath}/votingProgress/voter-1`), { submitted: true })

    await assertFails(batch.commit())
  })

  it('rechaza votar por una cuenta inactiva', async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'users/target-3'), { active: false })
    })
    const firestore = testEnv.authenticatedContext('voter-1').firestore()
    const batch = writeBatch(firestore)
    batch.set(
      doc(firestore, `${contestPath}/votes/voter-1`),
      ballot('voter-1', ['target-1', 'target-2', 'target-3']),
    )
    batch.set(doc(firestore, `${contestPath}/votingProgress/voter-1`), { submitted: true })

    await assertFails(batch.commit())
  })

  it('deniega leer papeletas ajenas durante voting', async () => {
    await seedExistingBallot('voter-2')
    const firestore = testEnv.authenticatedContext('voter-1').firestore()

    await assertFails(getDoc(doc(firestore, `${contestPath}/votes/voter-2`)))
  })

  it('deniega cambios de papeleta después del cierre', async () => {
    await seed(closedStatus)
    await seedExistingBallot()
    const firestore = testEnv.authenticatedContext('voter-1').firestore()
    const batch = writeBatch(firestore)
    batch.set(
      doc(firestore, `${contestPath}/votes/voter-1`),
      ballot('voter-1', ['target-2', 'target-3', 'target-1']),
    )
    batch.set(doc(firestore, `${contestPath}/votingProgress/voter-1`), { submitted: true })

    await assertFails(batch.commit())
  })

  it('permite al administrador consultar todas las papeletas solo durante closed', async () => {
    await seed(closedStatus)
    await seedExistingBallot('voter-1')
    await seedExistingBallot('voter-2')
    const firestore = testEnv.authenticatedContext('admin-1').firestore()

    const ballots = await assertSucceeds(getDocs(collection(firestore, `${contestPath}/votes`)))
    expect(ballots.size).toBe(2)
  })

  it('permite al administrador cerrar y reabrir la votación antes de publicar resultados', async () => {
    const adminFirestore = testEnv.authenticatedContext('admin-1').firestore()
    const contestRef = doc(adminFirestore, contestPath)

    await assertSucceeds(
      updateDoc(contestRef, { status: closedStatus, updatedAt: serverTimestamp() }),
    )
    await assertSucceeds(
      updateDoc(contestRef, { status: votingStatus, updatedAt: serverTimestamp() }),
    )
  })

  it('deniega el cierre de la votación a un participante', async () => {
    const firestore = testEnv.authenticatedContext('voter-1').firestore()

    await assertFails(
      updateDoc(doc(firestore, contestPath), {
        status: closedStatus,
        updatedAt: serverTimestamp(),
      }),
    )
  })

  it('publica resultados y cambia a results en una única escritura atómica', async () => {
    await seed(closedStatus)
    const firestore = testEnv.authenticatedContext('admin-1').firestore()
    const batch = writeBatch(firestore)

    batch.set(doc(firestore, `${contestPath}/results/final`), {
      totalBallots: 4,
      computedAt: serverTimestamp(),
      publishedAt: serverTimestamp(),
      votingMode: 'ranking',
      ranking: [
        { userId: 'target-1', points: 13, count5: 2, count3: 1, count1: 0, position: 1 },
        { userId: 'target-2', points: 7, count5: 0, count3: 2, count1: 1, position: 2 },
        { userId: 'target-3', points: 5, count5: 1, count3: 0, count1: 0, position: 3 },
        { userId: 'target-4', points: 5, count5: 1, count3: 0, count1: 0, position: 3 },
        { userId: 'target-5', points: 5, count5: 0, count3: 1, count1: 2, position: 5 },
        { userId: 'target-6', points: 1, count5: 0, count3: 0, count1: 1, position: 6 },
        { userId: 'target-7', points: 0, count5: 0, count3: 0, count1: 0, position: 7 },
      ],
    })
    batch.update(doc(firestore, contestPath), {
      status: 'results',
      updatedAt: serverTimestamp(),
    })

    await assertSucceeds(batch.commit())
  })

  it('permite reemplazar resultados existentes al publicar desde closed', async () => {
    await seed(closedStatus)
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), `${contestPath}/results/final`), {
        totalBallots: 0,
        votingMode: 'ranking',
        ranking: [],
      })
    })
    const firestore = testEnv.authenticatedContext('admin-1').firestore()
    const batch = writeBatch(firestore)

    batch.set(doc(firestore, `${contestPath}/results/final`), {
      totalBallots: 1,
      computedAt: serverTimestamp(),
      publishedAt: serverTimestamp(),
      votingMode: 'ranking',
      ranking: [{ userId: 'target-1', points: 5, count5: 1, count3: 0, count1: 0, position: 1 }],
    })
    batch.update(doc(firestore, contestPath), {
      status: 'results',
      updatedAt: serverTimestamp(),
    })

    await assertSucceeds(batch.commit())
  })

  it('solo permite leer resultados a los miembros activos después de publicarlos', async () => {
    await seed(closedStatus)
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), `${contestPath}/results/final`), {
        totalBallots: 1,
        votingMode: 'ranking',
        ranking: [],
      })
    })
    const firestore = testEnv.authenticatedContext('voter-1').firestore()
    const resultRef = doc(firestore, `${contestPath}/results/final`)

    await assertFails(getDoc(resultRef))

    await testEnv.withSecurityRulesDisabled(async (context) => {
      await updateDoc(doc(context.firestore(), contestPath), { status: 'results' })
    })

    await assertSucceeds(getDoc(resultRef))
  })

  it('permite al administrador retirar resultados y volver a closed atómicamente', async () => {
    await seedPublishedResults()
    const firestore = testEnv.authenticatedContext('admin-1').firestore()
    const batch = writeBatch(firestore)

    batch.delete(doc(firestore, `${contestPath}/results/final`))
    batch.update(doc(firestore, contestPath), {
      status: closedStatus,
      updatedAt: serverTimestamp(),
    })

    await assertSucceeds(batch.commit())
    expect((await getDoc(doc(firestore, contestPath))).data()?.status).toBe(closedStatus)
  })

  it('rechaza retirar resultados sin volver a closed en la misma escritura', async () => {
    await seedPublishedResults()
    const firestore = testEnv.authenticatedContext('admin-1').firestore()

    await assertFails(
      writeBatch(firestore)
        .delete(doc(firestore, `${contestPath}/results/final`))
        .commit(),
    )
  })

  it('deniega a un participante retirar resultados', async () => {
    await seedPublishedResults()
    const firestore = testEnv.authenticatedContext('voter-1').firestore()
    const batch = writeBatch(firestore)

    batch.delete(doc(firestore, `${contestPath}/results/final`))
    batch.update(doc(firestore, contestPath), {
      status: closedStatus,
      updatedAt: serverTimestamp(),
    })

    await assertFails(batch.commit())
  })
})

describe('reglas iniciales de Storage', () => {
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
      .authenticatedContext('voter-1')
      .storage('gs://demo-concursazo-navideno-test.appspot.com')

    await expect(
      storage.ref('temporary/voter-1/photo.webp').put(new Uint8Array([1, 2, 3])),
    ).rejects.toHaveProperty('code', 'storage/unauthorized')
  })
})

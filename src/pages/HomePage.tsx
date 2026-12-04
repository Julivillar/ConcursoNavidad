import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ErrorState } from '../components/common/ErrorState'
import { LoadingState } from '../components/common/LoadingState'
import { PageHeader } from '../components/common/PageHeader'
import { ParticipantCarousel } from '../components/voting/ParticipantCarousel'
import { useAuth } from '../features/auth/authContext'
import { getVotingPageData, type VotingPageData } from '../features/voting/votingData'
import type { ContestStatus } from '../schemas/contest'

type HomeState =
  | { requestKey: string; status: 'loading' }
  | { requestKey: string; status: 'error' }
  | { requestKey: string; status: 'ready'; data: VotingPageData }

const contestStatusLabels: Record<ContestStatus, string> = {
  draft: 'Preparación',
  submission: 'Preparativos',
  voting: 'Votación abierta',
  closed: 'Votación cerrada',
  results: 'Resultados publicados',
}

export function HomePage() {
  const { user, profile, member } = useAuth()
  const [retryCount, setRetryCount] = useState(0)
  const [state, setState] = useState<HomeState>({ requestKey: '', status: 'loading' })
  const requestKey = `${user?.uid ?? ''}:${retryCount}`

  useEffect(() => {
    let active = true

    void Promise.resolve()
      .then(async () => {
        if (!user?.uid) {
          throw new Error('No hay una sesión autenticada.')
        }

        return getVotingPageData(user.uid)
      })
      .then((data) => {
        if (active) {
          setState({ requestKey, status: 'ready', data })
        }
      })
      .catch(() => {
        if (active) {
          setState({ requestKey, status: 'error' })
        }
      })

    return () => {
      active = false
    }
  }, [requestKey, user?.uid])

  const currentState: HomeState =
    state.requestKey === requestKey ? state : { requestKey, status: 'loading' }
  const displayName = member?.displayNameSnapshot ?? profile?.name ?? 'participante'

  return (
    <>
      <PageHeader title={`¡Hola, ${displayName}!`} />

      {currentState.status === 'loading' && <LoadingState label="Cargando el concurso..." />}

      {currentState.status === 'error' && (
        <div className="space-y-4">
          <ErrorState message="No se pudo cargar el concurso." />
          <button
            type="button"
            onClick={() => setRetryCount((count) => count + 1)}
            className="min-h-11 rounded-xl bg-[#173f35] px-4 py-2 font-semibold text-white"
          >
            Reintentar
          </button>
        </div>
      )}

      {currentState.status === 'ready' &&
        (currentState.data.contest ? (
          <div className="space-y-5">
            <section className="rounded-3xl border border-[#173f35]/10 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="text-xl font-bold">{currentState.data.contest.name}</h2>
              <p className="mt-1 text-sm text-[#173f35]/70">
                Edición {currentState.data.contest.year}
              </p>
              <p className="mt-3 font-semibold">
                {currentState.data.status
                  ? contestStatusLabels[currentState.data.status]
                  : 'Edición no disponible'}
              </p>
              {currentState.data.status === 'results' && (
                <Link
                  to="/results"
                  className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-[#173f35] px-4 font-semibold text-white"
                >
                  Ver resultados
                </Link>
              )}
            </section>

            <ParticipantCarousel data={currentState.data} voterId={user?.uid ?? ''} />
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-[#173f35]/20 bg-white p-8 text-center">
            No se encontró la edición configurada.
          </div>
        ))}
    </>
  )
}

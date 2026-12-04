import { useEffect, useState } from 'react'
import { ErrorState } from '../components/common/ErrorState'
import { LoadingState } from '../components/common/LoadingState'
import { PageHeader } from '../components/common/PageHeader'
import type { AdminContestOverview } from '../features/admin/adminContest'

type AdminPageState =
  | { requestKey: string; status: 'loading' }
  | { requestKey: string; status: 'error' }
  | { requestKey: string; status: 'ready'; overview: AdminContestOverview }

const statusLabels = {
  draft: 'Preparación',
  submission: 'Preparativos',
  voting: 'Votación abierta',
  closed: 'Votación cerrada',
  results: 'Resultados publicados',
} as const

export function AdminPage() {
  const [retryCount, setRetryCount] = useState(0)
  const [state, setState] = useState<AdminPageState>({ requestKey: '', status: 'loading' })
  const [actionError, setActionError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const requestKey = String(retryCount)

  useEffect(() => {
    let active = true

    void import('../features/admin/adminContest')
      .then(({ getAdminContestOverview }) => getAdminContestOverview())
      .then((overview) => {
        if (active) {
          setState({ requestKey, status: 'ready', overview })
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
  }, [requestKey])

  const currentState: AdminPageState =
    state.requestKey === requestKey ? state : { requestKey, status: 'loading' }

  async function handleOpenVoting() {
    setSaving(true)
    setActionError(null)

    try {
      const { openVoting } = await import('../features/admin/adminContest')
      await openVoting()
      setRetryCount((count) => count + 1)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'No se pudo abrir la votación.')
    } finally {
      setSaving(false)
    }
  }

  async function handleVotingTransition(nextStatus: 'voting' | 'closed') {
    if (currentState.status !== 'ready' || !currentState.overview.contest) {
      return
    }

    const { status } = currentState.overview.contest

    if (status === 'voting' && nextStatus === 'closed') {
      const pendingCount = currentState.overview.pendingVoteCount
      const pendingWarning =
        pendingCount > 0
          ? `${pendingCount} de ${currentState.overview.activeMemberCount} miembros aún no han votado. `
          : ''

      if (!window.confirm(`${pendingWarning}¿Quieres cerrar la votación?`)) {
        return
      }
    } else if (status === 'closed' && nextStatus === 'voting') {
      if (!window.confirm('¿Quieres reabrir la votación?')) {
        return
      }
    } else {
      return
    }

    setSaving(true)
    setActionError(null)

    try {
      const { changeVotingStatus } = await import('../features/admin/adminContest')
      await changeVotingStatus(status, nextStatus)
      setRetryCount((count) => count + 1)
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'No se pudo actualizar la fase de votación.',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <PageHeader title="Administración" description="Control de la fase de participación." />

      {currentState.status === 'loading' && <LoadingState label="Cargando administración..." />}

      {currentState.status === 'error' && (
        <div className="space-y-4">
          <ErrorState message="No se pudo cargar el estado administrativo." />
          <button
            type="button"
            onClick={() => setRetryCount((count) => count + 1)}
            className="min-h-11 rounded-xl bg-[#173f35] px-4 py-2 font-semibold text-white"
          >
            Reintentar
          </button>
        </div>
      )}

      {currentState.status === 'ready' && (
        <section className="space-y-4 rounded-3xl border border-[#173f35]/10 bg-white p-6 shadow-sm">
          {currentState.overview.contest ? (
            <>
              <div>
                <h2 className="text-xl font-bold">{currentState.overview.contest.name}</h2>
                <p className="mt-1">Edición {currentState.overview.contest.year}</p>
                <p className="mt-3 font-semibold">
                  Estado: {statusLabels[currentState.overview.contest.status]}
                </p>
              </div>

              {currentState.overview.contest.status === 'submission' && (
                <div className="space-y-3">
                  <p>
                    Participantes con fotos: {currentState.overview.eligibleParticipantCount}. Cada
                    votante necesita tres participantes distintos con fotos.
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleOpenVoting()}
                    disabled={saving || !currentState.overview.readyToOpen}
                    className="min-h-11 rounded-xl bg-[#173f35] px-4 py-2 font-semibold text-white disabled:opacity-50"
                  >
                    {saving ? 'Abriendo...' : 'Abrir votación'}
                  </button>
                </div>
              )}

              {currentState.overview.contest.status === 'voting' && (
                <div className="space-y-3">
                  <p>
                    Votos recibidos: {currentState.overview.submittedVoteCount} de{' '}
                    {currentState.overview.activeMemberCount}. La votación seguirá abierta hasta que
                    la cierres.
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleVotingTransition('closed')}
                    disabled={saving}
                    className="min-h-11 rounded-xl bg-[#c94b43] px-4 py-2 font-semibold text-white disabled:opacity-50"
                  >
                    {saving ? 'Cerrando...' : 'Cerrar votación'}
                  </button>
                </div>
              )}

              {currentState.overview.contest.status === 'closed' && (
                <div className="space-y-3">
                  <p>
                    Votación cerrada. Votos recibidos: {currentState.overview.submittedVoteCount} de{' '}
                    {currentState.overview.activeMemberCount}.
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleVotingTransition('voting')}
                    disabled={saving}
                    className="min-h-11 rounded-xl bg-[#173f35] px-4 py-2 font-semibold text-white disabled:opacity-50"
                  >
                    {saving ? 'Reabriendo...' : 'Reabrir votación'}
                  </button>
                </div>
              )}

              {currentState.overview.contest.status === 'results' && (
                <p>Los resultados ya se publicaron. Esta fase es definitiva.</p>
              )}

              {actionError && <ErrorState message={actionError} />}
            </>
          ) : (
            <p>No se encontró la edición configurada.</p>
          )}
        </section>
      )}
    </>
  )
}

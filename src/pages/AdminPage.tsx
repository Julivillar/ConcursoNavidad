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

  async function handleStartPreparation() {
    setSaving(true)
    setActionError(null)

    try {
      const { startPreparation } = await import('../features/admin/adminContest')
      await startPreparation()
      setRetryCount((count) => count + 1)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'No se pudo iniciar la preparación.')
    } finally {
      setSaving(false)
    }
  }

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

  async function handlePublishResults() {
    if (
      !window.confirm(
        '¿Publicar los resultados? Después podrás retirar la publicación desde administración.',
      )
    ) {
      return
    }

    setSaving(true)
    setActionError(null)

    try {
      const { publishClosedContestResults } = await import('../features/results/resultsData')
      await publishClosedContestResults()
      setRetryCount((count) => count + 1)
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'No se pudieron publicar los resultados.',
      )
    } finally {
      setSaving(false)
    }
  }

  async function handleUndoResultsPublication() {
    if (
      !window.confirm(
        'Se retirará la clasificación publicada y la edición volverá a cerrada. Después podrás reabrir la votación. ¿Continuar?',
      )
    ) {
      return
    }

    setSaving(true)
    setActionError(null)

    try {
      const { undoResultsPublication } = await import('../features/results/resultsData')
      await undoResultsPublication()
      setRetryCount((count) => count + 1)
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'No se pudo retirar la publicación de resultados.',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <PageHeader title="Administración" />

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
                  {statusLabels[currentState.overview.contest.status]}
                </p>
              </div>

              {currentState.overview.contest.status === 'draft' && (
                <div className="space-y-3">
                  <p>Participantes con fotos: {currentState.overview.eligibleParticipantCount}.</p>
                  <button
                    type="button"
                    onClick={() => void handleStartPreparation()}
                    disabled={saving}
                    className="min-h-11 rounded-xl bg-[#173f35] px-4 py-2 font-semibold text-white disabled:bg-[#e2e8e4] disabled:text-[#476159]"
                  >
                    {saving ? 'Iniciando...' : 'Iniciar preparativos'}
                  </button>
                </div>
              )}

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
                    className="min-h-11 rounded-xl bg-[#173f35] px-4 py-2 font-semibold text-white disabled:bg-[#e2e8e4] disabled:text-[#476159]"
                  >
                    {saving ? 'Abriendo...' : 'Abrir votación'}
                  </button>
                </div>
              )}

              {currentState.overview.contest.status === 'voting' && (
                <div className="space-y-3">
                  <p>
                    Votos recibidos: {currentState.overview.submittedVoteCount} de{' '}
                    {currentState.overview.activeMemberCount}.
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleVotingTransition('closed')}
                    disabled={saving}
                    className="min-h-11 rounded-xl bg-[#a93c35] px-4 py-2 font-semibold text-white disabled:bg-[#e2e8e4] disabled:text-[#476159]"
                  >
                    {saving ? 'Cerrando...' : 'Cerrar votación'}
                  </button>
                </div>
              )}

              {currentState.overview.contest.status === 'closed' && (
                <div className="space-y-3">
                  <p>
                    Votos recibidos: {currentState.overview.submittedVoteCount} de{' '}
                    {currentState.overview.activeMemberCount}.
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleVotingTransition('voting')}
                    disabled={saving}
                    className="min-h-11 rounded-xl bg-[#173f35] px-4 py-2 font-semibold text-white disabled:bg-[#e2e8e4] disabled:text-[#476159]"
                  >
                    {saving ? 'Reabriendo...' : 'Reabrir votación'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handlePublishResults()}
                    disabled={saving}
                    className="min-h-11 rounded-xl bg-[#a93c35] px-4 py-2 font-semibold text-white disabled:bg-[#e2e8e4] disabled:text-[#476159]"
                  >
                    {saving ? 'Publicando...' : 'Ver resultados'}
                  </button>
                </div>
              )}

              {currentState.overview.contest.status === 'results' && (
                <button
                  type="button"
                  onClick={() => void handleUndoResultsPublication()}
                  disabled={saving}
                  className="min-h-11 rounded-xl bg-[#a93c35] px-4 py-2 font-semibold text-white disabled:bg-[#e2e8e4] disabled:text-[#476159]"
                >
                  {saving ? 'Retirando publicación...' : 'Deshacer publicación'}
                </button>
              )}

              {currentState.overview.participants.length > 0 && (
                <section aria-label="Miembros activos" className="space-y-2 border-t pt-4">
                  <h3 className="font-bold">Miembros activos</h3>
                  <ul className="divide-y divide-[#173f35]/10">
                    {currentState.overview.participants.map((participant) => (
                      <li
                        key={participant.userId}
                        className="flex items-center justify-between gap-4 py-2"
                      >
                        <span>{participant.displayName}</span>
                        {participant.hasVoted !== null && (
                          <span>{participant.hasVoted ? 'Ha votado' : 'Sin votar'}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                </section>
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

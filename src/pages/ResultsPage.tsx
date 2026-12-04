import { useEffect, useState } from 'react'
import { ErrorState } from '../components/common/ErrorState'
import { LoadingState } from '../components/common/LoadingState'
import { ParticipantPhoto } from '../components/photos/ParticipantPhoto'
import { getPublishedResults } from '../features/results/publishedResults'

type ResultsState =
  | { status: 'loading' | 'error' }
  | { status: 'ready'; results: Awaited<ReturnType<typeof getPublishedResults>> }

export function ResultsPage() {
  const [state, setState] = useState<ResultsState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    void getPublishedResults().then(
      (results) => {
        if (active) setState({ status: 'ready', results })
      },
      () => {
        if (active) setState({ status: 'error' })
      },
    )
    return () => {
      active = false
    }
  }, [attempt])

  const results = state.status === 'ready' ? state.results : null

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Resultados</h1>
      {state.status === 'loading' && <LoadingState label="Cargando resultados…" />}
      {state.status === 'error' && (
        <div className="space-y-4">
          <ErrorState message="No se pudieron cargar los resultados." />
          <button
            type="button"
            className="min-h-11 rounded-xl bg-[#173f35] px-4 font-semibold text-white"
            onClick={() => {
              setState({ status: 'loading' })
              setAttempt((count) => count + 1)
            }}
          >
            Reintentar
          </button>
        </div>
      )}
      {state.status === 'ready' && !results && <p>Sin resultados publicados.</p>}
      {results && (
        <>
          {results.totalBallots === 0 ? (
            <p>No se emitieron votos. El concurso quedó sin ganador.</p>
          ) : (
            <section aria-labelledby="podium-heading" className="space-y-3">
              <h2 id="podium-heading" className="text-xl font-bold">
                Podio
              </h2>
              <ul className="grid gap-3 sm:grid-cols-3">
                {results.ranking
                  .filter(({ position }) => position <= 3)
                  .map((row) => (
                    <li
                      key={row.userId}
                      className={`space-y-2 rounded-2xl border border-[#173f35]/10 p-4 ${row.position === 1 ? 'bg-[#fff6dc]' : 'bg-white'}`}
                    >
                      <p className="text-sm font-semibold">{row.position}.º puesto</p>
                      <p className="text-lg font-bold">{row.name}</p>
                      {row.position === 1 &&
                        (row.photos.length ? row.photos : [null]).map((src, index) => (
                          <ParticipantPhoto
                            key={src ?? 'placeholder'}
                            src={src}
                            participantName={row.name}
                            photoNumber={index + 1}
                          />
                        ))}
                    </li>
                  ))}
              </ul>
            </section>
          )}
          <section aria-labelledby="ranking-heading" className="space-y-3">
            <h2 id="ranking-heading" className="text-xl font-bold">
              Clasificación
            </h2>
            <div className="rounded-2xl border border-[#173f35]/10 bg-white">
              <table
                className="w-full text-left text-sm sm:text-base"
                aria-labelledby="ranking-heading"
              >
                <thead>
                  <tr>
                    <th scope="col" className="p-3">
                      Puesto
                    </th>
                    <th scope="col" className="p-3">
                      Participante
                    </th>
                    <th scope="col" className="p-3 text-right">
                      Puntos
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {results.ranking.map((row) => (
                    <tr key={row.userId} className="border-t border-[#173f35]/10">
                      <td className="p-3">
                        {results.totalBallots ? `${row.position}.º` : 'Sin puesto'}
                      </td>
                      <th scope="row" className="break-words p-3 font-medium">
                        {row.name}
                      </th>
                      <td className="p-3 text-right tabular-nums">{row.points}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  )
}

import { useRef, useState, type CSSProperties } from 'react'
import { ErrorState } from '../common/ErrorState'
import { ParticipantPhoto } from '../photos/ParticipantPhoto'
import { validateRankingSelection } from '../../features/voting/ranking'
import { saveRankingBallot } from '../../features/voting/votingData'
import type { VotingPageData } from '../../features/voting/votingData'
import './ParticipantCarousel.css'

interface ParticipantCarouselProps {
  data: VotingPageData
  voterId: string
}

type RankingSelection = [string, string, string]

const points = [5, 3, 1] as const
const emptySelection: RankingSelection = ['', '', '']

function getSelection(data: VotingPageData): RankingSelection {
  if (!data.ballot) {
    return [...emptySelection]
  }

  return [
    data.ballot.selections[0].targetUserId,
    data.ballot.selections[1].targetUserId,
    data.ballot.selections[2].targetUserId,
  ]
}

export function ParticipantCarousel({ data, voterId }: ParticipantCarouselProps) {
  const [participantIndex, setParticipantIndex] = useState(0)
  const [dragDistance, setDragDistance] = useState(0)
  const dragStart = useRef<{ pointerId: number; x: number } | null>(null)
  const photoDialog = useRef<HTMLDialogElement>(null)
  const [expandedPhoto, setExpandedPhoto] = useState<{
    src: string
    name: string
    number: number
  } | null>(null)
  const [selection, setSelection] = useState<RankingSelection>(() => getSelection(data))
  const [savedSelection, setSavedSelection] = useState<RankingSelection>(() => getSelection(data))
  const [hasSubmitted, setHasSubmitted] = useState(data.ballot !== null)
  const [isReviewing, setIsReviewing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saveMessage, setSaveMessage] = useState<string | null>(null)

  const participants = data.candidates
  const currentParticipant = participants[participantIndex]

  function moveParticipant(direction: number) {
    setParticipantIndex((index) => (index + direction + participants.length) % participants.length)
  }

  if (!data.contest) {
    return (
      <div className="rounded-3xl border border-[#173f35]/10 bg-white p-6">
        No se encontró la edición configurada.
      </div>
    )
  }

  const eligibleParticipantIds = participants
    .filter((participant) => participant.userId !== voterId)
    .map((participant) => participant.userId)
  const validationErrors = validateRankingSelection(voterId, eligibleParticipantIds, selection)
  const hasChanges = selection.some((userId, index) => userId !== savedSelection[index])

  function assignPoints(participantId: string, pointIndex: number) {
    setSelection((current) => {
      const next: RankingSelection = [current[0], current[1], current[2]]

      if (next[pointIndex] === participantId) {
        next[pointIndex] = ''
        return next
      }

      for (let index = 0; index < next.length; index += 1) {
        if (next[index] === participantId) {
          next[index] = ''
        }
      }

      next[pointIndex] = participantId
      return next
    })
    setSaveMessage(null)
    setSaveError(null)
  }

  async function confirmBallot() {
    if (validationErrors.length > 0) {
      return
    }

    setIsSaving(true)
    setSaveError(null)

    try {
      await saveRankingBallot(voterId, eligibleParticipantIds, selection)
      const submittedSelection: RankingSelection = [selection[0], selection[1], selection[2]]

      setSavedSelection(submittedSelection)
      setSelection(submittedSelection)
      setHasSubmitted(true)
      setIsReviewing(false)
      setSaveMessage('Papeleta guardada. Puedes cambiarla mientras la votación esté abierta.')
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'No se pudo guardar la papeleta.')
    } finally {
      setIsSaving(false)
    }
  }

  if (participants.length === 0) {
    return (
      <div className="rounded-3xl border border-[#173f35]/10 bg-white p-6">
        No hay miembros activos con fotos en esta edición.
      </div>
    )
  }

  if (!currentParticipant) {
    return null
  }

  return (
    <section
      id="participantes"
      aria-label="Participantes"
      className="space-y-5 rounded-3xl border border-[#173f35]/10 bg-white p-4 shadow-sm sm:p-6"
    >
      <div aria-live="polite" className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold">{currentParticipant.displayName}</h2>
        <p className="text-sm text-[#173f35]/70">
          {participantIndex + 1} de {participants.length}
        </p>
      </div>

      <ul
        aria-label="Fotos de participantes"
        className="participant-carousel-track"
        data-draggable={participants.length > 1}
        data-dragging={dragDistance !== 0}
        onPointerDown={(event) => {
          if (participants.length < 2 || !event.isPrimary || event.button !== 0) return
          dragStart.current = { pointerId: event.pointerId, x: event.clientX }
        }}
        onPointerMove={(event) => {
          const start = dragStart.current
          if (start?.pointerId === event.pointerId) {
            const distance = event.clientX - start.x
            if (Math.abs(distance) >= 8) {
              event.currentTarget.setPointerCapture(event.pointerId)
              setDragDistance(distance)
            }
          }
        }}
        onPointerUp={(event) => {
          const start = dragStart.current
          if (start?.pointerId !== event.pointerId) return
          const distance = event.clientX - start.x
          if (Math.abs(distance) >= 36) moveParticipant(distance < 0 ? 1 : -1)
          dragStart.current = null
          setDragDistance(0)
        }}
        onLostPointerCapture={(event) => {
          if (event.target !== event.currentTarget) return
          if (dragStart.current?.pointerId !== event.pointerId) return
          dragStart.current = null
          setDragDistance(0)
        }}
        onPointerCancel={() => {
          dragStart.current = null
          setDragDistance(0)
        }}
        onDragStart={(event) => event.preventDefault()}
      >
        {participants.map((participant, index) => {
          const half = Math.floor(participants.length / 2)
          const offset =
            ((index - participantIndex + participants.length + half) % participants.length) - half
          const photos = participant.photoSources.length ? participant.photoSources : [null]

          return (
            <li
              key={participant.userId}
              aria-hidden={offset !== 0}
              className="participant-carousel-card"
              data-active={offset === 0}
              data-nearby={Math.abs(offset) <= 1}
              style={
                {
                  '--card-offset': offset,
                  '--card-drag': `${dragDistance}px`,
                } as CSSProperties
              }
            >
              {photos.map((source, photoIndex) => (
                <ParticipantPhoto
                  key={photoIndex}
                  src={source}
                  participantName={participant.displayName}
                  photoNumber={photoIndex + 1}
                  onExpand={
                    source && offset === 0
                      ? () => {
                          setExpandedPhoto({
                            src: source,
                            name: participant.displayName,
                            number: photoIndex + 1,
                          })
                          photoDialog.current?.showModal()
                        }
                      : undefined
                  }
                />
              ))}
            </li>
          )
        })}
      </ul>

      <dialog
        ref={photoDialog}
        aria-label="Foto ampliada"
        className="m-auto! w-[calc(100%_-_1rem)] max-w-5xl rounded-2xl bg-[#173f35] p-3 text-white backdrop:bg-black/85"
        onClose={() => setExpandedPhoto(null)}
      >
        <div className="mb-2 flex items-center justify-between gap-3">
          <p>{expandedPhoto?.name}</p>
          <button
            type="button"
            className="min-h-11 rounded-xl bg-white px-4 font-semibold text-[#173f35]"
            onClick={() => photoDialog.current?.close()}
          >
            Cerrar foto
          </button>
        </div>
        {expandedPhoto && (
          <img
            src={expandedPhoto.src}
            alt={`Jersey navideño de ${expandedPhoto.name}, foto ${expandedPhoto.number}`}
            className="max-h-[calc(100dvh-6rem)] w-full object-contain"
          />
        )}
      </dialog>

      {participants.length > 1 && (
        <div className="flex items-center justify-between">
          <button
            type="button"
            aria-label="Participante anterior"
            onClick={() => moveParticipant(-1)}
            className="inline-flex min-h-11 items-center rounded-xl border border-[#173f35]/15 px-3 py-2"
          >
            Anterior
          </button>
          <button
            type="button"
            aria-label="Participante siguiente"
            onClick={() => moveParticipant(1)}
            className="inline-flex min-h-11 items-center rounded-xl border border-[#173f35]/15 px-3 py-2"
          >
            Siguiente
          </button>
        </div>
      )}

      {data.status === 'voting' && (
        <>
          <div className="space-y-3">
            <p className="font-semibold">Asigna puntos a tres personas distintas.</p>
            <div className="grid grid-cols-3 gap-2">
              {points.map((point, index) => {
                const isSelected = selection[index] === currentParticipant.userId
                const pointLabel = `${point} ${point === 1 ? 'punto' : 'puntos'}`

                return (
                  <button
                    key={point}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => assignPoints(currentParticipant.userId, index)}
                    disabled={currentParticipant.userId === voterId}
                    className={`min-h-12 rounded-xl border px-2 py-2 font-semibold disabled:bg-[#e2e8e4] disabled:text-[#476159] ${
                      isSelected
                        ? 'border-[#173f35] bg-[#173f35] text-white'
                        : 'border-[#173f35]/20 bg-white'
                    }`}
                  >
                    {isSelected ? `${pointLabel} ✓` : pointLabel}
                  </button>
                )
              })}
            </div>
            {currentParticipant.userId === voterId && (
              <p className="text-sm text-[#173f35]/70">No puedes votarte.</p>
            )}
          </div>

          <section aria-label="Tu papeleta" className="rounded-2xl bg-[#f7f3e8] p-4">
            <h3 className="font-bold">Tu papeleta</h3>
            <ul className="mt-2 space-y-1">
              {points.map((point, index) => {
                const selectedParticipant = participants.find(
                  (participant) => participant.userId === selection[index],
                )

                return (
                  <li key={point}>
                    {point} {point === 1 ? 'punto' : 'puntos'}:{' '}
                    {selectedParticipant?.displayName ?? 'Sin asignar'}
                  </li>
                )
              })}
            </ul>
          </section>

          {validationErrors.length > 0 && (
            <p className="text-sm text-[#173f35]/70">{validationErrors[0]}</p>
          )}
          {saveError && <ErrorState message={saveError} />}
          {saveMessage && <p role="status">{saveMessage}</p>}

          {isReviewing ? (
            <div className="space-y-3">
              <h3 className="text-lg font-bold">Confirma tu papeleta</h3>
              <button
                type="button"
                onClick={() => setIsReviewing(false)}
                className="min-h-11 rounded-xl border border-[#173f35]/20 px-4 py-2 font-semibold"
              >
                Volver a las fotos
              </button>
              <button
                type="button"
                onClick={() => void confirmBallot()}
                disabled={isSaving}
                className="min-h-11 rounded-xl bg-[#a93c35] px-4 py-2 font-semibold text-white disabled:bg-[#e2e8e4] disabled:text-[#476159]"
              >
                {isSaving
                  ? 'Guardando...'
                  : hasSubmitted
                    ? 'Confirmar cambios'
                    : 'Confirmar y enviar'}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setIsReviewing(true)}
              disabled={validationErrors.length > 0 || isSaving || (hasSubmitted && !hasChanges)}
              className="min-h-11 rounded-xl bg-[#173f35] px-4 py-2 font-semibold text-white disabled:bg-[#e2e8e4] disabled:text-[#476159]"
            >
              {hasSubmitted
                ? hasChanges
                  ? 'Revisar cambios'
                  : 'Papeleta guardada'
                : 'Revisar papeleta'}
            </button>
          )}
        </>
      )}
    </section>
  )
}

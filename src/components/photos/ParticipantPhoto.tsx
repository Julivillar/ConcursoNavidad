import { useState } from 'react'

interface ParticipantPhotoProps {
  src: string | null
  participantName: string
  photoNumber?: number
}

export function ParticipantPhoto({ src, participantName, photoNumber = 1 }: ParticipantPhotoProps) {
  const [hasLoadError, setHasLoadError] = useState(false)

  if (!src || hasLoadError) {
    return (
      <div
        role="img"
        aria-label={`Foto pendiente de ${participantName}`}
        className="flex aspect-[4/3] items-center justify-center rounded-2xl bg-[#f7f3e8] p-4 text-center text-sm text-[#173f35]/65"
      >
        Foto pendiente
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={`Jersey navideño de ${participantName}, foto ${photoNumber}`}
      loading="lazy"
      onError={() => setHasLoadError(true)}
      className="aspect-[4/3] w-full rounded-2xl bg-[#f7f3e8] object-contain p-2"
    />
  )
}

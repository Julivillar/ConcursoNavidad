import { z } from 'zod'

export const ParticipantPhotoConfigSchema = z.record(z.string(), z.array(z.string().min(1)).max(2))

export function buildParticipantPhotoConfig(
  photoModules: Record<string, string>,
  additionalSources: Record<string, string[]> = {},
): Record<string, string[]> {
  const photoConfig: Record<string, string[]> = {}
  const sortedPhotoModules = Object.entries(photoModules).sort(([left], [right]) =>
    left.localeCompare(right, 'en', { numeric: true }),
  )

  for (const [filePath, source] of sortedPhotoModules) {
    const match = filePath.match(/\/participants\/([^/]+)\//i)

    if (!match) {
      continue
    }

    const participant = match[1].toLowerCase()
    photoConfig[participant] ??= []
    photoConfig[participant].push(source)
  }

  for (const [participantName, sources] of Object.entries(additionalSources)) {
    const participant = participantName.trim().toLowerCase()
    photoConfig[participant] = [...(photoConfig[participant] ?? []), ...sources]
  }

  return ParticipantPhotoConfigSchema.parse(photoConfig)
}

const localPhotoModules = import.meta.glob<string>(
  '../../assets/participants/*/*.{avif,gif,jpeg,jpg,png,webp}',
  { eager: true, import: 'default', query: '?url' },
)

const additionalPhotoSources: Record<string, string[]> = {}
const participantPhotoConfig = buildParticipantPhotoConfig(
  localPhotoModules,
  additionalPhotoSources,
)

export function getParticipantPhotoSources(displayName: string): string[] {
  return participantPhotoConfig[displayName.trim().toLowerCase()] ?? []
}

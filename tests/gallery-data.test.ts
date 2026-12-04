import { describe, expect, it, vi } from 'vitest'
import {
  buildGalleryParticipants,
  GalleryDataError,
  type FirestoreDocumentData,
} from '../src/features/entries/galleryData'

vi.mock('../src/features/entries/participantPhotos', () => ({
  getParticipantPhotoSources: (name: string) => (name === 'Guest' ? [] : ['/photo']),
}))

const members: FirestoreDocumentData[] = [
  {
    id: 'juli-uid',
    data: { role: 'admin', active: true, displayNameSnapshot: 'Juli' },
  },
  {
    id: 'guest-uid',
    data: { role: 'participant', active: true, displayNameSnapshot: 'Guest' },
  },
  {
    id: 'inactive-uid',
    data: { role: 'participant', active: false, displayNameSnapshot: 'Inactive' },
  },
]

describe('buildGalleryParticipants', () => {
  it('shows active members and leaves missing photos for the placeholder during preparation', () => {
    const participants = buildGalleryParticipants('submission', members)

    expect(participants.map(({ displayName }) => displayName)).toEqual(['Guest', 'Juli'])
    expect(participants.find(({ displayName }) => displayName === 'Guest')?.photoSources).toEqual(
      [],
    )
  })

  it('filters members without photos during and after voting without reading candidature documents', () => {
    expect(
      buildGalleryParticipants('voting', members).map(({ displayName }) => displayName),
    ).toEqual(['Juli'])
    expect(
      buildGalleryParticipants('closed', members).map(({ displayName }) => displayName),
    ).toEqual(['Juli'])
  })

  it('rejects malformed member documents', () => {
    expect(() => buildGalleryParticipants('submission', [{ id: 'bad', data: {} }])).toThrow(
      GalleryDataError,
    )
  })
})

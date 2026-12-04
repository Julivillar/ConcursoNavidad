import { describe, expect, it } from 'vitest'
import {
  buildParticipantPhotoConfig,
  getParticipantPhotoSources,
  ParticipantPhotoConfigSchema,
} from '../src/features/entries/participantPhotos'

describe('ParticipantPhotoConfigSchema', () => {
  it('limits each participant to two image sources', () => {
    expect(
      ParticipantPhotoConfigSchema.safeParse({
        juli: ['local-image.png', 'https://example.test/second.jpg'],
      }).success,
    ).toBe(true)
    expect(
      ParticipantPhotoConfigSchema.safeParse({
        juli: ['one.png', 'two.png', 'three.png'],
      }).success,
    ).toBe(false)
  })

  it('returns no images for a participant without a configured source', () => {
    expect(getParticipantPhotoSources('Unknown participant')).toEqual([])
  })

  it('discovers and orders every image in a participant folder', () => {
    expect(
      buildParticipantPhotoConfig({
        '../../assets/participants/juli/2.jpg': '/juli-2.jpg',
        '../../assets/participants/juli/1.png': '/juli-1.png',
        '../../assets/participants/malu/1.webp': '/malu-1.webp',
      }),
    ).toEqual({
      juli: ['/juli-1.png', '/juli-2.jpg'],
      malu: ['/malu-1.webp'],
    })
  })

  it('includes additional URL sources and enforces the two-photo maximum', () => {
    expect(
      buildParticipantPhotoConfig(
        { '../../assets/participants/juli/1.png': '/juli-1.png' },
        { juli: ['https://example.test/juli-2.jpg'] },
      ),
    ).toEqual({ juli: ['/juli-1.png', 'https://example.test/juli-2.jpg'] })
    expect(() =>
      buildParticipantPhotoConfig(
        {
          '../../assets/participants/juli/1.png': '/juli-1.png',
          '../../assets/participants/juli/2.png': '/juli-2.png',
        },
        { juli: ['https://example.test/juli-3.jpg'] },
      ),
    ).toThrow()
  })
})

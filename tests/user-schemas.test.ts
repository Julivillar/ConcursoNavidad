import { describe, expect, it } from 'vitest'
import { MemberSchema } from '../src/schemas/member'
import { UserProfileSchema } from '../src/schemas/user'

describe('UserProfileSchema', () => {
  it('accepts a named active user profile', () => {
    expect(UserProfileSchema.safeParse({ name: 'Juli', active: true }).success).toBe(true)
  })

  it('rejects empty names and unexpected fields', () => {
    expect(UserProfileSchema.safeParse({ name: '  ', active: true }).success).toBe(false)
    expect(UserProfileSchema.safeParse({ name: 'Juli', active: true, role: 'admin' }).success).toBe(
      false,
    )
  })
})

describe('MemberSchema', () => {
  it('accepts admin and participant membership roles', () => {
    expect(
      MemberSchema.safeParse({
        role: 'admin',
        active: true,
        displayNameSnapshot: 'Juli',
      }).success,
    ).toBe(true)
    expect(
      MemberSchema.safeParse({
        role: 'participant',
        active: true,
        displayNameSnapshot: 'Malu',
      }).success,
    ).toBe(true)
  })

  it('rejects unsupported roles and empty display names', () => {
    expect(
      MemberSchema.safeParse({
        role: 'owner',
        active: true,
        displayNameSnapshot: 'Juli',
      }).success,
    ).toBe(false)
    expect(
      MemberSchema.safeParse({
        role: 'participant',
        active: true,
        displayNameSnapshot: '',
      }).success,
    ).toBe(false)
  })
})

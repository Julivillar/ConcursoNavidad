import { describe, expect, it } from 'vitest'
import { AuthorizationDataError, parseMemberAccess } from '../src/features/auth/memberAccess'
import { isFirestorePermissionDenied } from '../src/features/auth/authErrors'

const activeUser = { name: 'Test User', active: true }
const activeMember = {
  role: 'participant',
  active: true,
  displayNameSnapshot: 'Test User',
}

describe('parseMemberAccess', () => {
  it('accepts an active user with an active contest membership', () => {
    expect(parseMemberAccess(activeUser, activeMember)).toEqual({
      profile: activeUser,
      member: activeMember,
    })
  })

  it('denies access when the profile or membership is missing or inactive', () => {
    expect(parseMemberAccess(null, activeMember)).toBeNull()
    expect(parseMemberAccess(activeUser, null)).toBeNull()
    expect(parseMemberAccess({ ...activeUser, active: false }, activeMember)).toBeNull()
    expect(parseMemberAccess(activeUser, { ...activeMember, active: false })).toBeNull()
  })

  it('reports malformed authorization documents instead of accepting them', () => {
    expect(() => parseMemberAccess(activeUser, { ...activeMember, role: 'owner' })).toThrow(
      AuthorizationDataError,
    )
  })
})

describe('isFirestorePermissionDenied', () => {
  it('recognizes Firestore permission errors', () => {
    expect(isFirestorePermissionDenied({ code: 'permission-denied' })).toBe(true)
    expect(isFirestorePermissionDenied({ code: 'unavailable' })).toBe(false)
  })
})

import { doc, getDoc } from 'firebase/firestore'
import { MemberSchema, type Member } from '../../schemas/member'
import { UserProfileSchema, type UserProfile } from '../../schemas/user'
import { getFirebaseContestId, getFirebaseFirestore } from '../../services/firebase'

export interface MemberAccess {
  profile: UserProfile
  member: Member
}

export class AuthorizationDataError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AuthorizationDataError'
  }
}

export function parseMemberAccess(userData: unknown, memberData: unknown): MemberAccess | null {
  if (userData === null || memberData === null) {
    return null
  }

  const parsedUser = UserProfileSchema.safeParse(userData)

  if (!parsedUser.success) {
    throw new AuthorizationDataError('El perfil de usuario en Firestore tiene un formato inválido.')
  }

  if (!parsedUser.data.active) {
    return null
  }

  const parsedMember = MemberSchema.safeParse(memberData)

  if (!parsedMember.success) {
    throw new AuthorizationDataError('La membresía en Firestore tiene un formato inválido.')
  }

  if (!parsedMember.data.active) {
    return null
  }

  return {
    profile: parsedUser.data,
    member: parsedMember.data,
  }
}

export async function getMemberAccess(uid: string): Promise<MemberAccess | null> {
  const firestore = await getFirebaseFirestore()
  const userSnapshot = await getDoc(doc(firestore, 'users', uid))

  if (!userSnapshot.exists()) {
    return null
  }

  const parsedUser = UserProfileSchema.safeParse(userSnapshot.data())

  if (!parsedUser.success) {
    throw new AuthorizationDataError('El perfil de usuario en Firestore tiene un formato inválido.')
  }

  if (!parsedUser.data.active) {
    return null
  }

  const contestId = getFirebaseContestId()
  const memberSnapshot = await getDoc(doc(firestore, 'contests', contestId, 'members', uid))

  if (!memberSnapshot.exists()) {
    return null
  }

  return parseMemberAccess(parsedUser.data, memberSnapshot.data())
}

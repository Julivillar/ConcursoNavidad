import { z } from 'zod'

export const MemberRoleSchema = z.enum(['admin', 'participant'])

export const MemberSchema = z
  .object({
    role: MemberRoleSchema,
    active: z.boolean(),
    displayNameSnapshot: z.string().trim().min(1).max(80),
  })
  .strict()

export type MemberRole = z.infer<typeof MemberRoleSchema>
export type Member = z.infer<typeof MemberSchema>

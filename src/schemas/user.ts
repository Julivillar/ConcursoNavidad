import { z } from 'zod'

export const UserProfileSchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    active: z.boolean(),
  })
  .strict()

export type UserProfile = z.infer<typeof UserProfileSchema>

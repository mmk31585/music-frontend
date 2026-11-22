import z from 'zod'

export const UserPropsSchema = z.object({
  avatar_url: z.string().nullable().optional(),
  created_at: z.string(),
  full_name: z.string(),
  id: z.string(),
  updated_at: z.string().nullable(),
  username: z.string(),
})

export type UserProps = z.infer<typeof UserPropsSchema>

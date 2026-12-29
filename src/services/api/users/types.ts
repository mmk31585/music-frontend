import z from 'zod'

export const UserPropsSchema = z
  .object({
    avatar_url: z.string().nullable().optional(),
    bio: z.string().nullable().optional(),
    created_at: z.string().nullable().optional().default(''),
    display_name: z.string().nullable().optional(),
    full_name: z.string().nullable().optional().transform((v) => v ?? ''),
    handle: z.string().nullable().optional(),
    id: z.union([z.string(), z.number()]).transform(String),
    is_creator: z.boolean().nullable().optional(),
    is_public: z.boolean().nullable().optional(),
    preferences: z.string().nullable().optional(),
    updated_at: z.string().nullable().optional(),
    username: z.string().nullable().optional().transform((v) => v ?? ''),
  })
  .passthrough()

export type UserProps = z.infer<typeof UserPropsSchema>

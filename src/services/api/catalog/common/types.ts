import { z } from 'zod'

// Shared ID schema used across all catalog entities
export const IdSchema = z.union([z.string(), z.number()])

export type Id = z.infer<typeof IdSchema>

export interface PaginatedResponse<T> {
  data: T[]
  limit: number
  page: number
  total: number
  totalPages: number
}

// Common pagination types
export interface PaginationParams {
  limit?: number
  order?: 'asc' | 'desc'
  page?: number
  sort?: string
}

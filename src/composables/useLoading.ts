import type { AxiosRequestConfig } from 'axios'
import type { ZodType } from 'zod'

import isObject from 'lodash.isobject'
import { computed, ref, type Ref, unref } from 'vue'

import type { ApiResponseProps, MetaProps, PaginatedProps } from '@/plugins/client/types'

import { useRequest } from '@/composables'

export type LoadingOptionsType<T, TBody = unknown, TQuery = Record<string, unknown>> = {
  allowEmptyArray?: boolean
  body?: Ref<TBody> | TBody
  immediate?: boolean
  key?: string
  method?: string
  parameters?: unknown[]
  query?: Ref<TQuery> | TQuery
  schema?: ZodType<T>
}

type LoadingResult<T> = {
  data: Ref<null | T>
  error: Ref<ApiResponseProps | Error | null>
  items: Ref<T extends PaginatedProps<infer U> ? U[] : T extends Array<infer U> ? U[] : T[]>
  load: (...args: unknown[]) => Promise<void>
  meta: Ref<MetaProps>
  pending: Ref<boolean>
  reload: (...args: unknown[]) => Promise<void>
}

/**
 * A composable that wraps data fetching with loading/error/data state management.
 *
 * Accepts either a URL string (uses `useRequest`) or a fetcher function.
 */
export function useLoading<TData, TBody = unknown, TQuery = Record<string, unknown>>(
  fetcher: ((...args: unknown[]) => Promise<TData>) | string,
  options?: LoadingOptionsType<TData, TBody, TQuery>,
): LoadingResult<TData> {
  const defaultMeta: MetaProps = {
    current_page: 1,
    last_page: 1,
    path: '',
    per_page: 0,
    total: 0,
  }

  const data = ref<null | TData>(null) as Ref<null | TData>
  const pending = ref(false)
  const error = ref<ApiResponseProps | Error | null>(null)

  const items: Ref<
    TData extends PaginatedProps<infer U> ? U[] : TData extends Array<infer U> ? U[] : TData[]
  > = computed(() => {
    const val = data.value
    if (val && typeof val === 'object' && 'items' in val) {
      return (val as PaginatedProps<unknown>).items as TData extends PaginatedProps<infer U>
        ? U[]
        : TData[]
    }
    if (Array.isArray(val)) return val as unknown as TData[]
    return val ? [val] : []
  }) as any

  const meta = computed<MetaProps>(() => {
    const val = data.value
    if (val && typeof val === 'object' && 'meta' in val) {
      return (val as Record<string, unknown>).meta as MetaProps
    }
    // Return a fresh copy to prevent shared-reference mutation
    return { ...defaultMeta }
  })

  const load = async (...args: unknown[]) => {
    if (pending.value) return
    pending.value = true
    error.value = null

    try {
      let res: ApiResponseProps | TData

      if (typeof fetcher === 'string') {
        res = await useRequest<TData>(
          fetcher,
          {
            data: options?.body ? unref(options.body as TBody) : undefined,
            method: options?.method,
            params: options?.query ? unref(options.query as TQuery) : undefined,
          } as AxiosRequestConfig,
          {
            allowEmptyArray: true,
            schema: options?.schema,
          },
        )
      } else {
        res = await fetcher(...args)
      }

      if (
        res &&
        typeof res === 'object' &&
        'type' in res &&
        (res as ApiResponseProps).type === 'error'
      ) {
        error.value = res as ApiResponseProps
      } else {
        data.value = res as TData
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        error.value = err
      } else if (isObject(err)) {
        error.value = err as ApiResponseProps
      } else {
        error.value = new Error(String(err))
      }
    } finally {
      pending.value = false
    }
  }

  if (options?.immediate) void load(...(options?.parameters ?? []))

  return {
    data,
    error,
    items,
    load,
    meta,
    pending,
    reload: load,
  }
}

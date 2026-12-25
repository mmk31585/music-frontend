import axios from 'axios'
import { describe, expect, it, vi } from 'vitest'

import { createRequestWrapper } from '@/plugins/client/request-factory'

function createRejectedClient(status: number, data: Record<string, unknown>) {
  const client = axios.create({
    adapter: async (config) => {
      throw Object.assign(new Error(`Request failed with status ${status}`), {
        config,
        isAxiosError: true,
        response: {
          config,
          data,
          headers: {},
          status,
          statusText: String(status),
        },
      })
    },
    baseURL: 'http://localhost:8080/api/v1',
  })
  return client
}

describe('createRequestWrapper 403 handling (MUSE-03)', () => {
  it('does NOT log out or redirect on ordinary 403 permission denial', async () => {
    const client = createRejectedClient(403, {
      code: 'FORBIDDEN',
      message: 'insufficient permissions',
    })
    const resetAuthStore = vi.fn()
    const clearAuthToken = vi.fn()
    const redirectToLogin = vi.fn(async () => {})
    const toastError = vi.fn()

    createRequestWrapper(client, {
      clearAuthToken,
      redirectToLogin,
      resetAuthStore,
      toast: { error: toastError, info: vi.fn(), success: vi.fn(), warning: vi.fn() },
    })

    await expect(client.get('/admin/users')).rejects.toBeTruthy()
    expect(resetAuthStore).not.toHaveBeenCalled()
    expect(clearAuthToken).not.toHaveBeenCalled()
    expect(redirectToLogin).not.toHaveBeenCalled()
    expect(toastError).toHaveBeenCalledTimes(1)
  })

  it('forces logout and redirects on explicit SESSION_REVOKED 403', async () => {
    const client = createRejectedClient(403, {
      code: 'SESSION_REVOKED',
      message: 'session revoked',
    })
    const resetAuthStore = vi.fn()
    const clearAuthToken = vi.fn()
    const redirectToLogin = vi.fn(async () => {})
    const toastError = vi.fn()

    createRequestWrapper(client, {
      clearAuthToken,
      redirectToLogin,
      resetAuthStore,
      toast: { error: toastError, info: vi.fn(), success: vi.fn(), warning: vi.fn() },
    })

    await expect(client.get('/auth/me')).rejects.toBeTruthy()
    expect(resetAuthStore).toHaveBeenCalledTimes(1)
    expect(clearAuthToken).toHaveBeenCalledTimes(1)
    expect(redirectToLogin).toHaveBeenCalledTimes(1)
    expect(toastError).toHaveBeenCalledTimes(1)
  })
})

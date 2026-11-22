import type { UseRequestConfig } from '@/plugins/client/types'

import { useRequest } from '@/composables/useRequest'

import type { CheckoutRequest, CheckoutResponse, Payment, Plan, Subscription } from './types'

import { SubscriptionApiRoutes } from './enums'

export const useSubscriptionApi = () => {
  const listPlans = async (config?: UseRequestConfig<{ plans: Plan[] }>) => {
    return useRequest<{ plans: Plan[] }>(
      SubscriptionApiRoutes.PLANS,
      { method: 'GET' },
      { silent: true, ...config },
    )
  }

  const currentSubscription = async (config?: UseRequestConfig<Subscription>) => {
    return useRequest<Subscription>(
      SubscriptionApiRoutes.ME,
      { method: 'GET' },
      { silent: true, ...config },
    )
  }

  const listSubscriptions = async (
    config?: UseRequestConfig<{ subscriptions: Subscription[] }>,
  ) => {
    return useRequest<{ subscriptions: Subscription[] }>(
      SubscriptionApiRoutes.HISTORY,
      { method: 'GET' },
      { silent: true, ...config },
    )
  }

  const checkout = async (
    payload: CheckoutRequest,
    config?: UseRequestConfig<CheckoutResponse>,
  ) => {
    return useRequest<CheckoutResponse>(
      SubscriptionApiRoutes.CHECKOUT,
      { data: payload, method: 'POST' },
      { silent: false, ...config },
    )
  }

  const cancel = async (config?: UseRequestConfig<void>) => {
    return useRequest<void>(
      SubscriptionApiRoutes.CANCEL,
      { method: 'POST' },
      { silent: false, ...config },
    )
  }

  const listPayments = async (config?: UseRequestConfig<{ payments: Payment[] }>) => {
    return useRequest<{ payments: Payment[] }>(
      SubscriptionApiRoutes.PAYMENTS,
      { method: 'GET' },
      { silent: true, ...config },
    )
  }

  return { cancel, checkout, currentSubscription, listPayments, listPlans, listSubscriptions }
}

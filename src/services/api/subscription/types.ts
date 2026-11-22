export interface CheckoutRequest {
  callbackUrl?: string
  planId: string
  provider?: string
}

export interface CheckoutResponse {
  authority?: string
  available: boolean
  message: string
  payment?: Payment
  redirectUrl?: string
  subscription?: Subscription
}

export interface Payment {
  amountCents: number
  createdAt: string
  currency: string
  failureReason?: null | string
  id: string
  paidAt?: null | string
  planId?: null | string
  provider?: null | string
  status: string
  subscriptionId?: null | string
  userId: string
}

export interface Plan {
  available: boolean
  code: string
  currency: string
  description?: null | string
  features: string[]
  id: string
  interval: string
  isActive: boolean
  isPremium: boolean
  name: string
  priceCents: number
}

export interface Subscription {
  cancelAtPeriodEnd: boolean
  canceledAt?: null | string
  createdAt: string
  currentPeriodEnd?: null | string
  currentPeriodStart: string
  id: string
  plan?: Plan
  planId: string
  status: string
  userId: string
}

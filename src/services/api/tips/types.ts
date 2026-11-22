export interface CreateTipRequest {
  amount_cents: number
  artist_id: string
  callback_url: string
  currency?: string
  message?: string
  track_id?: string
}

export interface Tip {
  amount_cents: number
  artist_id: string
  created_at: string
  currency: string
  id: string
  message?: null | string
  paid_at?: null | string
  provider?: null | string
  provider_pay_id?: null | string
  sender_id: string
  status: string
  track_id?: null | string
}

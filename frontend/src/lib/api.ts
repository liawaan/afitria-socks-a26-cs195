import axios, { AxiosError } from 'axios'
import type { AxiosRequestConfig } from 'axios'

export type Intent = 'tanya_produk' | 'beli_eceran' | 'order_grosir' | 'lainnya'
export type SubIntent =
  | 'beli_eceran'
  | 'cancel_order'
  | 'closure_chitchat'
  | 'complain_return'
  | 'greeting_chitchat'
  | 'order_grosir'
  | 'out_of_scope'
  | 'payment_info'
  | 'shipping_info'
  | 'stock_check'
  | 'tanya_product'
export type Action = 'answer' | 'shopee' | 'form' | 'decline' | 'clarify' | 'handoff'

export type CatalogItem = {
  id: string
  name: string
  variant: 'muslimah' | 'anak' | 'sekolah' | 'pria' | 'lainnya'
  priceIdr: number
  shopeeUrl: string
  sizeCm: number | null
  material: string | null
  confirmed: boolean
}

export type Variant = { id: string; label: string; shopeeTab: string }

export type CatalogInsight = {
  title: string
  description: string
}

export type Recommendation = {
  id: string
  name: string
  category: string
  badge: string
  material: string
  size_info: string
  price: string
  rating: number
  sold: string
  reason: string
  shopee_url: string
  image: string
  images: string[]
}

export type RecommendationsResponse = {
  generatedAt: string
  source: string
  insights: CatalogInsight[]
  recommendations: Recommendation[]
}

export type AssistantResponse = {
  intent: Intent
  intents?: Intent[]
  sub_intents?: SubIntent[]
  confidence: number
  reply: string
  action: Action
  source: 'rag' | 'template'
  degraded: boolean
  links: { shopee: string; whatsapp?: string }
}

export type StoreMetric = {
  key: string
  label: string
  value: number
  display?: string
  note?: string
  source?: string
  verified: boolean
}

export type StoreStats = {
  store: { name: string; shopee: string; maps?: string; hours?: string; address?: string }
  metrics: StoreMetric[]
  top: Array<{ id: number; title: string; sold: number; display: string }>
  generatedAt: string
  harvestDate: string
  source: string
}

export type LeadScore = {
  score: number
  tier: 'Panas' | 'Hangat' | 'Dingin'
  reason: string
}

const rawEnvBase = import.meta.env.VITE_API_BASE_URL as string | undefined
const BASE = rawEnvBase && rawEnvBase.trim().length > 0 ? rawEnvBase.trim() : 'http://localhost:8080/api/v1'

export const http = axios.create({
  baseURL: BASE,
  headers: { 'Content-Type': 'application/json' },
  timeout: 10_000,
})

type ApiErrorBody = {
  error?: {
    code?: string
    message?: string
    details?: Array<{ field: string; message: string }>
  }
}

export type ApiError = Error & {
  status?: number
  code?: string
  details?: Array<{ field: string; message: string }>
}

async function request<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  try {
    const res = await http.request<T>({ url, ...config })
    return res.data
  } catch (err) {
    if (err instanceof AxiosError && err.response) {
      const body = err.response.data as ApiErrorBody | null
      const message = body?.error?.message ?? `Permintaan gagal (${err.response.status}).`
      const apiError: ApiError = Object.assign(new Error(message), {
        status: err.response.status,
        code: body?.error?.code,
        details: body?.error?.details ?? [],
      })
      throw apiError
    }
    throw err
  }
}

export const api = {
  catalog: () => request<{ updatedAt: string; items: CatalogItem[]; variants: Variant[] }>('/catalog'),
  recommendations: () => request<RecommendationsResponse>('/recommendations'),
  stats: () => request<StoreStats>('/stats'),
  ask: (message: string) =>
    request<AssistantResponse>('/assistant/query', { method: 'POST', data: { message } }),
  lead: (input: { name: string; variantId: string; dozens: number; consent: true }) =>
    request<{ orderRef: string; waUrl: string; previewText: string; leadScore?: LeadScore }>('/leads/wholesale', {
      method: 'POST',
      data: input,
    }),
}

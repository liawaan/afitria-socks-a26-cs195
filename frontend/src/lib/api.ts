import axios, { AxiosError } from 'axios';
import type { AxiosRequestConfig } from 'axios';

export type Intent = 'tanya_produk' | 'beli_eceran' | 'order_grosir' | 'lainnya';
export type Action = 'answer' | 'shopee' | 'form' | 'decline' | 'clarify' | 'handoff';

export type CatalogItem = {
  id: string;
  name: string;
  variant: 'muslimah' | 'anak' | 'lainnya';
  priceIdr: number;
  shopeeUrl: string;
  sizeCm: number | null;
  material: string | null;
  confirmed: boolean;
};

export type Variant = { id: string; label: string; shopeeTab: string };

export type AssistantResponse = {
  intent: Intent;
  confidence: number;
  reply: string;
  action: Action;
  source: 'rag' | 'template';
  degraded: boolean;
  links: { shopee: string; whatsapp?: string };
};

export type StoreMetric = {
  key: string;
  label: string;
  value: number;
  display?: string;
  note?: string;
  source?: string;
  verified: boolean;
};

export type StoreStats = {
  store: { name: string; shopee: string; maps?: string; hours?: string; address?: string };
  metrics: StoreMetric[];
  top: Array<Record<string, unknown>>;
  generatedAt: string;
  harvestDate: string;
  source: string;
};

export type LeadScore = {
  score: number;
  tier: 'Panas' | 'Hangat' | 'Dingin';
  reason: string;
};

const BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080/api/v1';

export const http = axios.create({
  baseURL: BASE,
  headers: { 'Content-Type': 'application/json' },
  timeout: 10_000,
});

type ApiErrorBody = {
  error?: {
    message?: string;
    details?: Array<{ field: string; message: string }>;
  };
};

async function request<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  try {
    const res = await http.request<T>({ url, ...config });
    return res.data;
  } catch (err) {
    if (err instanceof AxiosError && err.response) {
      const body = err.response.data as ApiErrorBody | null;
      const message = body?.error?.message ?? `Permintaan gagal (${err.response.status}).`;
      throw Object.assign(new Error(message), {
        status: err.response.status,
        details: body?.error?.details ?? [],
      });
    }
    throw err;
  }
}

export const api = {
  catalog: () => request<{ updatedAt: string; items: CatalogItem[]; variants: Variant[] }>('/catalog'),
  stats: () => request<StoreStats>('/stats'),
  ask: (message: string) =>
    request<AssistantResponse>('/assistant/query', { method: 'POST', data: { message } }),
  lead: (input: { name: string; variantId: string; dozens: number }) =>
    request<{ orderRef: string; waUrl: string; previewText: string; leadScore?: LeadScore }>('/leads/wholesale', {
      method: 'POST',
      data: input,
    }),
};

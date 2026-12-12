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

const BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080/api/v1';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const message = body?.error?.message ?? `Permintaan gagal (${res.status}).`;
    throw Object.assign(new Error(message), { status: res.status, details: body?.error?.details ?? [] });
  }
  return body as T;
}

export type LeadScore = {
  score: number;
  tier: 'Panas' | 'Hangat' | 'Dingin';
  reason: string;
};

export const api = {
  catalog: () => request<{ updatedAt: string; items: CatalogItem[]; variants: Variant[] }>('/catalog'),
  stats: () => request<StoreStats>('/stats'),
  ask: (message: string) =>
    request<AssistantResponse>('/assistant/query', { method: 'POST', body: JSON.stringify({ message }) }),
  lead: (input: { name: string; variantId: string; dozens: number }) =>
    request<{ orderRef: string; waUrl: string; previewText: string; leadScore?: LeadScore }>('/leads/wholesale', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
};

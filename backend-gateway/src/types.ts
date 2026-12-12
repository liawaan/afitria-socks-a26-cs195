export type Intent = 'tanya_produk' | 'beli_eceran' | 'order_grosir' | 'lainnya';
export type Action = 'answer' | 'shopee' | 'form' | 'decline' | 'clarify' | 'handoff';

export type AssistantAnswer = {
  intent: Intent;
  confidence: number;
  reply: string;
  source: 'rag' | 'template';
  degraded: boolean;
};

export type Deps = {
  now: () => Date;
  rand: () => number;
  answer: (message: string) => Promise<AssistantAnswer>;
};

export type Intent = 'tanya_produk' | 'beli_eceran' | 'order_grosir' | 'lainnya';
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
  | 'tanya_product';
export type Action = 'answer' | 'shopee' | 'form' | 'decline' | 'clarify' | 'handoff';

export type AssistantAnswer = {
  intent: Intent;
  intents: Intent[];
  subIntents: SubIntent[];
  confidence: number;
  reply: string;
  source: 'rag' | 'template';
  degraded: boolean;
  handoff?: boolean;
  clarify?: boolean;
};

export type Deps = {
  now: () => Date;
  rand: () => number;
  answer: (message: string) => Promise<AssistantAnswer>;
};

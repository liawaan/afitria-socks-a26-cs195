import type { AssistantResponse } from './api';

export type ChatMessage = {
  role: 'user' | 'assistant';
  text: string;
  action?: AssistantResponse['action'];
  links?: AssistantResponse['links'];
};

export function nextMessages(history: ChatMessage[], userText: string): ChatMessage[] {
  return [...history, { role: 'user', text: userText }];
}

export function appendAnswer(history: ChatMessage[], answer: AssistantResponse): ChatMessage[] {
  return [...history, { role: 'assistant', text: answer.reply, action: answer.action, links: answer.links }];
}

export function appendError(history: ChatMessage[], prefix: string): ChatMessage[] {
  return [...history, { role: 'assistant', text: `${prefix} Silakan coba lagi atau isi formulir partai besar.` }];
}

/** Satu-satunya tempat keputusan intent dipetakan ke UI. */
export function uiActionFor(action: AssistantResponse['action']): 'answer' | 'shopee' | 'form' | 'decline' {
  return action;
}

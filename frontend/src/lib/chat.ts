import type { AssistantResponse, Intent, SubIntent } from './api'

export type ChatMessage = {
  id: string
  role: 'user' | 'assistant'
  text: string
  action?: AssistantResponse['action']
  intents?: Intent[]
  subIntents?: SubIntent[]
  source?: AssistantResponse['source']
  degraded?: boolean
  links?: AssistantResponse['links']
  isError?: boolean
}

let messageCounter = 0

function nextId(prefix: string): string {
  messageCounter += 1
  return `${prefix}-${messageCounter}`
}

export function nextMessages(history: ChatMessage[], userText: string): ChatMessage[] {
  return [...history, { id: nextId('u'), role: 'user', text: userText }]
}

export function appendAnswer(history: ChatMessage[], answer: AssistantResponse): ChatMessage[] {
  const cleaned = history.length > 0 && history[history.length - 1]?.isError ? history.slice(0, -1) : history
  return [
    ...cleaned,
    {
      id: nextId('a'),
      role: 'assistant',
      text: answer.reply,
      action: answer.action,
      intents: answer.intents ?? [answer.intent],
      subIntents: answer.sub_intents ?? [],
      source: answer.source,
      degraded: answer.degraded,
      links: answer.links,
    },
  ]
}

export function appendError(history: ChatMessage[], prefix: string): ChatMessage[] {
  const cleaned = history.length > 0 && history[history.length - 1]?.isError ? history.slice(0, -1) : history
  const text = prefix.includes('coba lagi')
    ? prefix
    : `${prefix} Silakan coba lagi atau isi formulir partai besar.`
  return [...cleaned, { id: nextId('e'), role: 'assistant', text, isError: true }]
}

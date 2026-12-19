import { describe, expect, it } from 'vitest'
import { appendAnswer, appendError, nextMessages } from './chat'
import type { AssistantResponse } from './api'

const answer: AssistantResponse = {
  intent: 'tanya_produk',
  intents: ['tanya_produk', 'order_grosir'],
  sub_intents: ['tanya_product', 'order_grosir'],
  confidence: 0.85,
  reply: 'Kaos kaki muslimah berbahan Nilon dan Spandex.',
  action: 'answer',
  source: 'rag',
  degraded: false,
  links: { shopee: 'https://shopee.co.id/afitria89' },
}

describe('chat state', () => {
  it('appends user messages with stable unique ids', () => {
    const first = nextMessages([], 'halo')
    const second = nextMessages(first, 'lagi')
    expect(first[0]).toMatchObject({ role: 'user', text: 'halo' })
    expect(second[1]).toMatchObject({ role: 'user', text: 'lagi' })
    expect(first[0].id).not.toBe(second[1].id)
  })

  it('keeps action, multi-intents, degraded flag, and links from the answer', () => {
    const out = appendAnswer([], answer)
    expect(out[0]).toMatchObject({
      role: 'assistant',
      action: 'answer',
      intents: ['tanya_produk', 'order_grosir'],
      degraded: false,
    })
    expect(out[0].links?.shopee).toBe('https://shopee.co.id/afitria89')
  })

  it('replaces a trailing error bubble on retry instead of stacking duplicate errors', () => {
    const failedOnce = appendError(nextMessages([], 'halo'), 'Asisten sedang tidak bisa dihubungi.')
    expect(failedOnce).toHaveLength(2)
    expect(failedOnce[1].text).toContain('formulir partai besar')

    const failedTwice = appendError(failedOnce, 'Permintaan terlalu cepat. Mohon tunggu sebentar lalu coba lagi.')
    expect(failedTwice).toHaveLength(2)
    expect(failedTwice[1].text).toContain('Permintaan terlalu cepat')

    const recovered = appendAnswer(failedTwice, answer)
    expect(recovered).toHaveLength(2)
    expect(recovered[1].role).toBe('assistant')
    expect(recovered[1].isError).toBeUndefined()
  })

  it('never mutates the history array it receives', () => {
    const history = nextMessages([], 'halo')
    appendAnswer(history, answer)
    appendError(history, 'gagal')
    expect(history).toHaveLength(1)
  })
})

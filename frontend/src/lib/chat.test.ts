import { describe, expect, it } from 'vitest';
import { appendAnswer, appendError, nextMessages, uiActionFor } from './chat';
import type { AssistantResponse } from './api';

const answer: AssistantResponse = {
  intent: 'order_grosir',
  confidence: 0.8,
  reply: 'Silakan isi formulir partai besar.',
  action: 'form',
  source: 'template',
  degraded: false,
  links: { shopee: 'https://shopee.co.id/afitria89' },
};

describe('chat state', () => {
  it('appends the user message in order', () => {
    const first = nextMessages([], 'halo');
    expect(first).toEqual([{ role: 'user', text: 'halo' }]);
    expect(nextMessages(first, 'lagi')[1]).toEqual({ role: 'user', text: 'lagi' });
  });

  it('keeps the action and links from the answer', () => {
    const out = appendAnswer([], answer);
    expect(out[0]).toMatchObject({ role: 'assistant', action: 'form' });
    expect(out[0].links?.shopee).toBe('https://shopee.co.id/afitria89');
  });

  it('mentions the wholesale form in the error path', () => {
    const out = appendError([], 'Asisten sedang tidak bisa dihubungi.');
    expect(out[0].text).toContain('formulir partai besar');
  });

  it('never mutates the history it receives', () => {
    const history = nextMessages([], 'halo');
    appendAnswer(history, answer);
    appendError(history, 'gagal');
    expect(history).toHaveLength(1);
  });

  it('maps an action to the same UI action', () => {
    expect(uiActionFor('shopee')).toBe('shopee');
  });
});

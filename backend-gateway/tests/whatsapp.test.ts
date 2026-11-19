import { describe, expect, it } from 'vitest';
import { buildLeadMessage, buildWhatsAppUrl, orderRef } from '../src/services/whatsapp';

describe('orderRef', () => {
  it('formats AFT-YYYYMMDD-XXXX and is deterministic with injected clock/rand', () => {
    const ref = orderRef(new Date('2026-11-17T10:00:00Z'), () => 0.5);
    expect(ref).toMatch(/^AFT-20261117-[A-Z0-9]{4}$/);
    expect(orderRef(new Date('2026-11-17T10:00:00Z'), () => 0.5)).toBe(ref);
  });
});

describe('buildLeadMessage', () => {
  it('contains every field the manager needs', () => {
    const msg = buildLeadMessage({ name: 'Budi', variantLabel: 'Muslimah dewasa — polos', dozens: 12 });
    expect(msg).toContain('Budi');
    expect(msg).toContain('Muslimah dewasa — polos');
    expect(msg).toContain('12 lusin');
    expect(msg.length).toBeLessThan(600);
  });
});

describe('buildWhatsAppUrl', () => {
  it('encodes the message and strips non-digits from the number', () => {
    const url = buildWhatsAppUrl('+62 831-7956-0716', 'Halo\nNama: Budi');
    expect(url.startsWith('https://wa.me/6283179560716?text=')).toBe(true);
    expect(url).toContain('Halo%0ANama%3A%20Budi');
    expect(url.length).toBeLessThan(2000);
  });
});

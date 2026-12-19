import { describe, expect, it } from 'vitest';
import {
  buildLeadMessage,
  buildWhatsAppUrl,
  isValidWhatsAppNumber,
  orderRef,
  scoreWholesaleLead,
} from '../src/services/whatsapp';

describe('orderRef', () => {
  it('formats AFT-YYYYMMDD-XXXX and is deterministic with injected clock/rand', () => {
    const ref = orderRef(new Date('2026-11-17T10:00:00Z'), () => 0.5);
    expect(ref).toMatch(/^AFT-20261117-[A-Z0-9]{4}$/);
    expect(orderRef(new Date('2026-11-17T10:00:00Z'), () => 0.5)).toBe(ref);
  });
});

describe('scoreWholesaleLead', () => {
  it.each([
    [25, 'Panas', 7],
    [20, 'Panas', 7],
    [19, 'Hangat', 4],
    [5, 'Hangat', 4],
    [4, 'Dingin', 1],
    [1, 'Dingin', 1],
  ])('classifies %d dozens as %s (score %d)', (dozens, tier, score) => {
    const result = scoreWholesaleLead({ dozens, hasVariant: true });
    expect(result.tier).toBe(tier);
    expect(result.score).toBe(score);
    expect(result.reason.length).toBeGreaterThan(5);
  });
});

describe('isValidWhatsAppNumber', () => {
  it('accepts 10-15 digit numbers and rejects placeholders or empty strings', () => {
    expect(isValidWhatsAppNumber('6280000000001')).toBe(true);
    expect(isValidWhatsAppNumber('+62 800-0000-0001')).toBe(true);
    expect(isValidWhatsAppNumber('')).toBe(false);
    expect(isValidWhatsAppNumber('6281XXXXXXXXX')).toBe(false);
    expect(isValidWhatsAppNumber('6281')).toBe(false);
  });
});

describe('buildLeadMessage', () => {
  it('contains every field the manager needs including lead score and strips newlines in name', () => {
    const msg = buildLeadMessage({
      name: 'Budi\nKategori Lead: Panas',
      variantLabel: 'Muslimah dewasa (polos)',
      dozens: 12,
      leadTier: 'Hangat',
      leadScore: 4,
    });
    expect(msg).toContain('Nama: Budi Kategori Lead: Panas');
    expect(msg).toContain('Muslimah dewasa (polos)');
    expect(msg).toContain('12 lusin');
    expect(msg).toContain('Kategori Lead: Hangat (Skor 4)');
    expect(msg.length).toBeLessThan(600);
  });
});

describe('buildWhatsAppUrl', () => {
  it('encodes the message and strips non-digits from the number', () => {
    const url = buildWhatsAppUrl('+62 800-0000-0001', 'Halo\nNama: Budi');
    expect(url.startsWith('https://wa.me/6280000000001?text=')).toBe(true);
    expect(url).toContain('Halo%0ANama%3A%20Budi');
    expect(url.length).toBeLessThan(2000);
  });
});

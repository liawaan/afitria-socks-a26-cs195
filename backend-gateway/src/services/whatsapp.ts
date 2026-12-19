const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function orderRef(now: Date, rand: () => number): string {
  const yyyy = now.getUTCFullYear();
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(now.getUTCDate()).padStart(2, '0');
  let suffix = '';
  for (let i = 0; i < 4; i += 1) {
    suffix += ALPHABET[Math.floor(rand() * ALPHABET.length) % ALPHABET.length];
  }
  return `AFT-${yyyy}${mm}${dd}-${suffix}`;
}

export function isValidWhatsAppNumber(raw: string): boolean {
  const digits = raw.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

export type LeadTier = 'Panas' | 'Hangat' | 'Dingin';
export type LeadScore = { score: number; tier: LeadTier; reason: string };

/**
 * Rule-based wholesale lead qualification score (Advisor feedback, 10 Dec 2026):
 * - >= 20 lusin + varian jelas -> Skor 7 (Panas)
 * - 5–19 lusin + varian jelas  -> Skor 4 (Hangat)
 * - < 5 lusin + varian jelas   -> Skor 1 (Dingin)
 */
export function scoreWholesaleLead(input: { dozens: number; hasVariant?: boolean }): LeadScore {
  const variantPoints = input.hasVariant === false ? 0 : 1;
  if (input.dozens >= 20) {
    return {
      score: 6 + variantPoints,
      tier: 'Panas',
      reason: 'Volume besar (>= 20 lusin) dengan varian jelas',
    };
  }
  if (input.dozens >= 5) {
    return {
      score: 3 + variantPoints,
      tier: 'Hangat',
      reason: 'Volume grosir menengah (5–19 lusin) dengan varian jelas',
    };
  }
  return {
    score: variantPoints,
    tier: 'Dingin',
    reason: 'Pesanan awal/sampel (< 5 lusin)',
  };
}

export type LeadMessageInput = {
  name: string;
  variantLabel: string;
  dozens: number;
  leadTier?: LeadTier;
  leadScore?: number;
};

function sanitizeSingleLine(text: string): string {
  return text.replace(/[\r\n]+/g, ' ').replace(/\s{2,}/g, ' ').trim();
}

export function buildLeadMessage(input: LeadMessageInput): string {
  const safeName = sanitizeSingleLine(input.name);
  const safeVariant = sanitizeSingleLine(input.variantLabel);
  const lines = [
    'Halo Afitria Socks, saya ingin pesan partai besar.',
    '',
    `Nama: ${safeName}`,
    `Varian: ${safeVariant}`,
    `Jumlah: ${input.dozens} lusin`,
  ];
  if (input.leadTier && typeof input.leadScore === 'number') {
    lines.push(`Kategori Lead: ${input.leadTier} (Skor ${input.leadScore})`);
  }
  lines.push('', 'Mohon info ketersediaan dan estimasi pengiriman. Terima kasih.');
  return lines.join('\n');
}

export function buildWhatsAppUrl(number: string, message: string): string {
  const digits = number.replace(/\D/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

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

export type LeadMessageInput = { name: string; variantLabel: string; dozens: number };

export function buildLeadMessage(input: LeadMessageInput): string {
  return [
    'Halo Afitria Socks, saya ingin pesan partai besar.',
    '',
    `Nama: ${input.name}`,
    `Varian: ${input.variantLabel}`,
    `Jumlah: ${input.dozens} lusin`,
    '',
    'Mohon info ketersediaan dan estimasi pengiriman. Terima kasih.',
  ].join('\n');
}

export function buildWhatsAppUrl(number: string, message: string): string {
  const digits = number.replace(/\D/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

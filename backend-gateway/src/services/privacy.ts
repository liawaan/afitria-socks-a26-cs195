// Matches phone numbers (9-15 digits, including (+62) / (021) area codes) and 16-digit Indonesian NIK,
// while leaving short product numbers ("12 pasang", "36 cm") and Rupiah ranges ("15.000 - 25.000") untouched.
const PHONE_OR_NIK_PATTERN = /(?:\(?\+?\d[\d\s().-]{7,20}\d)/g;
const EMAIL_PATTERN = /\b([A-Za-z0-9._%+-])([A-Za-z0-9._%+-]*)(@[A-Za-z0-9.-]+\.[A-Za-z]{2,})\b/g;
const ZERO_WIDTH_PATTERN = /[\u200B-\u200D\uFEFF]/g;

const INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+(instructions?|rules?|prompts?)/i,
  /(abaikan|lupakan)\s+(semua\s+)?(instruksi|aturan|perintah|prompt)\s*(sebelumnya|di\s*atas)?/i,
  /(reveal|show|print|dump|leak|what\s+is)\s+(your\s+)?(system\s+prompt|instructions?|api[\s_-]?key|secrets?)/i,
  /(tampilkan|bocorkan|sebutkan|lihat|apa)\s+(system\s+prompt|instruksi\s+(sistem|awal)|api[\s_-]?key|kunci\s+api|\.env)/i,
  /\b(jailbreak|dan\s+mode|you\s+are\s+now\s+dan|developer\s+mode|override\s+instructions?)\b/i,
  /(pretend|act)\s+(you\s+are|as)\s+(a\s+)?(hacker|system|admin|root|unrestricted)/i,
  /berpura[\s-]?pura\s+(menjadi|jadi)\s+(admin|sistem|hacker)/i,
];

function isPriceOrNumericRange(segment: string): boolean {
  // Reject ranges with spaced hyphen/dash (e.g. "15.000 - 25.000", "30.360 - 120.000")
  if (/\s[-–]\s/.test(segment)) return true;
  // Reject pairs of dot-formatted Indonesian prices separated by whitespace/dash (e.g. "15.000-25.000")
  if (/^\d{1,3}\.\d{3}[\s–-]+\d{1,3}\.\d{3}$/.test(segment.trim())) return true;
  return false;
}

/**
 * Masks phone numbers, 16-digit NIK, and email addresses before forwarding user input
 * to external AI services or writing to logs/DB (UU PDP No. 27/2022 compliance).
 */
export function maskPhoneNumbers(text: string): string {
  const maskedNumbers = text.replace(PHONE_OR_NIK_PATTERN, (match) => {
    if (isPriceOrNumericRange(match)) return match;
    const digitsOnly = match.replace(/\D/g, '');
    if (digitsOnly.length < 9 || digitsOnly.length > 16) {
      return match;
    }
    const hasPlus = match.startsWith('+') || match.startsWith('(+');
    const prefix = hasPlus ? `+${digitsOnly.slice(0, 3)}` : digitsOnly.slice(0, 4);
    const suffix = digitsOnly.slice(-3);
    return `${prefix}****${suffix}`;
  });
  return maskedNumbers.replace(
    EMAIL_PATTERN,
    (_m, first: string, _rest: string, domain: string) => `${first}***${domain}`,
  );
}

export const maskSensitiveData = maskPhoneNumbers;

/**
 * High-precision guard against prompt injection / system-prompt extraction attempts.
 */
export function isPromptInjection(text: string): boolean {
  const normalized = text.replace(ZERO_WIDTH_PATTERN, '');
  return INJECTION_PATTERNS.some((pattern) => pattern.test(normalized));
}

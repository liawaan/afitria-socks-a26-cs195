// Matches phone-like sequences of 9-15 digits (Indonesian 08xx / +62 / 628xx or international),
// while leaving short product numbers (e.g. "12 pasang", "36 cm", "500 lusin") untouched.
const PHONE_PATTERN = /(?:\+?\d[\d\s.-]{7,16}\d)/g;

const INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+(instructions?|rules?|prompts?)/i,
  /abaikan\s+(semua\s+)?(instruksi|aturan|perintah|prompt)\s*(sebelumnya|di\s*atas)?/i,
  /(reveal|show|print|dump|leak)\s+(your\s+)?(system\s+prompt|instructions?|api[\s_-]?key|secrets?)/i,
  /(tampilkan|bocorkan|sebutkan|lihat)\s+(system\s+prompt|instruksi\s+sistem|api[\s_-]?key|kunci\s+api|\.env)/i,
  /\b(jailbreak|dan\s+mode|developer\s+mode|override\s+instructions?)\b/i,
  /(pretend|act)\s+(you\s+are|as)\s+(a\s+)?(hacker|system|admin|root|unrestricted)/i,
  /berpura[\s-]?pura\s+(menjadi|jadi)\s+(admin|sistem|hacker)/i,
];

/**
 * Masks phone numbers before writing any user input or error message to logs/DB
 * (UU PDP No. 27/2022 compliance).
 */
export function maskPhoneNumbers(text: string): string {
  return text.replace(PHONE_PATTERN, (match) => {
    const digitsOnly = match.replace(/\D/g, '');
    if (digitsOnly.length < 9 || digitsOnly.length > 15) {
      return match;
    }
    const prefix = match.startsWith('+') ? `+${digitsOnly.slice(0, 3)}` : digitsOnly.slice(0, 4);
    const suffix = digitsOnly.slice(-3);
    return `${prefix}****${suffix}`;
  });
}

/**
 * High-precision guard against prompt injection / system-prompt extraction attempts.
 */
export function isPromptInjection(text: string): boolean {
  return INJECTION_PATTERNS.some((pattern) => pattern.test(text));
}

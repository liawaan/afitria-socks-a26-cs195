import knowledge from '../data/knowledge.json';

type Fact = { id: string; keywords: string[]; answer: string; source?: string };
const facts = knowledge.facts as Fact[];
const gaps = knowledge.gaps as Fact[];

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchesKeyword(text: string, keyword: string): boolean {
  const kw = keyword.toLowerCase();
  if (kw.length <= 3) {
    return new RegExp(`\\b${escapeRegex(kw)}\\b`, 'i').test(text);
  }
  return text.includes(kw);
}

export function answerFromKnowledge(message: string): string {
  const text = message.toLowerCase();
  const exact = facts.find((f) => f.keywords.some((k) => matchesKeyword(text, k)));
  if (exact) return exact.answer;
  const gap = gaps.find((f) => f.keywords.some((k) => matchesKeyword(text, k)));
  if (gap) return gap.answer;
  return knowledge.fallback;
}

export function requiresHumanHandoff(message: string): boolean {
  const text = message.toLowerCase();
  const exact = facts.find((f) => f.keywords.some((k) => matchesKeyword(text, k)));
  if (exact) return false;
  const answer = answerFromKnowledge(message).toLowerCase();
  return (
    answer === knowledge.fallback.toLowerCase() ||
    answer.includes('whatsapp') ||
    answer.includes('hubungi admin')
  );
}

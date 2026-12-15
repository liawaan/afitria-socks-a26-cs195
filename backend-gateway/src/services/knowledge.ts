import knowledge from '../data/knowledge.json';

type Fact = { id: string; keywords: string[]; answer: string; source?: string };
const facts = knowledge.facts as Fact[];
const gaps = knowledge.gaps as Fact[];

export function answerFromKnowledge(message: string): string {
  const text = message.toLowerCase();
  const exact = facts.find((f) => f.keywords.some((k) => text.includes(k)));
  if (exact) return exact.answer;
  const gap = gaps.find((f) => f.keywords.some((k) => text.includes(k)));
  if (gap) return gap.answer;
  return knowledge.fallback;
}

export function requiresHumanHandoff(message: string): boolean {
  const answer = answerFromKnowledge(message).toLowerCase();
  return (
    answer === knowledge.fallback.toLowerCase() ||
    answer.includes('whatsapp') ||
    answer.includes('hubungi admin')
  );
}

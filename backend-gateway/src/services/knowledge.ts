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

/** Riddles (plan-2.1.md K148): the words are in the locales, the ones guessed under `desk.riddles` by their place in the list. Pure. */
export const readRiddles = (v: unknown): number[] => [...new Set((Array.isArray(v) ? v : []).filter((n): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) < 1000))].sort((a, b) => a - b);
/** The one to ask: today's, or the next after it not guessed yet. */
export function riddleAt(solved: readonly number[], all: number, today: string, skip = 0): number | null {
  const left = Array.from({ length: all }, (_, i) => i).filter((i) => !solved.includes(i));
  return left.length ? left[(Math.floor(Date.parse(`${today}T00:00:00Z`) / 86_400_000) + skip) % left.length] : null;
}
const bare = (s: string) => s.normalize('NFKC').toLowerCase().replace(/[\s.,!?'"\u3002\uff0c\uff01\uff1f\u201c\u201d]/g, '').replace(/^(?:\u662f|\u4e00(?:\u4e2a|\u628a|\u53ea|\u672c|\u652f)?)/, '');
const english = (s: string) => s.trim().toLowerCase().replace(/^(?:it is|it's|is it)\s+/, '').replace(/^(?:an?|the|my|your)\s+/, '');
export const guessed = (said: string, answers: readonly string[]) => answers.some((a) => bare(english(said)) === bare(a));

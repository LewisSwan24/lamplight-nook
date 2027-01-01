/** Riddles (plan-2.1.md K148): the words are in the locales, the ones guessed under `desk.riddles` by their place in the list. Pure. */
export const readRiddles = (v: unknown): number[] => [...new Set((Array.isArray(v) ? v : []).filter((n): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) < 1000))].sort((a, b) => a - b);

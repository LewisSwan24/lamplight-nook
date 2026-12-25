/** What stands and hangs outside the shop at home (plan-2.1.md K159, K160), under `desk.front`. Pure. */
export const FRONT_MARKS = ['lamp', 'cup', 'star', 'flower', 'fish', 'heart'] as const;
export type FrontMark = (typeof FRONT_MARKS)[number];
export const FRONT_LIGHTS = ['off', 'warm', 'many', 'cool'] as const;
export type FrontLights = (typeof FRONT_LIGHTS)[number];
export type Front = { /** What is chalked on the board by the door; empty when there is no board out. */ words: string; mark: FrontMark; lights: FrontLights; /** The day the words were put out. */ since?: string };
export const FRONT_CHARS = 60;
export const readFront = (v: unknown): Front => {
  const f = (v && typeof v === 'object' ? v : {}) as Partial<Front>;
  return { words: typeof f.words === 'string' ? [...f.words.trim()].slice(0, FRONT_CHARS).join('') : '', mark: FRONT_MARKS.find((m) => m === f.mark) ?? 'lamp', lights: FRONT_LIGHTS.find((l) => l === f.lights) ?? 'off', ...(typeof f.since === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(f.since) ? { since: f.since } : {}) };
};
/** What passers-by have chalked under it (plan-2.1.md K183): one a night it has stood there, five at most, each from someone else. */
export function repliesTo(f: Front, today: string, met: readonly string[], each: number): { who: string; n: number }[] {
  if (!f.words || !f.since) return [];
  const nights = Math.min(5, met.length, Math.round((Date.parse(today) - Date.parse(f.since)) / 86_400_000));
  const seed = [...f.since + f.words].reduce((n, c) => (Math.imul(n, 31) + c.codePointAt(0)!) >>> 0, 7);
  const left = [...met].sort();
  return Array.from({ length: Math.max(0, nights) }, (_, i) => { const at = (seed + i * 7919) % left.length; return { who: left.splice(at, 1)[0], n: (seed + i) % each }; });
}
/** The little pictures, eight squares by seven, for the board on the street and the one on the card. */
export const MARKS: Record<FrontMark, readonly string[]> = {
  lamp: ['...##...', '..####..', '.######.', '.######.', '..####..', '...##...', '..####..'],
  cup: ['..#.#...', '...#.#..', '.#####..', '.#######', '.#####.#', '.#######', '..###...'],
  star: ['...##...', '...##...', '########', '.######.', '..####..', '.##..##.', '.#....#.'],
  flower: ['..####..', '.##..##.', '.##..##.', '..####..', '...##...', '.#.##.#.', '..####..'],
  fish: ['........', '..####.#', '.#######', '##.#####', '.#######', '..####.#', '........'],
  heart: ['.##..##.', '########', '########', '########', '.######.', '..####..', '...##...'],
};

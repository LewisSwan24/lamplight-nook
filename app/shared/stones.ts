/**
 * Skipping stones on the river (plan-2.1.md K75): a stone, how hard and how flat it is thrown, and how many times it
 * touches the water before it goes under. Pure, but for the little luck a river has.
 */
export const STONES = ['slate', 'pebble', 'brick', 'shell'] as const;
export type Stone = (typeof STONES)[number];
/** How flat each is: the best it can do, how far from the best throw it still skips, and the angle it likes, 0 to 100. */
const FLAT: Record<Stone, { most: number; ease: number; angle: number }> = {
  slate: { most: 14, ease: 1, angle: 38 }, pebble: { most: 9, ease: 1.4, angle: 45 }, brick: { most: 4, ease: 1.8, angle: 55 }, shell: { most: 18, ease: 0.6, angle: 30 },
};
export type Skipping = { best: number; throws: number };
export function readSkipping(raw: unknown): Skipping {
  const s = (raw && typeof raw === 'object' ? raw : {}) as Partial<Skipping>;
  const whole = (v: unknown, max: number) => (Number.isInteger(v) && (v as number) > 0 ? Math.min(v as number, max) : 0);
  return { best: whole(s.best, 30), throws: whole(s.throws, 10_000_000) };
}
export const thrown = (s: Skipping, skips: unknown): Skipping | null =>
  Number.isInteger(skips) && (skips as number) >= 0 && (skips as number) <= 30 ? { best: Math.max(s.best, skips as number), throws: s.throws + 1 } : null;

/** The touches of a throw, `power` and `angle` from 0 to 100; rain on the water takes some off. */
export function skips(stone: Stone, power: number, angle: number, rain: boolean, random: () => number = Math.random): number {
  const f = FLAT[stone];
  // A little short of full strength is best: a stone thrown with everything digs in.
  const strength = Math.max(0, 1 - Math.abs(power - 82) / (70 * f.ease));
  const flatness = Math.max(0, 1 - Math.abs(angle - f.angle) / (45 * f.ease));
  return Math.max(0, Math.round(f.most * strength * flatness * (rain ? 0.7 : 1) + random() * 1.5 - 0.5));
}

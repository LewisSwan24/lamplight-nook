/** Clouds looked at from the river bank (plan-2.1.md K149): a number makes the cloud, the user says what it looks like. Under `desk.clouds`. Pure. */
export type Cloud = { /** x<time> */ id: string; seed: number; name: string; day: string };
export const CLOUD_CHARS = 16;
export const CLOUDS_MAX = 300;
/** A few a day: a cloud is not something to go through by the dozen. */
export const CLOUDS_A_DAY = 3;
export const CLOUD_W = 64;
export const CLOUD_H = 34;
export function readCloud(v: unknown): Cloud | null {
  const c = (v && typeof v === 'object' ? v : {}) as Partial<Cloud>;
  const name = typeof c.name === 'string' ? [...c.name.trim()].slice(0, CLOUD_CHARS).join('') : '';
  return name && /^x\d{1,16}$/.test(String(c.id)) && Number.isInteger(c.seed) && c.seed! >= 0 && /^\d{4}-\d{2}-\d{2}$/.test(String(c.day)) ? { id: c.id!, seed: c.seed!, name, day: c.day! } : null;
}
export const readClouds = (v: unknown): Cloud[] => (Array.isArray(v) ? v : []).flatMap((x) => readCloud(x) ?? []).slice(-CLOUDS_MAX);
export const cloudSeed = (day: string, n: number) => Math.floor(Date.parse(`${day}T00:00:00Z`) / 86_400_000) * CLOUDS_A_DAY + n;

/** The cloud square by square: 0 for sky, 1 for its shaded underside, 2 for white, 3 for where the light falls. */
export function cloudOf(seed: number): Uint8Array {
  let s = (seed * 2654435761) >>> 0;
  const random = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  // A line of large puffs that wanders, with small ones stuck on: long, tall, bent or lumpy by turns.
  const puffs: { x: number; y: number; r: number }[] = [];
  const many = 3 + Math.floor(random() * 4);
  const lean = (random() - 0.5) * 1.1;
  let x = 14 + random() * 8;
  let y = CLOUD_H / 2 - (lean * many * 5) / 2;
  for (let i = 0; i < many; i++) {
    const r = 5 + random() * 5.5;
    puffs.push({ x, y, r });
    for (let k = Math.floor(random() * 3); k > 0; k--) { const a = random() * Math.PI * 2; puffs.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r * 0.8, r: 2 + random() * 3.5 }); }
    x += r * (0.7 + random() * 0.6);
    y += lean * 5 + (random() - 0.5) * 7;
  }
  const left = Math.min(...puffs.map((p) => p.x - p.r));
  const right = Math.max(...puffs.map((p) => p.x + p.r));
  const top = Math.min(...puffs.map((p) => p.y - p.r));
  const low = Math.max(...puffs.map((p) => p.y + p.r));
  // In the middle, and small enough to have sky all round it.
  const k = Math.min(1, (CLOUD_W - 6) / (right - left), (CLOUD_H - 4) / (low - top));
  const at = puffs.map((p) => ({ x: CLOUD_W / 2 + (p.x - (left + right) / 2) * k, y: CLOUD_H / 2 + (p.y - (top + low) / 2) * k, r: p.r * k }));
  const inside = (px: number, py: number) => at.some((p) => (px - p.x) ** 2 + (py - p.y) ** 2 <= p.r ** 2);
  return Uint8Array.from({ length: CLOUD_W * CLOUD_H }, (_, i) => {
    const [px, py] = [(i % CLOUD_W) + 0.5, Math.floor(i / CLOUD_W) + 0.5];
    if (!inside(px, py)) return 0;
    return !inside(px, py + 2.5) ? 1 : !inside(px - 1, py - 2.5) ? 3 : 2;
  });
}

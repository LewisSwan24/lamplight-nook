/** Colours that go together (plan-2.1.md K151): five out of one, or the main ones of a picture, and whether words can be read on them. Pure. */
export const WAYS = ['near', 'across', 'three', 'shades'] as const;
export type Way = (typeof WAYS)[number];
type Rgb = [number, number, number];
export const hexOk = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
const rgbOf = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
const hexOf = (c: readonly number[]) => `#${c.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('')}`;

function hslOf(hex: string): Rgb {
  const [r, g, b] = rgbOf(hex).map((v) => v / 255);
  const [max, min] = [Math.max(r, g, b), Math.min(r, g, b)];
  const l = (max + min) / 2;
  const d = max - min;
  if (!d) return [0, 0, l];
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, d / (1 - Math.abs(2 * l - 1)), l];
}
function fromHsl(h: number, s: number, l: number): string {
  const [ss, ll] = [Math.min(1, Math.max(0, s)), Math.min(1, Math.max(0, l))];
  const f = (n: number) => { const k = (n + (((h % 360) + 360) % 360) / 30) % 12; return ll - ss * Math.min(ll, 1 - ll) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  return hexOf([f(0) * 255, f(8) * 255, f(4) * 255]);
}
/** Five with this one among them: a pale one to lay things on, two in the middle, and a dark one to write with. */
export function fiveOf(hex: string, way: Way): string[] {
  const [h, s, l] = hslOf(hex);
  const mid = Math.min(0.62, Math.max(0.38, l));
  const others = way === 'near' ? [h - 30, h + 30] : way === 'across' ? [h + 180, h + 205] : way === 'three' ? [h + 120, h + 240] : [h, h];
  if (way === 'shades') return [fromHsl(h, s * 0.5, 0.95), fromHsl(h, s * 0.8, Math.min(0.85, l + 0.22)), hex.toLowerCase(), fromHsl(h, s, Math.max(0.2, l - 0.18)), fromHsl(h, s * 0.6, 0.14)];
  return [fromHsl(h, Math.min(s, 0.45), 0.95), hex.toLowerCase(), fromHsl(others[0], s * 0.85, mid), fromHsl(others[1], s * 0.75, Math.min(0.72, mid + 0.1)), fromHsl(h, Math.min(s, 0.35), 0.16)];
}
const light = (hex: string) => { const [r, g, b] = rgbOf(hex).map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
/** How far apart two are for reading, 1 to 21: 4.5 is enough for text, 3 for large words. */
export const contrast = (a: string, b: string) => { const [x, y] = [light(a), light(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
export const inkOn = (hex: string) => (contrast(hex, '#ffffff') >= contrast(hex, '#1c1712') ? '#ffffff' : '#1c1712');

/** The five main colours of a picture's pixels (RGBA), the lightest first; ones much alike count as one. */
export function mainColours(px: ArrayLike<number>): string[] {
  const boxes = new Map<number, [number, number, number, number]>();
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] < 128) continue;
    const key = ((px[i] >> 4) << 8) | ((px[i + 1] >> 4) << 4) | (px[i + 2] >> 4);
    const b = boxes.get(key) ?? [0, 0, 0, 0];
    b[0] += px[i]; b[1] += px[i + 1]; b[2] += px[i + 2]; b[3]++;
    boxes.set(key, b);
  }
  const all = [...boxes.values()].map(([r, g, b, n]) => { const c: Rgb = [r / n, g / n, b / n]; return { c, n: n * (1 + (Math.max(...c) - Math.min(...c)) / 90) }; }).sort((a, b) => b.n - a.n);
  const got: Rgb[] = [];
  for (const apart of [90, 60, 36, 16]) for (const { c } of all) if (got.length < 5 && got.every((g) => Math.hypot(g[0] - c[0], g[1] - c[1], g[2] - c[2]) > apart)) got.push(c);
  return got.map(hexOf).sort((a, b) => light(b) - light(a));
}

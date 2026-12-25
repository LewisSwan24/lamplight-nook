/**
 * The scrapbook (plan-2.1.md K57): passages cut out of works, or written in by hand, each with where it is from. Kept on
 * the desk (`desk.clips`). Pure.
 */
export const CLIP_CHARS = 1200;
export const MAX_CLIPS = 300;
export type Clip = { id: string; text: string; day: string; /** The title of the work it was cut from, and its id. */ from?: string; work?: string };

const words = (v: unknown, max: number) => (typeof v === 'string' ? [...v.trim()].slice(0, max).join('') : '');
export function cleanClip(id: string, day: string, c: { text?: unknown; from?: unknown; work?: unknown }): Clip | null {
  const text = words(c.text, CLIP_CHARS);
  const from = words(c.from, 120);
  return text ? { id, text, day, ...(from ? { from } : {}), ...(typeof c.work === 'string' && /^c\d{1,16}$/.test(c.work) ? { work: c.work } : {}) } : null;
}
export const readClips = (raw: unknown): Clip[] => (Array.isArray(raw) ? raw : []).flatMap((c) => {
  const x = /^q\d{1,16}$/.test(String(c?.id)) && /^\d{4}-\d{2}-\d{2}$/.test(String(c?.day)) ? cleanClip(c.id, c.day, c) : null;
  return x ? [x] : [];
}).slice(-MAX_CLIPS);
/** One to turn up on a day (plan-2.1.md K146): the same all day, and none again until most of the others have had their turn. */
export function clipOf(clips: readonly Clip[], today: string): Clip | null {
  if (clips.length < CLIPS_FOR_ONE) return null;
  // A step that shares no factor with how many there are goes through all of them.
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
  let step = Math.max(1, Math.floor(clips.length * 0.618));
  while (gcd(step, clips.length) !== 1) step++;
  return clips[((Date.parse(`${today}T00:00:00Z`) / 86_400_000) * step) % clips.length];
}
const CLIPS_FOR_ONE = 3;
/** The latest first; with something typed, those that have every word of it. */
export function clipsFound(clips: readonly Clip[], typed: string): Clip[] {
  const parts = typed.normalize('NFKC').toLowerCase().split(/\s+/).filter(Boolean);
  return [...clips].reverse().filter((c) => { const all = `${c.text} ${c.from ?? ''}`.normalize('NFKC').toLowerCase(); return parts.every((p) => all.includes(p)); });
}

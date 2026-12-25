/** Timers on the counter (plan-2.1.md K85), several at once: in the desk, so that they go on while the shop is out of sight. Pure. */
export type Timer = { id: string; name: string; /** When it is over, in milliseconds, and how long it was set for. */ until: number; minutes: number };
export const MAX_TIMERS = 8;
export const TIMER_CHARS = 20;
export const TIMER_MOST = 24 * 60;
export const minutesOk = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= TIMER_MOST;
export const readTimers = (v: unknown): Timer[] => (Array.isArray(v) ? v : []).flatMap((t): Timer[] =>
  (/^v\d{1,16}$/.test(String(t?.id)) && minutesOk(t.minutes) && Number.isFinite(t.until) ? [{ id: t.id, name: typeof t.name === 'string' ? [...t.name.trim()].slice(0, TIMER_CHARS).join('') : '', until: t.until, minutes: t.minutes }] : [])).slice(0, MAX_TIMERS);
/** A stopwatch (plan-2.1.md K121): running since `from`, or standing at `was`; a lap is the time on it when it was marked. In milliseconds. */
export type Watch = { from: number; was: number; laps: number[] };
export const LAPS_MAX = 99;
export const readWatch = (v: unknown): Watch => {
  const w = (v && typeof v === 'object' ? v : {}) as Partial<Watch>;
  const ms = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) && x > 0 ? Math.round(x) : 0);
  return { from: ms(w.from), was: ms(w.was), laps: (Array.isArray(w.laps) ? w.laps : []).map(ms).filter(Boolean).slice(0, LAPS_MAX) };
};
export const onWatch = (w: Watch, now: number) => w.was + (w.from ? Math.max(0, now - w.from) : 0);
export type WatchPress = 'go' | 'stop' | 'lap' | 'clear';
export function pressWatch(w: Watch, press: WatchPress, now: number): Watch | null {
  if (press === 'go') return w.from ? null : { ...w, from: now };
  if (press === 'stop') return w.from ? { ...w, from: 0, was: onWatch(w, now) } : null;
  if (press === 'lap') return w.from && w.laps.length < LAPS_MAX ? { ...w, laps: [...w.laps, onWatch(w, now)] } : null;
  return { from: 0, was: 0, laps: [] };
}
/** 1:02:03.4, to the tenth. */
export function watchWords(ms: number): string {
  const t = Math.floor(ms / 100);
  const two = (n: number) => String(n).padStart(2, '0');
  const [h, m, s] = [Math.floor(t / 36000), Math.floor(t / 600) % 60, Math.floor(t / 10) % 60];
  return `${h ? `${h}:${two(m)}` : m}:${two(s)}.${t % 10}`;
}
/** The soonest first. */
export const timersInOrder = (list: readonly Timer[]) => [...list].sort((a, b) => a.until - b.until);
export const timersOver = (list: readonly Timer[], now: number) => timersInOrder(list).filter((t) => t.until <= now);
export function clockWords(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const two = (n: number) => String(n).padStart(2, '0');
  return s >= 3600 ? `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}` : `${Math.floor(s / 60)}:${two(s % 60)}`;
}

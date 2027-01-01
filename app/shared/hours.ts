import { fill } from './i18n';
import type { RoomId } from './scenes';

/**
 * The shops' hours along the two streets (plan-2.0.md J18). Each of the seven opens and closes by the clock, most stop
 * for lunch, and the post office and the studio each have a day off in the week. The home shop keeps no hours: it is
 * yours. Hours are in hours of the day, 12.5 for half past twelve. Pure: the sign on the door (StreetScene), what it
 * says when clicked, the town map's word for a shop, and the keepers' lines for the moment (stage/shoptalk.ts).
 */
export const HOURS_SHOPS = ['print', 'studio', 'workshop', 'bakery', 'post', 'flowershop', 'bookshop', 'clinic', 'school', 'countinghouse'] as const;
export type HoursShop = (typeof HOURS_SHOPS)[number];

/** The day off, 0 for Sunday, as Date.getDay. */
export type Hours = { open: number; close: number; lunch: readonly [number, number] | null; rest: number | null };

/**
 * The bakery is open first and stays open through lunch, when the others come in for bread. The bookshop opens late
 * and stays open to eight, so the Friday book club meets in its hours (J39).
 */
export const HOURS: Record<HoursShop, Hours> = {
  print: { open: 9, close: 18, lunch: [12, 13], rest: null },
  studio: { open: 10, close: 19, lunch: [13, 14], rest: 1 },
  workshop: { open: 8, close: 18, lunch: [12, 13], rest: null },
  bakery: { open: 7, close: 19, lunch: null, rest: null },
  post: { open: 8, close: 17, lunch: [12, 13], rest: 0 },
  flowershop: { open: 8, close: 18, lunch: [12.5, 13.5], rest: null },
  bookshop: { open: 10, close: 20, lunch: [13.25, 14.25], rest: null },
  // The clinic has no day off.
  clinic: { open: 8, close: 21, lunch: [12.5, 13.25], rest: null },
  // The school stays open in the evening for homework, and rests on Sunday.
  school: { open: 8, close: 20, lunch: [12, 13], rest: 0 },
  countinghouse: { open: 9, close: 18, lunch: [12.25, 13.25], rest: null },
};

export type ShopState = 'open' | 'lunch' | 'closed' | 'rest';

export const keepsHours = (room: RoomId): room is HoursShop => (HOURS_SHOPS as readonly string[]).includes(room);

const hourOf = (date: Date): number => date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600;

/** Whether the shop is open at `date`, out to lunch, closed for the night, or resting on its day off. */
export function shopState(id: HoursShop, date: Date): ShopState {
  const h = HOURS[id];
  if (h.rest === date.getDay()) return 'rest';
  const t = hourOf(date);
  if (t < h.open || t >= h.close) return 'closed';
  if (h.lunch && t >= h.lunch[0] && t < h.lunch[1]) return 'lunch';
  return 'open';
}

/** When it opens next, as days from `date`'s day and the hour: back from lunch, this morning, or a day or two on. */
export function nextOpen(id: HoursShop, date: Date): { days: number; at: number } {
  const h = HOURS[id];
  const t = hourOf(date);
  const state = shopState(id, date);
  if (state === 'lunch') return { days: 0, at: h.lunch![1] };
  if (state === 'closed' && t < h.open) return { days: 0, at: h.open };
  let days = 1;
  while ((date.getDay() + days) % 7 === h.rest) days += 1;
  return { days, at: h.open };
}

const ZH_NUM = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];

/** An hour of the day the way people say it: 下午一点一刻, 1:15 pm. */
export function clockWords(t: number, lang: string): string {
  const hour = Math.floor(t);
  const minute = Math.round((t - hour) * 60);
  if (lang.startsWith('zh')) {
    const part = hour < 9 ? '早上' : hour < 12 ? '上午' : hour === 12 ? '中午' : hour < 18 ? '下午' : '晚上';
    const n = ZH_NUM[hour > 12 ? hour - 12 : hour];
    const rest = minute === 30 ? '半' : minute === 15 ? '一刻' : minute === 45 ? '三刻' : minute ? `${minute}分` : '';
    return `${part}${n}点${rest}`;
  }
  if (hour === 12 && !minute) return 'noon';
  const h12 = hour % 12 || 12;
  return `${h12}${minute ? `:${String(minute).padStart(2, '0')}` : ''} ${hour < 12 ? 'am' : 'pm'}`;
}

/** The sign's words (`ui.hours`): the state now, then the shop's hours, its lunch and its day off. */
export type HoursStrings = {
  state: Record<ShopState, string>;
  when: { today: string; tomorrow: string; later: string };
  hours: string; lunch: string; noLunch: string; rest: string;
  days: string[];
  map: Record<Exclude<ShopState, 'open'>, string>;
};

/** What a click on the sign says: open till when, back from lunch when, or when it opens next; then its hours. */
export function hoursLine(id: HoursShop, date: Date, H: HoursStrings, lang: string): string {
  const h = HOURS[id];
  const state = shopState(id, date);
  const next = nextOpen(id, date);
  const day = next.days === 0 ? H.when.today : next.days === 1 ? H.when.tomorrow : fill(H.when.later, { day: H.days[(date.getDay() + next.days) % 7] });
  const now = fill(H.state[state], { close: clockWords(h.close, lang), back: clockWords(next.at, lang), when: day, at: clockWords(next.at, lang) });
  const hours = fill(H.hours, { open: clockWords(h.open, lang), close: clockWords(h.close, lang) });
  const lunch = h.lunch ? fill(H.lunch, { from: clockWords(h.lunch[0], lang), to: clockWords(h.lunch[1], lang) }) : H.noLunch;
  const rest = h.rest === null ? '' : fill(H.rest, { day: H.days[h.rest] });
  return [now, hours, lunch, rest].filter(Boolean).join(lang.startsWith('zh') ? '' : ' ');
}

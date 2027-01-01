import { HOME, placeOf, type PlaceId } from './places';

/**
 * Going the rounds: several small tools one after another, each where it lives in town, walked from shop to shop.
 * Under `desk.routes`. Pure.
 */
export type Route = {
  /** r<time> */ id: string; name: string;
  /** The tools' ids, in the order they are called at. One this version does not know stays written, and is passed by. */
  stops: string[];
  /** The days it was walked to the end, the oldest first. */
  did: string[];
  /** Under way: how many stops are behind one, on the day it was set out on. */
  now?: { day: string; at: number };
};
export const [ROUTES_MOST, ROUTE_CHARS, STOPS_LEAST, STOPS_MOST] = [20, 20, 2, 12];
const DAYS_KEPT = 400;
const dayOk = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

/** What makes no stop: these act the moment they are opened, or are the rounds themselves. */
const NO_STOP: readonly string[] = ['round', 'screenshot', 'undo'];
const AT_HOME: readonly string[] = Object.values(HOME).flat();
/** Where a tool is called at: a shop of the town, the home shop, or null for one that stands nowhere. */
export const stopAt = (tool: string): PlaceId | 'home' | null => (NO_STOP.includes(tool) ? null : placeOf(tool) ?? (AT_HOME.includes(tool) ? 'home' : null));

export function readRoute(v: unknown): Route | null {
  const r = (v && typeof v === 'object' ? v : {}) as Partial<Route>;
  const name = typeof r.name === 'string' ? [...r.name.replace(/\s+/g, ' ').trim()].slice(0, ROUTE_CHARS).join('') : '';
  const stops = [...new Set((Array.isArray(r.stops) ? r.stops : []).filter((s) => typeof s === 'string' && /^\w{1,40}$/.test(s)))].slice(0, STOPS_MOST);
  if (!name || stops.length < STOPS_LEAST || !/^r\d{1,16}$/.test(String(r.id))) return null;
  const did = [...new Set((Array.isArray(r.did) ? r.did : []).filter(dayOk))].sort().slice(-DAYS_KEPT);
  const now = r.now && dayOk(r.now.day) && Number.isInteger(r.now.at) && r.now.at > 0 && r.now.at < stops.length ? { day: r.now.day, at: r.now.at } : undefined;
  return { id: r.id!, name, stops, did, ...(now ? { now } : {}) };
}
export const readRoutes = (v: unknown): Route[] => (Array.isArray(v) ? v : []).flatMap((x) => readRoute(x) ?? []).slice(0, ROUTES_MOST);

/** How many stops are behind one today; what was left half way on another day begins anew. */
export const behind = (r: Route, today: string): number => (r.now?.day === today ? r.now.at : 0);
/** The next stop from the one at `at` on that can be called at, or null when there is none left. */
export const nextStop = (r: Route, at: number): number | null => { const i = r.stops.findIndex((s, k) => k >= at && stopAt(s) !== null); return i < 0 ? null : i; };
/** With `at` stops behind one: on the way, or, with none left to call at, walked to the end. */
export function goneOn(r: Route, at: number, today: string): Route {
  const { now: _, ...rest } = r;
  if (nextStop(r, at) === null) return { ...rest, did: [...new Set([...r.did, today])].sort().slice(-DAYS_KEPT) };
  return at > 0 ? { ...rest, now: { day: today, at } } : rest;
}

/**
 * The stops put in the order of the street, so that nobody walks a stretch twice: from the home shop to the nearer end
 * of the round first, then along to the other. What is in one shop stays together, in the order it was picked.
 */
export function byTheStreet(stops: readonly string[], doorX: (place: PlaceId | 'home') => number): string[] {
  const from = doorX('home');
  const known = stops.filter((s) => stopAt(s) !== null);
  const off = (s: string) => doorX(stopAt(s)!) - from;
  const [left, right] = [Math.max(0, ...known.map((s) => -off(s))), Math.max(0, ...known.map(off))];
  const first = left <= right ? -1 : 1;
  /** 0 at home; then outwards on the nearer side; then outwards on the other. */
  const rank = (s: string) => { const d = off(s); return d === 0 ? 0 : Math.sign(d) === first ? Math.abs(d) : 1e6 + Math.abs(d); };
  return [...known.map((s, i) => ({ s, i })).sort((a, b) => rank(a.s) - rank(b.s) || a.i - b.i).map((x) => x.s), ...stops.filter((s) => stopAt(s) === null)];
}

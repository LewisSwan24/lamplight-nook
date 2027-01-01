import type { Desk } from './desk';
import type { Pairs } from './pairs';
import type { Tools } from './tools';

/**
 * Five small tools the shop no longer has (plan-2.1.md D46): the time elsewhere, side by side, the little seal, finding pairs and riddles.
 * What was written down with them stays on the desk, and one card shows it. Pure.
 */
export const RETIRED: readonly string[] = ['zones', 'weigh', 'seal', 'pairs', 'riddles'];
type Left = Pick<Desk, 'zones' | 'weighs' | 'riddles'>;
export const hasKept = (d: Left, pairs?: Pairs): boolean => d.zones.length > 0 || d.weighs.length > 0 || d.riddles.length > 0 || !!pairs?.played;
/** A star or a key that led to one of them leads to the card of what it left; where it left nothing, it goes. Pairs are kept with the town, so they stay in doubt. */
const leads = (id: string, d: Left) => (!RETIRED.includes(id) ? id : id === 'pairs' || hasKept(d) ? 'kept' : null);
export const ledOn = (t: Tools, d: Left): Tools => {
  const to = (ids: string[]) => [...new Set(ids.flatMap((id) => leads(id, d) ?? []))];
  return { ...t, pins: to(t.pins), last: to(t.last) };
};
export const keysLedOn = <T extends Record<string, string>>(keys: T, d: Left): T => Object.fromEntries(Object.entries(keys).flatMap(([k, id]) => { const to = leads(id, d); return to ? [[k, to]] : []; })) as T;

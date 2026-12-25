import { peopleIn } from './namelists';

/** Who sits where (plan-2.1.md K353): in rows before a board or round tables, some near the front, some not beside each other. Pure. */
export type SeatAsk = { names: string[]; /** Rows of so many, or tables of so many. */ way: 'rows' | 'tables'; across: number; front: string[]; apart: string[][]; seed: number };
/** Seat by seat, row after row or table after table; null for an empty one. */
export type Seats = (string | null)[];
export const [NAMES_MOST, ACROSS_MOST] = [200, 14];
export const namesIn = (text: string): string[] => peopleIn(text, NAMES_MOST);
/** Those not to be put together: a group to a line or between semicolons, the names in it with a space or a comma between. */
export const groupsIn = (text: string, names: readonly string[]): string[][] => text.split(/[\n;\uFF1B]/).map((g) => { const parts = g.split(/[\u3001,\uFF0C]/).map((n) => n.trim()).filter(Boolean); const known = (l: string[]) => l.filter((n) => names.includes(n)); return known(parts).length > 1 ? known(parts) : known(g.trim().split(/\s+/)); }).filter((g) => g.length > 1);

/** Whether two seats are side by side, one behind the other, or at one table. */
export const near = (a: number, b: number, way: SeatAsk['way'], across: number): boolean =>
  way === 'tables' ? Math.floor(a / across) === Math.floor(b / across) : (Math.floor(a / across) === Math.floor(b / across) && Math.abs(a - b) === 1) || Math.abs(a - b) === across;
export function wrong(seats: Seats, { way, across, front, apart }: Pick<SeatAsk, 'way' | 'across' | 'front' | 'apart'>): Set<string> {
  const at = new Map(seats.flatMap((n, i) => (n ? [[n, i] as const] : [])));
  const out = new Set<string>();
  for (const g of apart) for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) { const [a, b] = [at.get(g[i]), at.get(g[j])]; if (a !== undefined && b !== undefined && near(a, b, way, across)) { out.add(g[i]); out.add(g[j]); } }
  // As many rows count as the front as those who asked for it need.
  const rows = Math.max(1, Math.ceil(front.length / across));
  if (way === 'rows') for (const n of front) { const i = at.get(n); if (i !== undefined && Math.floor(i / across) >= rows) out.add(n); }
  return out;
}
export function seatsOf(ask: SeatAsk): Seats {
  let h = ((ask.seed + 1) * 2654435761) >>> 0;
  const chance = () => { h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; h = (h ^ (h >>> 13)) >>> 0; return h / 4294967296; };
  const shuffled = <T,>(l: readonly T[]) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(chance() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const all = Math.ceil(ask.names.length / ask.across) * ask.across;
  let best: Seats = [];
  let least = Infinity;
  for (let go = 0; go < 60 && least; go++) {
    const front = ask.way === 'rows' ? shuffled(ask.front) : [];
    const rows = Math.max(1, Math.ceil(front.length / ask.across));
    const rest = shuffled(ask.names.filter((n) => !front.includes(n)));
    const first = shuffled([...front, ...rest.splice(0, Math.max(0, front.length ? rows * ask.across - front.length : 0))]);
    const seats: Seats = [...first, ...rest, ...Array<null>(all - ask.names.length).fill(null)];
    let bad = wrong(seats, ask);
    // Whoever sits wrongly changes places with someone, as long as that makes it no worse.
    for (let t = 0; t < 400 && bad.size; t++) {
      const who = [...bad][Math.floor(chance() * bad.size)];
      const [i, j] = [seats.indexOf(who), Math.floor(chance() * seats.length)];
      if (seats[j] === undefined) continue;
      [seats[i], seats[j]] = [seats[j], seats[i]];
      const now = wrong(seats, ask);
      if (now.size > bad.size) [seats[i], seats[j]] = [seats[j], seats[i]]; else bad = now;
    }
    if (bad.size < least) { least = bad.size; best = seats; }
  }
  return best;
}
/** What was last written and how they sat, on the desk. */
export type SeatPlan = { names: string; front: string; apart: string; way: SeatAsk['way']; across: number; seats: Seats };
export function readSeatPlan(v: unknown): SeatPlan | null {
  const p = (v && typeof v === 'object' ? v : {}) as Partial<SeatPlan>;
  if (typeof p.names !== 'string') return null;
  const words = (x: unknown, n: number) => (typeof x === 'string' ? x.slice(0, n) : '');
  return { names: p.names.slice(0, 5000), front: words(p.front, 1000), apart: words(p.apart, 2000), way: p.way === 'tables' ? 'tables' : 'rows', across: Math.min(ACROSS_MOST, Math.max(2, Math.round(Number(p.across)) || 6)), seats: (Array.isArray(p.seats) ? p.seats : []).slice(0, NAMES_MOST + ACROSS_MOST).map((s) => (typeof s === 'string' && s ? s.slice(0, 20) : null)) };
}

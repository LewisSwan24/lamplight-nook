import { type Desk, type DeskChange, emptyDesk, readDesk } from './desk';

/**
 * Saved slips and info cards as a file to give someone (plan-2.1.md K38), and taking such a file in. Nothing else of the
 * desk goes along. What comes in is read as strictly as the shop's own save, and never written over what is here: a
 * name that is taken gets a number. Pure.
 */
const KIND = 'lamplight-nook-desk';
export type Carried = Pick<Desk, 'slips' | 'cards'>;

export const carryOut = (desk: Desk, take: { slips: ReadonlySet<string>; cards: ReadonlySet<string> }): string =>
  `${JSON.stringify({ kind: KIND, version: 1,
    slips: desk.slips.filter((s) => take.slips.has(s.id)).map(({ used: _, last: __, ...s }) => s),
    cards: desk.cards.filter((c) => take.cards.has(c.id)) }, null, 2)}\n`;

/** What a file holds, or null when it is not one of ours or has nothing in it. */
export function readCarried(text: string): Carried | null {
  let raw: unknown;
  try { raw = JSON.parse(text.replace(/^\uFEFF/, '')); } catch { return null; }
  if (!raw || typeof raw !== 'object' || (raw as { kind?: unknown }).kind !== KIND) return null;
  const { slips, cards } = readDesk({ ...emptyDesk(), slips: (raw as Carried).slips, cards: (raw as Carried).cards });
  return slips.length || cards.length ? { slips, cards } : null;
}

const freeName = (name: string, taken: Set<string>, max: number) => {
  let out = name;
  for (let i = 2; taken.has(out); i++) {
    const tail = ` ${i}`;
    out = [...name].slice(0, max - tail.length).join('') + tail;
  }
  taken.add(out);
  return out;
};
/** The changes that bring the picked ones in. One that is here already, word for word, is passed over. */
export function carryIn(desk: Desk, picked: Carried, max: { slip: number; card: number }): DeskChange[] {
  const slipNames = new Set(desk.slips.map((s) => s.name));
  const cardNames = new Set(desk.cards.map((c) => c.name));
  return [
    ...picked.slips.filter((s) => !desk.slips.some((x) => x.name === s.name && x.want === s.want && x.details === s.details)).map((s): DeskChange => {
      const { id: _, name, used: __, last: ___, ...slip } = s;
      return { do: 'saveSlip', name: freeName(name, slipNames, max.slip), slip };
    }),
    ...picked.cards.filter((c) => !desk.cards.some((x) => x.name === c.name && x.text === c.text)).map((c): DeskChange => ({ do: 'saveCard', name: freeName(c.name, cardNames, max.card), text: c.text })),
  ];
}

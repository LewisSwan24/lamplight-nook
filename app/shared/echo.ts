import { aimNow } from './aims';
import type { Desk } from './desk';
import { habitRun } from './habits';
import { fill, locale, strings } from './i18n';
import type { Meant } from './oneline';
import { isIn, purseMonth, tightest, type MostKey } from './purse';

/** A sum in hundredths as it is written here. */
export const money = (n: number) => new Intl.NumberFormat(locale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n / 100);
/** "Eating out: 120.00 more this month", or by how much it is over. */
export const leftWords = (l: { key: MostKey; left: number }) => {
  const P = strings.ui.purse;
  return fill(l.left < 0 ? P.most.over : P.most.left, { kind: l.key === 'all' ? P.most.all : P.kinds[l.key], n: money(Math.abs(l.left)) });
};
const round = (n: number) => String(Math.round(n * 100) / 100);

/** What is worth telling once a line went where it belongs (plan-2.1.md K433): how much is left, how it moved, how long it has gone on. `desk` is how it is now. */
export function echoOf(desk: Desk, m: Meant, today: string): string | null {
  const E = strings.ui.echo;
  const c = m.change;
  switch (c.do) {
    case 'keepLine': {
      if (isIn(c.line.kind)) return null;
      const near = tightest(desk.purse, desk.purseMost, c.line);
      if (near) return leftWords(near);
      const sum = purseMonth(desk.purse, c.line.day.slice(0, 7)).kinds.find((k) => k.kind === c.line.kind)?.sum ?? 0;
      return sum > c.line.sum ? fill(E.month, { kind: strings.ui.purse.kinds[c.line.kind], n: money(sum) }) : null;
    }
    case 'keepLines': {
      const near = c.lines.filter((l) => !isIn(l.kind)).flatMap((l) => tightest(desk.purse, desk.purseMost, l) ?? []).sort((a, b) => a.left - b.left)[0];
      return near ? leftWords(near) : null;
    }
    case 'markGauge': {
      const g = desk.gauges.find((x) => x.id === c.id);
      const earlier = g?.list.filter((x) => x.day < today) ?? [];
      // A morning's beside the last morning's, where it is known (D44).
      const before = earlier.filter((x) => c.mark.part && x.part === c.mark.part).at(-1) ?? earlier.at(-1);
      if (!g || !before || c.mark.v === undefined) return null;
      const by = c.mark.v - before.v;
      return by ? fill(by > 0 ? E.up : E.down, { n: round(Math.abs(by)), unit: g.unit }) : E.same;
    }
    case 'addToAim': {
      const a = desk.aims.find((x) => x.id === c.id);
      if (!a) return null;
      const now = aimNow(a, today);
      return now.done ? E.aimDone : fill(E.aimLeft, { n: round(now.left / 100), unit: a.unit });
    }
    case 'addAim': {
      const a = desk.aims.at(-1);
      const day = a ? aimNow(a, today).aDay : null;
      return a && day ? fill(E.aDay, { n: round(day / 100), unit: a.unit }).replace(/ {2,}| (?=[。.])/g, (s) => (s.length > 1 ? ' ' : '')) : null;
    }
    case 'tickHabit': {
      const h = desk.habits.find((x) => x.id === c.id);
      const run = h ? habitRun(h, today) : 0;
      return run > 1 ? fill(E.run, { n: String(run) }) : null;
    }
    case 'addBuy': {
      const n = desk.buying.list.filter((t) => !t.got).length;
      return n > c.texts.length ? fill(E.toBuy, { n: String(n) }) : null;
    }
    default: return null;
  }
}
/** "Noted: lunch 35.00." and what is worth telling after it. */
export const doneWords = (desk: Desk, m: Meant, today: string) => [fill(strings.ui.oneLine.done, { what: m.what }), echoOf(desk, m, today)].filter(Boolean).join(' ');

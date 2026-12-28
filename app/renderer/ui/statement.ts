import { fill, strings } from '../../shared/i18n';
import { IN_KINDS, isIn, OUT_KINDS, type PurseKind } from '../../shared/purse';
import { statementIn, type Told } from '../../shared/statement';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';
import { money } from './purse';
import { noTableIn } from './notable';

const T = strings.ui.statement;

/** A bank's or a wallet's own sheet put into the accounts (plan-2.1.md K428): every line can be left out or given another kind, and the same payee follows. */
export async function showStatement(api: LamplightApi, back: () => void): Promise<void> {
  const got = await api.tablesFrom();
  if (!got) return;
  const { purse, bills } = await api.desk();
  // The sheet with the most lines that can be read.
  const told = got.tables.map((t) => statementIn(t.rows, purse, bills)).sort((a, b) => b.length - a.length)[0] ?? [];
  const said = el('p.hint', { role: 'status' });
  if (!told.length) {
    return replaceOpen(el('div.card.paper.purse-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, T.title), el('p', {}, got.old ? noTableIn(got) : fill(T.none, { name: got.name })), el('p.hint', {}, T.about),
      el('div.actions', {}, el('button', { type: 'button', onclick: back }, strings.ui.peek.back), el('button.default', { type: 'button', onclick: () => void showStatement(api, back) }, T.other))));
  }
  const lines = told.map((l) => ({ l, on: !l.had && !l.own }));
  const kinds = (l: Told) => (isIn(l.kind) ? IN_KINDS : OUT_KINDS);
  const rows = lines.map((x) => {
    const tick = el('input', { type: 'checkbox', 'aria-label': `${x.l.day} ${x.l.note ?? ''} ${money(x.l.sum)}`, onchange: () => { x.on = tick.checked; sum(); } }) as HTMLInputElement;
    tick.checked = x.on;
    const kind = el('select', { 'aria-label': strings.ui.purse.kind, onchange: () => {
      const to = kind.value as PurseKind;
      // The same words are the same kind of thing.
      for (const [i, y] of lines.entries()) if (y === x || (y.l.note && y.l.note === x.l.note && isIn(y.l.kind) === isIn(to))) { y.l = { ...y.l, kind: to }; rows[i].kind.value = to; }
    } }, ...kinds(x.l).map((k) => el('option', { value: k, selected: k === x.l.kind }, strings.ui.purse.kinds[k]))) as HTMLSelectElement;
    return { tick, kind, li: el('li', {}, el('label.purse-what', {}, tick, ' ', el('span.purse-day', {}, x.l.day), ' ', x.l.note ?? '', x.l.had || x.l.own ? el('span.hint', {}, ` ${x.l.had ? T.had : T.own}`) : x.l.pays ? el('span.hint', {}, ` ${fill(T.pays, { text: x.l.pays.text })}`) : null), kind, el(`b${isIn(x.l.kind) ? '.in' : ''}`, {}, `${isIn(x.l.kind) ? '+' : '\u2212'}${money(x.l.sum)}`)) };
  });
  const take = el('button.default', { type: 'button', onclick: async () => {
    const picked = lines.filter((x) => x.on).map(({ l: { day, sum: n, kind, note } }) => ({ day, sum: n, kind, ...(note ? { note } : {}) }));
    if (!await api.changeDesk({ do: 'keepLines', lines: picked })) return void (said.textContent = T.full);
    // A bill the bank has seen paid moves on to its next turn; the money is in the accounts already.
    for (const x of lines) if (x.on && x.l.pays) await api.changeDesk({ do: 'paidDue', id: x.l.pays.id, purse: false });
    sfx('success');
    back();
  } }) as HTMLButtonElement;
  const sum = () => {
    const on = lines.filter((x) => x.on);
    const of = (into: boolean) => money(on.filter((x) => isIn(x.l.kind) === into).reduce((n, x) => n + x.l.sum, 0));
    said.textContent = fill(T.sums, { n: String(on.length), out: of(false), in: of(true) });
    take.textContent = fill(T.take, { n: String(on.length) });
    take.disabled = !on.length;
  };
  const every = (on: boolean) => { lines.forEach((x, i) => { x.on = on; rows[i].tick.checked = on; }); sum(); };
  sum();
  replaceOpen(el('div.card.paper.purse-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, T.title), el('p.hint', {}, fill(T.found, { name: got.name, n: String(told.length) })),
    el('div.actions', {}, el('button.link', { type: 'button', onclick: () => every(true) }, T.all), el('button.link', { type: 'button', onclick: () => every(false) }, T.no)),
    el('div.card-scroll', {}, el('ul.purse-lines', {}, ...rows.map((r) => r.li))), said, el('div.actions', {}, el('button', { type: 'button', onclick: back }, strings.ui.peek.back), take)));
}

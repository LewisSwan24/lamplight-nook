import { leftWords, money } from '../../shared/echo';
import type { Desk, DeskChange } from '../../shared/desk';
import { fill, locale, strings } from '../../shared/i18n';
import { monthsFrom } from '../../shared/month';
import { IN_KINDS, isIn, lastLike, OUT_KINDS, PURSE_CHARS, purseMonth, type PurseKind, type PurseLine, leftOf, MOST_KEYS, tightest } from '../../shared/purse';
import { cell } from '../../shared/worklist';
import type { LamplightApi } from '../../shared/types';
import { el } from './dom';
import { takeLines } from './eachline';
import { showStatement } from './statement';
import { closeButton, replaceOpen } from './panels';

export { leftWords, money } from '../../shared/echo';
const P = strings.ui.purse;
const say = (day: string, how: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale(), { ...how, timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));

/** The small accounts (plan-2.1.md K116): a line to write, and the month added up with where it went. */
export async function showPurse(api: LamplightApi, today: string) {
  let desk: Desk = await api.desk();
  let month = today.slice(0, 7);
  let editing: PurseLine | null = null;
  const said = el('span.hint', { role: 'status' });
  const change = async (c: DeskChange) => {
    const next = await api.changeDesk(c);
    said.textContent = next ? '' : P.full;
    if (next) { desk = next; draw(); }
    return next;
  };
  const sum = el('input', { type: 'number', min: 0.01, step: 0.01, max: 10_000_000, required: true, placeholder: P.sum, 'aria-label': P.sum }) as HTMLInputElement;
  const kind = el('select', { 'aria-label': P.kind }, el('optgroup', { label: P.out }, ...OUT_KINDS.map((k) => el('option', { value: k }, P.kinds[k]))), el('optgroup', { label: P.in }, ...IN_KINDS.map((k) => el('option', { value: k }, P.kinds[k])))) as HTMLSelectElement;
  const note = el('input', { type: 'text', maxlength: PURSE_CHARS, placeholder: P.note, 'aria-label': P.note, list: 'purse-notes' }) as HTMLInputElement;
  const known = el('datalist', { id: 'purse-notes' });
  const day = el('input', { type: 'date', value: today, required: true, 'aria-label': P.day }) as HTMLInputElement;
  const add = el('button.default', { type: 'submit' }, P.add);
  const form = el('form.purse-form', {}, sum, kind, note, known, day, add);
  // The same words as before were most likely the same kind of thing.
  note.addEventListener('change', () => { const was = lastLike(desk.purse, note.value); if (was && !editing) kind.value = was.kind; });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const line = { day: day.value, sum: Math.round(sum.valueAsNumber * 100), kind: kind.value as PurseKind, note: note.value };
    if (!await change({ do: 'keepLine', id: editing?.id, line })) return;
    const near = tightest(desk.purse, desk.purseMost, line);
    if (near) said.textContent = leftWords(near);
    editing = null;
    add.textContent = P.add;
    month = line.day.slice(0, 7);
    sum.value = '';
    note.value = '';
    draw();
    sum.focus();
  });
  const edit = (l: PurseLine) => { editing = l; sum.value = String(l.sum / 100); kind.value = l.kind; note.value = l.note ?? ''; day.value = l.day; add.textContent = P.change; sum.focus(); };

  const head = el('div.peek-turn');
  const body = el('div.card-scroll');
  const lineOf = (l: PurseLine, day: string, first: boolean) => el(`li${first ? '.first' : ''}`, {}, el('span.purse-day', {}, day), el('span.purse-what', {}, l.note || P.kinds[l.kind], l.note ? el('span.hint', {}, ` ${P.kinds[l.kind]}`) : null),
    el(`b${isIn(l.kind) ? '.in' : ''}`, {}, `${isIn(l.kind) ? '+' : '\u2212'}${money(l.sum)}`),
    el('button.link', { type: 'button', onclick: () => edit(l) }, P.edit), el('button.link', { type: 'button', 'aria-label': P.drop, title: P.drop, onclick: () => void change({ do: 'dropLine', id: l.id }) }, '\u00D7'));
  // Through every month (plan-2.1.md K428): words, a kind, a day or a sum.
  const find = el('input', { type: 'search', maxlength: 40, placeholder: P.find, 'aria-label': P.find, oninput: () => draw() }) as HTMLInputElement;
  const drawFound = (words: readonly string[]) => {
    const all = desk.purse.filter((l) => { const t = `${l.day} ${l.note ?? ''} ${P.kinds[l.kind]} ${l.sum / 100}`.toLowerCase(); return words.every((w) => t.includes(w)); }).sort((a, b) => (a.day < b.day ? 1 : -1));
    const of = (into: boolean) => money(all.filter((l) => isIn(l.kind) === into).reduce((n, l) => n + l.sum, 0));
    head.replaceChildren();
    body.replaceChildren(el('p.purse-sums', {}, all.length ? fill(P.foundSums, { n: String(all.length), out: of(false), in: of(true) }) : P.foundNone), el('ul.purse-lines', {}, ...all.slice(0, 200).map((l) => lineOf(l, l.day, true))), all.length > 200 ? el('p.hint', {}, fill(P.foundMore, { n: String(all.length - 200) })) : '');
  };
  const draw = () => {
    const words = find.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (words.length) return drawFound(words);
    const m = purseMonth(desk.purse, month);
    const before = purseMonth(desk.purse, monthsFrom(month, -1));
    known.replaceChildren(...[...new Set([...desk.purse].reverse().flatMap((l) => (l.note ? [l.note] : [])))].slice(0, 40).map((n) => el('option', { value: n })));
    const step = (by: number) => { month = monthsFrom(month, by); draw(); };
    head.replaceChildren(el('button.peek-step', { type: 'button', 'aria-label': P.before, onclick: () => step(-1) }, '\u2190'), el('b', {}, say(`${month}-01`, { year: 'numeric', month: 'long' })), el('button.peek-step', { type: 'button', 'aria-label': P.after, onclick: () => step(1) }, '\u2192'));
    const limits = leftOf(desk.purse, desk.purseMost, month);
    let last = '';
    body.replaceChildren(
      el('p.purse-sums', {}, fill(P.sums, { out: money(m.out), in: money(m.in), left: money(m.in - m.out) })),
      before.out ? el('p.hint', {}, fill(m.out > before.out ? P.moreThan : P.lessThan, { n: money(Math.abs(m.out - before.out)) })) : '',
      ...limits.filter((l) => l.key === 'all').map((l) => el(`p.hint${l.left < 0 ? '.warn' : ''}`, {}, leftWords(l))),
      el('ul.purse-kinds', {}, ...m.kinds.map((k) => {
        // With a limit the line fills up to it; without one it is measured against the largest.
        const l = limits.find((x) => x.key === k.kind);
        return el('li', {}, el('span', {}, P.kinds[k.kind]), el(`div.focus-goal-line${l && l.left < 0 ? '.over' : ''}`, { 'aria-hidden': 'true' }, el('i', { style: `width:${Math.min(100, Math.round((k.sum / (l?.most ?? m.kinds[0].sum)) * 100))}%` })), el('span', {}, `${money(k.sum)} \u00B7 ${l ? fill(l.left < 0 ? P.most.overBy : P.most.stillLeft, { n: money(Math.abs(l.left)) }) : `${Math.round((k.sum / m.out) * 100)}%`}`));
      })),
      m.lines.length ? el('ul.purse-lines', {}, ...m.lines.map((l) => {
        const first = l.day !== last;
        last = l.day;
        return lineOf(l, first ? say(l.day, { day: 'numeric', weekday: 'short' }) : '', first);
      })) : el('p.hint', {}, P.none));
  };
  /** Everything ever written, for a spreadsheet; money out as a minus. */
  const table = () => `\ufeff${[P.head, ...desk.purse.map((l) => [l.day, P.kinds[l.kind], l.note ?? '', ((isIn(l.kind) ? 1 : -1) * l.sum) / 100])].map((r) => r.map(cell).join(',')).join('\r\n')}\r\n`;
  // The most to spend in a month (plan-2.1.md K424): in all, and on any one kind.
  const most = el('details.purse-most', {}, el('summary', {}, P.most.title), el('p.hint', {}, P.most.about), el('div.purse-limits', {}, ...MOST_KEYS.map((key) => {
    const box = el('input', { type: 'number', min: 0, step: 1, max: 10_000_000, placeholder: P.most.none, value: desk.purseMost[key] ? String(desk.purseMost[key]! / 100) : '', onchange: () => void change({ do: 'purseMost', key, sum: box.valueAsNumber > 0 ? Math.round(box.valueAsNumber * 100) : null }) }) as HTMLInputElement;
    return el('label', {}, key === 'all' ? P.most.all : P.kinds[key], ' ', box);
  })));
  draw();
  replaceOpen(el('div.card.paper.purse-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, P.title), form, takeLines(api, form, 'purse', today, change), find, head, body, most,
    el('div.actions', {}, said, el('button.link', { type: 'button', onclick: () => void showStatement(api, () => void showPurse(api, today)) }, P.takeIn), el('button.link', { type: 'button', onclick: () => { if (desk.purse.length) void api.saveText(table(), P.title, 'csv'); } }, P.export))));
  sum.focus();
}

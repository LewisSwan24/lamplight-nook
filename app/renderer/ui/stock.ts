import type { Desk, DeskChange } from '../../shared/desk';
import { fill, strings } from '../../shared/i18n';
import { isLow, lastsFor, readStock, STOCK_CHARS, stockIn, type Stock } from '../../shared/stock';
import { tellSupplier } from '../../shared/tell';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { takeLines } from './eachline';
import { closeButton, replaceOpen } from './panels';

const K = strings.ui.stock;
const much = (s: Pick<Stock, 'n' | 'unit'>) => (s.unit ? fill(K.much, { n: String(s.n), unit: s.unit }) : String(s.n));
/** For the list of what waits: what has run low. */
export function stockWords(all: readonly Stock[]): string | null {
  const low = all.filter(isLow);
  return low.length ? fill(low.length > 1 ? K.waitMore : K.wait, { name: low[0].name, left: much(low[0]), n: String(low.length) }) : null;
}

/** What there is behind the counter or in the cupboard, and when to get more (D2). */
export async function showStock(api: LamplightApi, today: string, synced: (desk: Desk) => void) {
  let all = (await api.desk()).stock;
  let editing: Stock | null = null;
  const said = el('p.hint', { role: 'status' }, K.about);
  const lists = el('div');
  const change = async (c: DeskChange) => { const desk = await api.changeDesk(c); if (desk) { synced(desk); all = desk.stock; draw(); } return desk; };
  const step = async (s: Stock, by: number, b: string) => {
    await change({ do: 'moveStock', id: s.id, by });
    lists.querySelector<HTMLElement>(`[data-id="${s.id}"] .${b}`)?.focus();
  };
  const row = (s: Stock) => {
    const days = lastsFor(s, today);
    return el(isLow(s) ? 'li.low' : 'li', { 'data-id': s.id }, el('div', {}, el('b', {}, s.name), el('div.hint', {}, [s.least === undefined ? '' : fill(isLow(s) ? K.low : K.tells, { n: String(s.least) }), days === null ? '' : fill(days ? K.lasts : K.out, { n: String(days) })].filter(Boolean).join(' \u00B7 '))),
      el('button.stock-less', { type: 'button', disabled: !s.n, 'aria-label': fill(K.less, { name: s.name }), onclick: () => void step(s, -1, 'stock-less') }, '\u2212'),
      el('output.stock-n', {}, much(s)),
      el('button.stock-more', { type: 'button', 'aria-label': fill(s.pack ? K.morePack : K.more, { name: s.name, n: String(s.pack ?? 1) }), onclick: () => void step(s, s.pack ?? 1, 'stock-more') }, s.pack ? `+${s.pack}` : '+'),
      el('button.link', { type: 'button', 'aria-label': fill(strings.ui.things.editOne, { name: s.name }), onclick: () => edit(s) }, strings.ui.things.edit),
      el('button.link', { type: 'button', 'aria-label': fill(strings.ui.things.dropOne, { name: s.name }), onclick: () => void change({ do: 'dropStock', id: s.id }) }, strings.ui.things.drop));
  };
  const draw = () => {
    const low = all.filter(isLow);
    const rest = all.filter((s) => !isLow(s));
    lists.replaceChildren(...(all.length ? [
      ...(low.length ? [el('section', {}, el('h4.booking-day.late', {}, fill(K.lowN, { n: String(low.length) }), el('button', { type: 'button', onclick: async () => {
        const done = await change({ do: 'buyStock', ids: low.map((s) => s.id) });
        if (done) sfx('success');
        said.textContent = done ? K.onList : K.onListYet;
      } }, K.toList), ' ', el('button.link', { type: 'button', onclick: async () => { const words = tellSupplier(low); await api.copyText(words); said.textContent = fill(strings.ui.tell.copied, { words }); } }, K.tell)), el('ul.stock-list', {}, ...low.map(row)))] : []),
      ...(rest.length ? [el('ul.stock-list', {}, ...rest.map(row))] : []),
    ] : [el('p.hint', {}, K.none)]));
  };
  const box = (type: string, label: string, more: Record<string, unknown> = {}) => el('input', { type, 'aria-label': label, placeholder: label, title: label, ...more }) as HTMLInputElement;
  const name = box('text', K.name, { maxlength: STOCK_CHARS + 40, required: true, placeholder: K.nameHint });
  const n = box('number', K.n, { min: 0, step: 'any' });
  const unit = box('text', K.unit, { maxlength: 8 });
  const least = box('number', K.least, { min: 0, step: 'any' });
  const pack = box('number', K.pack, { min: 0, step: 'any' });
  const add = el('button.default', { type: 'submit' }, strings.ui.things.add);
  const put = (s: Partial<Stock>) => { name.value = s.name ?? ''; n.value = s.n === undefined ? '' : String(s.n); unit.value = s.unit ?? ''; least.value = s.least === undefined ? '' : String(s.least); pack.value = s.pack === undefined ? '' : String(s.pack); };
  const edit = (s: Stock) => { editing = s; put(s); add.textContent = strings.ui.things.keep; n.focus(); n.select(); };
  const form = el('form.plan-form.stock-form', {}, name, n, unit, least, pack, add);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const num = (b: HTMLInputElement) => (b.value === '' ? undefined : b.valueAsNumber);
    // All in the first box, "包装盒 40 个 少于 10 提醒", is as good as each in its own.
    const line = n.value === '' ? stockIn(name.value) : null;
    const stock = line ? { ...line, ...(unit.value ? { unit: unit.value } : {}), least: num(least) ?? line.least, pack: num(pack) } : readStock({ name: name.value, n: num(n) ?? 0, unit: unit.value, least: num(least), pack: num(pack) });
    if (!stock || !await change({ do: 'keepStock', stock, ...(editing ? { id: editing.id } : {}) })) return void (said.textContent = K.full);
    said.textContent = fill(K.kept, { name: stock.name, left: much(stock) });
    editing = null;
    put({});
    add.textContent = strings.ui.things.add;
    name.focus();
  });
  draw();
  replaceOpen(el('div.card.paper.plan-card.stock-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, K.title), said, el('div.card-scroll', {}, form, takeLines(api, name, 'stock', today, change), lists)));
  name.focus();
}

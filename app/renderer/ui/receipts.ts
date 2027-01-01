import { sumInFull } from '../../shared/claim';
import type { Desk, DeskChange } from '../../shared/desk';
import { daysTo } from '../../shared/dues';
import { dateFormat, fill, locale, strings } from '../../shared/i18n';
import { lineSum, nextNo, readReceipt, SOLD_MOST, soldIn, sumOf, toPay, unpaid, type Giver, type Receipt } from '../../shared/receipts';
import { tellOwing } from '../../shared/tell';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { safe } from './dayprint';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';
import { money } from './purse';

const R = strings.ui.receipts;
const dayName = (day: string) => dateFormat({ year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
const howMany = (l: { n: number; unit?: string }) => [l.n, l.unit].filter(Boolean).join(' ');
type Draft = Omit<Receipt, 'id'>;

function page(r: Draft, g: Giver): string {
  const zh = locale().startsWith('zh');
  const foot = [[R.sum, money(sumOf(r))], ...(r.paid ? [[R.paid, money(r.paid)]] : []), ...(r.paid !== undefined ? [[R.left, money(toPay(r))]] : [])];
  return `<!DOCTYPE html><html lang="${locale()}"><meta charset="utf-8"><title>${safe(r.quote ? R.quote : R.receipt)}</title><style>@page { size: A5 landscape; margin: 12mm; } body { margin: 0; color: #1d1813; font: 10.5pt/1.5 "Microsoft YaHei", "Segoe UI", sans-serif; } h1 { margin: 0; font-size: 18pt; text-align: center; letter-spacing: .2em; } .top { display: flex; justify-content: space-between; margin: 3mm 0; } table { width: 100%; border-collapse: collapse; } th, td { padding: 1.4mm 2mm; border: .2mm solid #8a7a66; text-align: left; } td.n, th.n { text-align: right; white-space: nowrap; } tr { break-inside: avoid; } .foot { margin-top: 3mm; text-align: right; } .foot b { margin-left: 5mm; font-size: 12pt; } .end { display: flex; justify-content: space-between; margin-top: 7mm; }</style>
<h1>${safe(r.quote ? R.quote : R.receipt)}</h1><div class="top"><span>${safe(r.to ? fill(R.toWhom, { name: r.to }) : '')}</span><span>${safe(dayName(r.day))}</span><span>${safe(r.no ? fill(R.no, { no: r.no }) : '')}</span></div>
<table><tr><th>${safe(R.what)}</th><th class="n">${safe(R.many)}</th><th class="n">${safe(R.each)}</th><th class="n">${safe(R.sum)}</th></tr>${r.lines.map((l) => `<tr><td>${safe(l.what)}</td><td class="n">${safe(howMany(l))}</td><td class="n">${money(l.each)}</td><td class="n">${money(lineSum(l))}</td></tr>`).join('')}${r.off ? `<tr><td colspan="3">${safe(R.off)}</td><td class="n">-${money(r.off)}</td></tr>` : ''}</table>
<div class="foot">${foot.map(([a, b]) => `${safe(a)}<b>${b}</b>`).join(' ')}${zh ? `<div>${safe(R.inFull)}${sumInFull(sumOf(r))}</div>` : ''}</div>${r.note ? `<p>${safe(r.note)}</p>` : ''}
<div class="end"><span>${safe([g.name, g.tel].filter(Boolean).join('  '))}</span><span>${safe(r.quote ? '' : R.sign)}</span></div>${g.note ? `<p>${safe(g.note)}</p>` : ''}</html>`;
}
const asText = (r: Draft, g: Giver) => [`${r.quote ? R.quote : R.receipt}  ${dayName(r.day)}`, r.to && fill(R.toWhom, { name: r.to }), ...r.lines.map((l) => `${l.what}  ${howMany(l)} \u00D7 ${money(l.each)} = ${money(lineSum(l))}`), r.off && `${R.off}  -${money(r.off)}`, `${R.sum}  ${money(sumOf(r))}`, r.paid !== undefined && [r.paid && `${R.paid}  ${money(r.paid)}`, `${R.left}  ${money(toPay(r))}`].filter(Boolean).join('  '), r.note, [g.name, g.tel].filter(Boolean).join('  ')].filter(Boolean).join('\n');

/** For the list of what waits: the longest owed, once it has been two weeks. */
export function owedWords(all: readonly Receipt[], today: string): string | null {
  const [r] = unpaid(all);
  const n = r ? -daysTo(r.day, today) : 0;
  return r && n >= 14 ? fill(R.wait, { who: r.to || r.no, sum: money(toPay(r)), n: String(n) }) : null;
}

/** A receipt or a quote made out, a thing a line (D8). `from`: one begun somewhere else, such as an order. */
export async function showReceipts(api: LamplightApi, today: string, synced: (desk: Desk) => void, from?: Omit<Draft, 'no'>) {
  let { list: all, giver } = (await api.desk()).receipts;
  let at: string | undefined;
  const said = el('p.hint', { role: 'status' }, R.about);
  const change = async (c: DeskChange) => { const desk = await api.changeDesk(c); if (desk) { synced(desk); ({ list: all, giver } = desk.receipts); old(); } return desk; };
  const box = (type: string, label: string, more: Record<string, unknown> = {}) => el('input', { type, 'aria-label': label, placeholder: label, title: label, ...more }) as HTMLInputElement;
  const quote = el('select', { 'aria-label': R.kind }, el('option', { value: '' }, R.receipt), el('option', { value: 'q' }, R.quote)) as HTMLSelectElement;
  const to = box('text', R.to, { maxlength: 40 });
  const day = box('date', R.day, { required: true });
  const no = box('text', R.noLabel, { maxlength: 24 });
  const lines = el('textarea', { rows: 4, 'aria-label': R.lines, placeholder: R.linesHint }) as HTMLTextAreaElement;
  const off = box('number', R.off, { min: 0, step: '0.01' });
  const paid = box('number', R.paid, { min: 0, step: '0.01' });
  const note = box('text', R.note, { maxlength: 200 });
  const name = box('text', R.giver, { maxlength: 40, value: giver.name });
  const tel = box('text', R.tel, { maxlength: 40, value: giver.tel });
  const own = box('text', R.giverNote, { maxlength: 100, value: giver.note });
  const look = el('div.receipt-look', { role: 'status' });
  const cents = (b: HTMLInputElement) => (b.value === '' ? undefined : Math.round(b.valueAsNumber * 100));
  const written = () => lines.value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const now = (): Draft | null => readReceipt({ quote: quote.value === 'q', to: to.value, day: day.value, no: no.value, lines: written().flatMap((l) => soldIn(l) ?? []), off: cents(off), paid: cents(paid), note: note.value }) as Draft | null;
  const buttons: HTMLButtonElement[] = [];
  const draw = () => {
    const bad = written().filter((l) => !soldIn(l));
    const r = now();
    for (const b of buttons) b.disabled = !r || bad.length > 0 || written().length > SOLD_MOST;
    look.replaceChildren(...[
      r ? el('table', {}, el('tr', {}, ...[R.what, R.many, R.each, R.sum].map((h) => el('th', {}, h))), ...r.lines.map((l) => el('tr', {}, el('td', {}, l.what), el('td', {}, howMany(l)), el('td', {}, money(l.each)), el('td', {}, money(lineSum(l)))))) : null,
      r ? el('p.receipt-sum', {}, `${R.sum} `, el('b', {}, money(sumOf(r))), r.paid !== undefined ? ` ${R.left} ${money(toPay(r))}` : '') : null,
      bad.length ? el('p.booking-short', {}, fill(R.unread, { line: bad[0].slice(0, 30) })) : null,
      written().length > SOLD_MOST ? el('p.booking-short', {}, fill(R.most, { n: String(SOLD_MOST) })) : null].filter((x) => x !== null));
  };
  const put = (r: Partial<Draft>) => {
    quote.value = r.quote ? 'q' : ''; to.value = r.to ?? ''; day.value = r.day ?? today; no.value = r.no ?? nextNo(all, day.value); note.value = r.note ?? '';
    lines.value = (r.lines ?? []).map((l) => `${l.what} ${howMany(l)} ${l.each / 100}`).join('\n');
    off.value = r.off ? String(r.off / 100) : ''; paid.value = r.paid !== undefined ? String(r.paid / 100) : '';
    draw();
  };
  const keep = async (): Promise<Draft | null> => {
    const r = now();
    if (!r) return null;
    const g = { name: name.value, tel: tel.value, note: own.value };
    if (g.name !== giver.name || g.tel !== giver.tel || g.note !== giver.note) await change({ do: 'keepGiver', giver: g });
    const had = new Set(all.map((x) => x.id));
    const desk = await change({ do: 'keepReceipt', receipt: r, ...(at ? { id: at } : {}) });
    if (!desk) { said.textContent = R.full; return null; }
    at ??= desk.receipts.list.find((x) => !had.has(x.id))?.id;
    return r;
  };
  const button = (words: string, press: (r: Draft) => Promise<void>, main = false) => { const b = el(main ? 'button.default' : 'button', { type: 'button', onclick: async () => { const r = await keep(); if (r) await press(r); } }, words) as HTMLButtonElement; buttons.push(b); return b; };
  const actions = el('div.actions', {}, button(R.save, async (r) => { if (await api.printPage(page(r, giver), `${r.quote ? R.quote : R.receipt} ${[r.to, r.no].filter(Boolean).join(' ')}`)) { said.textContent = strings.ui.picture.saved; sfx('success'); } }, true),
    button(R.copy, async (r) => { await api.copyText(asText(r, giver)); said.textContent = R.copied; }),
    el('button.link', { type: 'button', onclick: () => { at = undefined; put({}); lines.focus(); } }, R.fresh));
  const kept = el('details.booking-over');
  const owing = el('div');
  const book = el('input', { type: 'checkbox' }) as HTMLInputElement;
  const old = () => {
    const open = unpaid(all);
    owing.replaceChildren(...(open.length ? [el('h4', {}, fill(R.owing, { n: String(open.length), sum: money(open.reduce((n, r) => n + toPay(r), 0)) })), el('label.toggle', {}, book, strings.ui.bookings.book), el('ul.booking-list.receipt-owing', {}, ...open.map((r) => el('li', {}, el('div', {}, el('b', {}, r.to || r.lines[0].what), ` ${money(toPay(r))}`, el('div.hint', {}, [r.no, dayName(r.day)].filter(Boolean).join(' \u00B7 '))),
      el('button', { type: 'button', 'aria-label': fill(R.settledOne, { who: r.to || r.no }), onclick: async () => { if (await change({ do: 'settleReceipt', id: r.id, purse: book.checked })) { if (at === r.id) paid.value = String(sumOf(r) / 100); draw(); sfx('success'); said.textContent = fill(book.checked ? R.settledBooked : R.settledSaid, { who: r.to || r.no }); } } }, R.settled),
      el('button.link', { type: 'button', 'aria-label': fill(strings.ui.tell.toOne, { who: r.to || r.no }), onclick: async () => { const words = tellOwing(r, giver); await api.copyText(words); said.textContent = fill(strings.ui.tell.copied, { words }); } }, strings.ui.tell.to))))] : []));
    kept.hidden = !all.length;
    kept.replaceChildren(el('summary', {}, fill(R.kept, { n: String(all.length) })), el('ul.booking-list', {}, ...[...all].reverse().slice(0, 100).map((r) => el('li', {}, el('div', {}, el('b', {}, r.to || r.lines[0].what), ` ${money(sumOf(r))}`, el('div.hint', {}, [r.quote ? R.quote : R.receipt, r.no, dayName(r.day)].filter(Boolean).join(' \u00B7 '))),
      r.quote ? el('button.link', { type: 'button', 'aria-label': `${R.turn} ${r.no}`, onclick: () => { at = undefined; const { quote: _, id: __, no: ___, ...rest } = r; put({ ...rest, day: today }); lines.focus(); } }, R.turn) : null,
      el('button.link', { type: 'button', 'aria-label': fill(strings.ui.things.editOne, { name: `${r.to} ${r.no}`.trim() }), onclick: () => { at = r.id; put(r); lines.focus(); } }, strings.ui.things.edit),
      el('button.link', { type: 'button', 'aria-label': fill(strings.ui.things.dropOne, { name: `${r.to} ${r.no}`.trim() }), onclick: () => { if (at === r.id) at = undefined; void change({ do: 'dropReceipt', id: r.id }); } }, strings.ui.things.drop)))));
  };
  const form = el('div.receipt-form', {}, el('div.plan-form', {}, quote, to, day, no), lines, el('div.plan-form', {}, off, paid, note), look, actions, el('details', { open: !giver.name }, el('summary', {}, R.mine), el('div.plan-form', {}, name, tel, own)));
  form.addEventListener('input', draw);
  day.addEventListener('change', () => { if (!at) no.value = nextNo(all, day.value || today); });
  put(from ?? {});
  old();
  replaceOpen(el('div.card.paper.plan-card.receipt-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, R.title), said, el('div.card-scroll', {}, ...(from ? [form, owing] : [owing, form]), kept)));
  (from ? buttons[0] : lines).focus();
}

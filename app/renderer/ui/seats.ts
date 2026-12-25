import type { Desk } from '../../shared/desk';
import { fill, locale, strings } from '../../shared/i18n';
import { ACROSS_MOST, groupsIn, namesIn, readSeatPlan, seatsOf, wrong, type SeatPlan } from '../../shared/seats';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { safe } from './dayprint';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const S = strings.ui.seats;
const rowsOf = (p: SeatPlan) => Array.from({ length: Math.ceil(p.seats.length / p.across) }, (_, r) => p.seats.slice(r * p.across, (r + 1) * p.across));

function page(p: SeatPlan): string {
  const rows = rowsOf(p);
  const seat = (n: string | null) => `<div class="seat${n ? '' : ' none'}">${safe(n ?? '')}</div>`;
  return `<!DOCTYPE html><html lang="${locale()}"><meta charset="utf-8"><title>${safe(S.file)}</title><style>
@page { size: A4 landscape; margin: 12mm; }
* { box-sizing: border-box; } body { margin: 0; color: #2e2219; font: ${p.across > 9 ? 10 : 13}pt/1.3 "Microsoft YaHei", "Segoe UI", sans-serif; }
.board { width: 60%; margin: 0 auto 8mm; padding: 2.5mm; border: .4mm solid #6b5a48; text-align: center; }
.row { display: grid; grid-template-columns: repeat(${p.across}, 1fr); gap: 3mm; margin: 0 0 4mm; break-inside: avoid; }
.seat { min-height: ${Math.min(18, Math.floor(150 / Math.max(1, rows.length)))}mm; display: flex; align-items: center; justify-content: center; border: .25mm solid #a9957c; text-align: center; overflow-wrap: anywhere; } .none { border-style: dashed; border-color: #ddd0bb; }
.tables { display: grid; grid-template-columns: repeat(3, 1fr); gap: 7mm; } .table { padding: 5mm; border: .4mm solid #6b5a48; border-radius: 10mm; break-inside: avoid; } .table b { display: block; margin: 0 0 2mm; text-align: center; font-size: 15pt; } .table div { text-align: center; }
</style>${p.way === 'rows' ? `<div class="board">${safe(S.board)}</div>${rows.map((r) => `<div class="row">${r.map(seat).join('')}</div>`).join('')}` : `<div class="tables">${rows.map((r, i) => `<div class="table"><b>${safe(fill(S.table, { n: String(i + 1) }))}</b>${r.filter(Boolean).map((n) => `<div>${safe(n!)}</div>`).join('')}</div>`).join('')}</div>`}</html>`;
}

/** Who sits where (plan-2.1.md K353). Two clicked one after the other change places. */
export async function showSeats(api: LamplightApi, synced: (desk: Desk) => void) {
  let p: SeatPlan = (await api.desk()).seats ?? readSeatPlan({ names: '' })!;
  let seed = 0;
  let held: number | null = null;
  const said = el('p.hint', { role: 'status' }, S.about);
  const area = (label: string, hint: string, value: string, rows: number) => el('textarea', { rows, maxlength: 5000, placeholder: hint, 'aria-label': label }, value) as HTMLTextAreaElement;
  const [names, front, apart] = [area(S.names, S.namesHint, p.names, 4), area(S.front, S.frontHint, p.front, 1), area(S.apart, S.apartHint, p.apart, 2)];
  const way = el('select', { 'aria-label': S.way, onchange: () => label() }, ...(['rows', 'tables'] as const).map((w) => el('option', { value: w, selected: w === p.way }, S.ways[w]))) as HTMLSelectElement;
  const across = el('input', { type: 'number', min: 2, max: ACROSS_MOST, value: p.across, 'aria-label': S.across.rows }) as HTMLInputElement;
  const acrossLabel = el('span');
  const label = () => { acrossLabel.textContent = S.across[way.value as SeatPlan['way']]; across.setAttribute('aria-label', acrossLabel.textContent); frontRow.hidden = way.value === 'tables'; };
  const frontRow = el('label.roster-in', {}, S.front, front);
  const room = el('div.seat-room');
  const rules = () => { const all = namesIn(p.names); return { way: p.way, across: p.across, front: namesIn(p.front.replace(/\s+/g, '\n')).filter((n) => all.includes(n)), apart: groupsIn(p.apart, all) }; };
  const keep = async () => { const desk = await api.changeDesk({ do: 'keepSeats', seats: p }); if (desk) synced(desk); };
  const draw = (focus?: number) => {
    const bad = wrong(p.seats, rules());
    again.disabled = print.disabled = !p.seats.length;
    room.replaceChildren(...(p.seats.length && p.way === 'rows' ? [el('div.seat-board', {}, S.board)] : []), ...rowsOf(p).map((r, i) => el(p.way === 'rows' ? 'div.seat-row' : 'div.seat-row.seat-table', { style: `grid-template-columns:repeat(${p.way === 'rows' ? p.across : Math.min(4, p.across)}, minmax(0, 1fr))` },
      p.way === 'tables' ? el('b', {}, fill(S.table, { n: String(i + 1) })) : null, ...r.map((n, j) => {
        const at = i * p.across + j;
        const b = el(`button.seat${n && bad.has(n) ? '.short' : ''}` as 'button', { type: 'button', 'aria-pressed': String(held === at), onclick: () => {
          if (held === null) { held = at; said.textContent = fill(S.with, { name: n ?? S.empty }); return draw(at); }
          if (held !== at) { [p.seats[held], p.seats[at]] = [p.seats[at], p.seats[held]]; void keep(); }
          held = null;
          tell();
          draw(at);
        } }, n ?? S.empty);
        if (at === focus) setTimeout(() => b.focus());
        return b;
      }))));
  };
  const tell = () => { const n = wrong(p.seats, rules()).size; said.textContent = n ? fill(S.wrong, { n: String(n) }) : S.now; };
  const work = (next: number) => {
    const all = namesIn(names.value);
    if (all.length < 2) return void (said.textContent = S.namesFirst);
    seed = next;
    held = null;
    p = readSeatPlan({ names: names.value, front: front.value, apart: apart.value, way: way.value, across: Number(across.value), seats: [] })!;
    p.seats = seatsOf({ names: all, ...rules(), seed });
    void keep();
    tell();
    draw();
  };
  const again = el('button', { type: 'button', disabled: true, onclick: () => work(seed + 1) }, S.again) as HTMLButtonElement;
  const print = el('button', { type: 'button', disabled: true, onclick: async () => { if (await api.printPage(page(p), S.file)) { said.textContent = strings.ui.picture.saved; sfx('success'); } } }, strings.ui.labels.save) as HTMLButtonElement;
  label();
  draw();
  replaceOpen(el('div.card.paper.roster-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, S.title), said, el('div.card-scroll', {},
    el('label.roster-in', {}, S.names, names), el('div.split-whose', {}, way, el('label', {}, acrossLabel, ' ', across)), frontRow, el('label.roster-in', {}, S.apart, apart), room),
  el('div.actions', {}, print, again, el('button.default', { type: 'button', onclick: () => work(0) }, S.go))));
}

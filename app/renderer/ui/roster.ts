import type { Desk } from '../../shared/desk';
import { fill, locale, strings } from '../../shared/i18n';
import { canTake, DAYS_MOST, handsIn, loads, rosterOf, shiftsIn, weekdayOf, type Roster } from '../../shared/roster';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { safe } from './dayprint';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const R = strings.ui.roster;
const dayName = (day: string) => new Intl.DateTimeFormat(locale(), { month: 'numeric', day: 'numeric', weekday: 'short', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));

/** A table to hang up: a row to a day, a column to a shift. */
function page(r: Roster): string {
  const shifts = shiftsIn(r.shifts);
  const days = [...new Set(r.slots.map((s) => s.day))];
  return `<!DOCTYPE html><html lang="${locale()}"><meta charset="utf-8"><title>${safe(R.file)}</title><style>
@page { size: A4; margin: 14mm; }
body { margin: 0; color: #2e2219; font: ${days.length > 31 ? 8.5 : 11}pt/1.4 "Microsoft YaHei", "Segoe UI", sans-serif; }
h1 { margin: 0 0 5mm; font-size: 18pt; } table { width: 100%; border-collapse: collapse; } th, td { padding: ${days.length > 21 ? 1 : 2}mm 2.5mm; border: .25mm solid #a9957c; text-align: left; vertical-align: top; } thead { display: table-header-group; } tr { break-inside: avoid; } .off th { color: #b5472f; }
</style><h1>${safe(R.file)}</h1><table><thead><tr><th></th>${shifts.map((s) => `<th>${safe(s.name)}</th>`).join('')}</tr></thead><tbody>${days.map((d) => `<tr${weekdayOf(d) > 4 ? ' class="off"' : ''}><th>${safe(dayName(d))}</th>${shifts.map((_, i) => `<td>${safe((r.slots.find((s) => s.day === d && s.shift === i)?.who ?? []).map((w) => w ?? R.nobody).join(strings.app.listSeparator))}</td>`).join('')}</tr>`).join('')}</tbody></table></html>`;
}
const csv = (r: Roster) => {
  const shifts = shiftsIn(r.shifts);
  const cell = (c: string) => `"${(/^[=+@-]/.test(c) ? `'${c}` : c).replaceAll('"', '""')}"`;
  return [['', ...shifts.map((s) => s.name)], ...[...new Set(r.slots.map((s) => s.day))].map((d) => [d, ...shifts.map((_, i) => (r.slots.find((s) => s.day === d && s.shift === i)?.who ?? []).map((w) => w ?? '').join(' '))])].map((row) => row.map(cell).join(',')).join('\r\n');
};

/** Who is on when (plan-2.1.md K352): written in a few lines, worked out here, put right by hand, printed. */
export async function showRoster(api: LamplightApi, today: string, synced: (desk: Desk) => void) {
  const had = (await api.desk()).roster;
  let r: Roster = had ?? { hands: '', shifts: R.usual, from: today, days: 14, weekdays: false, slots: [] };
  let seed = 0;
  const said = el('p.hint', { role: 'status' }, R.about);
  const people = el('textarea', { rows: 6, maxlength: 6000, placeholder: R.handsHint, 'aria-label': R.hands }, r.hands) as HTMLTextAreaElement;
  const shifts = el('input', { type: 'text', maxlength: 400, value: r.shifts, placeholder: R.shiftsHint, 'aria-label': R.shifts }) as HTMLInputElement;
  const from = el('input', { type: 'date', value: r.from, 'aria-label': R.from }) as HTMLInputElement;
  const days = el('input', { type: 'number', min: 1, max: DAYS_MOST, value: r.days, 'aria-label': R.days }) as HTMLInputElement;
  const weekdays = el('input', { type: 'checkbox', checked: r.weekdays }) as HTMLInputElement;
  const table = el('div.roster-table');
  const keep = async () => { const desk = await api.changeDesk({ do: 'keepRoster', roster: r }); if (desk) synced(desk); };
  const draw = () => {
    const hands = handsIn(r.hands, r.from);
    const kinds = shiftsIn(r.shifts);
    const all = [...new Set(r.slots.map((s) => s.day))];
    const short = r.slots.reduce((n, s) => n + s.who.filter((w) => !w).length, 0);
    for (const b of [print, table2, again]) b.disabled = !r.slots.length;
    if (!r.slots.length) return table.replaceChildren();
    table.replaceChildren(el('table', {}, el('thead', {}, el('tr', {}, el('td'), ...kinds.map((k) => el('th', { scope: 'col' }, k.name)))),
      el('tbody', {}, ...all.map((d) => el(weekdayOf(d) > 4 ? 'tr.off' : 'tr', {}, el('th', { scope: 'row' }, dayName(d)), ...kinds.map((k, i) => {
        const slot = r.slots.find((s) => s.day === d && s.shift === i);
        return el('td', {}, ...(slot?.who ?? []).map((w, j) => el('select', { class: w ? '' : 'short', 'aria-label': fill(R.cell, { day: dayName(d), shift: k.name }), onchange: (e: Event) => { slot!.who[j] = (e.target as HTMLSelectElement).value || null; void keep(); draw(); } },
          el('option', { value: '' }, R.nobody), ...hands.filter((p) => p.name === w || canTake(r.slots, hands, p.name, d)).map((p) => el('option', { value: p.name, selected: p.name === w }, p.name)))));
      }))))),
    el('p.hint', {}, loads(r.slots, hands).map((l) => fill(l.weekend ? R.loadWeekend : R.load, { name: l.name, n: String(l.n), w: String(l.weekend) })).join(strings.app.listSeparator)));
    said.textContent = short ? fill(R.short, { n: String(short) }) : R.now;
  };
  const work = (next: number) => {
    const hands = handsIn(people.value, from.value || today);
    const kinds = shiftsIn(shifts.value);
    if (!hands.length || !kinds.length) return void (said.textContent = hands.length ? R.shiftsFirst : R.handsFirst);
    seed = next;
    const base = { from: from.value || today, days: Math.min(DAYS_MOST, Math.max(1, Math.round(Number(days.value)) || 14)), weekdays: weekdays.checked };
    r = { hands: people.value, shifts: shifts.value, ...base, slots: rosterOf({ hands, shifts: kinds, ...base, seed }) };
    draw();
    void keep();
  };
  const print = el('button', { type: 'button', disabled: true, onclick: async () => { if (await api.printPage(page(r), R.file)) { said.textContent = strings.ui.picture.saved; sfx('success'); } } }, strings.ui.labels.save) as HTMLButtonElement;
  const table2 = el('button', { type: 'button', disabled: true, onclick: async () => { if (await api.saveText('\uFEFF' + csv(r), R.file, 'csv')) said.textContent = strings.ui.picture.saved; } }, strings.ui.survey.csv) as HTMLButtonElement;
  const again = el('button', { type: 'button', disabled: true, onclick: () => work(seed + 1) }, R.again) as HTMLButtonElement;
  draw();
  replaceOpen(el('div.card.paper.roster-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, R.title), said, el('div.card-scroll', {},
    el('label.roster-in', {}, R.hands, people), el('label.roster-in', {}, R.shifts, shifts), el('div.split-whose', {}, el('label', {}, R.from, ' ', from), el('label', {}, R.days, ' ', days), el('label.toggle', {}, weekdays, R.weekdays)), table),
  el('div.actions', {}, print, table2, again, el('button.default', { type: 'button', onclick: () => work(0) }, R.go))));
}

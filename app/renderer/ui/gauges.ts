import type { Desk, DeskChange } from '../../shared/desk';
import { partSaid } from '../../shared/gaugeparts';
import { gaugeCsv, GAUGE_CHARS, gaugeSvg, markAt, morningAndEvening, partNow, partsOn, readMark, since, spread, weekOnWeek, type Gauge, type Part } from '../../shared/gauges';
import { dateFormat, fill, locale, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { safe } from './dayprint';
import { el } from './dom';
import { takeLines } from './eachline';
import { fixLink } from './fix';
import { closeButton, replaceOpen } from './panels';

const G = strings.ui.gauges;
const SPANS = [30, 90, 365, 0] as const;
let span: number = 30;
const dayName = (day: string) => dateFormat({ month: 'numeric', day: 'numeric', weekday: 'short', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
const nums = (m: { v: number; w?: number }) => (m.w === undefined ? String(m.v) : `${m.v} / ${m.w}`);
function sums(g: Gauge, today: string): string[] {
  const marks = since(g, today, span);
  const [a, b] = [spread(marks.map((m) => m.v)), g.two ? spread(marks.map((m) => m.w!)) : null];
  const week = weekOnWeek(g, today);
  const both = morningAndEvening(marks);
  return a ? [fill(G.sums, { n: String(new Set(marks.map((m) => m.day)).size), mean: nums({ v: a.mean, w: b?.mean }), least: nums({ v: a.least, w: b?.least }), most: nums({ v: a.most, w: b?.most }) }), ...(both ? [fill(G.twice, { am: nums(both[0]), pm: nums(both[1]) })] : []), ...(week ? [fill(week.now === week.before ? G.weekSame : week.now > week.before ? G.weekMore : G.weekLess, { now: String(week.now), by: String(Math.round(Math.abs(week.now - week.before) * 10) / 10) })] : [])] : [];
}
/** For somebody else to read, such as a doctor. */
const page = (g: Gauge, today: string) => `<!DOCTYPE html><html lang="${locale()}"><meta charset="utf-8"><title>${safe(g.name)}</title><style>@page { size: A4; margin: 15mm; } body { margin: 0; color: #2e2219; font: 10.5pt/1.5 "Microsoft YaHei", "Segoe UI", sans-serif; } h1 { margin: 0 0 3mm; font-size: 17pt; } svg { width: 100%; height: auto; margin: 4mm 0; } ul { margin: 0; padding: 0; columns: 3; column-gap: 8mm; list-style: none; } li { padding: .8mm 0; border-bottom: .2mm solid #ddd0bb; break-inside: avoid; }</style><h1>${safe(g.name)}${g.unit ? ` (${safe(g.unit)})` : ''}</h1>${sums(g, today).map((s) => `<div>${safe(s)}</div>`).join('')}${gaugeSvg(g, since(g, today, span))}<ul>${since(g, today, span).map((m) => `<li>${m.day} ${partSaid(m.part)} <b>${nums(m)}</b>${m.note ? ` ${safe(m.note)}` : ''}</li>`).join('')}</ul></html>`;

/** A number a day (plan-2.1.md K375): what it was today, and how it has gone. */
export async function showGauges(api: LamplightApi, today: string, synced: (desk: Desk) => void, pick?: string) {
  let all = (await api.desk()).gauges;
  let at = all.find((g) => g.id === pick) ?? all[0];
  const said = el('p.hint', { role: 'status' }, all.length ? '' : G.about);
  const change = async (c: DeskChange) => { const desk = await api.changeDesk(c); if (desk) { synced(desk); all = desk.gauges; at = all.find((g) => g.id === at?.id) ?? all.at(-1)!; draw(); } else said.textContent = G.full; return desk; };
  const tabs = el('div.kind-chips', { role: 'group', 'aria-label': G.title });
  const body = el('div');
  const adding = el('details', { open: !all.length }) as HTMLDetailsElement;
  const draw = () => {
    tabs.replaceChildren(...all.map((g) => el('button.kind-chip', { type: 'button', 'aria-pressed': String(g === at), onclick: () => { at = g; draw(); } }, g.name)));
    if (!at) return body.replaceChildren();
    const g = at;
    const num = (label: string) => el('input.gauge-num', { type: 'number', step: 'any', required: true, 'aria-label': label, placeholder: label }) as HTMLInputElement;
    const [v, w] = [num(g.two ? G.first : g.unit || G.value), g.two ? num(G.second) : null];
    const day = el('input', { type: 'date', max: today, value: today, required: true, 'aria-label': G.day }) as HTMLInputElement;
    const note = el('input', { type: 'text', maxlength: 60, placeholder: G.note, 'aria-label': G.note }) as HTMLInputElement;
    // The morning's or the evening's; one that says neither can be put right as such, on a day that has it (D44).
    const part = g.two ? el('select', { 'aria-label': G.part }) as HTMLSelectElement : null;
    const picked = () => (part?.value || undefined) as Part | undefined;
    const offer = () => {
      if (!part) return;
      const of = partsOn(g, day.value);
      part.replaceChildren(...of.map((p) => el('option', { value: p ?? '' }, p ? partSaid(p) : G.unsaid)));
      part.value = (day.value === today ? partNow(g, new Date()) : of.find((p) => markAt(g, day.value, p)) ?? (markAt(g, day.value) ? '' : 'am')) ?? '';
    };
    offer();
    const had = () => markAt(g, day.value, picked());
    const fillIn = () => { const m = had(); v.value = m ? String(m.v) : ''; if (w) w.value = m ? String(m.w) : ''; note.value = m?.note ?? ''; };
    day.addEventListener('change', () => { offer(); fillIn(); });
    part?.addEventListener('change', fillIn);
    const form = el('form.plan-form', {}, day, part, v, w, g.unit ? el('span', {}, g.unit) : null, note, el('button.default', { type: 'submit' }, G.keep));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const mark = readMark({ day: day.value, v: v.valueAsNumber, ...(w ? { w: w.valueAsNumber } : {}), part: picked(), note: note.value }, !!g.two);
      if (mark && await change({ do: 'markGauge', id: g.id, mark: { ...mark, note: note.value } })) { sfx('click'); said.textContent = G.kept; }
    });
    const marks = since(g, today, span);
    const chart = el('div.gauge-chart', { role: 'img', 'aria-label': sums(g, today).join(' ') });
    // Only numbers and days go into the drawing.
    chart.innerHTML = gaugeSvg(g, marks);
    let sure = false;
    body.replaceChildren(form, el('div.kind-chips', { role: 'group', 'aria-label': G.span }, ...SPANS.map((s, i) => el('button.kind-chip', { type: 'button', 'aria-pressed': String(s === span), onclick: () => { span = s; draw(); } }, G.spans[i]))), ...sums(g, today).map((s) => el('p.hint', {}, s)), chart,
      el('ul.week-list', {}, ...[...marks].reverse().slice(0, 60).map((m) => el('li', {}, el('span.hint', {}, `${dayName(m.day)} ${partSaid(m.part)} `), el('b', {}, nums(m)), m.note ? ` ${m.note}` : '', ' ', el('button.link', { type: 'button', 'aria-label': fill(G.dropOne, { day: `${dayName(m.day)} ${partSaid(m.part)}`.trim() }), onclick: () => void change({ do: 'unmarkGauge', id: g.id, day: m.day, ...(m.part ? { part: m.part } : {}) }) }, '\u00D7')))),
      el('ul.week-list', {}, el('li', {}, fixLink(g.name, () => [{ key: 'name', label: G.name, value: g.name, max: GAUGE_CHARS }, { key: 'unit', label: G.unit, value: g.unit, max: 12, must: false }], (patch) => change({ do: 'putRight', of: 'gauges', id: g.id, patch })))),
      el('div.actions', {}, el('button.link', { type: 'button', onclick: () => { if (!sure) { sure = true; return void (said.textContent = fill(G.sure, { name: g.name })); } at = undefined as unknown as Gauge; void change({ do: 'dropGauge', id: g.id }); } }, G.drop),
        el('button', { type: 'button', disabled: !marks.length, onclick: async () => { if (await api.saveText('\uFEFF' + gaugeCsv(g, [G.day, ...(g.list.some((m) => m.part) ? [G.part] : []), g.two ? G.first : g.name, ...(g.two ? [G.second] : []), G.note], g.list.some((m) => m.part) ? G.parts : undefined), g.name, 'csv')) said.textContent = strings.ui.picture.saved; } }, strings.ui.survey.csv),
        el('button', { type: 'button', disabled: !marks.length, onclick: async () => { if (await api.printPage(page(g, today), g.name)) said.textContent = strings.ui.picture.saved; } }, strings.ui.labels.save)));
    fillIn();
    if (!adding.open) v.focus();
  };
  const name = el('input', { type: 'text', maxlength: GAUGE_CHARS, required: true, placeholder: G.name, 'aria-label': G.name }) as HTMLInputElement;
  const unit = el('input.gauge-num', { type: 'text', maxlength: 12, placeholder: G.unit, 'aria-label': G.unit }) as HTMLInputElement;
  const two = el('input', { type: 'checkbox' }) as HTMLInputElement;
  const start = el('form.plan-form', {}, name, unit, el('label.toggle', {}, two, G.two), el('button', { type: 'submit' }, G.begin)) as HTMLFormElement;
  start.addEventListener('submit', async (e) => { e.preventDefault(); at = undefined as unknown as Gauge; adding.open = false; if (await change({ do: 'addGauge', name: name.value, unit: unit.value, two: two.checked })) { said.textContent = ''; name.value = unit.value = ''; } });
  adding.append(el('summary', {}, G.more), el('div.kind-chips', {}, ...G.usual.map((u) => el('button.kind-chip', { type: 'button', onclick: () => { name.value = u.name; unit.value = u.unit; two.checked = u.two; start.requestSubmit(); } }, u.name))), start);
  draw();
  replaceOpen(el('div.card.paper.plan-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, G.title), said, tabs, el('div.card-scroll', {}, takeLines(api, body, 'gauge', today, change, () => at?.id), body, adding)));
}

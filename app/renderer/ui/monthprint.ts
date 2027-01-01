import { termOn } from '../../shared/calendar';
import { onDay, type OnDay } from '../../shared/onday';
import type { Desk } from '../../shared/desk';
import { festivalOn } from '../../shared/holidays';
import { dateFormat, fill, locale, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { safe } from './dayprint';
import { el } from './dom';
import { datedWords, lunarOn, lunarShort } from './month';
import { closeButton, replaceOpen } from './panels';

const M = strings.ui.monthPrint;
const WHAT = ['notes', 'counts', 'births', 'days', 'bills', 'hours'] as const;
type What = (typeof WHAT)[number];
/** Under which tick each goes. */
const PART: Record<Exclude<OnDay['kind'], 'plan'>, What> = { birth: 'births', count: 'counts', aim: 'counts', letter: 'counts', project: 'bills', bill: 'bills', chore: 'bills', booking: 'bills', applied: 'bills', visit: 'bills' };
/** As it was last set, while the app is open. */
const on = new Set<What>(['notes', 'counts', 'births', 'days']);
let monday = true;
const two = (n: number) => String(n).padStart(2, '0');

/** A month on a sheet of A4 lying down (plan-2.1.md K177), with what is on the desk for each day already in its square. */
function sheet(desk: Desk, month: string, today: string, titles: ReadonlyMap<string, string>): string {
  const [y, m] = month.split('-').map(Number);
  const many = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lead = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() - (monday ? 1 : 0) + 7) % 7;
  const name = (how: Intl.DateTimeFormatOptions, d: Date) => dateFormat({ ...how, timeZone: 'UTC' }).format(d);
  const heads = Array.from({ length: 7 }, (_, i) => name({ weekday: 'short' }, new Date(Date.UTC(2024, 0, (monday ? 1 : 7) + i))));
  const inside = (day: string, d: number): string[] => {
    const date = new Date(y, m - 1, d, 12);
    const [holiday, term] = [festivalOn(date), termOn(date)];
    const dated = onDay(desk, day, today, titles);
    return [
      ...(on.has('days') ? [holiday && `<em>${safe(strings.ui.chronicle.holidays[holiday])}</em>`, term && `<em>${safe(strings.ui.today.terms[term])}</em>`] : []),
      ...dated.filter((x) => x.kind !== 'plan' && on.has(PART[x.kind])).map((x) => `<b>${safe(datedWords(x))}</b>`),
      ...(on.has('notes') ? desk.notes.filter((n) => !n.done && n.due === day).map((n) => `<i></i>${n.at ? `${n.at} ` : ''}${safe(n.text)}`) : []),
      ...(on.has('hours') ? dated.filter((x) => x.kind === 'plan').map((x) => `${x.time!.slice(0, 5)} ${safe(x.text)}`) : []),
    ].filter((x): x is string => !!x);
  };
  const weeks = Math.ceil((lead + many) / 7);
  const cells = Array.from({ length: weeks * 7 }, (_, i) => {
    const d = i - lead + 1;
    if (d < 1 || d > many) return '<td class="out"></td>';
    const off = (i + (monday ? 1 : 0)) % 7;
    const lines = inside(`${month}-${two(d)}`, d);
    return `<td${off === 0 || off === 6 ? ' class="off"' : ''}><strong>${d}</strong>${lunarOn() ? `<small>${lunarShort(`${month}-${two(d)}`).text}</small>` : ''}${lines.slice(0, 5).map((l) => `<p>${l}</p>`).join('')}${lines.length > 5 ? `<p>${safe(fill(M.more, { n: String(lines.length - 5) }))}</p>` : ''}</td>`;
  });
  return `<!doctype html><html lang="${locale()}"><meta charset="utf-8"><title>${safe(M.title)}</title><style>
@page { size: A4 landscape; margin: 11mm; }
* { box-sizing: border-box; }
body { margin: 0; color: #2e2219; font: 8.5pt/1.35 'Microsoft YaHei', 'Segoe UI', sans-serif; }
h1 { margin: 0 0 5mm; font-size: 20pt; font-weight: 600; }
table { width: 100%; border-collapse: collapse; table-layout: fixed; }
th { padding: 0 0 2mm; font-size: 10pt; font-weight: 400; color: #6b5a48; text-align: left; }
td { height: ${Math.floor(160 / weeks)}mm; padding: 1.5mm 2mm; vertical-align: top; overflow: hidden; border: .3mm solid #bfae97; }
td strong { font-size: 13pt; font-weight: 500; } td small { margin-left: 1.5mm; font-size: 7.5pt; color: #6b5a48; } .off strong { color: #b5472f; } .out { background: #f6f2ea; }
p { margin: .6mm 0 0; overflow-wrap: anywhere; } em { font-style: normal; color: #2f7a5a; } b { font-weight: 600; color: #8d4a26; }
i { display: inline-block; width: 2.2mm; height: 2.2mm; margin-right: 1mm; border: .25mm solid #2e2219; }
</style><h1>${safe(name({ year: 'numeric', month: 'long' }, new Date(Date.UTC(y, m - 1, 1))))}</h1><table><tr>${heads.map((h) => `<th>${safe(h)}</th>`).join('')}</tr>${Array.from({ length: weeks }, (_, w) => `<tr>${cells.slice(w * 7, w * 7 + 7).join('')}</tr>`).join('')}</table></html>`;
}

/** `of`: the month it is opened on, from the page of the calendar that was open (plan-2.1.md K425). */
export async function showMonthPrint(api: LamplightApi, today: string, of = today.slice(0, 7)) {
  const [desk, { projects }] = await Promise.all([api.desk(), api.getMemory()]);
  const titles = new Map(projects.map((p) => [p.id, p.title]));
  const month = el('input', { type: 'month', value: of, min: '1970-01', max: '2099-12', 'aria-label': M.month, onchange: () => draw() }) as HTMLInputElement;
  const at = () => (/^\d{4}-\d{2}$/.test(month.value) ? month.value : today.slice(0, 7));
  const said = el('span.hint', { role: 'status' });
  const look = el('iframe.month-look', { title: M.look, sandbox: '' }) as HTMLIFrameElement;
  const draw = () => { look.srcdoc = sheet(desk, at(), today, titles); };
  const ticks = WHAT.map((w) => { const box = el('input', { type: 'checkbox', onchange: () => { if (box.checked) on.add(w); else on.delete(w); draw(); } }) as HTMLInputElement; box.checked = on.has(w); return el('label.toggle', {}, box, M.what[w]); });
  const first = el('input', { type: 'checkbox', onchange: () => { monday = first.checked; draw(); } }) as HTMLInputElement;
  first.checked = monday;
  draw();
  replaceOpen(el('div.card.paper.month-print', { role: 'dialog' }, closeButton(), el('div.card-title', {}, M.title), el('div.split-whose', {}, month, ...ticks, el('label.toggle', {}, first, M.monday)), el('div.month-frame', {}, look),
    el('div.actions', {}, said, el('button.default', { type: 'button', onclick: async () => { if (await api.printPage(sheet(desk, at(), today, titles), fill(M.file, { month: at() }))) said.textContent = strings.ui.picture.saved; } }, strings.ui.practice.save))));
  month.focus();
}

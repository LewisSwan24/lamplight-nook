import { threeOn, notesInOrder, type Desk } from '../../shared/desk';
import { byAisle } from '../../shared/buying';
import { counted } from '../../shared/counts';
import { dayBooks } from '../../shared/daybooks';
import { dayLog } from '../../shared/daylog';
import { mealsOn } from '../../shared/meals';
import { onDay } from '../../shared/onday';
import { habitsOn } from '../../shared/habits';
import { dateFormat, fill, locale, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { leftWords } from './counts';
import { withPart } from '../../shared/gaugeparts';
import { markAt, partsOn, type Part } from '../../shared/gauges';

const P = strings.ui.dayPrint;
export const safe = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const day = (d: string, how: Intl.DateTimeFormatOptions) => dateFormat({ ...how, timeZone: 'UTC' }).format(new Date(`${d}T00:00:00Z`));
const boxed = (rows: string[]) => `<ul class="box">${rows.map((r) => `<li><i></i><span>${r}</span></li>`).join('')}</ul>`;
const section = (title: string, body: string) => `<section><h2>${safe(title)}</h2>${body}</section>`;

/** A day on a sheet of A4 (plan-2.1.md K90): the three things, the notes due and the next ones, the habits, the days counted down to, and lines to write on. Since
 * K410 also what the day holds, the chores due, the numbers and glasses of the day with room to fill in, and what is to buy. */
function sheet(desk: Desk, today: string, titles: ReadonlyMap<string, string>): string {
  const three = threeOn(desk.three, today).items;
  const open = notesInOrder(desk.notes).filter((n) => !n.done);
  const due = open.filter((n) => n.due && n.due <= today);
  const later = open.filter((n) => !due.includes(n)).slice(0, 10);
  const habits = habitsOn(desk.habits, today);
  const log = dayLog(desk, today);
  const chores = log.chores.filter((c) => !c.done.includes(today));
  const dated = onDay(desk, today, today, titles).filter((x) => x.kind !== 'plan' && x.kind !== 'chore' && x.kind !== 'count');
  const buy = byAisle(desk.buying).flatMap((a) => a.list.filter((t) => !t.got)).slice(0, 24);
  const blank = (g: (typeof desk.gauges)[number], p?: Part) => { const m = markAt(g, today, p); return m ? `${m.v}${m.w === undefined ? '' : `/${m.w}`}` : g.two ? '<u></u>/<u></u>' : '<u></u>'; };
  const plan = desk.plan[today] ?? [];
  const meals = mealsOn(desk.meals, today, strings.ui.meals.meals);
  const counts = counted(desk.counts, today).filter((c) => c.left >= 0).slice(0, 5);
  const books = dayBooks(desk, today);
  const hours = Array.from({ length: 8 }, (_, i) => 8 + i * 2);
  return `<!doctype html><html lang="${locale()}"><meta charset="utf-8"><title>${safe(P.title)}</title><style>
@page { size: A4; margin: 16mm; }
* { box-sizing: border-box; }
body { margin: 0; color: #2e2219; font: 11.5pt/1.5 'Microsoft YaHei', 'Segoe UI', sans-serif; }
header { display: flex; justify-content: space-between; align-items: baseline; padding-bottom: 8px; border-bottom: 2px solid #2e2219; }
h1 { margin: 0; font-size: 20pt; } h2 { margin: 0 0 6px; font-size: 12pt; color: #8d4a26; }
main { display: grid; grid-template-columns: 1.25fr 1fr; gap: 0 28px; }
section { margin-top: 18px; break-inside: avoid; }
ul { margin: 0; padding: 0; list-style: none; } li { margin: 5px 0; overflow-wrap: anywhere; }
.box li { display: flex; gap: 9px; } .box i { flex: none; width: 12px; height: 12px; margin-top: 4px; border: 1.3px solid #2e2219; }
.three li { min-height: 25px; font-size: 13pt; border-bottom: 1px solid #c9b79f; }
.hours div { min-height: 33px; font-size: 9.5pt; color: #6b5a48; border-top: 1px solid #d8cab4; }
.lines div { height: 25px; border-bottom: 1px solid #d8cab4; }
.fill u { display: inline-block; width: 44px; border-bottom: 1.3px solid #2e2219; text-decoration: none; } .cups i { display: inline-block; width: 14px; height: 17px; margin-right: 7px; border: 1.3px solid #2e2219; border-top: 0; border-radius: 0 0 4px 4px; } .cups .had { background: #a9c7d6; }
.buy ul { columns: 2; } .pill .had { background: #2e2219; }
</style><header><h1>${safe(day(today, { month: 'long', day: 'numeric' }))}</h1><span>${safe(day(today, { year: 'numeric', weekday: 'long' }))}</span></header><main><div>
${section(strings.ui.three.title, `<div class="three">${boxed(three.map((t) => safe(t.text)))}</div>`)}
${due.length ? section(P.due, boxed(due.map((n) => `${n.at ? `${n.at} ` : ''}${safe(n.text)}`))) : ''}
${later.length ? section(P.later, boxed(later.map((n) => `${safe(n.text)}${n.due ? ` <small>${safe(day(n.due, { month: 'numeric', day: 'numeric' }))}</small>` : ''}`))) : ''}
${books.pills.length ? section(strings.ui.pills.title, `<ul class="box pill">${books.pills.map((p) => `<li><i${p.done ? ' class="had"' : ''}></i><span>${p.at} ${safe(p.name)}</span></li>`).join('')}</ul>`) : ''}
${books.homework.length ? section(strings.ui.homework.title, boxed(books.homework.map(safe))) : ''}
${books.bag.length ? section(P.bag, boxed(books.bag.map(safe))) : ''}
${chores.length ? section(strings.ui.chores.title, boxed(chores.map((c) => safe(c.name)))) : ''}
${buy.length ? `<div class="buy">${section(strings.ui.buying.title, boxed(buy.map((t) => safe(t.text))))}</div>` : ''}
${section(P.words, `<div class="lines">${'<div></div>'.repeat(6)}</div>`)}
</div><div>
${section(P.hours, `<div class="hours">${hours.map((h, i) => `<div>${h}:00&nbsp; ${plan.filter((b) => { const at = Number(b.at.slice(0, 2)); return (i === 0 || at >= h) && (i === hours.length - 1 || at < h + 2); }).map((b) => `${b.at} ${safe(b.text)}`).join('<br>')}</div>`).join('')}</div>`)}
${habits.length ? section(strings.ui.habits.title, boxed(habits.map((h) => safe(h.name)))) : ''}
${dated.length ? section(strings.ui.lan.page.todayDated, `<ul>${dated.map((x) => `<li>${safe(fill((strings.ui.month.on as Record<string, string>)[x.kind], { name: x.text }))}</li>`).join('')}</ul>`) : ''}
${meals.length ? section(strings.ui.lan.page.todayMeals, `<ul>${meals.map((m) => `<li>${safe(m)}</li>`).join('')}</ul>`) : ''}
${log.gauges.length ? section(strings.ui.lan.page.todayNumbers, `<ul class="fill">${log.gauges.flatMap((g) => partsOn(g, today).map((p) => `<li>${safe(withPart(g.name, p))} ${blank(g, p)} ${safe(g.unit)}</li>`)).join('')}</ul>`) : ''}
${log.water ? section(strings.ui.water.title, `<div class="cups">${Array.from({ length: desk.water.goal }, (_, i) => `<i${i < (desk.water.days[today] ?? 0) ? ' class="had"' : ''}></i>`).join('')}</div>`) : ''}
${counts.length ? section(strings.ui.counts.title, `<ul>${counts.map((c) => `<li>${safe(fill(strings.ui.counts.line, { name: c.name, left: leftWords(c) }))}</li>`).join('')}</ul>`) : ''}
</div></main></html>`;
}

export const printDay = async (api: LamplightApi, today: string) => {
  const [desk, projects] = await Promise.all([api.desk(), api.projectBoard()]);
  return api.printPage(sheet(desk, today, new Map(projects.map((p) => [p.id, p.title]))), fill(P.file, { day: today }));
};

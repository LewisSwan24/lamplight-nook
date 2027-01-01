import type { Desk, DeskChange } from '../../shared/desk';
import { daysTo } from '../../shared/dues';
import { partSaid } from '../../shared/gaugeparts';
import { morningAndEvening, since, type Gauge } from '../../shared/gauges';
import { dateFormat, fill, locale, strings } from '../../shared/i18n';
import { tellVisit } from '../../shared/tell';
import type { LamplightApi } from '../../shared/types';
import { latestFirst, patients, readVisit, takenNow, toGo, VISIT_SAID, VISIT_WHERE, VISIT_WHY, type Visit } from '../../shared/visits';
import { safe } from './dayprint';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const V = strings.ui.visits;
const dayName = (day: string) => dateFormat({ year: 'numeric', month: 'short', day: 'numeric', weekday: 'short', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
const when = (n: NonNullable<Visit['next']>) => [dayName(n.day), n.at].filter(Boolean).join(' ');
/** For the list of what waits: a visit today or tomorrow, with what to take along. */
export function visitWords(all: readonly Visit[], today: string): string | null {
  const v = toGo(all, today).find((x) => { const n = daysTo(x.next!.day, today); return n === 0 || n === 1; });
  return v ? [fill(V.wait, { when: when(v.next!), where: [v.who, v.where].filter(Boolean).join(' ') }), v.next!.bring ? fill(V.waitBring, { bring: v.next!.bring }) : ''].join('') : null;
}
/** To take along: what was said before, what is taken now, and the numbers of the last month that were ticked. */
function page(all: readonly Visit[], who: string, desk: Desk, gauges: readonly Gauge[], today: string): string {
  const part = (title: string, body: string) => (body ? `<h2>${safe(title)}</h2>${body}` : '');
  const pills = takenNow(desk.pills, who, today);
  const nums = gauges.flatMap((g) => { const l = since(g, today, 30); const both = morningAndEvening(l); return l.length ? [`<h3>${safe(g.name)}${g.unit ? ` (${safe(g.unit)})` : ''}</h3>${both ? `<p>${safe(fill(strings.ui.gauges.twice, { am: `${both[0].v}/${both[0].w}`, pm: `${both[1].v}/${both[1].w}` }))}</p>` : ''}<p class="n">${l.map((m) => `<span>${Number(m.day.slice(5, 7))}/${Number(m.day.slice(8))} ${partSaid(m.part)} <b>${m.w === undefined ? m.v : `${m.v}/${m.w}`}</b></span>`).join('')}</p>`] : []; });
  return `<!DOCTYPE html><html lang="${locale()}"><meta charset="utf-8"><title>${safe(V.title)}</title><style>@page { size: A4; margin: 15mm; } body { margin: 0; color: #1d1813; font: 10.5pt/1.55 "Microsoft YaHei", "Segoe UI", sans-serif; } h1 { margin: 0 0 1mm; font-size: 17pt; } h2 { margin: 6mm 0 1mm; font-size: 12.5pt; border-bottom: .3mm solid #8a7a66; } h3 { margin: 2mm 0 0; font-size: 10.5pt; } p, ul { margin: 1mm 0; } li { break-inside: avoid; } .n span { display: inline-block; min-width: 40mm; } .ask div { height: 9mm; border-bottom: .2mm solid #cbbfa9; }</style>
<h1>${safe(who ? fill(V.pageOf, { who }) : V.page)}</h1><p>${safe(dayName(today))}</p>
${part(V.takes, pills.length ? `<ul>${pills.map((p) => `<li><b>${safe(p.name)}</b> ${safe(p.dose ?? '')} ${p.at.join('  ')}</li>`).join('')}</ul>` : '')}
${part(V.numbers, nums.join(''))}
${part(V.before, `<ul>${latestFirst(all.filter((v) => (v.who ?? '') === who)).slice(0, 12).map((v) => `<li><b>${safe(dayName(v.day))}</b> ${safe(v.where)}${v.why ? ` \u00B7 ${safe(v.why)}` : ''}${v.said ? `<br>${safe(v.said).replaceAll('\n', '<br>')}` : ''}</li>`).join('')}</ul>`)}
<h2>${safe(V.ask)}</h2><div class="ask"><div></div><div></div><div></div><div></div></div></html>`;
}

/** Visits to a doctor, what was said, and when to go again (D11). */
export async function showVisits(api: LamplightApi, today: string, synced: (desk: Desk) => void) {
  let desk = await api.desk();
  let who = '';
  let editing: Visit | null = null;
  if (desk.visits.length) who = latestFirst(desk.visits)[0].who ?? '';
  const taking = new Set<string>();
  const said = el('p.hint', { role: 'status' }, V.about);
  const [chips, body] = [el('div.kind-chips', { role: 'group', 'aria-label': V.whose }), el('div')];
  const change = async (c: DeskChange) => { const now = await api.changeDesk(c); if (now) { synced(now); desk = now; draw(); } return now; };
  const row = (v: Visit) => el('li', {}, el('div', {}, el('b', {}, dayName(v.day)), ` ${[v.where, v.why].filter(Boolean).join(' \u00B7 ')}`, v.said ? el('div.visit-said', {}, v.said) : null, v.next ? el('div.hint', {}, [fill(V.nextOn, { when: when(v.next) }), v.next.bring && fill(V.bringIt, { bring: v.next.bring })].filter(Boolean).join(' \u00B7 ')) : null),
    el('button.link', { type: 'button', 'aria-label': fill(V.tellOne, { name: `${dayName(v.day)} ${v.where}` }), onclick: async () => { await api.copyText(tellVisit(v)); said.textContent = V.told; } }, V.tell),
    el('button.link', { type: 'button', 'aria-label': fill(strings.ui.things.editOne, { name: `${dayName(v.day)} ${v.where}` }), onclick: () => edit(v) }, strings.ui.things.edit),
    el('button.link', { type: 'button', 'aria-label': fill(strings.ui.things.dropOne, { name: `${dayName(v.day)} ${v.where}` }), onclick: () => void change({ do: 'dropVisit', id: v.id }) }, strings.ui.things.drop));
  const draw = () => {
    const all = desk.visits;
    const people = patients(all);
    if (!people.includes(who)) who = people[0] ?? '';
    chips.hidden = people.length < 2;
    chips.replaceChildren(...people.map((p) => el('button.kind-chip', { type: 'button', 'aria-pressed': String(p === who), onclick: () => { who = p; draw(); } }, p || V.me)));
    const mine = all.filter((v) => (v.who ?? '') === who);
    const next = toGo(all, today);
    const gauges = desk.gauges.filter((g) => since(g, today, 30).length);
    body.replaceChildren(...(next.length ? [el('ul.booking-list', {}, ...next.map((v) => el('li', {}, el('div', {}, el('b', {}, when(v.next!)), ` ${[v.who, v.where].filter(Boolean).join(' ')}`, v.next!.bring ? el('div.hint', {}, fill(V.bringIt, { bring: v.next!.bring })) : null))))] : []),
      ...(mine.length ? [el('h4', {}, V.before), el('ul.booking-list', {}, ...latestFirst(mine).map(row)),
        el('div.visit-page', {}, ...gauges.map((g) => el('label.toggle', {}, el('input', { type: 'checkbox', checked: taking.has(g.id), onchange: (e: Event) => { if ((e.target as HTMLInputElement).checked) taking.add(g.id); else taking.delete(g.id); } }), fill(V.withNumber, { name: g.name }))),
          el('button', { type: 'button', onclick: async () => { if (await api.printPage(page(desk.visits, who, desk, desk.gauges.filter((g) => taking.has(g.id)), today), who ? fill(V.pageOf, { who }) : V.page)) said.textContent = strings.ui.picture.saved; } }, V.make))] : [el('p.hint', {}, V.none)]));
  };
  const box = (type: string, label: string, more: Record<string, unknown> = {}) => el('input', { type, 'aria-label': label, placeholder: label, title: label, ...more }) as HTMLInputElement;
  const [whose, where, why, bring] = [box('text', V.who, { maxlength: 20 }), box('text', V.where, { maxlength: VISIT_WHERE, required: true }), box('text', V.why, { maxlength: VISIT_WHY }), box('text', V.bring, { maxlength: 80 })];
  const [day, again, at] = [box('date', V.day, { required: true }), box('date', V.next), box('time', V.nextAt)];
  const words = el('textarea', { rows: 3, maxlength: VISIT_SAID, 'aria-label': V.said, placeholder: V.said }) as HTMLTextAreaElement;
  const add = el('button.default', { type: 'submit' }, strings.ui.things.add);
  const put = (v: Partial<Visit>) => { whose.value = v.who ?? ''; where.value = v.where ?? ''; why.value = v.why ?? ''; words.value = v.said ?? ''; day.value = v.day ?? today; again.value = v.next?.day ?? ''; at.value = v.next?.at ?? ''; bring.value = v.next?.bring ?? ''; };
  const edit = (v: Visit) => { editing = v; put(v); add.textContent = strings.ui.things.keep; where.focus(); };
  const form = el('form.plan-form.booking-form.visit-form', {}, el('label.booking-when', {}, V.day, day), where, why, whose, words, el('label.booking-when', {}, V.next, again, at), bring, add);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const visit = readVisit({ who: whose.value, where: where.value, why: why.value, said: words.value, day: day.value, next: again.value ? { day: again.value, at: at.value, bring: bring.value } : undefined });
    if (visit) who = visit.who ?? '';
    if (!visit || !await change({ do: 'keepVisit', visit, ...(editing ? { id: editing.id } : {}) })) return void (said.textContent = V.full);
    said.textContent = V.kept;
    editing = null;
    put({ who: visit.who });
    add.textContent = strings.ui.things.add;
    where.focus();
  });
  put({ who });
  draw();
  replaceOpen(el('div.card.paper.plan-card.visit-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, V.title), said, el('div.card-scroll', {}, chips, body, form, el('p.hint', {}, V.notDoctor))));
  where.focus();
}

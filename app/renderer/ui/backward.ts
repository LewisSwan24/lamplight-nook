import { backFrom, daysShort, squeezed, stepsIn, type Placed, type Step } from '../../shared/backward';
import type { Desk } from '../../shared/desk';
import { fill, locale, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const B = strings.ui.backward;
const dayName = (day: string) => new Intl.DateTimeFormat(locale(), { month: 'numeric', day: 'numeric', weekday: 'short', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
const span = (p: Placed) => (p.from === p.to ? dayName(p.from) : `${dayName(p.from)} \u2013 ${dayName(p.to)}`);
/** As it was, while the app is open. */
const job = { what: '', due: '', steps: '', spare: 1, weekends: false };

/** When to begin so as to be done in time (plan-2.1.md K366): the steps are laid back from the due day. */
export function showBackward(api: LamplightApi, today: string, synced: (desk: Desk) => void, packs: () => void) {
  const said = el('p.hint', { role: 'status' }, B.about);
  const what = el('input', { type: 'text', maxlength: 60, value: job.what, placeholder: B.what, 'aria-label': B.what, oninput: () => { job.what = what.value.trim(); } }) as HTMLInputElement;
  const due = el('input', { type: 'date', min: today, value: job.due, 'aria-label': B.due, onchange: () => { job.due = due.value; draw(); } }) as HTMLInputElement;
  const steps = el('textarea', { rows: 6, maxlength: 2000, placeholder: B.hint, 'aria-label': B.steps, oninput: () => { job.steps = steps.value; draw(); } }, job.steps) as HTMLTextAreaElement;
  const spare = el('input', { type: 'number', min: 0, max: 30, value: job.spare, 'aria-label': B.spare, oninput: () => { job.spare = Math.min(30, Math.max(0, Math.floor(Number(spare.value)) || 0)); draw(); } }) as HTMLInputElement;
  const weekends = el('input', { type: 'checkbox', checked: job.weekends, onchange: () => { job.weekends = weekends.checked; draw(); } }) as HTMLInputElement;
  const out = el('ol.week-list');
  const squeeze = el('button', { type: 'button', hidden: true }, B.squeeze) as HTMLButtonElement;
  let placed: Placed[] = [];
  const written = (list: readonly Step[]) => list.map((s) => `${s.text} ${fill(B.days, { n: String(s.days) })}`).join('\n');
  const draw = () => {
    const list = stepsIn(job.steps);
    placed = job.due && list.length ? backFrom(job.due, list, job) : [];
    out.replaceChildren(...placed.map((p) => el(p.from < today ? 'li.late' : 'li', {}, el('b', {}, span(p)), ` ${p.text}`, p.days > 1 ? el('span.hint', {}, ` ${fill(B.days, { n: String(p.days) })}`) : null)));
    for (const b of [note, copy]) b.disabled = !placed.length;
    squeeze.hidden = true;
    if (!placed.length) return void (said.textContent = B.about);
    const less = daysShort(placed[0].from, today, job.weekends);
    if (!less) return void (said.textContent = placed[0].from === today ? B.today : fill(B.begin, { day: dayName(placed[0].from) }));
    const fit = squeezed(list, less);
    said.textContent = fill(fit ? B.short : B.cannot, { n: String(less) });
    squeeze.hidden = !fit;
    squeeze.onclick = () => { steps.value = job.steps = written(fit!); draw(); };
  };
  const note = el('button', { type: 'button', disabled: true, onclick: async () => {
    let desk: Desk | null = null;
    let n = 0;
    for (const p of placed) { const got = await api.changeDesk({ do: 'addNote', text: job.what ? `${job.what}${B.colon}${p.text}` : p.text, due: p.to }); if (!got) break; desk = got; n++; }
    // The day itself goes among those counted down to, as it does for a pack.
    if (desk && job.what && !desk.counts.some((c) => c.name === job.what)) desk = (await api.changeDesk({ do: 'addCount', name: job.what, day: job.due })) ?? desk;
    if (desk) { synced(desk); sfx('success'); }
    said.textContent = fill(n < placed.length ? B.noRoom : B.noted, { n: String(n) });
  } }, B.note) as HTMLButtonElement;
  const copy = el('button', { type: 'button', disabled: true, onclick: async () => {
    await api.copyText([...(job.what ? [`${job.what} ${dayName(job.due)}`] : []), ...placed.map((p) => `${span(p)}  ${p.text}`)].join('\n'));
    said.textContent = strings.ui.askWork.copied;
  } }, strings.ui.clips.copy) as HTMLButtonElement;
  draw();
  replaceOpen(el('div.card.paper.plan-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, B.title), el('div.card-scroll', {}, what, el('div.split-whose', {}, el('label', {}, B.due, ' ', due), el('label', {}, B.spare, ' ', spare), el('label.toggle', {}, weekends, B.weekends)), steps, said, squeeze, out), el('div.actions', {}, el('button.link', { type: 'button', onclick: packs }, B.packs), copy, note)));
  (job.what ? due : what).focus();
}

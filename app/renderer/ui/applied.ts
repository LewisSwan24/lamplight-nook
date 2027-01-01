import { APPLIED_NOTE, appliedRows, coming, inTurn, isOver, POST_CHARS, quiet, readApplied, sofar, STAGES, WHERE_CHARS, type Applied, type Stage } from '../../shared/applied';
import type { Desk, DeskChange } from '../../shared/desk';
import { daysTo } from '../../shared/dues';
import { dateFormat, fill, strings } from '../../shared/i18n';
import { markCsv } from '../../shared/marks';
import { tellAsking } from '../../shared/tell';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const A = strings.ui.applied;
const dayName = (day: string) => dateFormat({ weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
const named = (a: Pick<Applied, 'where' | 'post'>) => [a.where, a.post].filter(Boolean).join(' \u00B7 ');
const when = (a: Applied) => [dayName(a.next!.day), a.next!.at].filter(Boolean).join(' ');
/** For the list of what waits: an interview today or tomorrow. */
export function appliedWords(all: readonly Applied[], today: string): string | null {
  const next = coming(all, today)[0];
  return next && daysTo(next.next!.day, today) <= 1 ? fill(A.wait, { name: named(next), when: when(next) }) : null;
}

/** Where one has applied, how far each has come, and what is next (D10). */
export async function showApplied(api: LamplightApi, today: string, synced: (desk: Desk) => void, order: (want: string) => void) {
  let all = (await api.desk()).applied;
  let editing: Applied | null = null;
  const said = el('p.hint', { role: 'status' }, A.about);
  const list = el('div');
  const change = async (c: DeskChange) => { const desk = await api.changeDesk(c); if (desk) { synced(desk); all = desk.applied; draw(); } return desk; };
  const keep = (a: Applied, more: Partial<Applied>) => { const { id, ...rest } = a; return change({ do: 'keepApplied', id, applied: { ...rest, ...more } }); };
  const row = (a: Applied) => {
    const stage = el('select', { 'aria-label': fill(A.stageOf, { name: named(a) }), onchange: async () => {
      if (await keep(a, { stage: stage.value as Stage }) && stage.value === 'offer') { sfx('success'); said.textContent = A.cheer; }
      // On to a talk or a test: the next thing asked is when.
      const now = all.find((x) => x.id === a.id);
      if (now && !now.next && (stage.value === 'talk' || stage.value === 'test')) { edit(now); day.focus(); said.textContent = A.whenIs; }
    } }, ...STAGES.map((s) => el('option', { value: s, selected: s === a.stage }, A.stages[s]))) as HTMLSelectElement;
    const n = quiet(a, today);
    return el(isOver(a) ? 'li.done' : 'li', {}, el('div', {}, el('b', {}, a.where), a.post ? ` ${a.post}` : '',
      el('div.hint', {}, [fill(A.sentOn, { day: dayName(a.day) }), a.next && a.next.day >= today ? fill(A.nextOn, { when: when(a) }) : '', n ? fill(A.quiet, { n: String(n) }) : '', a.note].filter(Boolean).join(' \u00B7 ')),
      n ? el('button.link', { type: 'button', 'aria-label': fill(A.askOne, { name: named(a) }), onclick: async () => { const words = tellAsking(a); await api.copyText(words); said.textContent = fill(strings.ui.tell.copied, { words }); } }, A.ask) : null,
      a.next && a.next.day >= today ? el('button.link', { type: 'button', title: A.practiseHint, 'aria-label': fill(A.practiseOne, { name: named(a) }), onclick: () => order(fill(a.stage === 'test' ? A.wantTest : A.wantTalk, { name: named(a) })) }, A.practise) : null), stage,
    el('button.link', { type: 'button', 'aria-label': fill(strings.ui.things.editOne, { name: a.where }), onclick: () => edit(a) }, strings.ui.things.edit),
    el('button.link', { type: 'button', 'aria-label': fill(strings.ui.things.dropOne, { name: a.where }), onclick: () => void change({ do: 'dropApplied', id: a.id }) }, strings.ui.things.drop));
  };
  const draw = () => {
    const [open, over] = [all.filter((a) => !isOver(a)), all.filter(isOver)];
    const s = sofar(all);
    list.replaceChildren(...(all.length ? [el('p', {}, fill(A.sofar, { sent: String(s.sent), met: String(s.met), offers: String(s.offers), open: String(s.open) })), el('ul.booking-list.applied-list', {}, ...inTurn(open, today).map(row)),
      ...(over.length ? [el('details.booking-over', {}, el('summary', {}, fill(A.over, { n: String(over.length) })), el('ul.booking-list.applied-list', {}, ...inTurn(over, today).map(row)))] : []),
      el('div.actions', {}, el('button', { type: 'button', title: A.tableHint, onclick: async () => { if (await api.saveText(`\uFEFF${markCsv(appliedRows(all, { head: A.head, stage: (s) => A.stages[s] }))}`, A.title, 'csv')) said.textContent = strings.ui.picture.saved; } }, A.table))] : [el('p.hint', {}, A.none)]));
  };
  const box = (type: string, label: string, more: Record<string, unknown> = {}) => el('input', { type, 'aria-label': label, placeholder: label, title: label, ...more }) as HTMLInputElement;
  const [where, post, note] = [box('text', A.where, { maxlength: WHERE_CHARS, required: true }), box('text', A.post, { maxlength: POST_CHARS }), box('text', A.note, { maxlength: APPLIED_NOTE })];
  const [sent, day, at] = [box('date', A.sentDay, { required: true, max: today }), box('date', A.nextDay), box('time', A.nextAt)];
  const add = el('button.default', { type: 'submit' }, strings.ui.things.add);
  const put = (a: Partial<Applied>) => { where.value = a.where ?? ''; post.value = a.post ?? ''; note.value = a.note ?? ''; sent.value = a.day ?? today; day.value = a.next?.day ?? ''; at.value = a.next?.at ?? ''; };
  const edit = (a: Applied) => { editing = a; put(a); add.textContent = strings.ui.things.keep; where.focus(); };
  const form = el('form.plan-form.booking-form', {}, where, post, el('label.booking-when', {}, A.sentDay, sent), el('label.booking-when', {}, A.nextDay, day, at), note, add);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const applied = readApplied({ where: where.value, post: post.value, note: note.value, day: sent.value, stage: editing ? all.find((a) => a.id === editing!.id)?.stage : 'sent', next: day.value ? { day: day.value, at: at.value } : undefined });
    if (!applied || !await change({ do: 'keepApplied', applied, ...(editing ? { id: editing.id } : {}) })) return void (said.textContent = A.full);
    said.textContent = fill(A.kept, { name: named(applied) });
    editing = null;
    put({});
    add.textContent = strings.ui.things.add;
    where.focus();
  });
  put({});
  draw();
  replaceOpen(el('div.card.paper.plan-card.applied-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, A.title), said, el('div.card-scroll', {}, list, form)));
  where.focus();
}

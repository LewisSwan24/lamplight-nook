import type { Desk, DeskChange } from '../../shared/desk';
import { dateFormat, fill, strings } from '../../shared/i18n';
import { doneBy, perDay, writtenOn, type Look, type Manuscript, type Slip } from '../../shared/manuscript';
import type { LamplightApi } from '../../shared/types';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const M = strings.ui.manuscript;
const figure = (n: number) => n.toLocaleString('en-US');
const dayName = (day: string) => dateFormat({ year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
const slipWords = (s: Slip) => (s.kind === 'twice' ? fill(M.twice, { n: String(s.n) }) : s.kind === 'skips' ? fill(M.skips, { from: String(s.from), to: String(s.to) }) : fill(M.names, { usual: s.usual, odd: s.odd, n: String(s.times), near: s.near }));

/** For the list of what waits: with a day to be done by, what is still to write today. */
export function manuscriptWords(all: readonly Manuscript[], today: string): string | null {
  const m = all.map((x) => ({ x, p: perDay(x, today) })).filter(({ p }) => p && p.left > 0).sort((a, b) => a.p!.days - b.p!.days)[0];
  return m ? fill(M.wait, { name: m.x.name, n: figure(m.p!.left), day: dayName(m.x.due!) }) : null;
}
/** A long piece of writing that goes on for months (D6): its chapters, what was written today, and when it may be done. */
export async function showManuscript(api: LamplightApi, today: string, synced: (desk: Desk) => void) {
  let all = (await api.desk()).manuscripts;
  let at = all.at(-1)?.id ?? '';
  let look: Look | 'gone' | null = null;
  const said = el('p.hint', { role: 'status' }, M.about);
  const chips = el('div.kind-chips', { role: 'group', 'aria-label': M.title });
  const body = el('div');
  const take = (desk: Desk) => { synced(desk); all = desk.manuscripts; };
  const change = async (c: DeskChange) => { const desk = await api.changeDesk(c); if (desk) take(desk); return desk; };
  const read = async () => {
    const id = at;
    const r = id ? await api.lookManuscript(id) : null;
    if (id !== at) return;
    if (r && 'desk' in r) { take(r.desk); look = r.look; } else look = id ? 'gone' : null;
    draw();
  };
  const pick = async () => {
    const r = await api.pickManuscript();
    if (!r) return;
    if ('problem' in r) return void (said.textContent = M.problems[r.problem]);
    take(r.desk);
    at = r.look.id;
    look = r.look;
    said.textContent = M.picked;
    draw();
  };
  const bars = (m: Manuscript) => {
    const days = m.days.slice(-14).flatMap((d) => { const n = writtenOn(m, d.day); return n === null ? [] : [{ day: d.day, n }]; });
    const most = Math.max(1, ...days.map((d) => d.n));
    return days.length < 2 ? null : el('ul.manuscript-days', { 'aria-label': M.lately }, ...days.map((d) => el('li', { title: `${dayName(d.day)} ${d.n > 0 ? '+' : ''}${figure(d.n)}` }, el('i', { style: `height:${Math.max(2, (Math.max(0, d.n) / most) * 48)}px` }), el('span', {}, `${Number(d.day.slice(5, 7))}/${Number(d.day.slice(8))}`))));
  };
  const draw = () => {
    const m = all.find((x) => x.id === at);
    chips.hidden = all.length < 2;
    chips.replaceChildren(...all.map((x) => el('button.kind-chip', { type: 'button', 'aria-pressed': String(x.id === at), onclick: () => { at = x.id; look = null; void read(); } }, x.name)));
    const another = el(m ? 'button' : 'button.default', { type: 'button', onclick: () => void pick() }, m ? M.another : M.pick);
    if (!m) return body.replaceChildren(el('div.actions', {}, another));
    const drop = el('button.link', { type: 'button', onclick: async () => { if (await change({ do: 'dropManuscript', id: m.id })) { at = all.at(-1)?.id ?? ''; look = null; void read(); draw(); } } }, fill(M.drop, { name: m.name }));
    if (look === 'gone') return body.replaceChildren(el('p', {}, fill(M.gone, { name: m.name })), el('div.actions', {}, another, drop));
    if (!look) return body.replaceChildren(el('p.hint', {}, M.reading));
    const { n, chapters, slips } = look;
    const now = writtenOn(m, today);
    const by = doneBy(m, today);
    const goal = el('input', { type: 'number', min: 0, step: 1000, value: m.goal ?? '', placeholder: M.goalHint, 'aria-label': M.goal, onchange: async () => { await change({ do: 'manuscriptGoal', id: m.id, goal: goal.value ? Math.round(goal.valueAsNumber) : null }); draw(); } }) as HTMLInputElement;
    const due = el('input', { type: 'date', min: today, value: m.due ?? '', 'aria-label': M.due, onchange: async () => { await change({ do: 'manuscriptGoal', id: m.id, goal: m.goal ?? null, due: due.value || null }); draw(); } }) as HTMLInputElement;
    const pace = perDay(m, today);
    const long = Math.max(1, ...chapters.map((c) => c.n));
    body.replaceChildren(
      el('p.manuscript-n', {}, el('b', {}, fill(M.length, { n: figure(n) })), now === null ? ` ${M.first}` : ` ${fill(now >= 0 ? M.today : M.cut, { n: figure(Math.abs(now)) })}`),
      el('label.manuscript-goal', {}, M.goal, ' ', goal),
      ...(m.goal ? [el('label.manuscript-goal', {}, M.due, ' ', due)] : []),
      ...(pace ? [el('p.manuscript-pace', {}, fill(pace.left ? M.pace : M.paceDone, { days: String(pace.days), a: figure(pace.a), n: figure(pace.left) }))] : m.due && m.due < today && m.goal && n < m.goal ? [el('p.hint', {}, M.dueOver)] : []),
      ...(m.goal ? [el('progress', { max: m.goal, value: Math.min(n, m.goal), 'aria-label': M.goal }), el('p.hint', {}, n >= m.goal ? M.reached : by ? fill(M.by, { left: figure(m.goal - n), day: dayName(by) }) : fill(M.left, { left: figure(m.goal - n) }))] : []),
      ...[bars(m)].filter((x) => x !== null),
      ...(slips.length ? [el('section', {}, el('h4', {}, M.slips), el('ul.manuscript-slips', {}, ...slips.slice(0, 20).map((s) => el('li', {}, slipWords(s)))))] : []),
      el('section', {}, el('h4', {}, fill(M.chapters, { n: String(chapters.filter((c) => c.title).length) })), chapters.some((c) => c.title) ? null : el('p.hint', {}, M.noChapters),
        el('ol.manuscript-chapters', {}, ...chapters.map((c) => el('li', {}, el('span', {}, c.title || M.before), el('i', { style: `width:${(c.n / long) * 100}px` }), el('span.stock-n', {}, figure(c.n)))))),
      el('div.actions', {}, el('button.default', { type: 'button', onclick: () => void read() }, M.again), another, drop));
  };
  draw();
  replaceOpen(el('div.card.paper.plan-card.manuscript-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, M.title), said, el('div.card-scroll', {}, chips, body)));
  body.querySelector<HTMLElement>('button')?.focus();
  void read();
}

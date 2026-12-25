import { fill, strings } from '../../shared/i18n';
import { peopleIn } from '../../shared/namelists';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { luckTabs } from './luck';
import { closeButton, replaceOpen } from './panels';

const T = strings.ui.teams;
/** Kept while the app is open: the same people are often split more than once. */
const last = { names: '', by: 'groups' as 'groups' | 'size', n: 2 };

/** A list of names split at random (plan-2.1.md K172), into so many groups or so many to a group. */
export function showTeams(api: LamplightApi) {
  const box = el('textarea', { rows: 6, placeholder: T.hint, 'aria-label': T.names, oninput: () => { last.names = box.value; count(); } }) as HTMLTextAreaElement;
  box.value = last.names;
  // One to a line, or all on one with commas between.
  const names = () => peopleIn(box.value, 200);
  const n = el('input', { type: 'number', min: 1, max: 100, value: last.n, 'aria-label': T.number, oninput: () => { last.n = Math.max(1, Math.min(100, Math.round(n.valueAsNumber) || 1)); } }) as HTMLInputElement;
  const said = el('p.hint', { role: 'status' });
  const count = () => { said.textContent = names().length ? fill(T.people, { n: String(names().length) }) : ''; };
  const ways = (['groups', 'size'] as const).map((w) => el('button.kind-chip', { type: 'button', onclick: () => { last.by = w; mark(); } }, T.ways[w]));
  const mark = () => ways.forEach((b, i) => b.setAttribute('aria-pressed', String((i === 0) === (last.by === 'groups'))));
  mark();
  const out = el('div.teams');
  let made: string[][] = [];
  const copy = el('button', { type: 'button', hidden: true, onclick: async () => { await api.copyText(made.map((g, i) => `${fill(T.group, { n: String(i + 1) })}\n${g.join(T.between)}`).join('\n\n')); said.textContent = T.copied; } }, T.copy);
  const split = () => {
    const all = names();
    if (all.length < 2) { said.textContent = T.few; return; }
    for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
    const groups = Math.min(all.length, last.by === 'groups' ? last.n : Math.ceil(all.length / last.n));
    // Dealt round like cards, so no group is more than one larger than another.
    made = Array.from({ length: groups }, (_, g) => all.filter((_, i) => i % groups === g));
    out.replaceChildren(...made.map((g, i) => el('section', {}, el('h4', {}, fill(T.group, { n: String(i + 1) }), el('span.hint', {}, ` ${g.length}`)), el('ul', {}, ...g.map((p) => el('li', {}, p))))));
    copy.hidden = false;
    count();
    sfx('success');
  };
  count();
  replaceOpen(el('div.card.paper.teams-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, strings.ui.luck.title), luckTabs(api, 'teams'), box, el('div.kind-chips', { role: 'group', 'aria-label': T.title }, ...ways, n), said, el('div.card-scroll', {}, out),
    el('div.actions', {}, copy, el('button.default', { type: 'button', onclick: split }, T.split))));
  box.focus();
}

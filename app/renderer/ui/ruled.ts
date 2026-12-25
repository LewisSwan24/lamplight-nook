import { fill, locale, strings } from '../../shared/i18n';
import { GAPS, RULED, ruledPage, ruledSvg, type Ruled, type RuledJob } from '../../shared/ruled';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const R = strings.ui.ruled;
const COLOURS = { grey: '#9a9a9a', brown: '#a9957c', green: '#7fa08a', blue: '#7f9ab8', red: '#c98a80' };
/** As it was last set, while the app is open. */
let job: RuledJob = { kind: 'lines', size: 'A4', gap: GAPS.lines[0], colour: COLOURS.brown, pages: 1, heading: '' };

/** Paper to write on, printed as much as is wanted (plan-2.1.md K362). */
export function showRuled(api: LamplightApi) {
  const said = el('p.hint', { role: 'status' }, R.about);
  const look = el('div.ruled-look', { role: 'img', 'aria-label': R.look });
  const week = [...Array.from({ length: 7 }, (_, i) => new Intl.DateTimeFormat(locale(), { weekday: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2024, 0, 1 + i)))), R.spare];
  const draw = () => {
    // Only numbers, the shop's own colours and words made safe go into the drawing.
    look.innerHTML = ruledSvg(job, week);
    look.style.aspectRatio = '210 / 297';
    const [first, least, most] = GAPS[job.kind];
    gap.min = String(least);
    gap.max = String(most);
    gap.step = job.kind === 'staves' ? '0.5' : '1';
    gap.value = String(job.gap || first);
    gapSaid.textContent = fill(R.mm, { n: String(job.gap) });
  };
  const kinds = RULED.map((k) => el('button.kind-chip', { type: 'button', 'aria-pressed': String(k === job.kind), onclick: () => { job = { ...job, kind: k as Ruled, gap: GAPS[k][0] }; kinds.forEach((b, i) => b.setAttribute('aria-pressed', String(RULED[i] === k))); draw(); } }, R.kinds[k]));
  const gap = el('input', { type: 'range', 'aria-label': R.gap, oninput: () => { job.gap = Number(gap.value); draw(); } }) as HTMLInputElement;
  const gapSaid = el('span.hint');
  const size = el('select', { 'aria-label': R.size, onchange: () => { job.size = size.value as RuledJob['size']; draw(); } }, ...(['A4', 'A5'] as const).map((s) => el('option', { value: s, selected: s === job.size }, s))) as HTMLSelectElement;
  const colour = el('select', { 'aria-label': R.colour, onchange: () => { job.colour = colour.value; draw(); } }, ...(Object.keys(COLOURS) as (keyof typeof COLOURS)[]).map((c) => el('option', { value: COLOURS[c], selected: COLOURS[c] === job.colour }, R.colours[c]))) as HTMLSelectElement;
  const pages = el('input', { type: 'number', min: 1, max: 50, value: job.pages, 'aria-label': R.pages, oninput: () => { job.pages = Math.min(50, Math.max(1, Math.floor(Number(pages.value)) || 1)); } }) as HTMLInputElement;
  const heading = el('input', { type: 'text', maxlength: 30, value: job.heading, placeholder: R.heading, 'aria-label': R.heading, oninput: () => { job.heading = heading.value.trim(); draw(); } }) as HTMLInputElement;
  draw();
  replaceOpen(el('div.card.paper.practice-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, R.title), said, el('div.card-scroll', {}, el('div.kind-chips', { role: 'group', 'aria-label': R.title }, ...kinds), el('div.practice', {},
    el('div', {}, heading, el('label.cutout-most', {}, R.gap, gap, gapSaid), el('div.split-whose', {}, el('label', {}, R.size, ' ', size), el('label', {}, R.colour, ' ', colour), el('label', {}, R.pages, ' ', pages))), look)),
  el('div.actions', {}, el('button.default', { type: 'button', onclick: async () => { if (await api.printPage(ruledPage(job, week, R.kinds[job.kind], locale()), job.heading || R.kinds[job.kind])) { said.textContent = R.saved; sfx('success'); } } }, strings.ui.labels.save))));
  kinds[RULED.indexOf(job.kind)].focus();
}

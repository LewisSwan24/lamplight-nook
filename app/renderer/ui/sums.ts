import { fill, locale, strings } from '../../shared/i18n';
import { CARRIES, SUM_KINDS, sumsOf, sumsPage, TOPS, type Sum, type SumJob } from '../../shared/sums';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const S = strings.ui.sums;
/** As it was last set, while the app is open. */
let job: SumJob = { kinds: ['add', 'sub'], top: 20, carry: 'any', tables: [2, 9], gaps: false, upright: false, each: 40, pages: 1, answers: true };

/** Sums to print (plan-2.1.md K379). */
export function showSums(api: LamplightApi) {
  const said = el('p.hint', { role: 'status' }, S.about);
  const look = el('ol.sums-look', { 'aria-label': S.look });
  let pages: Sum[][] = [];
  const draw = () => {
    pages = sumsOf(job);
    look.replaceChildren(...pages[0].slice(0, 12).map((s) => el('li', {}, s.text)));
    const times = job.kinds.some((k) => k === 'mul' || k === 'div' || k === 'rest');
    const plain = job.kinds.some((k) => k === 'add' || k === 'sub' || k === 'three');
    top.parentElement!.hidden = carry.parentElement!.hidden = !plain;
    from.parentElement!.hidden = !times;
    said.textContent = pages.some((p) => p.length < job.each) ? S.few : S.about;
  };
  const kinds = SUM_KINDS.map((k) => el('button.kind-chip', { type: 'button', 'aria-pressed': String(job.kinds.includes(k)), onclick: (e: Event) => {
    const on = !job.kinds.includes(k);
    if (!on && job.kinds.length === 1) return;
    job.kinds = SUM_KINDS.filter((x) => (x === k ? on : job.kinds.includes(x)));
    (e.currentTarget as HTMLElement).setAttribute('aria-pressed', String(on));
    draw();
  } }, S.kinds[k]));
  const number = (label: string, least: number, most: number, value: number, set: (n: number) => void) => el('input.gauge-num', { type: 'number', min: least, max: most, value, 'aria-label': label, onchange: (e: Event) => { const i = e.target as HTMLInputElement; const n = Math.min(most, Math.max(least, Math.floor(Number(i.value)) || least)); i.value = String(n); set(n); draw(); } }) as HTMLInputElement;
  const top = el('select', { onchange: () => { job.top = Number(top.value); draw(); } }, ...TOPS.map((t) => el('option', { value: t, selected: t === job.top }, fill(S.within, { n: String(t) })))) as HTMLSelectElement;
  const carry = el('select', { onchange: () => { job.carry = carry.value as SumJob['carry']; draw(); } }, ...CARRIES.map((c) => el('option', { value: c, selected: c === job.carry }, S.carries[c]))) as HTMLSelectElement;
  const from = number(S.from, 1, 12, job.tables[0], (n) => { job.tables[0] = n; });
  const to = number(S.to, 1, 12, job.tables[1], (n) => { job.tables[1] = n; });
  const tick = (label: string, key: 'gaps' | 'upright' | 'answers') => el('label.toggle', {}, el('input', { type: 'checkbox', checked: job[key], onchange: (e: Event) => { job[key] = (e.target as HTMLInputElement).checked; draw(); } }), label);
  const box = el('div.sums-set', {}, el('label', {}, S.top, ' ', top), el('label', {}, S.carry, ' ', carry), el('label', {}, S.tables, ' ', from, ' \u2013 ', to), el('label', {}, S.each, ' ', number(S.each, 10, 100, job.each, (n) => { job.each = n; })), el('label', {}, S.pages, ' ', number(S.pages, 1, 20, job.pages, (n) => { job.pages = n; })), tick(S.gaps, 'gaps'), tick(S.upright, 'upright'), tick(S.answers, 'answers'));
  draw();
  replaceOpen(el('div.card.paper.practice-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, S.title), said, el('div.card-scroll', {}, el('div.kind-chips', { role: 'group', 'aria-label': S.title }, ...kinds), el('div.practice', {}, box, look)),
    el('div.actions', {}, el('button', { type: 'button', onclick: draw }, S.others), el('button.default', { type: 'button', onclick: async () => { if (await api.printPage(sumsPage(pages, job, S.paper, locale()), S.title)) { said.textContent = strings.ui.picture.saved; sfx('success'); } } }, strings.ui.labels.save))));
  kinds[0].focus();
}

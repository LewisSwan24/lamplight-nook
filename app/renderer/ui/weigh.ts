import { fill, strings } from '../../shared/i18n';
import { hangsOn, OPTIONS_MAX, POINTS_MAX, WEIGH_CHARS, weighed, type Weigh } from '../../shared/weigh';
import type { LamplightApi } from '../../shared/types';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const W = strings.ui.weigh;

/** The choices held side by side (plan-2.1.md K152), and a new one to begin. */
export async function showWeighs(api: LamplightApi) {
  const { weighs } = await api.desk();
  const said = el('p.hint', { role: 'status' });
  const name = el('input', { type: 'text', maxlength: WEIGH_CHARS, required: true, placeholder: W.name, 'aria-label': W.name }) as HTMLInputElement;
  const options = el('textarea', { rows: 3, required: true, placeholder: W.options, 'aria-label': W.options }) as HTMLTextAreaElement;
  const form = el('form.set-form', {}, el('h4', {}, W.newOne), name, options, el('div.actions', {}, el('button.default', { type: 'submit' }, W.begin)));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const of = [...new Set(options.value.split(/\r?\n/).map((o) => o.trim()).filter(Boolean))].slice(0, OPTIONS_MAX);
    if (of.length < 2) return void (said.textContent = W.two);
    const desk = await api.changeDesk({ do: 'keepWeigh', weigh: { name: name.value, options: of, points: W.points.map((p) => ({ name: p, weight: 2, marks: [] })) } });
    if (desk) void open(api, desk.weighs[desk.weighs.length - 1]);
    else said.textContent = W.full;
  });
  replaceOpen(el('div.card.paper.weighs-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, W.title), el('div.card-scroll', {},
    weighs.length ? el('ul.info-list', {}, ...[...weighs].reverse().map((w) => { const { best } = weighed(w); return el('li', {}, el('div', {}, el('b', {}, w.name), el('p.hint', {}, best === null ? w.options.join(W.or) : fill(W.leads, { name: w.options[best] }))),
      el('div.info-acts', {}, el('button.link', { type: 'button', 'aria-label': fill(W.openOne, { name: w.name }), onclick: () => void open(api, w) }, W.open), el('button.link', { type: 'button', 'aria-label': fill(W.dropOne, { name: w.name }), onclick: async () => { await api.changeDesk({ do: 'dropWeigh', id: w.id }); void showWeighs(api); } }, W.drop))); })) : el('p.hint', {}, W.none), form), said));
  if (!weighs.length) name.focus();
}

async function open(api: LamplightApi, start: Weigh) {
  let w = start;
  const said = el('p.weigh-says', { role: 'status' });
  const sums = w.options.map(() => el('td'));
  const body = el('tbody');
  const keep = async (next: Weigh) => {
    const desk = await api.changeDesk({ do: 'keepWeigh', weigh: next });
    w = desk?.weighs.find((x) => x.id === w.id) ?? w;
    total();
  };
  const total = () => {
    const { sums: all, best } = weighed(w);
    sums.forEach((td, i) => { td.textContent = String(all[i]); td.className = i === best ? 'best' : ''; });
    const on = hangsOn(w);
    said.textContent = best === null ? W.level : [fill(W.leads, { name: w.options[best] }), on.length ? fill(W.hangs, { names: on.join(strings.app.listSeparator) }) : w.points.length > 1 ? W.sure : ''].filter(Boolean).join(' ');
  };
  const pick = (label: string, names: readonly string[], value: number, from: number, set: (n: number) => void) => {
    const s = el('select', { 'aria-label': label, onchange: () => set(s.selectedIndex + from) }, ...names.map((n) => el('option', {}, n))) as HTMLSelectElement;
    s.selectedIndex = value - from;
    return s;
  };
  const draw = () => body.replaceChildren(...w.points.map((p, i) => {
    const change = (of: Partial<Weigh['points'][number]>) => keep({ ...w, points: w.points.map((x, n) => (n === i ? { ...x, ...of } : x)) });
    return el('tr', {}, el('th', { scope: 'row' }, p.name, el('button.link', { type: 'button', 'aria-label': fill(W.dropOne, { name: p.name }), onclick: async () => { await keep({ ...w, points: w.points.filter((_, n) => n !== i) }); draw(); } }, '\u00D7')),
      el('td', {}, pick(fill(W.weightOf, { name: p.name }), W.weights, p.weight, 1, (weight) => void change({ weight }))),
      ...w.options.map((o, k) => el('td', {}, pick(`${o} ${p.name}`, ['0', '1', '2', '3', '4', '5'], p.marks[k], 0, (n) => void change({ marks: w.points[i].marks.map((m, x) => (x === k ? n : m)) })))));
  }));
  const add = el('input', { type: 'text', maxlength: WEIGH_CHARS, required: true, placeholder: W.point, 'aria-label': W.point }) as HTMLInputElement;
  const form = el('form.riddle-form', {}, add, el('button', { type: 'submit' }, W.add));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (w.points.length >= POINTS_MAX) return;
    await keep({ ...w, points: [...w.points, { name: add.value, weight: 2, marks: [] }] });
    add.value = '';
    draw();
  });
  draw();
  total();
  replaceOpen(el('div.card.paper.weigh-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, w.name), el('p.hint', {}, W.how),
    el('div.card-scroll', {}, el('table.weigh-table', {}, el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, W.matter), el('th', { scope: 'col' }, W.weight), ...w.options.map((o) => el('th', { scope: 'col' }, o)))), body, el('tfoot', {}, el('tr', {}, el('th', { scope: 'row' }, W.sum), el('td'), ...sums))), form),
    said, el('div.actions', {}, el('button', { type: 'button', onclick: () => void showWeighs(api) }, W.back))));
}

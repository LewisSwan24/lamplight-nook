import { fill, strings } from '../../shared/i18n';
import { STAMP_PAGES, stamped, type StampId, type StampPage } from '../../shared/stamps';
import type { LamplightApi } from '../../shared/types';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const T = strings.ui.stamps;
const NS = 'http://www.w3.org/2000/svg';
const INKS: Record<StampPage, string> = { shop: '#a8432f', river: '#2f6486', street: '#4f7a3a', desk: '#8a5a1f' };
/** A few turned a little, as a hand presses them. */
const TURNS = [-7, 4, -3, 8, -5, 2, 6];

/** A round stamp with a word in the middle; an empty ring while it is still to come. */
function stamp(id: StampId, page: StampPage, i: number, done: boolean): SVGSVGElement {
  const svg = document.createElementNS(NS, 'svg');
  const add = (tag: string, attrs: Record<string, string>) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    svg.append(n);
    return n;
  };
  svg.setAttribute('viewBox', '0 0 72 72');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.color = INKS[page];
  if (!done) {
    add('circle', { cx: '36', cy: '36', r: '31', fill: 'none', stroke: '#7a5236', 'stroke-width': '1.5', 'stroke-dasharray': '4 4', opacity: '0.5' });
    return svg;
  }
  svg.style.transform = `rotate(${TURNS[i % TURNS.length]}deg)`;
  add('circle', { cx: '36', cy: '36', r: '32', fill: 'none', stroke: 'currentColor', 'stroke-width': '3' });
  add('circle', { cx: '36', cy: '36', r: '26.5', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.2', 'stroke-dasharray': page === 'river' ? '6 2' : page === 'street' ? '1 3' : page === 'desk' ? '12 3' : 'none' });
  const mark = T.list[id].mark;
  const n = [...mark].length;
  add('text', { x: '36', y: '37', 'text-anchor': 'middle', 'dominant-baseline': 'middle', fill: 'currentColor', 'font-weight': '700', 'font-size': n <= 2 ? '20' : n <= 4 ? '13' : '10.5' }).textContent = mark;
  return svg;
}

/** The stamp book (plan-2.1.md K37). `fresh` are stamps not looked at yet. */
export async function showStamps(api: LamplightApi) {
  const [state, desk] = await Promise.all([api.shopState(), api.desk()]);
  const got = stamped(state, desk);
  const all = Object.values(STAMP_PAGES).flat().length;
  replaceOpen(el('div.card.paper.stamps-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, T.title),
    el('p.hint', {}, got.size === all ? T.full : fill(T.count, { n: String(got.size), all: String(all) })),
    el('div.card-scroll', {}, ...(Object.keys(STAMP_PAGES) as StampPage[]).map((page) => el('section', {}, el('h4', {}, T.pages[page]),
      el('ul.stamp-page', {}, ...STAMP_PAGES[page].map((id, i) => el(`li${got.has(id) ? '.got' : ''}`, {}, stamp(id, page, i, got.has(id)), el('b', {}, T.list[id].name),
        el('span.hint', {}, got.has(id) ? T.got : T.list[id].how)))))))));
}

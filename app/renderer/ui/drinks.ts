import { ADDS, BASES, bestOf, cleanMix, DRINK_IDS, DRINKERS, drinkOf, hadToday, hintFor, isCold, MAX_ADDS, mixOf, type Add, type Bar, type Base, type Drinker, type DrinkId, type Mix, type Poured } from '../../shared/drinks';
import { fill, strings } from '../../shared/i18n';
import { el } from './dom';
import { closeButton, closePanel, replaceOpen } from './panels';

const D = strings.ui.drinks;
const PX = 5;
const SIZE = { w: 30, h: 32 };
const BASE_COLOUR: Record<Base, string> = { coffee: '#5a3521', black: '#a5482a', green: '#9fb35a', cocoa: '#4b2a20', milk: '#f4ead8', soda: '#cfe6ea' };
const blend = (a: string, b: string, k: number) => {
  const [x, y] = [a, b].map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join('')}`;
};

/** The cup as it is mixed, in pixels: a mug or a cold glass, the drink's own colour, and what floats, sinks or hangs on the rim. */
export function drawCup(mix: Mix | null, scale = PX): HTMLCanvasElement {
  const canvas = el('canvas.cup-picture', { width: SIZE.w, height: SIZE.h, 'aria-hidden': 'true', style: `width:${SIZE.w * scale}px;height:${SIZE.h * scale}px` }) as HTMLCanvasElement;
  const g = canvas.getContext('2d')!;
  const box = (x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const dots = (c: string, at: [number, number][]) => at.forEach(([x, y]) => box(x, y, 1, 1, c));
  const cold = !!mix && isCold(mix);
  const has = (a: Add) => !!mix?.adds.includes(a);
  // The inside, from the rim to the bottom.
  const cup = cold ? { x: 8, y: 7, w: 13, h: 21 } : { x: 6, y: 12, w: 15, h: 14 };
  const ink = '#3b2a1e';
  if (!cold) {
    box(cup.x + cup.w + 1, cup.y + 2, 4, 1, ink); box(cup.x + cup.w + 4, cup.y + 3, 1, 6, ink); box(cup.x + cup.w + 1, cup.y + 9, 4, 1, ink);
    box(cup.x + cup.w + 1, cup.y + 3, 3, 1, '#e7dcc6'); box(cup.x + cup.w + 3, cup.y + 3, 1, 5, '#e7dcc6'); box(cup.x + cup.w + 1, cup.y + 8, 3, 1, '#e7dcc6');
    box(cup.x - 4, cup.y + cup.h + 2, cup.w + 9, 1, ink); box(cup.x - 3, cup.y + cup.h + 1, cup.w + 7, 1, '#d8c7a6');
  }
  box(cup.x - 1, cup.y, cup.w + 2, cup.h, ink);
  box(cup.x, cup.y + cup.h, cup.w, 1, ink);
  box(cup.x, cup.y, cup.w, cup.h, cold ? '#e3eef0' : '#f3ead6');
  if (mix) {
    let colour = BASE_COLOUR[mix.base];
    if (has('milk')) colour = blend(colour, '#f4ead8', mix.base === 'soda' ? 0.6 : 0.45);
    if (has('orange')) colour = blend(colour, '#f0962e', 0.28);
    if (has('lemon')) colour = blend(colour, '#f2dc62', 0.2);
    const wall = cold ? 1 : 2;
    const [x, w] = [cup.x + wall, cup.w - wall * 2];
    const top = cup.y + (cold ? 3 : 2);
    const deep = cup.y + cup.h - wall - top;
    box(x, top, w, deep, colour);
    box(x, top, w, 1, blend(colour, '#ffffff', 0.35));
    box(x, top + deep - 2, w, 2, blend(colour, '#1e120b', 0.18));
    if (has('honey')) { box(x, top + deep - 3, w, 3, blend(colour, '#e0a020', 0.75)); box(x + 1, top + deep - 4, w - 2, 1, blend(colour, '#e0a020', 0.4)); }
    if (mix.base === 'soda') dots('#ffffff', [[x + 2, top + 6], [x + 7, top + 4], [x + 4, top + 11], [x + 9, top + 9], [x + 6, top + 14], [x + 2, top + 13]]);
    if (has('ice')) for (const [ix, iy] of [[x + 1, top + 1], [x + 6, top + 2], [x + 3, top + 6]]) { box(ix, iy, 4, 4, blend(colour, '#ffffff', 0.6)); box(ix, iy, 4, 1, '#ffffff'); box(ix, iy, 1, 4, '#ffffff'); }
    if (has('foam')) { box(x - (cold ? 0 : 1), top - 2, w + (cold ? 0 : 2), 4, '#fbf4e6'); dots('#e6d8bd', [[x + 2, top], [x + 6, top + 1], [x + 9, top - 1]]); }
    const face = has('foam') ? top - 2 : top;
    if (has('cinnamon')) { box(x + w - 3, face - 7, 2, 9, '#8a4b26'); box(x + w - 3, face - 7, 1, 9, '#b46f3c'); }
    if (has('mint')) { box(x + 1, face - 3, 3, 2, '#4f9a57'); box(x + 3, face - 5, 3, 2, '#69b56c'); box(x + 3, face - 3, 1, 3, '#3b7a45'); }
    if (has('osmanthus')) dots('#f2b233', [[x + 1, face], [x + 4, face + 1], [x + 7, face], [x + 9, face + 1], [x + 5, face]]);
    if (has('salt')) dots('#ffffff', [[x + 2, face - 1], [x + 5, face - 1], [x + 8, face - 1], [x + 6, face]]);
    if (has('ginger')) { box(x + 1, top + deep - 7, 4, 2, '#e7cf8a'); box(x + 1, top + deep - 7, 4, 1, '#f3e2ae'); }
    const slice = (sx: number, rind: string, flesh: string) => { box(sx, cup.y - 4, 6, 6, rind); box(sx + 1, cup.y - 3, 4, 4, flesh); box(sx + 2, cup.y - 3, 1, 4, rind); box(sx + 1, cup.y - 2, 4, 1, rind); };
    if (has('lemon')) slice(cup.x + cup.w - 4, '#e8c93a', '#fbf0a8');
    if (has('orange')) slice(has('lemon') ? cup.x - 3 : cup.x + cup.w - 4, '#e07b1f', '#fbc070');
    if (!cold) dots('#d9d2c6', [[cup.x + 4, 3], [cup.x + 5, 5], [cup.x + 4, 7], [cup.x + 10, 2], [cup.x + 9, 4], [cup.x + 10, 6]]);
  }
  if (cold) { box(cup.x + 1, cup.y + 4, 1, cup.h - 7, '#ffffff'); }
  return canvas;
}

/** What a mix is called: its name, or what is in it. */
export const nameOfMix = (m: Mix): string => {
  const id = drinkOf(m);
  if (id) return D.names[id];
  return m.adds.length ? fill(D.plainWith, { base: D.bases[m.base], adds: m.adds.map((a) => D.adds[a]).join(D.and) }) : fill(D.plain, { base: D.bases[m.base] });
};

/**
 * The bar (plan-2.1.md K21): pick a base, put up to three things in, and hand it to someone in the shop. The list keeps
 * every drink with a name that was made here.
 */
export function showBar(bar: Bar, today: string, at: { here: Drinker[]; serve: (mix: Mix, who: Drinker) => Promise<Poured | null> }) {
  let base: Base | null = null;
  const adds = new Set<Add>();
  const cup = el('div.cup-stand', {});
  const name = el('div.cup-name', { role: 'status' });
  const who = el('div.cup-who', {});
  const chip = (label: string, on: () => boolean, press: () => void) => el('button.kind-chip', { type: 'button', onclick: () => { press(); draw(); }, 'aria-pressed': String(on()) }, label) as HTMLButtonElement;
  const bases = el('div.kind-chips', { role: 'group', 'aria-label': D.base });
  const extras = el('div.kind-chips', { role: 'group', 'aria-label': D.add });
  const mix = (): Mix | null => (base ? cleanMix({ base, adds: [...adds] }) : null);
  const draw = () => {
    const m = mix();
    cup.replaceChildren(drawCup(m));
    name.textContent = m ? nameOfMix(m) : D.empty;
    bases.replaceChildren(...BASES.map((b) => chip(D.bases[b], () => base === b, () => { base = b; adds.delete(b as unknown as Add); })));
    extras.replaceChildren(...ADDS.filter((a) => a !== (base as string)).map((a) => {
      const c = chip(D.adds[a], () => adds.has(a), () => { if (!adds.delete(a) && adds.size < MAX_ADDS) adds.add(a); });
      c.disabled = !base || (!adds.has(a) && adds.size >= MAX_ADDS);
      return c;
    }));
    const had = hadToday(bar, today);
    who.replaceChildren(...DRINKERS.filter((d) => at.here.includes(d)).map((d) => el('button', {
      type: 'button', disabled: !m || had.includes(d), title: had.includes(d) ? D.hadOne : '', onclick: async () => { closePanel(); await at.serve(m!, d); },
    }, fill(had.includes(d) ? D.handHad : D.hand, { who: strings.actors[d] }))));
  };
  const hint = hintFor(bar, today);
  const known = (id: DrinkId) => {
    const d = bar.made.find((x) => x.id === id);
    const m = mixOf(id);
    return el('li', { class: d ? '' : 'unknown' }, drawCup(d ? m : null, 1.5), el('span', {}, el('b', {}, d ? D.names[id] : D.unknown), d ? el('span.hint', {}, ` ${[D.bases[m.base], ...m.adds.map((a) => D.adds[a])].join(' + ')} \u00B7 ${fill(D.times, { n: String(d.n) })}`) : null));
  };
  const best = (bar.best ?? []).map((d) => fill(D.bestIs, { who: strings.actors[d], drink: D.names[bestOf(d)] }));
  draw();
  replaceOpen(el('div.card.paper.bar-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, D.title),
    el('div.card-scroll', {},
      el('div.bar-top', {}, el('div', {}, cup, name), el('div', {}, el('h4', {}, D.base), bases, el('h4', {}, fill(D.addUpTo, { n: String(MAX_ADDS) })), extras)),
      el('h4', {}, D.handTo), at.here.length ? who : el('p.hint', {}, D.nobody),
      hint ? el('p.hint', {}, fill(D.hint, { base: D.bases[hint.base], n: String(hint.n), one: D.adds[hint.one] })) : el('p.hint', {}, D.all),
      el('details.bar-list', {}, el('summary', {}, fill(D.list, { n: String(bar.made.length), all: String(DRINK_IDS.length) })), ...best.map((b) => el('p', {}, b)), el('ul', {}, ...DRINK_IDS.map(known))))));
}

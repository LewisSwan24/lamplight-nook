import { bakeOf, BREAD_IDS, breadOf, crustOf, DOUGHS, goldenOf, MAX_TOPS, SHAPES, TOPS, type Bake, type Crust, type Dough, type Handiwork, type Shape, type Top } from '../../shared/handiwork';
import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const B = strings.ui.bake;
const SIZE = { w: 40, h: 26 };
const CRUST: Record<Dough, Record<Crust | 'raw', string>> = {
  plain: { raw: '#f3e6c8', pale: '#ecd5a0', golden: '#d99a48', dark: '#7a4522' }, wheat: { raw: '#d9c19a', pale: '#cfa873', golden: '#a96b35', dark: '#5d3519' },
  milk: { raw: '#faf0dc', pale: '#f4dfb4', golden: '#e0a552', dark: '#80481f' }, corn: { raw: '#f7e49a', pale: '#f2d36a', golden: '#dda02c', dark: '#855016' },
  cocoa: { raw: '#a67c5e', pale: '#8f6244', golden: '#6b3f28', dark: '#38201a' },
};
const TOP: Record<Top, string> = { butter: '#ffe27a', sugar: '#ffffff', sesame: '#f7ecc8', cheese: '#f2b233', scallion: '#4f9a57', raisin: '#4a2438', walnut: '#7a5236', beanpaste: '#7b2f35' };
const shade = (c: string, k: number) => `#${[1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(c.slice(i, i + 2), 16) * k))).toString(16).padStart(2, '0')).join('')}`;

/** A loaf in pixels: its shape filled in, lit from above, with an edge, cuts on it and what is scattered over. */
function drawBread(bake: Bake, crust: Crust | 'raw', scale = 4): HTMLElement {
  const canvas = el('canvas.bread-picture', { width: SIZE.w, height: SIZE.h, 'aria-hidden': 'true', style: `width:${SIZE.w * scale}px;height:${SIZE.h * scale}px` }) as HTMLCanvasElement;
  const g = canvas.getContext('2d')!;
  const c = CRUST[bake.dough][crust];
  const oval = (cx: number, cy: number, rx: number, ry: number) => (x: number, y: number) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
  const any = (...parts: ((x: number, y: number) => boolean)[]) => (x: number, y: number) => parts.some((p) => p(x, y));
  const inside: Record<Shape, (x: number, y: number) => boolean> = {
    round: oval(19.5, 14, 13, 9), stick: oval(19.5, 14, 19, 5.5), roll: oval(19.5, 14, 14, 8),
    tin: any((x, y) => x >= 8 && x <= 31 && y >= 10 && y <= 22, oval(19.5, 9.5, 13, 5)),
    braid: any(oval(7, 14, 6, 5), oval(15, 14, 7, 7), oval(24, 14, 7, 7), oval(32, 14, 6, 5)),
  };
  const has = inside[bake.shape];
  const dot = (x: number, y: number, colour: string) => { g.fillStyle = colour; g.fillRect(x, y, 1, 1); };
  for (let y = 0; y < SIZE.h; y++) for (let x = 0; x < SIZE.w; x++) {
    if (!has(x, y)) { if (has(x - 1, y) || has(x + 1, y) || has(x, y - 1) || has(x, y + 1)) dot(x, y, '#3b2a1e'); continue; }
    dot(x, y, !has(x, y - 2) ? shade(c, 1.18) : !has(x, y + 3) ? shade(c, 0.78) : c);
  }
  const cut = shade(c, bake.dough === 'cocoa' ? 1.5 : 1.28);
  if (bake.shape === 'stick') for (const x of [8, 15, 22, 29]) for (let i = 0; i < 5; i++) dot(x + i, 15 - i, cut);
  if (bake.shape === 'round') for (let i = -5; i <= 5; i++) { dot(19 + i, 12, cut); dot(19, 12 + Math.round(i * 0.6), cut); }
  if (bake.shape === 'roll') for (let t = 0; t < 26; t++) dot(Math.round(19 + Math.cos(t / 2.6) * (2 + t * 0.4)), Math.round(14 + Math.sin(t / 2.6) * (1 + t * 0.22)), shade(c, 0.72));
  if (bake.shape === 'braid') for (const x of [11, 19, 28]) for (let i = 0; i < 9; i++) dot(x + Math.round(Math.sin(i / 2) * 1.5), 10 + i, shade(c, 0.7));
  if (bake.shape === 'tin') for (let x = 9; x < 31; x++) dot(x, 13, shade(c, 0.85));
  bake.tops.forEach((t, k) => {
    // The same scatter every time, so a loaf always looks like itself.
    for (let i = 0; i < 26; i++) {
      const x = 5 + ((i * 11 + k * 5) % 30), y = 6 + ((i * 7 + k * 3) % 10);
      if (!has(x, y + 1) || !has(x, y - 1)) continue;
      dot(x, y, TOP[t]);
      if (t === 'raisin' || t === 'walnut' || t === 'cheese' || t === 'butter') { dot(x + 1, y, TOP[t]); if (i % 2) dot(x, y + 1, shade(TOP[t], 0.8)); }
    }
  });
  return canvas;
}

/** Baking with Auntie Olive (plan-2.1.md K65): a dough, a shape, something on it, and out of the oven at the right moment. */
export function showBake(api: LamplightApi, now: Handiwork) {
  let kept = now;
  let dough: Dough = 'plain';
  let shape: Shape = 'round';
  const tops = new Set<Top>();
  let timer: ReturnType<typeof setInterval> | undefined;
  const bake = (): Bake => ({ dough, shape, tops: TOPS.filter((t) => tops.has(t)) });
  const tray = el('div.bake-tray');
  const said = el('p', { role: 'status' }, B.start);
  const needle = el('i.oven-needle');
  const gauge = el('div.oven', { hidden: true, 'aria-hidden': 'true' }, el('i.oven-gold'), needle);
  const list = el('ul.bread-list');
  const chips = <T extends string>(all: readonly T[], names: Record<T, string>, on: (id: T) => boolean, pick: (id: T) => void) =>
    el('div.kind-chips', {}, ...all.map((id) => el('button.kind-chip', { type: 'button', 'aria-pressed': String(on(id)), onclick: () => { if (!timer) { pick(id); draw(); } } }, names[id])));
  const choice = el('div.bake-choice');
  const slow = el('input', { type: 'checkbox' }) as HTMLInputElement;
  const go = el('button.default', { type: 'button', onclick: () => (timer ? out() : into()) }) as HTMLButtonElement;
  let heat = 0;
  const into = () => {
    heat = 0;
    const [from, to] = goldenOf(dough);
    gauge.hidden = false;
    (gauge.firstElementChild as HTMLElement).style.cssText = `left:${from}%;width:${to - from}%`;
    said.textContent = B.baking;
    go.textContent = B.out;
    const began = performance.now();
    const whole = slow.checked ? 14_000 : 6500;
    timer = setInterval(() => {
      if (!gauge.isConnected) return clearInterval(timer);
      heat = Math.min(100, ((performance.now() - began) / whole) * 100);
      needle.style.left = `${heat}%`;
      if (heat >= 100) void out();
    }, 40);
    tray.replaceChildren(drawBread(bake(), 'raw'));
  };
  const out = async () => {
    clearInterval(timer);
    timer = undefined;
    const b = bake();
    const crust = crustOf(dough, heat);
    const id = breadOf(b);
    tray.replaceChildren(drawBread(b, crust));
    go.textContent = B.into;
    const before = kept.breads.length;
    if (crust === 'golden' && id) kept = (await api.handiwork('bake', b)) ?? kept;
    sfx(crust === 'golden' ? 'success' : 'click');
    said.textContent = crust !== 'golden' ? B[crust] : id ? fill(kept.breads.length > before ? B.fresh : B.known, { bread: B.breads[id] }) : B.unnamed;
    paintList();
  };
  const paintList = () => list.replaceChildren(...BREAD_IDS.map((id) => {
    const got = kept.breads.find((b) => b.id === id);
    const b = bakeOf(id);
    // One not baked yet gives away its dough and shape.
    return el(`li${got ? '' : '.not-yet'}`, {}, drawBread(got ? b : { ...b, tops: [] }, got ? 'golden' : 'raw', 2),
      el('span', {}, got ? B.breads[id] : fill(B.hint, { dough: B.doughs[b.dough], shape: B.shapes[b.shape] })), got ? el('span.hint', {}, fill(B.times, { n: String(got.n) })) : null);
  }));
  const draw = () => {
    choice.replaceChildren(el('h4', {}, B.dough), chips(DOUGHS, B.doughs, (d) => d === dough, (d) => { dough = d; }), el('h4', {}, B.shape), chips(SHAPES, B.shapes, (s) => s === shape, (s) => { shape = s; }),
      el('h4', {}, fill(B.tops, { n: String(MAX_TOPS) })), chips(TOPS, B.toppings, (t) => tops.has(t), (t) => { if (tops.has(t)) tops.delete(t); else if (tops.size < MAX_TOPS) tops.add(t); }));
    tray.replaceChildren(drawBread(bake(), 'raw'));
    gauge.hidden = true;
    go.textContent = B.into;
  };
  draw();
  paintList();
  replaceOpen(el('div.card.paper.bake-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, B.title), said, tray, gauge,
    el('div.actions', {}, el('label.toggle', {}, slow, B.slow), go), el('div.card-scroll', {}, choice, el('h4', {}, fill(B.list, { n: String(kept.breads.length), all: String(BREAD_IDS.length) })), list)));
  go.focus();
}

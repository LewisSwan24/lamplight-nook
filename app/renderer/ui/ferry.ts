import { FARE_CHARS } from '../../shared/desk';
import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import type { Season } from '../game/weather';
import { drift, launch, OARS_AFTER, stroke, type Rows } from '../../shared/rowing';
import { el } from './dom';
import { farBank } from './farbank';
import { closeButton, closePanel, replaceOpen } from './panels';

const F = strings.ui.ferryRide;
const SIZE = { w: 240, h: 100 };
const RIDE_MS = 26_000;
type Look = { sky: string; far: string; leaf: string; bank: string };
const LOOKS: Record<Season, Look> = {
  spring: { sky: '#bfe0ea', far: '#a9c9a4', leaf: '#8fbf6a', bank: '#8a9a5c' },
  summer: { sky: '#a9d6ee', far: '#7fae7a', leaf: '#4f8f4a', bank: '#6f8a4a' },
  autumn: { sky: '#d9dfe2', far: '#c2a878', leaf: '#c98f3f', bank: '#9a8450' },
  winter: { sky: '#d5dee6', far: '#b4bcc0', leaf: '#8f8478', bank: '#a8a290' },
};
/** Who sat opposite last, so that two trips running are not the same talk. */
let last = -1;

/** The far bank coming nearer over the bow, at `p` of the way. */
function paint(g: CanvasRenderingContext2D, p: number, now: number, l: Look) {
  const box = (c: string, x: number, y: number, w: number, h: number) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  const shore = 34 + 8 * p;
  const s = 0.35 + 0.65 * p;
  box(l.sky, 0, 0, SIZE.w, shore);
  for (let x = -10; x < SIZE.w; x += 26) box(l.far, x + ((x * 7) % 9), shore - 9 * s - ((x * 5) % 7), 30, 14 * s);
  box(l.bank, 0, shore - 4 * s, SIZE.w, 4 * s + 1);
  const mid = SIZE.w / 2;
  // Willows, two houses, and the fish stall under its awning at the landing.
  for (const dx of [-104, -58, 62, 100]) {
    const x = mid + dx * (0.7 + 0.3 * p);
    box('#5f4a36', x, shore - 18 * s, 2 * s, 15 * s);
    box(l.leaf, x - 8 * s, shore - 26 * s, 18 * s, 9 * s);
    for (let i = -8; i <= 8; i += 4) box(l.leaf, x + i * s, shore - 18 * s, 1.5 * s, (7 + ((i * i) % 5)) * s);
  }
  for (const [dx, wall] of [[-32, '#e2d3b4'], [36, '#d4c3a6']] as const) {
    const x = mid + dx * (0.7 + 0.3 * p);
    box(wall, x - 9 * s, shore - 15 * s, 18 * s, 12 * s);
    box('#6a5648', x - 11 * s, shore - 19 * s, 22 * s, 5 * s);
    box('#4a5a66', x - 2 * s, shore - 11 * s, 4 * s, 4 * s);
  }
  box('#8a6a48', mid - 7 * s, shore - 7 * s, 14 * s, 4 * s);
  for (let i = 0; i < 4; i++) box(i % 2 ? '#f3e8d2' : '#b9503f', mid + (-9 + i * 4.5) * s, shore - 14 * s, 4.5 * s, 3 * s);
  box('#3f5560', mid - 2 * s, shore - 11 * s, 4 * s, 4 * s);
  box('#5f8fa6', 0, shore, SIZE.w, SIZE.h - shore);
  for (let i = 0; i < 34; i++) {
    const row = (i * 13 + now / 260) % (SIZE.h - shore);
    box('#8db4c4', (i * 47) % SIZE.w, shore + row, 4 + row / 5, 1);
  }
}
/** The bow: its two sides, the lamp and the basket. */
function bow(g: CanvasRenderingContext2D) {
  const box = (c: string, x: number, y: number, w: number, h: number) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const mid = SIZE.w / 2;
  g.fillStyle = '#4d7a5a';
  g.beginPath(); g.moveTo(mid - 62, SIZE.h); g.lineTo(mid - 3, SIZE.h - 26); g.lineTo(mid + 3, SIZE.h - 26); g.lineTo(mid + 62, SIZE.h); g.fill();
  g.fillStyle = '#9b7a52';
  g.beginPath(); g.moveTo(mid - 52, SIZE.h); g.lineTo(mid, SIZE.h - 21); g.lineTo(mid + 52, SIZE.h); g.fill();
  box('#3a322c', mid - 1, SIZE.h - 40, 2, 16); box('#3a322c', mid - 5, SIZE.h - 47, 10, 2); box('#e9c77a', mid - 4, SIZE.h - 45, 8, 6); box('#3a322c', mid - 5, SIZE.h - 39, 10, 1);
  box('#a67c45', mid + 6, SIZE.h - 14, 13, 9); box('#7d5a30', mid + 6, SIZE.h - 11, 13, 1); box('#7d5a30', mid + 6, SIZE.h - 8, 13, 1); box('#c79a5c', mid + 5, SIZE.h - 15, 15, 2);
}

/** The oars in one's own hands (plan-2.1.md K322): left and right in turn, against the stream. Nothing to lose but time. */
function rowOver(api: LamplightApi, season: Season, rows: Rows, there: (words: string) => void): HTMLElement {
  const R = strings.ui.rowing;
  const canvas = el('canvas.ferry-view', { width: SIZE.w, height: SIZE.h, 'aria-hidden': 'true' }) as HTMLCanvasElement;
  const g = canvas.getContext('2d')!;
  let boat = launch();
  let before = 0;
  let t = 0;
  const said = el('p.hint', { role: 'status' }, R.how);
  const pull = (side: 'left' | 'right') => { if (boat.p < 1) { boat = stroke(boat, side); sfx('click'); } };
  const oar = (side: 'left' | 'right') => el('button', { type: 'button', onclick: () => pull(side) }, R[side]);
  const box = el('div.rowing', { tabindex: 0, 'aria-label': R.title, onkeydown: (e: KeyboardEvent) => {
    if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || e.repeat) return;
    e.preventDefault();
    pull(e.key === 'ArrowLeft' ? 'left' : 'right');
  } }, canvas, el('div.actions', {}, oar('left'), oar('right')), said);
  let told = '';
  const tick = (now: number) => {
    if (!canvas.isConnected) return;
    const dt = Math.min(0.1, before ? (now - before) / 1000 : 0);
    before = now;
    if (boat.strokes) t += dt;
    if (boat.strokes) boat = drift(boat, dt, t);
    g.save();
    g.translate(SIZE.w / 2 - boat.d * 34, 0);
    g.scale(1.35, 1);
    g.translate(-SIZE.w / 2, 0);
    paint(g, boat.p, now, LOOKS[season]);
    g.restore();
    bow(g);
    if (boat.p >= 1) {
      const s = Math.round(t);
      void api.changeDesk({ do: 'rowedOver', seconds: t });
      sfx('success');
      return there(fill(rows.best && t < rows.best ? R.best : rows.n ? R.again : R.first, { s: String(s), best: String(rows.best ?? s) }));
    }
    const words = !boat.strokes ? R.how : boat.d > 0.6 ? R.offRight : boat.d < -0.6 ? R.offLeft : boat.v < 0.012 ? R.slow : fill(R.going, { n: String(Math.round(boat.p * 100)) });
    // Told in tens: every step of it read out would be too much.
    if (words !== told && !(told && words.replace(/\d+/, '') === told.replace(/\d+/, '') && Math.round(boat.p * 100) % 10)) said.textContent = told = words;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  setTimeout(() => box.focus());
  return box;
}

/** Over the river on the old ferry (plan-2.1.md K285): something for the basket, a word with whoever sits opposite, and the far bank. */
export async function showFerry(api: LamplightApi, season: Season) {
  const { fares, rows } = await api.desk();
  const what = el('input', { type: 'text', maxlength: FARE_CHARS, placeholder: F.hint, 'aria-label': F.ask }) as HTMLInputElement;
  const body = el('div', { 'aria-live': 'polite' });
  const list = fares.length ? el('details', {}, el('summary', {}, fill(F.basket, { n: String(fares.length) })), el('ul', {}, ...[...fares].reverse().slice(0, 40).map((f) => el('li', {}, f.what, el('span.hint', {}, ` ${f.day}`))))) : null;
  const form = el('form', {}, el('p', {}, F.ask), what, el('div.actions', {}, el('button', { type: 'button', onclick: () => closePanel() }, F.no), fares.length >= OARS_AFTER ? el('button', { type: 'button', onclick: () => row() }, strings.ui.rowing.title) : null, el('button.default', { type: 'submit' }, F.go)), list);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const paid = what.value.trim();
    const desk = paid ? await api.changeDesk({ do: 'payFare', what: paid }) : null;
    sfx('click');
    ride(paid ? (F.gifts as Record<string, string>)[String(desk?.fares.length ?? 0)] ?? F.paid : F.empty);
  });
  const row = () => {
    form.replaceWith(body);
    body.replaceChildren(rowOver(api, season, rows, (words) => {
      const choice = el('div.actions', {}, el('button', { type: 'button', onclick: () => closePanel() }, F.back), el('button.default', { type: 'button', onclick: () => choice.replaceWith(farBank(api, season, () => closePanel())) }, strings.ui.farBank.open));
      body.append(el('p', {}, words), choice);
    }));
  };
  const ride = (first: string) => {
    const canvas = el('canvas.ferry-view', { width: SIZE.w, height: SIZE.h, 'aria-hidden': 'true' }) as HTMLCanvasElement;
    const g = canvas.getContext('2d')!;
    const said = el('div.ferry-said');
    body.replaceChildren(canvas, said);
    form.replaceWith(body);
    let n = Math.floor(Math.random() * F.rides.length);
    if (n === last) n = (n + 1) % F.rides.length;
    last = n;
    const talk = F.rides[n];
    const sights = F.far[season];
    const steps: [number, string][] = [[0, first], [0.12, F.off], [0.28, fill(strings.ui.stories.line, { who: strings.guests[talk.who as keyof typeof strings.guests], text: talk.lines[0] })], [0.46, fill(strings.ui.stories.line, { who: strings.guests[talk.who as keyof typeof strings.guests], text: talk.lines[1] })],
      [0.64, sights[Math.floor(Math.random() * sights.length)]], [0.84, F.call], [1, F.there]];
    const calm = document.body.classList.contains('reduce-motion');
    const began = performance.now();
    let told = 0;
    const tick = () => {
      if (!canvas.isConnected) return;
      const now = performance.now();
      const p = Math.min(1, (now - began) / RIDE_MS);
      const seen = calm ? Math.round(p * 3) / 3 : p;
      paint(g, seen * seen * (3 - 2 * seen), calm ? 0 : now, LOOKS[season]);
      bow(g);
      while (told < steps.length && p >= steps[told][0]) said.append(el('p', {}, steps[told++][1]));
      if (p < 1) return void (calm ? setTimeout(tick, 500) : requestAnimationFrame(tick));
      const choice = el('div.actions', {}, el('button', { type: 'button', onclick: () => closePanel() }, F.back), el('button.default', { type: 'button', onclick: () => choice.replaceWith(farBank(api, season, () => closePanel())) }, strings.ui.farBank.open));
      body.append(choice);
    };
    tick();
  };
  replaceOpen(el('div.card.paper.ferry-card', { role: 'dialog', 'aria-label': F.title }, closeButton(), el('div.card-title', {}, F.title), form));
  what.focus();
}

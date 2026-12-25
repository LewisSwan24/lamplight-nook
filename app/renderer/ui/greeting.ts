import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';
import { lines } from './workcard';

const G = strings.ui.greeting;
const W = 1200;
const H = 840;
/** Paper, ink, and the three colours a pattern is drawn in. */
const PAPERS = { cream: ['#fbf3e0', '#3b2a1e', '#c9782f', '#8a9a5b', '#e3b04b'], night: ['#232c45', '#f3ead6', '#f0b85a', '#7d8fc0', '#f7e3a8'], moss: ['#e4ecd8', '#2c3a26', '#5d7f46', '#c46a4a', '#d9b54a'], rose: ['#f9e6e2', '#4a2630', '#c25f70', '#7f9a6a', '#e5a558'] } as const;
type Paper = keyof typeof PAPERS;
const PATTERNS = ['lamps', 'snow', 'flowers', 'stars', 'balloons', 'leaves'] as const;
type Pattern = (typeof PATTERNS)[number];
export const GREETING_CHARS = 160;
type Greeting = { to: string; words: string; from: string; paper: Paper; pattern: Pattern };
let last: Greeting = { to: '', words: '', from: '', paper: 'cream', pattern: 'lamps' };

/** One of the things a border is made of, about `s` across, with its middle at x, y. All in blocks, as the shop is drawn. */
function motif(g: CanvasRenderingContext2D, kind: Pattern, x: number, y: number, s: number, colours: readonly string[], i: number) {
  const u = Math.max(2, Math.round(s / 9));
  const c = colours[2 + (i % 3)];
  const px = (dx: number, dy: number, w: number, h: number, colour: string) => { g.fillStyle = colour; g.fillRect(Math.round(x + dx * u), Math.round(y + dy * u), Math.ceil(w * u), Math.ceil(h * u)); };
  if (kind === 'lamps') { px(-0.5, -6, 1, 3, colours[1]); px(-2, -3, 4, 1, colours[1]); px(-3, -2, 6, 5, c); px(-1, -1, 2, 3, '#fff3c4'); px(-2, 3, 4, 1, colours[1]); }
  else if (kind === 'snow') { const k = colours[3]; px(-0.5, -4, 1, 9, k); px(-4, 0, 9, 1, k); for (const [a, b] of [[-3, -3], [2, -3], [-3, 3], [2, 3]]) px(a, b, 1, 1, k); for (const [a, b] of [[-2, -2], [1, -2], [-2, 2], [1, 2]]) px(a, b, 1, 1, k); }
  else if (kind === 'flowers') { px(-0.5, 1, 1, 5, colours[3]); px(0.5, 3, 2, 1, colours[3]); px(-1.5, -4, 3, 6, c); px(-3, -2.5, 6, 3, c); px(-0.75, -1.75, 1.5, 1.5, '#fff3c4'); }
  else if (kind === 'stars') { px(-0.5, -4, 1, 8, c); px(-4, -0.5, 8, 1, c); px(-1.5, -1.5, 3, 3, c); }
  else if (kind === 'balloons') { px(-2, -5, 4, 7, c); px(-3, -4, 6, 5, c); px(-2, -4, 1, 2, '#ffffff'); px(-0.5, 2, 1, 1, c); px(0, 3, 0.5, 4, colours[1]); }
  else { px(-3, -1, 5, 3, c); px(-1, -3, 4, 4, c); px(2, -4, 1, 1, c); px(-4, 2, 2, 1, colours[1]); px(-2, 0, 4, 0.5, colours[1]); }
}

async function draw(canvas: HTMLCanvasElement, at: Greeting) {
  const colours = PAPERS[at.paper];
  const hand = getComputedStyle(document.documentElement).getPropertyValue('--hand') || 'serif';
  await document.fonts.load(`60px ${hand}`, at.to + at.words + at.from);
  const g = canvas.getContext('2d')!;
  g.fillStyle = colours[0];
  g.fillRect(0, 0, W, H);
  // A row along the top and the bottom, and a few down each side; the sizes go up and down so that it looks laid by hand.
  let i = 0;
  const put = (x: number, y: number) => { motif(g, at.pattern, x, y, 52 + ((i * 7) % 5) * 5, colours, i); i++; };
  for (let n = 0; n < 13; n++) { put(60 + n * 90, 62 + (n % 2) * 12); put(60 + n * 90, H - 62 - (n % 2) * 12); }
  for (let n = 1; n < 7; n++) { put(56 + (n % 2) * 10, 62 + n * 102); put(W - 56 - (n % 2) * 10, 62 + n * 102); }
  g.fillStyle = colours[1];
  g.textBaseline = 'top';
  g.textAlign = 'left';
  const left = 170;
  const wide = W - left * 2;
  g.font = `52px ${hand}`;
  if (at.to.trim()) g.fillText(lines(g, fill(G.dear, { name: at.to.trim() }), wide, 1)[0], left, 165);
  // Each line the user broke stays a line; the letters grow smaller when there are many.
  const paragraphs = (size: number) => { g.font = `${size}px ${hand}`; return at.words.split('\n').flatMap((p) => (p.trim() ? lines(g, p, wide, 9) : [''])); };
  const size = [56, 48, 40, 34].find((s) => paragraphs(s).length * s * 1.45 <= 390) ?? 34;
  const said = paragraphs(size).slice(0, 8);
  said.forEach((line, n) => g.fillText(line, left, 250 + n * size * 1.45));
  if (at.from.trim()) { g.font = `46px ${hand}`; g.textAlign = 'right'; g.fillText(lines(g, at.from.trim(), wide, 1)[0], W - left, H - 195); }
}

/** A card to send someone (plan-2.1.md K142): a pattern, a few words, saved as a picture. What was written stays while the app is open. */
/** `start`: whom it is for and how it begins, when it comes from their birthday (plan-2.1.md K434). */
export function showGreeting(api: LamplightApi, start: Partial<typeof last> = {}) {
  Object.assign(last, start);
  const at = last;
  const canvas = el('canvas.greeting-picture', { width: W, height: H, role: 'img', 'aria-label': G.title }) as HTMLCanvasElement;
  const said = el('span.hint', { role: 'status' });
  let busy = false;
  let again = false;
  const paint = async () => {
    last = at;
    if (busy) { again = true; return; }
    busy = true;
    do { again = false; await draw(canvas, at); } while (again);
    busy = false;
  };
  const chips = <T extends string>(of: readonly T[], names: Record<T, string>, label: string, on: () => T, pick: (v: T) => void) => {
    const all = of.map((v) => el('button.kind-chip', { type: 'button', onclick: () => { pick(v); mark(); void paint(); } }, names[v]));
    const mark = () => all.forEach((b, i) => b.setAttribute('aria-pressed', String(of[i] === on())));
    mark();
    return el('div.kind-chips', { role: 'group', 'aria-label': label }, ...all);
  };
  const line = (key: 'to' | 'from', label: string) => { const box = el('input', { type: 'text', maxlength: 24, value: at[key], placeholder: label, 'aria-label': label, oninput: () => { at[key] = box.value; void paint(); } }) as HTMLInputElement; return box; };
  const words = el('textarea', { rows: 3, maxlength: GREETING_CHARS, placeholder: G.words, 'aria-label': G.words, oninput: () => { at.words = words.value; void paint(); } }) as HTMLTextAreaElement;
  words.value = at.words;
  replaceOpen(el('div.card.paper.greeting-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, G.title), canvas,
    el('div.card-scroll', {}, chips(PATTERNS, G.patterns, G.pattern, () => at.pattern, (v) => (at.pattern = v)), chips(Object.keys(PAPERS) as Paper[], G.papers, G.paper, () => at.paper, (v) => (at.paper = v)),
      el('div.greeting-lines', {}, line('to', G.to), line('from', G.from)), words,
      el('div.try-row', {}, el('span.hint', {}, G.start), ...G.starts.map((s) => el('button.try-chip', { type: 'button', onclick: () => { words.value = at.words = s; void paint(); words.focus(); } }, s)))),
    el('div.actions', {}, said, el('button.default', { type: 'button', onclick: async () => { await paint(); if (await api.exportPicture(canvas.toDataURL('image/png'), at.to.trim() ? fill(G.file, { name: at.to.trim() }) : G.title)) said.textContent = G.saved; } }, G.save))));
  void paint();
}

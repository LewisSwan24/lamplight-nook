import type { Season } from '../../shared/growth';
import { fill, strings } from '../../shared/i18n';
import { FIELD, fieldStars, linesLit, starAt, tonight, traced, type ConstellationId } from '../../shared/stars';
import { el } from './dom';
import { closeButton, closePanel, replaceOpen } from './panels';

/**
 * Through the belfry's telescope (plan-2.0.md J46): a card with the season's night sky, its pixels drawn as wide as
 * the card. Click a star and it lights; two lit stars of a figure join up, and a figure with every star lit is named, with
 * a line about it, and the first night goes into the town's record. Figures found on an earlier night are already drawn.
 */
const NIGHT = ['#0b1230', '#1a2650'];
const LINE = 'rgba(170, 200, 255, 0.85)';
const LIT = '#ffe9a8';

type StarsWords = { title: string; intro: string; tonight: string; found: string; first: string; done: string; all: string; names: Record<ConstellationId, string>; about: Record<ConstellationId, string> };
export type StarsState = { season: Season; say: string; up: { id: ConstellationId; lit: number[]; traced: boolean; stars: { x: number; y: number }[] }[] };

export function showStars(at: { season: Season; calm: boolean }, deps: { found: ConstellationId[]; keep: (id: ConstellationId) => Promise<boolean> }): { state: () => StarsState } {
  const W = strings.ui.stars as unknown as StarsWords;
  const up = tonight(at.season);
  const field = fieldStars(at.season);
  const lit = new Map<ConstellationId, number[]>(up.map((c) => [c.id, deps.found.includes(c.id) ? c.stars.map((_, i) => i) : []]));
  const canvas = el('canvas.stars-sky', { width: FIELD.width, height: FIELD.height }) as HTMLCanvasElement;
  const labels = el('div.stars-labels', {});
  const say = el('p.stars-say', { 'aria-live': 'polite' }, W.intro);
  const about = el('p.stars-about', {});
  const chips = el('div.stars-tonight', {});
  const done = el('button.primary.stars-done', { type: 'button', onclick: () => closePanel() }, W.done);
  const card = el('div.card.paper.stars-card', { 'data-season': at.season },
    closeButton(),
    el('div.card-title', {}, W.title),
    el(`div.stars-view${at.calm ? '.calm' : ''}`, {}, canvas, labels),
    say, about, chips,
    el('div.stars-buttons', {}, done));
  const g = canvas.getContext('2d')!;
  let twinkle = 0;

  const draw = () => {
    const sky = g.createLinearGradient(0, 0, 0, FIELD.height);
    sky.addColorStop(0, NIGHT[0]);
    sky.addColorStop(1, NIGHT[1]);
    g.fillStyle = sky;
    g.fillRect(0, 0, FIELD.width, FIELD.height);
    field.forEach((p, n) => {
      g.fillStyle = `rgba(220, 228, 255, ${p.b ? 0.75 : (at.calm || (n + twinkle) % 7 ? 0.4 : 0.15)})`;
      g.fillRect(p.x, p.y, 1, 1);
    });
    g.strokeStyle = LINE;
    g.lineWidth = 1;
    for (const c of up) for (const [a, b] of linesLit(c.id, lit.get(c.id)!)) {
      g.beginPath();
      g.moveTo(c.stars[a].x + 0.5, c.stars[a].y + 0.5);
      g.lineTo(c.stars[b].x + 0.5, c.stars[b].y + 0.5);
      g.stroke();
    }
    for (const c of up) c.stars.forEach((p, i) => {
      const on = lit.get(c.id)!.includes(i);
      if (on) {
        g.fillStyle = 'rgba(255, 220, 140, 0.3)';
        g.fillRect(p.x - 2, p.y - 1, 5, 3);
        g.fillRect(p.x - 1, p.y - 2, 3, 5);
      }
      g.fillStyle = on ? LIT : '#f4f6ff';
      const r = p.b - 1;
      g.fillRect(p.x - r, p.y, r * 2 + 1, 1);
      g.fillRect(p.x, p.y - r, 1, r * 2 + 1);
    });
  };

  const label = (id: ConstellationId) => {
    const c = up.find((u) => u.id === id)!;
    const x = Math.min(...c.stars.map((p) => p.x));
    const y = Math.max(...c.stars.map((p) => p.y));
    labels.append(el('span.stars-label', { 'data-id': id, style: `left:${(x / FIELD.width) * 100}%;top:${((y + 8) / FIELD.height) * 100}%` }, W.names[id]));
  };
  const showChips = () => chips.replaceChildren(el('span', {}, W.tonight),
    ...up.map((c) => el(`span.stars-chip${traced(c.id, lit.get(c.id)!) ? '.found' : ''}`, { 'data-id': c.id }, W.names[c.id])));
  const allFound = () => up.every((c) => traced(c.id, lit.get(c.id)!));

  for (const c of up) if (deps.found.includes(c.id)) label(c.id);
  if (allFound()) say.textContent = W.all;
  showChips();
  draw();

  canvas.addEventListener('click', async (e) => {
    const box = canvas.getBoundingClientRect();
    const hit = starAt(at.season, ((e.clientX - box.left) / box.width) * FIELD.width, ((e.clientY - box.top) / box.height) * FIELD.height);
    if (!hit) return;
    const had = lit.get(hit.id)!;
    if (traced(hit.id, had)) {
      say.textContent = W.names[hit.id];
      about.textContent = W.about[hit.id];
      return;
    }
    if (!had.includes(hit.i)) had.push(hit.i);
    draw();
    if (!traced(hit.id, had)) return;
    label(hit.id);
    showChips();
    const first = await deps.keep(hit.id);
    say.textContent = fill(W.found, { name: W.names[hit.id] }) + (first ? ` ${W.first}` : '') + (allFound() ? ` ${W.all}` : '');
    about.textContent = W.about[hit.id];
  });
  if (!at.calm) {
    const timer = window.setInterval(() => {
      if (!card.isConnected) return window.clearInterval(timer);
      twinkle++;
      draw();
    }, 500);
  }

  replaceOpen(card);
  done.focus();
  return {
    state: () => ({
      season: at.season, say: [say.textContent, about.textContent].filter(Boolean).join(' '),
      up: up.map((c) => ({ id: c.id, lit: [...lit.get(c.id)!], traced: traced(c.id, lit.get(c.id)!), stars: c.stars.map(({ x, y }) => ({ x, y })) })),
    }),
  };
}

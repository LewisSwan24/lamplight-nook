import { FISH_IDS, type Catch, type FishId } from '../../shared/fishing';
import { fill, strings } from '../../shared/i18n';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const T = strings.ui.tank;
const F = strings.ui.fishing.fish;
const W = 192;
const H = 96;
const SAND = 84;
const MOST_EACH = 3;

/** How each kind is drawn: its length and height, back, belly and fins, how fast it goes and how deep it likes to be (0 the top, 1 the sand). */
const LOOK: Record<FishId, { l: number; h: number; back: string; belly: string; fin: string; speed: number; deep: number }> = {
  crucian: { l: 13, h: 7, back: '#7d8a5c', belly: '#d8d3a4', fin: '#6a7449', speed: 8, deep: 0.6 }, bleak: { l: 10, h: 3, back: '#8fb0bd', belly: '#eef6f7', fin: '#7ea0ad', speed: 20, deep: 0.15 },
  carp: { l: 17, h: 8, back: '#8a6a3c', belly: '#e0c27f', fin: '#a5502e', speed: 7, deep: 0.7 }, loach: { l: 12, h: 2, back: '#6e5a34', belly: '#b89d63', fin: '#5b4a2b', speed: 5, deep: 1 },
  catfish: { l: 18, h: 6, back: '#4c4a52', belly: '#a9a3a0', fin: '#3b3940', speed: 5, deep: 0.95 }, perch: { l: 14, h: 6, back: '#5d7b78', belly: '#d9e3d8', fin: '#4b6562', speed: 11, deep: 0.45 },
  mandarin: { l: 14, h: 7, back: '#8c7a2f', belly: '#e3d68b', fin: '#5f5220', speed: 9, deep: 0.55 }, goldcarp: { l: 16, h: 8, back: '#e08a1e', belly: '#ffd978', fin: '#f2b13c', speed: 7, deep: 0.35 },
};
type Swimmer = { id: FishId; x: number; y: number; to: { x: number; y: number }; right: boolean; tail: number; full: number };

/** The tank at home (plan-2.1.md K94): what has been caught off the dock swims in it, three of a kind at most. A click drops a pinch of food; a click on a fish says what it is. */
export function showTank(caught: readonly Catch[]) {
  const calm = document.body.classList.contains('reduce-motion');
  const canvas = el('canvas.tank', { width: W, height: H, role: 'img', 'aria-label': fill(T.alt, { fish: caught.map((c) => F[c.id].name).join(strings.app.listSeparator) || T.nobody }) }) as HTMLCanvasElement;
  const g = canvas.getContext('2d')!;
  const said = el('p', { role: 'status' }, caught.length ? T.hint : T.empty);
  const near = (id: FishId) => 10 + LOOK[id].deep * (SAND - 18);
  const place = (id: FishId) => ({ x: 14 + Math.random() * (W - 28), y: Math.max(8, Math.min(SAND - 4, near(id) + (Math.random() - 0.5) * 26)) });
  const fish: Swimmer[] = caught.flatMap((c) => Array.from({ length: Math.min(c.n, MOST_EACH) }, () => { const at = place(c.id); return { id: c.id, ...at, to: place(c.id), right: Math.random() > 0.5, tail: Math.random() * 6, full: 0 }; }));
  let food: { x: number; y: number }[] = [];
  let bubbles = [30, 104, 160].map((x, i) => ({ x, y: 20 + i * 24 }));

  const body = (f: Swimmer) => {
    const k = LOOK[f.id];
    const [x, y] = [Math.round(f.x), Math.round(f.y)];
    const dir = f.right ? 1 : -1;
    // A row at a time, longest in the middle; the back is dark and the belly light.
    for (let r = 0; r < k.h; r++) {
      const off = Math.abs(r - (k.h - 1) / 2) / (k.h / 2);
      const half = Math.round((k.l / 2) * Math.sqrt(1 - off * off * 0.8));
      g.fillStyle = r < k.h / 2 ? k.back : k.belly;
      g.fillRect(x - half, y - Math.floor(k.h / 2) + r, half * 2, 1);
    }
    g.fillStyle = k.fin;
    const wag = Math.round(Math.sin(f.tail));
    const tx = x - dir * Math.round(k.l / 2);
    for (let i = 0; i < 4; i++) g.fillRect(tx - dir * (i + 1), y - Math.ceil((i + 1) * k.h / 9) + wag, 1, Math.max(1, Math.round(((i + 1) * k.h) / 4.5)));
    if (k.h > 4) g.fillRect(x - 2, y - Math.floor(k.h / 2) - 1, 5, 1);
    if (f.id === 'mandarin' || f.id === 'perch') for (let i = -1; i < 3; i++) g.fillRect(x + i * 3, y - 2, 1, 3);
    if (f.id === 'catfish' || f.id === 'loach') g.fillRect(x + dir * Math.round(k.l / 2), y + 1, dir * 3, 1);
    g.fillStyle = '#1b1712';
    g.fillRect(x + dir * (Math.round(k.l / 2) - 3), y - 1, 1, 1);
  };
  const paint = (t: number) => {
    g.fillStyle = '#6fa9b8';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#86bccb';
    g.fillRect(0, 0, W, 14);
    g.fillStyle = '#d6eef2';
    g.fillRect(0, 3, W, 1);
    g.fillStyle = '#d9bf8c';
    g.fillRect(0, SAND, W, H - SAND);
    g.fillStyle = '#b89a63';
    for (let i = 0; i < 34; i++) g.fillRect((i * 29) % W, SAND + 2 + ((i * 7) % 9), 2, 1);
    g.fillStyle = '#7a7f86';
    g.fillRect(128, SAND - 7, 16, 8);
    g.fillRect(131, SAND - 10, 9, 4);
    g.fillStyle = '#4f8a4a';
    for (const [x, tall] of [[18, 40], [24, 28], [170, 46], [176, 30], [96, 18]] as const) for (let i = 0; i < tall; i++) g.fillRect(x + Math.round(Math.sin(i / 6 + (calm ? 0 : t / 900)) * 2), SAND - i, 2, 1);
    for (const f of fish) body(f);
    g.fillStyle = '#7a4a22';
    for (const p of food) g.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
    g.strokeStyle = '#d6eef2';
    for (const b of bubbles) g.strokeRect(Math.round(b.x) + 0.5, Math.round(b.y) + 0.5, 2, 2);
  };
  const move = (dt: number) => {
    for (const p of food) p.y = Math.min(SAND, p.y + 7 * dt);
    bubbles = bubbles.map((b) => (b.y < 5 ? { x: b.x, y: SAND - 4 } : { ...b, y: b.y - 11 * dt }));
    for (const f of fish) {
      f.full = Math.max(0, f.full - dt);
      const bite = f.full ? undefined : [...food].sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y))[0];
      const to = bite ?? f.to;
      const [dx, dy] = [to.x - f.x, to.y - f.y];
      const far = Math.hypot(dx, dy);
      if (far < 2) {
        // Eaten: not hungry again for a while, so that the slow ones get some.
        if (bite) { food = food.filter((p) => p !== bite); f.full = 4; } else f.to = place(f.id);
        continue;
      }
      const v = LOOK[f.id].speed * (bite ? 1.8 : 1) * dt;
      f.x += (dx / far) * Math.min(v, far);
      f.y += (dy / far) * Math.min(v, far) * 0.7;
      if (Math.abs(dx) > 1) f.right = dx > 0;
      f.tail += dt * (bite ? 14 : 7);
    }
  };
  const feed = (x: number) => {
    if (!fish.length || food.length > 30) return;
    food.push(...Array.from({ length: 5 }, () => ({ x: Math.max(4, Math.min(W - 4, x + (Math.random() - 0.5) * 14)), y: 5 + Math.random() * 3 })));
    said.textContent = T.fed;
    sfx('click');
  };
  const about = (id: FishId) => { const c = caught.find((x) => x.id === id)!; said.textContent = fill(T.about, { name: F[id].name, about: F[id].about, n: String(c.n) }); };
  canvas.addEventListener('click', (e) => {
    const box = canvas.getBoundingClientRect();
    const [x, y] = [((e.clientX - box.left) / box.width) * W, ((e.clientY - box.top) / box.height) * H];
    const on = fish.find((f) => Math.abs(f.x - x) < LOOK[f.id].l / 2 + 2 && Math.abs(f.y - y) < LOOK[f.id].h / 2 + 2);
    if (on) about(on.id);
    else feed(x);
  });
  replaceOpen(el('div.card.paper.tank-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, T.title), canvas, said,
    el('div.kind-chips', { role: 'group', 'aria-label': T.who }, ...FISH_IDS.flatMap((id) => { const c = caught.find((x) => x.id === id); return c ? [el('button.kind-chip', { type: 'button', onclick: () => about(id) }, `${F[id].name} ${c.n}`)] : []; })),
    el('div.actions', {}, el('button.default', { type: 'button', disabled: !fish.length, onclick: () => feed(W / 2) }, T.feed))));
  let last = performance.now();
  const step = (t: number) => {
    if (!canvas.isConnected) return;
    // Ten pictures a second is plenty for a tank, and easy on a laptop; with less motion asked for, two.
    if (t - last >= (calm ? 500 : 100)) { move(Math.min(0.5, (t - last) / 1000) * (calm ? 0.4 : 1)); last = t; paint(t); }
    requestAnimationFrame(step);
  };
  paint(0);
  requestAnimationFrame(step);
}

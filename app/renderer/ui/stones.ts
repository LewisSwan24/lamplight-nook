import { fill, strings } from '../../shared/i18n';
import { skips, STONES, type Skipping, type Stone } from '../../shared/stones';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const T = strings.ui.stones;
const SIZE = { w: 192, h: 72 };
const SHORE = 60;
const STONE: Record<Stone, string> = { slate: '#4a5566', pebble: '#a89a86', brick: '#a5482a', shell: '#f1dcc8' };

/**
 * Skipping stones (plan-2.1.md K75): the first press sets how hard, the second how flat, and the stone goes. The river is
 * drawn here; with less motion asked for, the rings are simply there.
 */
export function showStones(api: LamplightApi, now: Skipping, rain: boolean) {
  let kept = now;
  let stone: Stone = 'slate';
  let step: 'ready' | 'power' | 'angle' | 'flying' = 'ready';
  let power = 0;
  let frame = 0;
  const calm = document.body.classList.contains('reduce-motion');
  const canvas = el('canvas.stone-river', { width: SIZE.w, height: SIZE.h, 'aria-hidden': 'true' }) as HTMLCanvasElement;
  const g = canvas.getContext('2d')!;
  const said = el('p', { role: 'status' }, rain ? T.rain : T.start);
  const best = el('p.hint');
  const needle = el('i.oven-needle');
  const gauge = el('div.stone-gauge', { 'aria-hidden': 'true' }, needle);
  const go = el('button.default', { type: 'button', onclick: () => press() }) as HTMLButtonElement;
  const slow = el('input', { type: 'checkbox' }) as HTMLInputElement;
  const paintBest = () => { best.textContent = kept.throws ? fill(T.best, { n: String(kept.best), all: String(kept.throws) }) : T.never; };
  const river = (rings: { x: number; age: number }[], at?: { x: number; y: number }) => {
    g.fillStyle = '#3f6f86';
    g.fillRect(0, 0, SIZE.w, SIZE.h);
    g.fillStyle = '#5b8ba0';
    for (let i = 0; i < 26; i++) g.fillRect((i * 37) % SIZE.w, 6 + ((i * 17) % (SHORE - 10)), 9, 1);
    g.fillStyle = '#c9b083';
    g.fillRect(0, SHORE + 4, SIZE.w, SIZE.h - SHORE - 4);
    g.strokeStyle = '#d8ecf2';
    for (const r of rings) {
      const y = waterAt(r.x);
      g.globalAlpha = Math.max(0.15, 1 - r.age / 9);
      g.strokeRect(r.x - 2 - r.age + 0.5, y - 1 - Math.floor(r.age / 3) + 0.5, 4 + r.age * 2, 2 + Math.floor(r.age / 3) * 2);
    }
    g.globalAlpha = 1;
    if (at) { g.fillStyle = STONE[stone]; g.fillRect(Math.round(at.x) - 2, Math.round(at.y) - 1, 4, 2); }
  };
  const waterAt = (x: number) => Math.round(SHORE - 8 - (x / SIZE.w) * 34);
  /** A needle going to and fro until the button is pressed. */
  let swing: ReturnType<typeof setInterval> | undefined;
  let value = 0;
  const swinging = () => {
    clearInterval(swing);
    const began = performance.now();
    const whole = slow.checked ? 5200 : 2400;
    swing = setInterval(() => {
      if (!gauge.isConnected) return clearInterval(swing);
      const t = ((performance.now() - began) % whole) / whole;
      value = (t < 0.5 ? t * 2 : 2 - t * 2) * 100;
      needle.style.left = `${value}%`;
    }, 30);
  };
  const press = () => {
    if (step === 'ready') { step = 'power'; said.textContent = T.power; go.textContent = T.setPower; swinging(); return; }
    if (step === 'power') { power = value; step = 'angle'; said.textContent = T.angle; go.textContent = T.throw; swinging(); return; }
    if (step !== 'angle') return;
    clearInterval(swing);
    step = 'flying';
    go.disabled = true;
    fly(skips(stone, power, value, rain));
  };
  const fly = (n: number) => {
    // Each hop is shorter than the one before; the last ring is where it goes under.
    const hops = Array.from({ length: n + 1 }, (_, i) => 0.86 ** i);
    const sum = hops.reduce((a, b) => a + b, 0);
    const far = Math.min(SIZE.w - 24, 40 + n * 12);
    const touch: number[] = [];
    let x = 14;
    for (const h of hops) { x += (h / sum) * far; touch.push(x); }
    if (calm) { river(touch.map((t) => ({ x: t, age: 4 }))); return void land(n); }
    let i = 0;
    let t = 0;
    const rings: { x: number; age: number }[] = [];
    clearInterval(frame);
    frame = window.setInterval(() => {
      if (!canvas.isConnected) return clearInterval(frame);
      const from = i ? touch[i - 1] : 14;
      t += 0.34;
      for (const r of rings) r.age++;
      const at = Math.min(1, t);
      const px = from + (touch[i] - from) * at;
      const high = Math.min(12, (touch[i] - from) * 0.5);
      river(rings.filter((r) => r.age < 10), { x: px, y: waterAt(px) - Math.sin(at * Math.PI) * high });
      if (t < 1) return;
      rings.push({ x: touch[i], age: 0 });
      sfx('click');
      i++;
      t = 0;
      if (i < touch.length) return;
      clearInterval(frame);
      river([...rings.filter((r) => r.age < 10)]);
      void land(n);
    }, 60);
  };
  const land = async (n: number) => {
    const record = n > kept.best;
    kept = (await api.throwStone(n)) ?? kept;
    if (record && n > 1) sfx('success');
    said.textContent = n ? fill(record ? T.record : T.landed[Math.min(T.landed.length - 1, Math.floor(n / 4))], { n: String(n) }) : T.sunk;
    paintBest();
    step = 'ready';
    go.disabled = false;
    go.textContent = T.again;
    go.focus();
  };
  const picks = STONES.map((s) => el('button.kind-chip', { type: 'button', 'aria-pressed': String(s === stone), title: T.about[s], onclick: () => {
    if (step !== 'ready') return;
    stone = s;
    picks.forEach((b, i) => b.setAttribute('aria-pressed', String(STONES[i] === s)));
    said.textContent = T.about[s];
  } }, T.stones[s]));
  river([]);
  paintBest();
  go.textContent = T.pick;
  replaceOpen(el('div.card.paper.stone-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, T.title), said, canvas, gauge,
    el('div.kind-chips', { role: 'group', 'aria-label': T.which }, ...picks), best, el('div.actions', {}, el('label.toggle', {}, slow, T.slow), go)));
  go.focus();
}

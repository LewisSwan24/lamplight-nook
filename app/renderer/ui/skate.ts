import type { Desk } from '../../shared/desk';
import { fill, strings } from '../../shared/i18n';
import { DRAWN, drawnAs, glide, POND, type Skater } from '../../shared/skating';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const K = strings.ui.skate;
type Colours = { coat: string; hat: string };
const YOU: Colours = { coat: '#b9503f', hat: '#f3e8d2' };
/** Who else is out: how they go round, and in what. */
const OTHERS = [{ rx: 78, ry: 36, s: 5200, at: 0, coat: '#4f6fa0', hat: '#2f3f52' }, { rx: 52, ry: 24, s: -7400, at: 2, coat: '#c99a3f', hat: '#6b4a2f' }, { rx: 92, ry: 45, s: 9800, at: 4, coat: '#5d7a4a', hat: '#e9dcb8' }] as const;
const SLOW = 5;

/** The pond in winter (plan-2.1.md K387): the skates leave a line, and somebody at the edge has something to say about it. */
export async function showSkate(api: LamplightApi, winter: boolean, synced: (desk: Desk) => void) {
  let { skated } = await api.desk();
  const canvas = el('canvas.pond', { width: POND.w, height: POND.h, tabindex: 0, role: 'img', 'aria-label': K.look }) as HTMLCanvasElement;
  const g = canvas.getContext('2d')!;
  /** The lines on the ice, kept on a sheet of their own. */
  const ice = el('canvas', { width: POND.w, height: POND.h }) as HTMLCanvasElement;
  const marks = ice.getContext('2d')!;
  const said = el('p', { role: 'status' }, winter ? K.about : K.thaw);
  const seen = el('p.hint');
  const calm = document.body.classList.contains('reduce-motion');
  let me: Skater = { x: POND.w / 2, y: POND.h / 2, vx: 0, vy: 0 };
  let to: { x: number; y: number } | null = null;
  const keys = new Set<string>();
  let line: { x: number; y: number }[] = [];
  let still = 0;
  const sweep = () => { marks.clearRect(0, 0, POND.w, POND.h); line = []; };
  const tellSeen = () => { const n = DRAWN.filter((d) => skated[d]); seen.textContent = n.length ? fill(K.seen, { list: n.map((d) => K.drawn[d]).join(strings.app.listSeparator) }) : ''; };
  const judge = async () => {
    const what = drawnAs(line);
    line = [];
    if (what === 'short') return;
    const says = K.says[what];
    said.textContent = says[Math.floor(Math.random() * says.length)];
    if (skated[what]) return;
    sfx('success');
    const desk = await api.changeDesk({ do: 'skated', what });
    if (desk) { synced(desk); skated = desk.skated; tellSeen(); }
  };
  const someone = (x: number, y: number, c: Colours, left: boolean, lean: number) => {
    const [px, py] = [Math.round(x), Math.round(y)];
    const box = (f: string, dx: number, dy: number, w: number, h: number) => { g.fillStyle = f; g.fillRect(px + (left ? -dx - w + 1 : dx), py + dy, w, h); };
    box('rgba(40, 60, 80, 0.25)', -3, 0, 7, 1);
    box('#3a322c', -2 - lean, -3, 1, 3); box('#3a322c', 1 + lean, -3, 1, 3); box('#dfe8ee', -3 - lean, 0, 3, 1); box('#dfe8ee', 1 + lean, 0, 3, 1);
    box(c.coat, -2, -8, 4, 5); box(c.coat, 2, -7, 2, 1); box('#e2b994', -1, -11, 3, 3); box(c.hat, -2, -12, 4, 2);
  };
  const paint = (now: number) => {
    g.fillStyle = '#dfe6ea'; g.fillRect(0, 0, POND.w, POND.h);
    // Snow on the bank, reeds, and the back wall of the bookshop.
    g.fillStyle = '#f4f7f8'; for (let i = 0; i < 40; i++) g.fillRect((i * 53) % POND.w, (i * 31) % POND.h, 7, 2);
    g.fillStyle = '#7a5a40'; g.fillRect(84, 0, 72, 5); g.fillStyle = '#e9c77a'; g.fillRect(96, 1, 7, 3); g.fillRect(136, 1, 7, 3);
    g.fillStyle = '#c3d8e2'; g.beginPath(); g.ellipse(POND.w / 2, POND.h / 2, POND.rx, POND.ry, 0, 0, 7); g.fill();
    g.fillStyle = '#d2e3ea'; g.beginPath(); g.ellipse(POND.w / 2, POND.h / 2 + 2, POND.rx - 5, POND.ry - 5, 0, 0, 7); g.fill();
    g.fillStyle = '#9a8450'; for (const x of [18, 22, 27, 212, 217, 223]) g.fillRect(x, 96 + ((x * 7) % 9), 1, 12);
    g.drawImage(ice, 0, 0);
    const all = [...(calm ? [] : OTHERS.map((o) => { const a = o.at + now / o.s; return { x: POND.w / 2 + Math.cos(a) * o.rx, y: POND.h / 2 + Math.sin(a) * o.ry, c: o as Colours, left: Math.sin(a) * Math.sign(o.s) > 0, lean: Math.floor(now / 500 + o.at) % 2 }; })), { x: me.x, y: me.y, c: YOU, left: me.vx < 0, lean: Math.hypot(me.vx, me.vy) > SLOW && !calm ? Math.floor(now / 260) % 2 : 0 }];
    for (const s of all.sort((a, b) => a.y - b.y)) someone(s.x, s.y, s.c, s.left, s.lean);
  };
  const place = (e: PointerEvent) => { const b = canvas.getBoundingClientRect(); to = { x: ((e.clientX - b.left) / b.width) * POND.w, y: ((e.clientY - b.top) / b.height) * POND.h }; };
  canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); place(e); canvas.focus(); });
  canvas.addEventListener('pointermove', (e) => { if (to) place(e); });
  for (const end of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(end, () => { to = null; });
  canvas.addEventListener('keydown', (e) => { if (e.key.startsWith('Arrow')) { e.preventDefault(); e.stopPropagation(); keys.add(e.key); } });
  canvas.addEventListener('keyup', (e) => keys.delete(e.key));
  canvas.addEventListener('blur', () => keys.clear());
  let was = performance.now();
  const tick = () => {
    if (!canvas.isConnected) return;
    const now = performance.now();
    const dt = Math.min(0.05, (now - was) / 1000);
    was = now;
    let [px, py] = [Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft')), Number(keys.has('ArrowDown')) - Number(keys.has('ArrowUp'))];
    if (to) { const [dx, dy] = [to.x - me.x, to.y - me.y]; const d = Math.hypot(dx, dy); [px, py] = d > 4 ? [dx / Math.max(d, 30), dy / Math.max(d, 30)] : [0, 0]; }
    if (winter) {
      const next = glide(me, px, py, dt);
      if (Math.hypot(next.vx, next.vy) > SLOW) {
        marks.strokeStyle = 'rgba(255, 255, 255, 0.85)'; marks.lineWidth = 1; marks.beginPath(); marks.moveTo(me.x, me.y); marks.lineTo(next.x, next.y); marks.stroke();
        line.push({ x: next.x, y: next.y });
        still = 0;
      } else if (line.length && (still += dt) > 0.8) void judge();
      me = next;
    }
    paint(now);
    requestAnimationFrame(tick);
  };
  tellSeen();
  replaceOpen(el('div.card.paper.film-card', { role: 'dialog', 'aria-label': K.title }, closeButton(), el('div.card-title', {}, K.title), said, canvas, seen,
    el('div.actions', {}, el('button', { type: 'button', disabled: !winter, onclick: () => { sweep(); said.textContent = K.swept; canvas.focus(); } }, K.sweep),
      el('button', { type: 'button', disabled: !winter, onclick: async () => { const c = el('canvas', { width: POND.w * 4, height: POND.h * 4 }) as HTMLCanvasElement; const b = c.getContext('2d')!; b.imageSmoothingEnabled = false; b.drawImage(canvas, 0, 0, c.width, c.height); if (await api.exportPicture(c.toDataURL('image/png'), K.title)) said.textContent = strings.ui.picture.saved; } }, strings.ui.picture.save))));
  canvas.focus();
  tick();
}

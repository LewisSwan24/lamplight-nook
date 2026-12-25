import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { offer } from './bench';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const D = strings.ui.drawOn;
const TOOLS = ['arrow', 'box', 'number', 'text', 'cover', 'blur'] as const;
type Tool = (typeof TOOLS)[number];
const COLOURS = ['#d5281b', '#f0b429', '#1f6fb2', '#2e8b57', '#111111', '#ffffff'] as const;
type Mark = { tool: Tool; x0: number; y0: number; x1: number; y1: number; colour: string; text?: string };
const LONGEST = 4000;
const PULLED: readonly Tool[] = ['arrow', 'box', 'cover', 'blur'];

/** Arrows, boxes, numbers and words on a picture, and what others should not see covered up (plan-2.1.md K329). All of it here on the computer. */
export function showDrawOn(api: LamplightApi, hand: (png: string) => void, first?: string) {
  const marks: Mark[] = [];
  let photo: HTMLCanvasElement | null = null;
  let name = D.title;
  let tool: Tool = 'arrow';
  let colour: string = COLOURS[0];
  let going: Mark | null = null;
  /** Where the keys have got to, when it is drawn without a mouse. */
  let pen = { x: 0, y: 0, shown: false };
  const said = el('p.hint', { role: 'status' }, D.about);
  const file = el('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/bmp', 'aria-label': strings.ui.picture.pick }) as HTMLInputElement;
  const canvas = el('canvas.draw-on-picture', { tabindex: 0, hidden: true, role: 'img', 'aria-label': D.picture }) as HTMLCanvasElement;
  const words = el('input', { type: 'text', maxlength: 60, placeholder: D.words, 'aria-label': D.words, hidden: true }) as HTMLInputElement;
  const unit = () => Math.max(1, Math.max(canvas.width, canvas.height) / 900);
  const paint = (g: CanvasRenderingContext2D, m: Mark, number: number) => {
    const k = unit();
    const [x, y, w, h] = [Math.min(m.x0, m.x1), Math.min(m.y0, m.y1), Math.abs(m.x1 - m.x0), Math.abs(m.y1 - m.y0)];
    const edge = m.colour === '#ffffff' ? '#111111' : '#ffffff';
    g.lineJoin = g.lineCap = 'round';
    // A line of the other colour round it, so that it is seen on anything.
    const twice = (path: () => void, wide: number) => { for (const [c, l] of [[edge, wide + 3 * k], [m.colour, wide]] as const) { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); path(); g.stroke(); } };
    if (m.tool === 'arrow') {
      const a = Math.atan2(m.y1 - m.y0, m.x1 - m.x0);
      const l = Math.min(26 * k, Math.hypot(w, h) * 0.6);
      twice(() => { g.moveTo(m.x0, m.y0); g.lineTo(m.x1, m.y1); for (const s of [-1, 1]) { g.moveTo(m.x1, m.y1); g.lineTo(m.x1 - Math.cos(a + s * 0.5) * l, m.y1 - Math.sin(a + s * 0.5) * l); } }, 5 * k);
    } else if (m.tool === 'box') twice(() => g.rect(x, y, w, h), 4 * k);
    else if (m.tool === 'number') {
      g.fillStyle = edge; g.beginPath(); g.arc(m.x0, m.y0, 19 * k, 0, Math.PI * 2); g.fill();
      g.fillStyle = m.colour; g.beginPath(); g.arc(m.x0, m.y0, 17 * k, 0, Math.PI * 2); g.fill();
      g.fillStyle = edge; g.font = `bold ${20 * k}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(String(number), m.x0, m.y0 + k);
    } else if (m.tool === 'text') {
      g.font = `bold ${26 * k}px "Microsoft YaHei", "Segoe UI", sans-serif`; g.textAlign = 'left'; g.textBaseline = 'middle';
      g.strokeStyle = edge; g.lineWidth = 6 * k; g.strokeText(m.text!, m.x0, m.y0);
      g.fillStyle = m.colour; g.fillText(m.text!, m.x0, m.y0);
    } else if (m.tool === 'cover') { g.fillStyle = m.colour; g.fillRect(x, y, w, h); }
    else if (w >= 1 && h >= 1) {
      // Large squares, each the one colour of what is under it.
      const s = Math.max(12 * k, Math.min(w, h) / 6);
      const small = document.createElement('canvas');
      small.width = Math.max(1, Math.round(w / s));
      small.height = Math.max(1, Math.round(h / s));
      small.getContext('2d')!.drawImage(g.canvas, x, y, w, h, 0, 0, small.width, small.height);
      g.imageSmoothingEnabled = false;
      g.drawImage(small, x, y, w, h);
      g.imageSmoothingEnabled = true;
    }
  };
  const draw = (clean = false) => {
    if (!photo) return;
    const g = canvas.getContext('2d')!;
    g.drawImage(photo, 0, 0);
    let n = 0;
    for (const m of [...marks, ...(going ? [going] : [])]) paint(g, m, m.tool === 'number' ? ++n : n);
    if (pen.shown && !clean) { const k = unit(); g.strokeStyle = '#111111'; g.lineWidth = 2 * k; g.beginPath(); g.moveTo(pen.x - 14 * k, pen.y); g.lineTo(pen.x + 14 * k, pen.y); g.moveTo(pen.x, pen.y - 14 * k); g.lineTo(pen.x, pen.y + 14 * k); g.stroke(); }
    undo.disabled = clear.disabled = !marks.length;
  };
  const begin = (x: number, y: number) => {
    if (tool === 'text' && !words.value.trim()) { said.textContent = D.wordsFirst; words.focus(); return; }
    going = { tool, x0: x, y0: y, x1: x, y1: y, colour, ...(tool === 'text' ? { text: words.value.trim() } : {}) };
    if (!PULLED.includes(tool)) end();
  };
  const end = () => {
    if (!going) return;
    // A click where something is to be pulled open leaves nothing.
    if (!PULLED.includes(going.tool) || Math.hypot(going.x1 - going.x0, going.y1 - going.y0) > 6 * unit()) marks.push(going);
    going = null;
    draw();
  };
  const at = (e: PointerEvent) => { const b = canvas.getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * canvas.width, ((e.clientY - b.top) / b.height) * canvas.height] as const; };
  canvas.addEventListener('pointerdown', (e) => { if (e.button) return; pen.shown = false; canvas.setPointerCapture(e.pointerId); begin(...at(e)); });
  canvas.addEventListener('pointermove', (e) => { if (!going) return; [going.x1, going.y1] = at(e); draw(); });
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', () => { going = null; draw(); });
  canvas.addEventListener('keydown', (e) => {
    const by = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.key];
    if (by) {
      e.preventDefault();
      const step = Math.max(canvas.width, canvas.height) * (e.shiftKey ? 0.004 : 0.02);
      pen = { x: Math.min(canvas.width, Math.max(0, pen.x + by[0] * step)), y: Math.min(canvas.height, Math.max(0, pen.y + by[1] * step)), shown: true };
      if (going) [going.x1, going.y1] = [pen.x, pen.y];
      return draw();
    }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (going) end(); else begin(pen.x, pen.y); }
    if (e.key === 'Escape' && going) { e.stopPropagation(); going = null; draw(); }
  });
  const chips = <V extends string>(list: readonly V[], label: string, on: () => V, set: (v: V) => void, make: (v: V) => HTMLElement) => {
    const all = list.map((v) => { const b = make(v); b.addEventListener('click', () => { set(v); mark(); }); return b; });
    const mark = () => all.forEach((b, i) => b.setAttribute('aria-pressed', String(list[i] === on())));
    mark();
    return el('div.kind-chips', { role: 'group', 'aria-label': label }, ...all);
  };
  const undo = el('button', { type: 'button', disabled: true, onclick: () => { marks.pop(); draw(); } }, D.undo) as HTMLButtonElement;
  const clear = el('button', { type: 'button', disabled: true, onclick: () => { marks.length = 0; draw(); } }, D.clear) as HTMLButtonElement;
  const png = () => { pen.shown = false; draw(true); return canvas.toDataURL('image/png'); };
  const bar = el('div', { hidden: true },
    chips(TOOLS, D.tool, () => tool, (v) => { tool = v; words.hidden = v !== 'text'; said.textContent = D.hows[v]; if (v === 'text') words.focus(); }, (v) => el('button.kind-chip', { type: 'button' }, D.tools[v])),
    chips(COLOURS, D.colour, () => colour as (typeof COLOURS)[number], (v) => { colour = v; }, (v) => el('button.draw-on-colour', { type: 'button', style: `background:${v}`, 'aria-label': D.colours[COLOURS.indexOf(v)], title: D.colours[COLOURS.indexOf(v)] })), words);
  const actions = el('div.actions', { hidden: true }, undo, clear, el('button', { type: 'button', 'data-hands': '', onclick: () => hand(png()) }, strings.ui.flatten.hand),
    offer(el('button.default', { type: 'button', onclick: async () => { if (await api.exportPicture(png(), name)) { said.textContent = strings.ui.picture.saved; sfx('success'); } } }, strings.ui.picture.save), () => png(), () => name));
  // One that is here already, from another card (K340).
  if (first) setTimeout(() => void open(new File([Uint8Array.from(atob(first.slice(first.indexOf(',') + 1)), (c) => c.charCodeAt(0))], `${strings.ui.screenshot.file}.png`)));
  const open = async (f: File | undefined) => {
    const bitmap = f && await createImageBitmap(f).catch(() => null);
    if (!f || !bitmap) return void (said.textContent = strings.ui.picture.cannot);
    const k = Math.min(1, LONGEST / Math.max(bitmap.width, bitmap.height));
    photo = el('canvas', { width: Math.max(1, Math.round(bitmap.width * k)), height: Math.max(1, Math.round(bitmap.height * k)) }) as HTMLCanvasElement;
    const g = photo.getContext('2d')!;
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, photo.width, photo.height);
    g.drawImage(bitmap, 0, 0, photo.width, photo.height);
    bitmap.close();
    canvas.width = photo.width;
    canvas.height = photo.height;
    name = fill(D.file, { name: f.name.replace(/\.[^.]+$/, '') });
    marks.length = 0;
    pen = { x: canvas.width / 2, y: canvas.height / 2, shown: false };
    canvas.hidden = bar.hidden = actions.hidden = false;
    said.textContent = D.hows[tool];
    draw();
    canvas.focus();
  };
  file.addEventListener('change', () => void open(file.files?.[0]));
  replaceOpen(el('div.card.paper.draw-on-card', { role: 'dialog', onpaste: (e: ClipboardEvent) => {
    const f = Array.from(e.clipboardData?.files ?? []).find((x) => x.type.startsWith('image/'));
    if (f) { e.preventDefault(); void open(f); }
  } }, closeButton(), el('div.card-title', {}, D.title), file, bar, said, el('div.card-scroll', {}, canvas), actions));
  file.focus();
}

import { flatSize, flatten, whiten, type Point } from '../../shared/flatten';
import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { offer } from './bench';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const L = strings.ui.flatten;
/** The photograph is worked on no larger than this: enough to read small print, and done in a moment. */
const PHOTO_MOST = 3000;
const SHEET_MOST = 2400;

/** A photographed sheet laid flat (plan-2.1.md K294): four corners to put where the paper's are. `hand` gives what came of it to the staff. */
export function showFlatten(api: LamplightApi, hand: (png: string) => void, copy: (png: string) => void) {
  let photo: HTMLCanvasElement | null = null;
  let name = '';
  let made = '';
  /** Within the photograph, 0 to 1 both ways. */
  let corners: Point[] = [];
  const said = el('p.hint', { role: 'status' }, L.about);
  const file = el('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/bmp', 'aria-label': strings.ui.picture.pick }) as HTMLInputElement;
  const white = el('input', { type: 'checkbox', checked: true }) as HTMLInputElement;
  const stage = el('div.flatten-stage', { hidden: true });
  const out = el('div.flatten-out');
  const place = (dot: HTMLElement, p: Point) => { dot.style.left = `${p.x * 100}%`; dot.style.top = `${p.y * 100}%`; };
  const edge = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  edge.setAttribute('viewBox', '0 0 100 100');
  edge.setAttribute('preserveAspectRatio', 'none');
  const line = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
  edge.append(line);
  const drawEdge = () => line.setAttribute('points', corners.map((p) => `${p.x * 100},${p.y * 100}`).join(' '));
  const inside = (n: number) => Math.min(1, Math.max(0, n));
  const dots = L.corners.map((label, i) => {
    const dot: HTMLElement = el('button.flatten-dot', { type: 'button', 'aria-label': label, title: label,
      onpointerdown: (e: PointerEvent) => dot.setPointerCapture(e.pointerId),
      onpointermove: (e: PointerEvent) => {
        if (!dot.hasPointerCapture(e.pointerId)) return;
        const box = stage.getBoundingClientRect();
        corners[i] = { x: inside((e.clientX - box.left) / box.width), y: inside((e.clientY - box.top) / box.height) };
        place(dot, corners[i]);
        drawEdge();
      },
      onkeydown: (e: KeyboardEvent) => {
        const by = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.key];
        if (!by) return;
        e.preventDefault();
        const step = e.shiftKey ? 0.02 : 0.004;
        corners[i] = { x: inside(corners[i].x + by[0] * step), y: inside(corners[i].y + by[1] * step) };
        place(dot, corners[i]);
        drawEdge();
      } });
    return dot;
  });
  const go = el('button.default', { type: 'button', hidden: true, onclick: () => {
    if (!photo) return;
    const at = corners.map((p) => ({ x: p.x * photo!.width, y: p.y * photo!.height }));
    const { w, h } = flatSize(at, SHEET_MOST);
    const canvas = el('canvas', { width: w, height: h, role: 'img', 'aria-label': L.title }) as HTMLCanvasElement;
    const g = canvas.getContext('2d')!;
    const sheet = g.createImageData(w, h);
    flatten(photo.getContext('2d')!.getImageData(0, 0, photo.width, photo.height), at, sheet);
    if (white.checked) whiten(sheet);
    g.putImageData(sheet, 0, 0);
    made = canvas.toDataURL('image/png');
    said.textContent = fill(L.done, { w: String(w), h: String(h) });
    out.replaceChildren(canvas, el('div.actions', {}, offer(el('button', { type: 'button', onclick: async () => { if (await api.exportPicture(made, name)) said.textContent = strings.ui.picture.saved; } }, L.save), () => made, () => name),
      el('button', { type: 'button', onclick: () => copy(made) }, strings.ui.copyOut.title), el('button', { type: 'button', 'data-hands': '', onclick: () => hand(made) }, L.hand)));
    canvas.scrollIntoView({ block: 'nearest' });
  } }, L.go);
  file.addEventListener('change', async () => {
    const f = file.files?.[0];
    const bitmap = f && await createImageBitmap(f).catch(() => null);
    if (!f || !bitmap) return void (said.textContent = strings.ui.picture.cannot);
    const k = Math.min(1, PHOTO_MOST / Math.max(bitmap.width, bitmap.height));
    photo = el('canvas', { width: Math.round(bitmap.width * k), height: Math.round(bitmap.height * k), 'aria-hidden': 'true' }) as HTMLCanvasElement;
    photo.getContext('2d', { willReadFrequently: true })!.drawImage(bitmap, 0, 0, photo.width, photo.height);
    bitmap.close();
    name = f.name.replace(/\.[^.]+$/, '');
    corners = [{ x: 0.08, y: 0.08 }, { x: 0.92, y: 0.08 }, { x: 0.92, y: 0.92 }, { x: 0.08, y: 0.92 }];
    dots.forEach((d, i) => place(d, corners[i]));
    drawEdge();
    stage.replaceChildren(photo, edge, ...dots);
    stage.hidden = go.hidden = whiteRow.hidden = false;
    out.replaceChildren();
    said.textContent = L.drag;
    dots[0].focus();
  });
  const whiteRow = el('label.toggle', { hidden: true }, white, L.white);
  replaceOpen(el('div.card.paper.flatten-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, L.title), file, said, el('div.card-scroll', {}, stage, whiteRow, go, out)));
  file.focus();
}

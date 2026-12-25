import { strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { handIn, picksText } from './picks';

const M = strings.ui.markUp;
type Ring = { points: [number, number][]; ask: string };
const MOST = 12;
const LONGEST = 1800;

/**
 * Drawing on a work's picture to say what to change (plan-2.1.md K188): each ring has a number and a line of its own, and
 * the picture goes along with them. `back` shows the picture as it was.
 */
export function markUp(api: LamplightApi, work: { id: string; title: string }, src: string, back: () => void): HTMLElement {
  const rings: Ring[] = [];
  let going: Ring | null = null;
  const canvas = el('canvas.markup-picture', { role: 'img', 'aria-label': M.about }) as HTMLCanvasElement;
  const picture = new Image();
  const list = el('ol.picks');
  const said = el('span.hint', { role: 'status' }, M.about);
  const go = el('button.default', { type: 'button', disabled: true, onclick: () => void send() }, strings.ui.picks.go) as HTMLButtonElement;
  const place = ({ points }: Ring) => {
    const middle = (i: 0 | 1) => points.reduce((n, p) => n + p[i], 0) / points.length;
    const third = (v: number, all: number) => Math.min(2, Math.floor((v / all) * 3));
    return M.places[third(middle(1), canvas.height)][third(middle(0), canvas.width)];
  };
  const draw = () => {
    const g = canvas.getContext('2d')!;
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.drawImage(picture, 0, 0, canvas.width, canvas.height);
    const k = Math.max(1, canvas.width / 700);
    g.lineJoin = g.lineCap = 'round';
    [...rings, ...(going ? [going] : [])].forEach(({ points }, i) => {
      // Red on white, so that it is seen on any colour.
      for (const [colour, wide] of [['#ffffff', 7 * k], ['#d5281b', 4 * k]] as const) {
        g.strokeStyle = colour;
        g.lineWidth = wide;
        g.beginPath();
        points.forEach(([x, y], n) => (n ? g.lineTo(x, y) : g.moveTo(x, y)));
        g.stroke();
      }
      const top = points.reduce((a, b) => (b[1] < a[1] ? b : a));
      const [x, y, r] = [Math.min(canvas.width - 14 * k, Math.max(14 * k, top[0])), Math.max(14 * k, top[1] - 6 * k), 12 * k];
      g.fillStyle = '#d5281b';
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#ffffff';
      g.font = `bold ${15 * k}px sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(String(i + 1), x, y);
    });
  };
  const ready = () => { go.disabled = !rings.length || rings.some((r) => !r.ask.trim()); };
  const drawList = () => {
    list.replaceChildren(...rings.map((r) => {
      const ask = el('input', { type: 'text', maxlength: 300, value: r.ask, placeholder: strings.ui.picks.how, 'aria-label': place(r), oninput: () => { r.ask = ask.value; ready(); }, onkeydown: (e: KeyboardEvent) => { if (e.key.startsWith('Arrow')) e.stopPropagation(); } }) as HTMLInputElement;
      return el('li', {}, el('span.hint', {}, place(r)), el('div', {}, ask, el('button.link', { type: 'button', 'aria-label': strings.ui.picks.drop, onclick: () => { rings.splice(rings.indexOf(r), 1); draw(); drawList(); } }, '\u00D7')));
    }));
    ready();
  };
  const at = (e: PointerEvent): [number, number] => { const b = canvas.getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * canvas.width, ((e.clientY - b.top) / b.height) * canvas.height]; };
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button || !picture.complete) return;
    if (rings.length >= MOST) { said.textContent = M.full; return; }
    canvas.setPointerCapture(e.pointerId);
    going = { points: [at(e)], ask: '' };
  });
  canvas.addEventListener('pointermove', (e) => { if (!going) return; going.points.push(at(e)); draw(); });
  const stop = () => {
    if (!going) return;
    const [xs, ys] = [going.points.map((p) => p[0]), going.points.map((p) => p[1])];
    // A click makes a ring by itself; anything longer is what was drawn.
    if (Math.max(...xs) - Math.min(...xs) + Math.max(...ys) - Math.min(...ys) < canvas.width / 60) {
      const [x, y] = going.points[0];
      const r = canvas.width / 16;
      going.points = Array.from({ length: 33 }, (_, i) => [x + Math.cos((i / 32) * Math.PI * 2) * r, y + Math.sin((i / 32) * Math.PI * 2) * r]);
    }
    rings.push(going);
    going = null;
    draw();
    drawList();
    Array.from(list.querySelectorAll('input')).at(-1)?.focus();
  };
  canvas.addEventListener('pointerup', stop);
  canvas.addEventListener('pointercancel', stop);
  const send = async () => {
    go.disabled = true;
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png'));
    const kept = blob && await api.pasteMaterial(new Uint8Array(await blob.arrayBuffer()), []);
    sfx('click');
    handIn(work.id, work.title, picksText(rings.map((r) => ({ quote: place(r), ask: r.ask }))), () => {}, kept?.items[0]?.path);
  };
  picture.onload = () => {
    const k = Math.min(1, LONGEST / Math.max(picture.naturalWidth, picture.naturalHeight));
    canvas.width = Math.round(picture.naturalWidth * k);
    canvas.height = Math.round(picture.naturalHeight * k);
    draw();
  };
  picture.src = src;
  return el('div.markup', {}, el('div.markup-head', {}, said, el('button.link', { type: 'button', onclick: back }, M.back)), canvas, list, go);
}

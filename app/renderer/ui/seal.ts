import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const S = strings.ui.seal;
const SIDE = 480;
const HAN = /[\u3400-\u9fff]/;
/** As it was last cut, while the app is open. */
const job = { text: '', white: false, worn: 2, font: 'li', seed: 1 };
const FONTS = { li: '"LiSu", "STLiti", "KaiTi", serif', kai: '"KaiTi", "STKaiti", serif', song: '"SimSun", "Songti SC", Georgia, serif' };

/** Chinese goes down the columns from the right, as on a seal; other letters go in lines. */
export function columns(text: string): string[][] {
  const letters = [...text.replace(/\s+/g, HAN.test(text) ? '' : ' ').trim()].slice(0, 9);
  if (!HAN.test(text)) { const words = letters.join('').split(' '); return words.map((w) => [w]); }
  const cols = letters.length <= 2 ? 1 : letters.length <= 6 ? 2 : 3;
  const each = Math.ceil(letters.length / cols);
  // Three letters stand as one large and two small, the way a name of three is cut: the surname alone on the right.
  return letters.length === 3 ? [[letters[0]], letters.slice(1)] : Array.from({ length: cols }, (_, i) => letters.slice(i * each, (i + 1) * each)).filter((c) => c.length);
}
function cut(c: HTMLCanvasElement) {
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.clearRect(0, 0, SIDE, SIDE);
  const red = '#b2281f';
  const m = 14;
  g.fillStyle = red;
  if (job.white) { g.beginPath(); g.roundRect(m, m, SIDE - 2 * m, SIDE - 2 * m, 22); g.fill(); }
  else { g.lineWidth = 20; g.strokeStyle = red; g.beginPath(); g.roundRect(m + 10, m + 10, SIDE - 2 * m - 20, SIDE - 2 * m - 20, 18); g.stroke(); }
  const cols = columns(job.text);
  const inner = SIDE - 2 * (m + (job.white ? 26 : 38));
  const from = (SIDE - inner) / 2;
  const han = HAN.test(job.text);
  // White letters are cut out of the red, so whatever the seal is put on shows through.
  g.globalCompositeOperation = job.white ? 'destination-out' : 'source-over';
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  g.font = `${han ? '' : 'bold '}200px ${han ? FONTS[job.font as keyof typeof FONTS] : 'Georgia, serif'}`;
  const put = (t: string, x: number, y: number, w: number, h: number) => {
    const s = g.measureText(t);
    const [tw, th] = [s.actualBoundingBoxLeft + s.actualBoundingBoxRight, s.actualBoundingBoxAscent + s.actualBoundingBoxDescent];
    // Filled out to its place, though never pulled further than looks like the letter it is.
    let [kx, ky] = [(w * 0.92) / tw, (h * 0.92) / th];
    kx = Math.min(kx, ky * 1.7);
    ky = Math.min(ky, kx * 1.9);
    g.save();
    g.translate(x + w / 2, y + h / 2);
    g.scale(kx, ky);
    g.fillText(t, (s.actualBoundingBoxLeft - s.actualBoundingBoxRight) / 2, (s.actualBoundingBoxAscent - s.actualBoundingBoxDescent) / 2);
    g.restore();
  };
  if (han) cols.forEach((col, i) => { const w = inner / cols.length; col.forEach((t, j) => put(t, from + inner - (i + 1) * w, from + (j * inner) / col.length, w, inner / col.length)); });
  else cols.forEach(([t], i) => put(t, from, from + (i * inner) / cols.length, inner, inner / cols.length));
  g.globalCompositeOperation = 'destination-out';
  let h = (job.seed * 2654435761) >>> 0;
  const chance = () => { h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; h = (h ^ (h >>> 13)) >>> 0; return h / 4294967296; };
  // Chips along the edge, and places where the paste did not take.
  for (let i = 0; i < job.worn * 22; i++) { const [at, side, r] = [chance() * SIDE, Math.floor(chance() * 4), 2 + chance() * 3 * job.worn]; g.beginPath(); g.arc(side === 0 ? m : side === 1 ? SIDE - m : at, side === 2 ? m : side === 3 ? SIDE - m : at, r, 0, 7); g.fill(); }
  for (let i = 0; i < job.worn * 260; i++) { g.beginPath(); g.arc(chance() * SIDE, chance() * SIDE, 0.6 + chance() * 1.3, 0, 7); g.fill(); }
  g.globalCompositeOperation = 'source-over';
}

/** A seal with a name or a few words on it (plan-2.1.md K361), for the corner of a picture or a letter. */
export function showSeal(api: LamplightApi) {
  const said = el('p.hint', { role: 'status' }, S.about);
  const canvas = el('canvas.seal-look', { width: SIDE, height: SIDE, role: 'img', 'aria-label': S.look }) as HTMLCanvasElement;
  const text = el('input', { type: 'text', maxlength: 24, value: job.text, placeholder: S.hint, 'aria-label': S.text, oninput: () => { job.text = text.value; draw(); } }) as HTMLInputElement;
  const pick = <T extends string>(label: string, all: Record<T, string>, now: T, set: (v: T) => void) => { const s = el('select', { 'aria-label': label, onchange: () => { set(s.value as T); draw(); } }, ...(Object.keys(all) as T[]).map((k) => el('option', { value: k, selected: k === now }, all[k]))) as HTMLSelectElement; return el('label', {}, label, ' ', s); };
  const worn = el('input', { type: 'range', min: 0, max: 5, value: job.worn, 'aria-label': S.worn, oninput: () => { job.worn = Number(worn.value); draw(); } }) as HTMLInputElement;
  const draw = () => { cut(canvas); for (const b of [save, copyIt]) b.disabled = !job.text.trim(); canvas.classList.toggle('empty', !job.text.trim()); };
  const save = el('button.default', { type: 'button', onclick: async () => { if (await api.exportPicture(canvas.toDataURL('image/png'), fill(S.file, { text: job.text.trim() }))) { said.textContent = strings.ui.picture.saved; sfx('success'); } } }, strings.ui.cutOut.save) as HTMLButtonElement;
  const copyIt = el('button', { type: 'button', onclick: async () => { if (await api.copyPicture(canvas.toDataURL('image/png'))) said.textContent = strings.ui.askWork.copied; } }, strings.ui.cutOut.copy) as HTMLButtonElement;
  draw();
  replaceOpen(el('div.card.paper', { role: 'dialog' }, closeButton(), el('div.card-title', {}, S.title), said, el('div.card-scroll', {}, text,
    el('div.split-whose', {}, pick(S.kind, S.kinds, job.white ? 'white' : 'red', (v) => { job.white = v === 'white'; }), pick(S.font, S.fonts, job.font as keyof typeof S.fonts, (v) => { job.font = v; })),
    el('label.cutout-most', {}, S.worn, worn), canvas),
  el('div.actions', {}, el('button', { type: 'button', onclick: () => { job.seed++; draw(); } }, S.again), copyIt, save)));
  text.focus();
}

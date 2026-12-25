import { fill, strings } from '../../shared/i18n';
import { gridPieces, GRIDS_OF, pageCuts, rowsBusy, type Piece } from '../../shared/cutpic';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const C = strings.ui.cutPic;
/** Height to width of a page. */
const PAGES = [['a4', 297 / 210], ['phone', 16 / 9], ['three', 4 / 3], ['square', 1]] as const;
const PIECES = 60;

/** A picture cut into a grid, or a long one into pages where nothing is written (plan-2.1.md K330). */
export function showCutPic(api: LamplightApi) {
  let bitmap: ImageBitmap | null = null;
  let name = '';
  let pieces: Piece[] = [];
  let square = false;
  const said = el('p.hint', { role: 'status' }, C.about);
  const file = el('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/bmp', 'aria-label': strings.ui.picture.pick }) as HTMLInputElement;
  const look = el('div.cut-look', { hidden: true });
  const how = el('select', { 'aria-label': C.how, onchange: () => cut() },
    ...GRIDS_OF.map(([c, r]) => el('option', { value: `${c}x${r}` }, fill(C.grid, { c: String(c), r: String(r) }))),
    ...PAGES.map(([id]) => el('option', { value: id }, C.pages[id]))) as HTMLSelectElement;
  const squareBox = el('input', { type: 'checkbox', onchange: () => { square = squareBox.checked; cut(); } }) as HTMLInputElement;
  const squareRow = el('label.toggle', {}, squareBox, C.square);
  /** The part that is cut up: all of it, or the middle square. */
  const whole = () => { const b = bitmap!; const s = Math.min(b.width, b.height); return square && how.value === '3x3' ? { x: Math.floor((b.width - s) / 2), y: Math.floor((b.height - s) / 2), w: s, h: s } : { x: 0, y: 0, w: b.width, h: b.height }; };
  const cut = () => {
    if (!bitmap) return;
    squareRow.hidden = how.value !== '3x3';
    const all = whole();
    const page = PAGES.find(([id]) => id === how.value);
    if (page) {
      // Looked at no wider than this: enough to tell writing from paper.
      const w = Math.min(400, all.w);
      const canvas = el('canvas', { width: w, height: all.h }) as HTMLCanvasElement;
      const g = canvas.getContext('2d', { willReadFrequently: true })!;
      g.drawImage(bitmap, 0, 0, w, all.h);
      const busy = new Float32Array(all.h);
      // A long picture is read in strips.
      for (let y = 0; y < all.h; y += 2000) { const h = Math.min(2000, all.h - y); busy.set(rowsBusy(g.getImageData(0, y, w, h).data, w, h), y); }
      const at = pageCuts(busy, Math.max(50, Math.round(all.w * page[1])));
      pieces = at.slice(1).map((to, i) => ({ x: 0, y: at[i], w: all.w, h: to - at[i] }));
    } else {
      const [c, r] = how.value.split('x').map(Number);
      pieces = gridPieces(all.w, all.h, c, r).map((p) => ({ ...p, x: p.x + all.x, y: p.y + all.y }));
    }
    const many = pieces.length > PIECES;
    pieces = pieces.slice(0, PIECES);
    said.textContent = fill(many ? C.many : C.now, { n: String(pieces.length) });
    // Side by side as they lie in the picture, or page after page.
    const cols = page ? Math.min(4, pieces.length) : Number(how.value.split('x')[0]);
    look.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;
    look.replaceChildren(...pieces.map((p, i) => {
      const k = Math.min(1, 240 / Math.max(p.w, p.h));
      const small = el('canvas', { width: Math.max(1, Math.round(p.w * k)), height: Math.max(1, Math.round(p.h * k)), role: 'img', 'aria-label': fill(C.piece, { n: String(i + 1) }) }) as HTMLCanvasElement;
      small.getContext('2d')!.drawImage(bitmap!, p.x, p.y, p.w, p.h, 0, 0, small.width, small.height);
      return small;
    }));
    look.hidden = false;
    save.disabled = false;
  };
  const save = el('button.default', { type: 'button', disabled: true, onclick: async () => {
    if (!bitmap || !(await api.picturesInto())) return;
    save.disabled = true;
    let kept = 0;
    for (const [i, p] of pieces.entries()) {
      const canvas = el('canvas', { width: p.w, height: p.h }) as HTMLCanvasElement;
      canvas.getContext('2d')!.drawImage(bitmap, p.x, p.y, p.w, p.h, 0, 0, p.w, p.h);
      if (await api.pictureInto(canvas.toDataURL('image/png'), `${name} ${String(i + 1).padStart(2, '0')}`)) kept++;
      said.textContent = fill(C.saving, { n: String(i + 1), all: String(pieces.length) });
    }
    save.disabled = false;
    said.textContent = fill(C.saved, { n: String(kept) });
    sfx('success');
    void api.picturesDone();
  } }, C.save) as HTMLButtonElement;
  file.addEventListener('change', async () => {
    const f = file.files?.[0];
    const next = f && await createImageBitmap(f).catch(() => null);
    if (!f || !next) return void (said.textContent = strings.ui.picture.cannot);
    bitmap?.close();
    bitmap = next;
    name = f.name.replace(/\.[^.]+$/, '');
    // A picture more than twice as tall as it is wide is meant for pages.
    how.value = next.height > next.width * 2 ? 'a4' : '3x3';
    cut();
  });
  replaceOpen(el('div.card.paper.cut-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, C.title), file, el('div', {}, el('label', {}, C.how, ' ', how), ' ', squareRow), said, el('div.card-scroll', {}, look), el('div.actions', {}, save)));
  file.focus();
}

import { sizeWords } from '../../shared/folders';
import { gifOf } from '../../shared/gif';
import { fill, locale, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const M = strings.ui.movingPic;
const MOST = 60;
const WIDTHS = [240, 320, 480, 640] as const;

/** The bytes as the address of a picture, a stretch at a time: all at once is more than a call can take. */
function dataOf(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i += 32_768) s += String.fromCharCode(...bytes.subarray(i, i + 32_768));
  return `data:image/gif;base64,${btoa(s)}`;
}

/** Pictures one after the other in a file that moves by itself (plan-2.1.md K347). `first`: some that are here already, such as from a video. */
export function showMovingPic(api: LamplightApi, first: HTMLCanvasElement[] = [], each = 60) {
  let frames: HTMLCanvasElement[] = first;
  let made = '';
  let run = 0;
  const said = el('p.hint', { role: 'status' }, M.about);
  const file = el('input', { type: 'file', multiple: true, accept: 'image/png,image/jpeg,image/webp,image/bmp', 'aria-label': M.pick }) as HTMLInputElement;
  const hold = el('input', { type: 'range', min: 5, max: 300, step: 5, value: each, 'aria-label': M.hold, onchange: () => void make() }) as HTMLInputElement;
  const wide = el('select', { 'aria-label': M.wide, onchange: () => void make() }, ...WIDTHS.map((w) => el('option', { value: w, selected: w === 480 }, fill(M.dots, { n: String(w) })))) as HTMLSelectElement;
  const back = el('input', { type: 'checkbox', onchange: () => void make() }) as HTMLInputElement;
  const look = el('img.moving-look', { alt: M.look }) as HTMLImageElement;
  const strip = el('ol.wall-strip');
  const make = async () => {
    const mine = ++run;
    made = '';
    save.disabled = true;
    how.hidden = !frames.length;
    strip.replaceChildren(...frames.map((c, i) => {
      const small = el('canvas', { width: 72, height: 54, role: 'img', 'aria-label': fill(M.one, { n: String(i + 1) }) }) as HTMLCanvasElement;
      const k = Math.max(72 / c.width, 54 / c.height);
      small.getContext('2d')!.drawImage(c, (72 - c.width * k) / 2, (54 - c.height * k) / 2, c.width * k, c.height * k);
      return el('li', {}, small, el('span', {}, el('button.link', { type: 'button', disabled: !i, 'aria-label': fill(M.earlier, { n: String(i + 1) }), onclick: () => { [frames[i - 1], frames[i]] = [frames[i], frames[i - 1]]; void make(); } }, '\u2190'),
        el('button.link', { type: 'button', 'aria-label': fill(M.away, { n: String(i + 1) }), onclick: () => { frames.splice(i, 1); void make(); } }, '\u00D7')));
    }));
    if (frames.length < 2) return void (said.textContent = frames.length ? M.two : M.about);
    said.textContent = M.making;
    // The card shows first what it is doing.
    await new Promise((r) => setTimeout(r, 60));
    if (mine !== run) return;
    const w = Number(wide.value);
    const h = Math.max(1, Math.round((w * frames[0].height) / frames[0].width));
    const c = el('canvas', { width: w, height: h }) as HTMLCanvasElement;
    const g = c.getContext('2d', { willReadFrequently: true })!;
    g.imageSmoothingQuality = 'high';
    const data = frames.map((f) => {
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, w, h);
      const k = Math.min(w / f.width, h / f.height);
      g.drawImage(f, (w - f.width * k) / 2, (h - f.height * k) / 2, f.width * k, f.height * k);
      return { data: g.getImageData(0, 0, w, h).data, hold: Number(hold.value) };
    });
    // There and back again, without the two ends twice.
    const bytes = gifOf(w, h, back.checked ? [...data, ...data.slice(1, -1).reverse()] : data);
    made = dataOf(bytes);
    look.src = made;
    save.disabled = false;
    said.textContent = fill(M.now, { n: String(frames.length), size: sizeWords(bytes.length) });
  };
  file.addEventListener('change', async () => {
    for (const f of Array.from(file.files ?? []).sort((a, b) => a.name.localeCompare(b.name, locale(), { numeric: true }))) {
      if (frames.length >= MOST) break;
      const b = await createImageBitmap(f).catch(() => null);
      if (!b) continue;
      const k = Math.min(1, 640 / b.width);
      const c = el('canvas', { width: Math.max(1, Math.round(b.width * k)), height: Math.max(1, Math.round(b.height * k)) }) as HTMLCanvasElement;
      c.getContext('2d')!.drawImage(b, 0, 0, c.width, c.height);
      b.close();
      frames.push(c);
    }
    file.value = '';
    void make();
  });
  const save = el('button.default', { type: 'button', disabled: true, onclick: async () => { if (made && await api.exportPicture(made, M.file)) { said.textContent = strings.ui.picture.saved; sfx('success'); } } }, strings.ui.picture.save) as HTMLButtonElement;
  const how = el('div', { hidden: true }, strip, el('label.slip-blank', {}, el('span', {}, M.hold), hold), el('div', {}, el('label', {}, M.wide, ' ', wide), ' ', el('label.toggle', {}, back, M.back)), look);
  replaceOpen(el('div.card.paper.moving-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, M.title), file, said, el('div.card-scroll', {}, how), el('div.actions', {}, el('button.link', { type: 'button', onclick: () => { frames = []; void make(); } }, M.clear), save)));
  if (frames.length) void make(); else file.focus();
}

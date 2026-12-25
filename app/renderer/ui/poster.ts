import { fill, locale, strings } from '../../shared/i18n';
import { dotsPerInch, EDGE, LAP, posterOf, SHEET_SIZES, type Poster, type SheetSize } from '../../shared/poster';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { safe } from './dayprint';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const P = strings.ui.poster;
const ACROSS = [2, 3, 4, 5, 6];
const LONGEST = 7000;

/** Each sheet with its own part of the picture, a mark at the corners of what the next one covers, and which it is. */
function pages(p: Poster, photo: string): string {
  const [w, h] = [p.w - 2 * EDGE, p.h - 2 * EDGE];
  return `<!DOCTYPE html><html lang="${locale()}"><meta charset="utf-8"><title>${safe(P.title)}</title><style>
@page { size: ${p.w}mm ${p.h}mm; margin: 0; }
* { box-sizing: border-box; } html, body { margin: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.sheet { position: relative; width: ${p.w}mm; height: ${p.h}mm; overflow: hidden; page-break-after: always; } .sheet:last-child { page-break-after: auto; }
.part { position: absolute; left: ${EDGE}mm; top: ${EDGE}mm; width: ${w}mm; height: ${h}mm; background: #fff url("${photo}") no-repeat; background-size: ${p.wide.toFixed(2)}mm ${p.high.toFixed(2)}mm; }
.lap { position: absolute; border: 0 dashed #888; } .no { position: absolute; left: ${EDGE}mm; bottom: 2mm; font: 8pt sans-serif; color: #777; }
</style>${p.at.map((s) => `<div class="sheet"><div class="part" style="background-position:-${s.x.toFixed(2)}mm -${s.y.toFixed(2)}mm"></div>${s.col < p.cols - 1 ? `<div class="lap" style="left:${EDGE + w - LAP}mm;top:0;height:${EDGE - 1}mm;border-left-width:.3mm"></div>` : ''}${s.row < p.rows - 1 ? `<div class="lap" style="top:${EDGE + h - LAP}mm;left:0;width:${EDGE - 1}mm;border-top-width:.3mm"></div>` : ''}<div class="no">${safe(fill(P.which, { r: String(s.row + 1), c: String(s.col + 1) }))}</div></div>`).join('')}</html>`;
}

/** A picture made into a poster out of ordinary sheets of paper (plan-2.1.md K344). */
export function showPoster(api: LamplightApi) {
  let photo: HTMLCanvasElement | null = null;
  let name = '';
  const said = el('p.hint', { role: 'status' }, P.about);
  const file = el('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/bmp', 'aria-label': strings.ui.picture.pick }) as HTMLInputElement;
  const pick = (label: string, names: [string, string][]) => el('select', { 'aria-label': label, onchange: () => draw() }, ...names.map(([v, n]) => el('option', { value: v }, n))) as HTMLSelectElement;
  const across = pick(P.across, ACROSS.map((n) => [String(n), fill(P.sheets, { n: String(n) })]));
  const size = pick(P.size, (Object.keys(SHEET_SIZES) as SheetSize[]).map((s) => [s, s.toUpperCase()]));
  const look = el('canvas.poster-look', { role: 'img', 'aria-label': P.look }) as HTMLCanvasElement;
  const now = () => posterOf(photo!.width / photo!.height, Number(across.value), size.value as SheetSize);
  const draw = () => {
    if (!photo) return;
    const p = now();
    const [w, h] = [p.cols * (p.w - 2 * EDGE - LAP) + LAP, p.rows * (p.h - 2 * EDGE - LAP) + LAP];
    const k = 640 / Math.max(w, h);
    look.width = Math.round(w * k);
    look.height = Math.round(h * k);
    const g = look.getContext('2d')!;
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, look.width, look.height);
    g.drawImage(photo, 0, 0, p.wide * k, p.high * k);
    for (const [c, off] of [['#ffffff', 0], ['#b5472f', 5]] as const) {
      g.strokeStyle = c;
      g.setLineDash([5, 5]);
      g.lineDashOffset = off;
      for (const s of p.at) g.strokeRect(s.x * k + 0.5, s.y * k + 0.5, (p.w - 2 * EDGE) * k - 1, (p.h - 2 * EDGE) * k - 1);
    }
    const dpi = dotsPerInch(p, photo.width);
    said.textContent = [fill(P.now, { n: String(p.cols * p.rows), w: String(Math.round(p.wide / 10)), h: String(Math.round(p.high / 10)) }), dpi < 70 ? P.soft : ''].filter(Boolean).join(' ');
  };
  const save = el('button.default', { type: 'button', disabled: true, onclick: async () => {
    save.disabled = true;
    const ok = await api.printPage(pages(now(), photo!.toDataURL('image/jpeg', 0.92)), `${name} ${P.file}`).catch(() => false);
    save.disabled = false;
    if (ok) { said.textContent = P.saved; sfx('success'); }
  } }, strings.ui.labels.save) as HTMLButtonElement;
  file.addEventListener('change', async () => {
    const f = file.files?.[0];
    const bitmap = f && await createImageBitmap(f).catch(() => null);
    if (!f || !bitmap) return void (said.textContent = strings.ui.picture.cannot);
    const k = Math.min(1, LONGEST / Math.max(bitmap.width, bitmap.height));
    photo = el('canvas', { width: Math.max(1, Math.round(bitmap.width * k)), height: Math.max(1, Math.round(bitmap.height * k)) }) as HTMLCanvasElement;
    const g = photo.getContext('2d')!;
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, photo.width, photo.height);
    g.drawImage(bitmap, 0, 0, photo.width, photo.height);
    bitmap.close();
    name = f.name.replace(/\.[^.]+$/, '');
    save.disabled = how.hidden = false;
    draw();
  });
  const how = el('div', { hidden: true }, el('label', {}, P.across, ' ', across), ' ', el('label', {}, P.size, ' ', size), look);
  replaceOpen(el('div.card.paper.poster-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, P.title), file, el('div.card-scroll', {}, how), said, el('div.actions', {}, save)));
  file.focus();
}

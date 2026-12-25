import { fill, locale, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { safe } from './dayprint';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const P = strings.ui.photoSheet;
/** How many across and down a sheet. */
const WAYS = { one: [1, 1], two: [1, 2], four: [2, 2], six: [2, 3], nine: [3, 3], twenty: [4, 5] } as const;
type Way = keyof typeof WAYS;
const MOST = 120;
type Photo = { data: string; ratio: number; words: string };

function pages(photos: readonly Photo[], way: Way, title: string, words: boolean, whole: boolean): string {
  const [cols, rows] = WAYS[way];
  const each = cols * rows;
  const [w, h] = [(186 - (cols - 1) * 6) / cols, ((title ? 255 : 269) - (rows - 1) * 6) / rows];
  const sheets = Array.from({ length: Math.ceil(photos.length / each) }, (_, i) => photos.slice(i * each, (i + 1) * each));
  return `<!DOCTYPE html><html lang="${locale()}"><meta charset="utf-8"><title>${safe(title || P.title)}</title><style>
@page { size: A4; margin: 0; }
* { box-sizing: border-box; } html, body { margin: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { color: #2e2219; font: 10pt/1.35 'Microsoft YaHei', 'Segoe UI', sans-serif; }
section { width: 210mm; height: 296.5mm; padding: 13mm 12mm 0; overflow: hidden; page-break-after: always; } section:last-child { page-break-after: auto; }
h1 { height: 14mm; margin: 0; font-size: 15pt; font-weight: 600; white-space: nowrap; overflow: hidden; }
.grid { display: grid; grid-template-columns: repeat(${cols}, ${w.toFixed(2)}mm); gap: 6mm; }
figure { display: flex; flex-direction: column; width: ${w.toFixed(2)}mm; height: ${h.toFixed(2)}mm; margin: 0; }
img { flex: 1; min-height: 0; width: 100%; object-fit: ${whole ? 'contain' : 'cover'}; }
figcaption { flex: none; height: ${cols > 2 ? 6 : 8}mm; padding-top: 1.2mm; font-size: ${cols > 2 ? 8 : 10}pt; text-align: center; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
</style>${sheets.map((list) => `<section>${title ? `<h1>${safe(title)}</h1>` : ''}<div class="grid">${list.map((p) => `<figure><img src="${p.data}" alt="${safe(p.words)}">${words ? `<figcaption>${safe(p.words)}</figcaption>` : ''}</figure>`).join('')}</div></section>`).join('')}</html>`;
}

/** Photos set out on sheets of paper with a line under each (plan-2.1.md K346): for an album, a report, or to see them all at once. */
export function showPhotoSheet(api: LamplightApi) {
  let photos: Photo[] = [];
  let way: Way = 'four';
  const said = el('p.hint', { role: 'status' }, P.about);
  const file = el('input', { type: 'file', multiple: true, accept: 'image/png,image/jpeg,image/webp,image/bmp', 'aria-label': P.pick }) as HTMLInputElement;
  const title = el('input', { type: 'text', maxlength: 40, placeholder: P.heading, 'aria-label': P.heading, oninput: () => look() }) as HTMLInputElement;
  const words = el('input', { type: 'checkbox', checked: true, onchange: () => draw() }) as HTMLInputElement;
  const whole = el('input', { type: 'checkbox', checked: true, onchange: () => look() }) as HTMLInputElement;
  const list = el('ol.sheet-photos');
  const frame = el('iframe.sheet-look', { title: P.look, sandbox: '' }) as HTMLIFrameElement;
  let soon = 0;
  /** The first sheet, a moment after the last change. */
  const look = () => { clearTimeout(soon); soon = window.setTimeout(() => { const [c, r] = WAYS[way]; frame.srcdoc = pages(photos.slice(0, c * r), way, title.value.trim(), words.checked, whole.checked); }, 250); };
  const swap = (i: number, by: number) => { const j = i + by; if (j < 0 || j >= photos.length) return; [photos[i], photos[j]] = [photos[j], photos[i]]; draw(); };
  const draw = () => {
    const [c, r] = WAYS[way];
    list.replaceChildren(...photos.map((p, i) => el('li', {}, el('img', { src: p.data, alt: '' }),
      words.checked ? el('input', { type: 'text', maxlength: 60, value: p.words, 'aria-label': fill(P.words, { n: String(i + 1) }), oninput: (e: Event) => { p.words = (e.target as HTMLInputElement).value; look(); } }) : el('span', {}, p.words),
      el('button.link', { type: 'button', disabled: !i, 'aria-label': fill(P.earlier, { n: String(i + 1) }), onclick: () => swap(i, -1) }, '\u2191'),
      el('button.link', { type: 'button', disabled: i === photos.length - 1, 'aria-label': fill(P.later, { n: String(i + 1) }), onclick: () => swap(i, 1) }, '\u2193'),
      el('button.link', { type: 'button', 'aria-label': fill(P.away, { n: String(i + 1) }), onclick: () => { photos.splice(i, 1); draw(); } }, '\u00D7'))));
    how.hidden = save.disabled = false;
    if (!photos.length) { save.disabled = true; frame.hidden = true; } else frame.hidden = false;
    if (photos.length) said.textContent = fill(P.now, { n: String(photos.length), pages: String(Math.ceil(photos.length / (c * r))) });
    look();
  };
  const chips = (Object.keys(WAYS) as Way[]).map((v) => el('button.kind-chip', { type: 'button', 'aria-pressed': String(v === way), onclick: () => { way = v; chips.forEach((b, i) => b.setAttribute('aria-pressed', String(Object.keys(WAYS)[i] === v))); draw(); } }, fill(P.each, { n: String(WAYS[v][0] * WAYS[v][1]) }))) as HTMLButtonElement[];
  file.addEventListener('change', async () => {
    const picked = Array.from(file.files ?? []).sort((a, b) => a.name.localeCompare(b.name, locale(), { numeric: true }));
    for (const [i, f] of picked.entries()) {
      if (photos.length >= MOST) { said.textContent = fill(P.most, { n: String(MOST) }); break; }
      said.textContent = fill(P.reading, { n: String(i + 1), all: String(picked.length) });
      const b = await createImageBitmap(f).catch(() => null);
      if (!b) continue;
      // Sharp enough for a whole sheet when there are few, and small enough to have a hundred of.
      const k = Math.min(1, (picked.length > 12 ? 1100 : 2000) / Math.max(b.width, b.height));
      const c = el('canvas', { width: Math.max(1, Math.round(b.width * k)), height: Math.max(1, Math.round(b.height * k)) }) as HTMLCanvasElement;
      const g = c.getContext('2d')!;
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, c.width, c.height);
      g.imageSmoothingQuality = 'high';
      g.drawImage(b, 0, 0, c.width, c.height);
      photos.push({ data: c.toDataURL('image/jpeg', 0.86), ratio: b.width / b.height, words: f.name.replace(/\.[^.]+$/, '') });
      b.close();
    }
    file.value = '';
    draw();
  });
  const save = el('button.default', { type: 'button', disabled: true, onclick: async () => {
    save.disabled = true;
    const ok = await api.printPage(pages(photos, way, title.value.trim(), words.checked, whole.checked), title.value.trim() || P.file).catch(() => false);
    save.disabled = false;
    if (ok) { said.textContent = strings.ui.picture.saved; sfx('success'); }
  } }, strings.ui.labels.save) as HTMLButtonElement;
  const how = el('div', { hidden: true }, el('div.kind-chips', { role: 'group', 'aria-label': P.how }, ...chips), title, el('div', {}, el('label.toggle', {}, words, P.withWords), el('label.toggle', {}, whole, P.whole)), list, frame);
  replaceOpen(el('div.card.paper.sheet-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, P.title), file, said, el('div.card-scroll', {}, how), el('div.actions', {}, save)));
  file.focus();
}

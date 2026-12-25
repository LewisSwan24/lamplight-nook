import { fill, locale, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { safe } from './dayprint';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const F = strings.ui.foldBook;
type Leaf = { words: string; picture: string };
/** Where each of the eight goes on the sheet: the four above stand on their heads, so that it all comes right when folded. */
const ABOVE = [5, 4, 3, 2];
const BELOW = [6, 7, 8, 1];
/** As it was, while the app is open. */
let leaves: Leaf[] = Array.from({ length: 8 }, () => ({ words: '', picture: '' }));

function sheet(all: readonly Leaf[], lines: boolean): string {
  const one = (n: number, turned: boolean) => {
    const p = all[n - 1];
    const long = [...p.words].length;
    // Few words stand large, and the cover largest.
    const size = n === 1 ? (long > 24 ? 15 : 21) : long > 220 ? 7.5 : long > 120 ? 9 : long > 50 ? 11.5 : 15;
    return `<div class="leaf${turned ? ' turned' : ''}${n === 1 ? ' cover' : ''}"><div class="in">${p.picture ? `<img src="${p.picture}" alt="">` : ''}${p.words.trim() ? `<p style="font-size:${size}pt">${safe(p.words.trim()).replace(/\n/g, '<br>')}</p>` : ''}</div>${n > 1 && n < 8 ? `<span>${n - 1}</span>` : ''}</div>`;
  };
  return `<!DOCTYPE html><html lang="${locale()}"><meta charset="utf-8"><title>${safe(F.title)}</title><style>
@page { size: 297mm 210mm; margin: 0; }
* { box-sizing: border-box; } html, body { margin: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.sheet { position: relative; display: grid; grid-template-columns: repeat(4, 74.25mm); grid-template-rows: 104.9mm 104.9mm; width: 297mm; height: 209.8mm; overflow: hidden; }
.leaf { position: relative; overflow: hidden; padding: 8mm 7mm 9mm; color: #2e2219; font-family: "KaiTi", "STKaiti", Georgia, serif; } .turned { transform: rotate(180deg); }
.in { display: flex; flex-direction: column; justify-content: center; gap: 4mm; height: 100%; } img { flex: 0 1 auto; min-height: 0; max-width: 100%; max-height: 70%; margin: 0 auto; object-fit: contain; }
p { margin: 0; line-height: 1.5; text-align: center; overflow-wrap: anywhere; } .cover p { font-weight: 700; } span { position: absolute; left: 0; right: 0; bottom: 4mm; text-align: center; font-size: 7pt; color: #8a7a66; }
.fold { position: absolute; border: 0 dashed #c9bda8; } .cut { position: absolute; left: 74.25mm; width: 148.5mm; top: 104.8mm; border-top: .35mm solid #b5472f; }
</style><div class="sheet">${ABOVE.map((n) => one(n, true)).join('')}${BELOW.map((n) => one(n, false)).join('')}${lines ? `${[1, 2, 3].map((i) => `<div class="fold" style="left:${i * 74.25}mm;top:0;height:210mm;border-left-width:.2mm"></div>`).join('')}<div class="fold" style="top:104.9mm;left:0;width:297mm;border-top-width:.2mm"></div><div class="cut"></div>` : ''}</div></html>`;
}

/** Eight small pages out of one sheet of paper, with one cut (plan-2.1.md K355). */
export function showFoldBook(api: LamplightApi) {
  const said = el('p.hint', { role: 'status' }, F.about);
  const lines = el('input', { type: 'checkbox', checked: true, onchange: () => draw() }) as HTMLInputElement;
  const frame = el('div.fold-frame', {}, el('iframe', { title: F.look, sandbox: '' }));
  const look = frame.firstChild as HTMLIFrameElement;
  let soon = 0;
  const draw = () => { clearTimeout(soon); soon = window.setTimeout(() => { look.srcdoc = sheet(leaves, lines.checked); }, 250); };
  const pages = el('div.fold-pages');
  const fields = () => pages.replaceChildren(...leaves.map((p, i) => {
    const name = i === 0 ? F.cover : i === 7 ? F.back : fill(F.page, { n: String(i) });
    const words = el('textarea', { rows: 3, maxlength: 400, 'aria-label': fill(F.words, { page: name }), placeholder: i === 0 ? F.coverHint : '', oninput: () => { p.words = words.value; draw(); } }, p.words) as HTMLTextAreaElement;
    const file = el('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/bmp', hidden: true, onchange: async () => {
      const f = file.files?.[0];
      const b = f && await createImageBitmap(f).catch(() => null);
      if (!b) return void (said.textContent = strings.ui.picture.cannot);
      const k = Math.min(1, 1000 / Math.max(b.width, b.height));
      const c = el('canvas', { width: Math.max(1, Math.round(b.width * k)), height: Math.max(1, Math.round(b.height * k)) }) as HTMLCanvasElement;
      const g = c.getContext('2d')!;
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(b, 0, 0, c.width, c.height);
      b.close();
      p.picture = c.toDataURL('image/jpeg', 0.88);
      fields();
      draw();
    } }) as HTMLInputElement;
    return el('fieldset.fold-page', {}, el('legend', {}, name), words, file, p.picture ? el('img', { src: p.picture, alt: fill(F.picture, { page: name }) }) : null,
      el('button.link', { type: 'button', 'aria-label': `${name} ${p.picture ? F.drop : F.add}`, onclick: () => { if (p.picture) { p.picture = ''; fields(); draw(); } else file.click(); } }, p.picture ? F.drop : F.add));
  }));
  fields();
  draw();
  replaceOpen(el('div.card.paper.fold-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, F.title), said, el('div.card-scroll', {}, pages, el('label.toggle', {}, lines, F.lines), frame, el('ol.fold-how', {}, ...F.how.map((h) => el('li', {}, h)))),
    el('div.actions', {}, el('button.link', { type: 'button', onclick: () => { leaves = leaves.map(() => ({ words: '', picture: '' })); fields(); draw(); } }, F.clear),
      el('button.default', { type: 'button', onclick: async () => { if (await api.printPage(sheet(leaves, lines.checked), leaves[0].words.trim().split('\n')[0].slice(0, 30) || F.title)) { said.textContent = F.saved; sfx('success'); } } }, strings.ui.labels.save))));
}

import { fill, strings } from '../../shared/i18n';
import { DRAWN_AS, drawLines, LINES_MOST, type DrawnAs } from '../../shared/linesdrawn';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const L = strings.ui.linesDrawn;
/** What was written for each, while the app is open. */
const written: Record<DrawnAs, string> = { branches: '', time: '', steps: '' };
let as: DrawnAs = 'branches';

export async function svgPicture(svg: string, by = 2): Promise<string> {
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode();
  // A very long one is kept within what a canvas can hold.
  const k = Math.min(by, 12000 / Math.max(img.width, img.height));
  const canvas = el('canvas', { width: Math.round(img.width * k), height: Math.round(img.height * k) }) as HTMLCanvasElement;
  canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/png');
}

/** A few lines of writing drawn as a picture (plan-2.1.md K368), as they are typed. */
export function showLinesDrawn(api: LamplightApi, hand: (png: string) => void, start?: { as: DrawnAs; text: string }) {
  if (start) { as = start.as; written[as] = start.text; }
  const said = el('p.hint', { role: 'status' });
  const look = el('div.lines-look', { role: 'img', 'aria-label': L.look, tabindex: 0 });
  const text = el('textarea', { rows: 12, maxlength: 12_000, 'aria-label': L.text, spellcheck: false, oninput: () => { written[as] = text.value; soon(); }, onkeydown: (e: KeyboardEvent) => {
    // Tab sets a line in, and Shift with it out again; Escape first leaves the box to the keyboard.
    if (e.key !== 'Tab' || as !== 'branches') return;
    const from = text.value.lastIndexOf('\n', text.selectionStart - 1) + 1;
    const line = text.value.slice(from);
    if (e.shiftKey && !line.startsWith('  ')) return;
    e.preventDefault();
    const at = text.selectionStart;
    if (e.shiftKey) text.setRangeText('', from, from + 2); else text.setRangeText('  ', from, from);
    text.selectionStart = text.selectionEnd = Math.max(from, at + (e.shiftKey ? -2 : 2));
    written[as] = text.value;
    soon();
  } }) as HTMLTextAreaElement;
  let svg = '';
  let timer = 0;
  const soon = () => { clearTimeout(timer); timer = window.setTimeout(draw, 150); };
  const draw = () => {
    const any = text.value.trim();
    svg = drawLines(as, any ? text.value : L.examples[as]);
    // Only words made safe go into the drawing.
    look.innerHTML = svg;
    look.classList.toggle('empty', !any);
    said.textContent = text.value.split('\n').filter((l) => l.trim()).length > LINES_MOST ? fill(L.most, { n: String(LINES_MOST) }) : any ? L.how[as] : L.about;
    for (const b of [save, copy, give]) b.disabled = !any;
  };
  const kinds = DRAWN_AS.map((k) => el('button.kind-chip', { type: 'button', 'aria-pressed': String(k === as), onclick: () => { as = k; kinds.forEach((b, i) => b.setAttribute('aria-pressed', String(DRAWN_AS[i] === k))); show(); } }, L.kinds[k]));
  const show = () => { text.value = written[as]; text.placeholder = L.examples[as]; draw(); };
  const name = () => text.value.trim().split('\n')[0].replace(/^[#\-*\s]+/, '').slice(0, 30) || L.kinds[as];
  const save = el('button.default', { type: 'button', onclick: async () => { if (await api.exportPicture(await svgPicture(svg), name())) { said.textContent = strings.ui.picture.saved; sfx('success'); } } }, strings.ui.tableChart.save) as HTMLButtonElement;
  const copy = el('button', { type: 'button', onclick: async () => { if (await api.copyPicture(await svgPicture(svg))) said.textContent = strings.ui.askWork.copied; } }, strings.ui.cutOut.copy) as HTMLButtonElement;
  const give = el('button', { type: 'button', onclick: async () => hand(await svgPicture(svg)) }, strings.ui.flatten.hand) as HTMLButtonElement;
  show();
  replaceOpen(el('div.card.paper.lines-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, L.title), el('div.kind-chips', { role: 'group', 'aria-label': L.title }, ...kinds), said, el('div.card-scroll', {}, el('div.practice', {}, text, look)), el('div.actions', {}, give, copy, save)));
  text.focus();
}

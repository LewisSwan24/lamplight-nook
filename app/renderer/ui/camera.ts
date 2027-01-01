import { OWN_WORDS } from '../../shared/album';
import { fill, strings } from '../../shared/i18n';
import { el } from './dom';
import { closeButton, closePanel, replaceOpen } from './panels';

const P = strings.ui.camera;
/** The print: the picture three times its size on white card, with a strip under it for the words and the day. */
const PRINT = { scale: 3, edge: 30, strip: 104 };

/** The picture as a print to keep outside the shop, as PNG. */
async function print(png: string, words: string, day: string): Promise<string> {
  const img = new Image();
  img.src = png;
  await img.decode();
  const hand = getComputedStyle(document.documentElement).getPropertyValue('--hand') || 'serif';
  await document.fonts.load(`30px ${hand}`, words || day);
  const canvas = document.createElement('canvas');
  const [w, h] = [img.width * PRINT.scale, img.height * PRINT.scale];
  canvas.width = w + PRINT.edge * 2;
  canvas.height = h + PRINT.edge + PRINT.strip;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#fffdf7';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.imageSmoothingEnabled = false;
  g.drawImage(img, PRINT.edge, PRINT.edge, w, h);
  g.fillStyle = '#3b2a1e';
  g.textBaseline = 'middle';
  const y = PRINT.edge + h + PRINT.strip / 2;
  g.font = `20px ${hand}`;
  const dayWidth = g.measureText(day).width;
  g.fillText(day, canvas.width - PRINT.edge - dayWidth, y);
  // The words as large as fit beside the day.
  let size = 34;
  do g.font = `${size}px ${hand}`; while (g.measureText(words).width > w - dayWidth - 30 && --size > 14);
  g.fillText(words, PRINT.edge, y, w - dayWidth - 30);
  return canvas.toDataURL('image/png');
}

/** A picture just taken (plan-2.1.md K14): a word to go with it, then into the album, or out as a print, or thrown away. */
export function showPhoto(png: string, day: string, act: { keep: (words: string) => Promise<boolean>; save: (png: string, name: string) => Promise<boolean>; /** A photo of everyone instead (plan-2.1.md D45). */ together: () => void }) {
  const words = el('input', { type: 'text', maxlength: OWN_WORDS, placeholder: P.words, 'aria-label': P.words }) as HTMLInputElement;
  const said = el('div.hint', { role: 'status' });
  const keep = el('button.default', { type: 'submit' }, P.keep);
  const form = el('form.photo-form', {}, words, said, el('div.actions', {},
    el('button.link', { type: 'button', onclick: act.together }, strings.ui.groupPhoto.title),
    el('button', { type: 'button', onclick: () => closePanel() }, P.drop),
    el('button', { type: 'button', onclick: async () => { if (await act.save(await print(png, words.value.trim(), day), words.value.trim() || fill(P.file, { day }))) said.textContent = P.saved; } }, P.save),
    keep));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (await act.keep(words.value.trim())) return closePanel();
    said.textContent = P.full;
  });
  replaceOpen(el('div.card.paper.photo-card', { role: 'dialog' },
    closeButton(), el('div.card-title', {}, P.title), el('img.photo-shot', { src: png, alt: P.alt }), form));
  words.focus();
}

import { leftIn, onlyInk, withoutGround, type Spot } from '../../shared/cutout';
import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { offer } from './bench';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const C = strings.ui.cutOut;
const MOST = 2400;
const INKS: Record<string, [number, number, number] | null> = { own: null, black: [28, 23, 18], blue: [28, 58, 122], red: [178, 40, 32] };

/** What is behind a thing taken away (plan-2.1.md K360): a plain ground, spots clicked on, or all but the ink of a signature. */
export function showCutOut(api: LamplightApi, hand: (png: string) => void) {
  let photo: ImageData | null = null;
  let name = '';
  let spots: Spot[] = [];
  let way: 'ground' | 'ink' = 'ground';
  let ink = 'own';
  const said = el('p.hint', { role: 'status' }, C.about);
  const file = el('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/bmp', 'aria-label': strings.ui.picture.pick }) as HTMLInputElement;
  const canvas = el('canvas.cutout-look', { role: 'img', 'aria-label': C.look }) as HTMLCanvasElement;
  const most = el('input', { type: 'range', min: 4, max: 90, value: 26, 'aria-label': C.most, oninput: () => soon() }) as HTMLInputElement;
  const edge = el('input', { type: 'checkbox', checked: true, onchange: () => draw() }) as HTMLInputElement;
  const trim = el('input', { type: 'checkbox', checked: true }) as HTMLInputElement;
  let timer = 0;
  const soon = () => { clearTimeout(timer); timer = window.setTimeout(draw, 120); };
  const draw = () => {
    if (!photo) return;
    const n = Number(most.value);
    const done = way === 'ink' ? onlyInk(photo, n, INKS[ink]) : withoutGround(photo, { edge: edge.checked, spots, most: n });
    canvas.width = photo.width;
    canvas.height = photo.height;
    canvas.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(done.data), done.width, done.height), 0, 0);
    back.disabled = !spots.length;
    const left = leftIn(done);
    for (const b of [save, copyIt, give]) b.disabled = !left;
    said.textContent = !left ? C.nothing : way === 'ink' ? C.inkHow : C.how;
  };
  canvas.addEventListener('click', (e) => {
    if (!photo || way !== 'ground') return;
    const box = canvas.getBoundingClientRect();
    spots.push({ x: ((e.clientX - box.left) / box.width) * photo.width, y: ((e.clientY - box.top) / box.height) * photo.height });
    draw();
    sfx('click');
  });
  /** As it is to be kept: cut down to what is left, when that is wanted. */
  const made = () => {
    const g = canvas.getContext('2d')!;
    const at = trim.checked ? leftIn(g.getImageData(0, 0, canvas.width, canvas.height)) : null;
    if (!at) return canvas.toDataURL('image/png');
    const c = el('canvas', { width: at.w, height: at.h }) as HTMLCanvasElement;
    c.getContext('2d')!.drawImage(canvas, -at.x, -at.y);
    return c.toDataURL('image/png');
  };
  const back = el('button.link', { type: 'button', disabled: true, onclick: () => { spots.pop(); draw(); } }, C.back) as HTMLButtonElement;
  const save = el('button.default', { type: 'button', disabled: true, onclick: async () => { if (await api.exportPicture(made(), fill(C.file, { name }))) { said.textContent = strings.ui.picture.saved; sfx('success'); } } }, C.save) as HTMLButtonElement;
  const copyIt = el('button', { type: 'button', disabled: true, onclick: async () => { if (await api.copyPicture(made())) said.textContent = strings.ui.askWork.copied; } }, strings.ui.cutOut.copy) as HTMLButtonElement;
  const give = el('button', { type: 'button', disabled: true, 'data-hands': '', onclick: () => hand(made()) }, strings.ui.flatten.hand) as HTMLButtonElement;
  const inks = el('select', { 'aria-label': C.ink, onchange: () => { ink = inks.value; draw(); } }, ...Object.keys(INKS).map((k) => el('option', { value: k }, C.inks[k as keyof typeof C.inks]))) as HTMLSelectElement;
  const forGround = el('div', {}, el('label.toggle', {}, edge, C.edge), back);
  const forInk = el('div', { hidden: true }, el('label', {}, C.ink, ' ', inks));
  const ways = (['ground', 'ink'] as const).map((w) => el('button.kind-chip', { type: 'button', 'aria-pressed': String(w === way), onclick: () => {
    way = w;
    ways.forEach((b, i) => b.setAttribute('aria-pressed', String((i === 0) === (w === 'ground'))));
    forGround.hidden = w === 'ink';
    forInk.hidden = w !== 'ink';
    draw();
  } }, C.ways[w]));
  const tools = el('div', { hidden: true }, el('div.kind-chips', { role: 'group', 'aria-label': C.title }, ...ways), forGround, forInk, el('label.cutout-most', {}, C.most, most), el('div.cutout-ground', {}, canvas), el('label.toggle', {}, trim, C.trim));
  file.addEventListener('change', async () => {
    const f = file.files?.[0];
    const b = f && await createImageBitmap(f).catch(() => null);
    if (!f || !b) return void (said.textContent = strings.ui.picture.cannot);
    const k = Math.min(1, MOST / Math.max(b.width, b.height));
    const c = el('canvas', { width: Math.max(1, Math.round(b.width * k)), height: Math.max(1, Math.round(b.height * k)) }) as HTMLCanvasElement;
    const g = c.getContext('2d', { willReadFrequently: true })!;
    g.drawImage(b, 0, 0, c.width, c.height);
    b.close();
    photo = g.getImageData(0, 0, c.width, c.height);
    name = f.name.replace(/\.[^.]+$/, '');
    spots = [];
    tools.hidden = false;
    draw();
  });
  offer(save, () => made(), () => name);
  replaceOpen(el('div.card.paper.flatten-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, C.title), file, said, el('div.card-scroll', {}, tools), el('div.actions', {}, give, copyIt, save)));
  file.focus();
}

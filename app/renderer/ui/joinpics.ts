import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { offer } from './bench';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const J = strings.ui.joinPics;
const WAYS = ['down', 'across', 'pairs'] as const;
const GAPS = [0, 8, 24] as const;
const BACKS = ['#ffffff', '#fbf4e6', '#2b2a33'] as const;
const MOST = 30;
/** What a canvas can hold: longer or larger than this and the browser gives back an empty one. */
const LONGEST = 16_000;
const LARGEST = 120_000_000;
type Pic = { bitmap: ImageBitmap; name: string };

/** Several pictures joined into one (plan-2.1.md K169): one under another, side by side, or two to a row. Nothing leaves the computer. */
export function showJoinPics(api: LamplightApi) {
  const at = { way: 'down' as (typeof WAYS)[number], gap: 0 as number, back: BACKS[0] as string };
  let pics: Pic[] = [];
  const canvas = el('canvas.picture-made', { role: 'img', 'aria-label': J.title, hidden: true }) as HTMLCanvasElement;
  const said = el('p.hint', { role: 'status' }, J.about);
  const list = el('ol.join-list');
  const file = el('input', { type: 'file', multiple: true, accept: 'image/png,image/jpeg,image/webp,image/gif,image/bmp,image/avif', 'aria-label': J.pick }) as HTMLInputElement;
  const save = el('button.default', { type: 'button', disabled: true, onclick: async () => {
    if (pics.length > 1 && await api.exportPicture(canvas.toDataURL('image/jpeg', 0.92), fill(J.file, { name: pics[0].name }))) said.textContent = strings.ui.picture.saved;
  } }, J.save) as HTMLButtonElement;

  const paint = () => {
    canvas.hidden = save.disabled = pics.length < 2;
    how.hidden = !pics.length;
    if (pics.length < 2) { said.textContent = pics.length ? J.more : J.about; return; }
    // Lines of pictures: each of a line the same height, and each line the same width.
    const lines = at.way === 'across' ? [pics] : at.way === 'down' ? pics.map((p) => [p]) : Array.from({ length: Math.ceil(pics.length / 2) }, (_, i) => pics.slice(i * 2, i * 2 + 2));
    const ratio = (p: Pic) => p.bitmap.width / p.bitmap.height;
    let wide = at.way === 'across' ? Math.min(...pics.map((p) => p.bitmap.height)) * pics.reduce((n, p) => n + ratio(p), 0) + at.gap * (pics.length - 1)
      : Math.min(4000, Math.max(...lines.map((l) => l.reduce((n, p) => n + p.bitmap.width, 0))));
    const high = (w: number) => lines.reduce((n, l) => n + (w - at.gap * (l.length - 1)) / l.reduce((r, p) => r + ratio(p), 0), 0) + at.gap * (lines.length - 1);
    const k = Math.min(1, LONGEST / Math.max(wide, high(wide)), Math.sqrt(LARGEST / (wide * high(wide))));
    wide = Math.max(1, Math.floor(wide * k));
    canvas.width = wide;
    canvas.height = Math.max(1, Math.round(high(wide)));
    const g = canvas.getContext('2d')!;
    g.fillStyle = at.back;
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.imageSmoothingQuality = 'high';
    let y = 0;
    for (const l of lines) {
      const h = (wide - at.gap * (l.length - 1)) / l.reduce((r, p) => r + ratio(p), 0);
      let x = 0;
      for (const p of l) { g.drawImage(p.bitmap, x, y, h * ratio(p), h); x += h * ratio(p) + at.gap; }
      y += h + at.gap;
    }
    said.textContent = fill(k < 1 ? J.shrunk : J.now, { n: String(pics.length), w: String(canvas.width), h: String(canvas.height) });
  };
  const drawList = (focus?: number) => {
    list.replaceChildren(...pics.map((p, i) => el('li', {}, el('span', {}, p.name),
      el('button.link', { type: 'button', disabled: i === 0, 'aria-label': fill(J.up, { name: p.name }), onclick: () => { [pics[i - 1], pics[i]] = [pics[i], pics[i - 1]]; drawList(i - 1); } }, '↑'),
      el('button.link', { type: 'button', disabled: i === pics.length - 1, 'aria-label': fill(J.down, { name: p.name }), onclick: () => { [pics[i + 1], pics[i]] = [pics[i], pics[i + 1]]; drawList(i + 1); } }, '↓'),
      el('button.link', { type: 'button', 'aria-label': fill(J.out, { name: p.name }), onclick: () => { p.bitmap.close(); pics.splice(i, 1); drawList(); } }, '×'))));
    if (focus !== undefined) list.children[focus]?.querySelector<HTMLElement>('button:not(:disabled)')?.focus();
    paint();
  };
  const chips = (names: readonly string[], label: string, on: () => number, pick: (i: number) => void) => {
    const all = names.map((n, i) => el('button.kind-chip', { type: 'button', onclick: () => { pick(i); mark(); paint(); } }, n));
    const mark = () => all.forEach((b, i) => b.setAttribute('aria-pressed', String(i === on())));
    mark();
    return el('div.kind-chips', { role: 'group', 'aria-label': label }, el('span.hint', {}, label), ...all);
  };
  const how = el('div', { hidden: true },
    chips(WAYS.map((w) => J.ways[w]), J.way, () => WAYS.indexOf(at.way), (i) => (at.way = WAYS[i])),
    chips(J.gaps, J.gap, () => GAPS.indexOf(at.gap as 0), (i) => (at.gap = GAPS[i])),
    chips(J.backs, J.back, () => BACKS.indexOf(at.back as '#ffffff'), (i) => (at.back = BACKS[i])));
  file.addEventListener('change', async () => {
    const files = Array.from(file.files ?? []).slice(0, MOST - pics.length);
    const got = await Promise.all(files.map(async (f) => ({ bitmap: await createImageBitmap(f).catch(() => null), name: f.name.replace(/\.[^.]+$/, '') })));
    pics.push(...got.filter((p): p is Pic => p.bitmap !== null));
    file.value = '';
    drawList();
    if (got.some((p) => !p.bitmap)) said.textContent = strings.ui.picture.cannot;
  });
  offer(save, () => (pics.length > 1 ? canvas.toDataURL('image/jpeg', 0.92) : null), () => fill(J.file, { name: pics[0]?.name ?? '' }));
  const card = el('div.card.paper.picture-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, J.title), file, el('div.card-scroll', {}, list, how, canvas), said, el('div.actions', {}, save));
  card.addEventListener('panel-closed', () => { pics.forEach((p) => p.bitmap.close()); pics = []; });
  replaceOpen(card);
  file.focus();
}

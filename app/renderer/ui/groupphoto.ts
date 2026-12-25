import catUrl from '../../../assets/sprites/cat.png';
import { strings, fill } from '../../shared/i18n';
import { ALL_STAFF } from '../../shared/staff';
import type { ActorId, GuestId, LamplightApi } from '../../shared/types';
import { PEOPLE_SHEETS, YOU_SHEETS } from '../game/CafeScene';
import { CAT_FRAME, STAFF_FRAME, staffFrames } from '../game/sprites';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const G = strings.ui.groupPhoto;
/** The picture as it is set up, half the size it is kept in. */
const [W, H, ROW] = [160, 90, 9];
const BACKS = ['curtain', 'river', 'evening', 'snow', 'spring'] as const;
type Back = (typeof BACKS)[number];
type Who = 'you' | 'cat' | ActorId | GuestId;

const load = (url: string) => new Promise<HTMLImageElement>((done, wrong) => { const i = new Image(); i.onload = () => done(i); i.onerror = wrong; i.src = url; });
/** The same dots every time, so that the stars do not jump about while people are being placed. */
const dots = (n: number, seed: number) => Array.from({ length: n }, (_, i) => { const v = Math.imul(i + 1, 2654435761 ^ seed) >>> 0; return [v % W, (v >>> 9) % 50, v >>> 28] as const; });

/** What the photographer has painted on cloth: five of them, a rectangle at a time. */
function backdrop(g: CanvasRenderingContext2D, back: Back) {
  const r = (c: string, x: number, y: number, w: number, h: number) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  if (back === 'curtain') {
    for (let x = 0; x < W; x += 8) { r('#8c2f2b', x, 0, 8, 62); r('#a5403a', x + 2, 0, 3, 62); r('#6f211f', x + 7, 0, 1, 62); }
    r('#c9973f', 0, 0, W, 4); r('#a87a2c', 0, 4, W, 1);
    for (let x = 0; x < W; x += 10) r('#c9973f', x + 3, 5, 4, 3);
    r('#b98a5e', 0, 62, W, 28); for (let y = 66; y < H; y += 7) r('#a4764c', 0, y, W, 1);
    return;
  }
  const night = back === 'evening';
  const sky = { river: ['#a9d3e6', '#c6e3ec', '#e3f0ea'], evening: ['#27305a', '#3b4274', '#6a5a83'], snow: ['#b9c7d6', '#ccd7e1', '#dfe6ea'], spring: ['#bfe0ea', '#d7ecec', '#f0efe0'] }[back];
  sky.forEach((c, i) => r(c, 0, i * 14, W, 14));
  if (night) { for (const [x, y, b] of dots(26, 7)) if (y < 30) r(b > 8 ? '#fdf3c4' : '#a9acd0', x, y, 1, 1); r('#f7ecc0', 128, 7, 7, 7); r('#27305a', 131, 6, 5, 5); }
  // The houses across the water, and the river before them.
  const roofs = back === 'snow' ? ['#f4f6f8', '#eef2f5'] : night ? ['#2c2947', '#343052'] : ['#b5614a', '#7d6a86'];
  for (let i = 0; i < 9; i++) {
    const [x, h] = [i * 18 - 2, 9 + ((i * 5) % 8)];
    r(night ? '#3d3a5e' : ['#e2cfa8', '#d8bfa4', '#cfd0b8'][i % 3], x, 42 - h, 16, h);
    r(roofs[i % 2], x - 1, 39 - h, 18, 3);
    r(night ? '#f4c95d' : '#6f7f8f', x + 4, 45 - h, 3, 3);
    if (i % 2) r(night ? '#f4c95d' : '#6f7f8f', x + 10, 45 - h, 3, 3);
  }
  r(night ? '#2f3e66' : back === 'snow' ? '#8fa9bb' : '#6fa9c4', 0, 42, W, 16);
  for (const [x, y] of dots(24, 3)) r(night ? '#e6bd62' : '#d8eef4', x, 43 + (y % 14), 3, 1);
  r(back === 'snow' ? '#f2f5f7' : night ? '#33473f' : '#8fb567', 0, 58, W, 32);
  r(back === 'snow' ? '#dbe3e9' : night ? '#2a3b36' : '#79a054', 0, 58, W, 1);
  for (const [x, y, b] of dots(40, 11)) {
    if (back === 'snow') r('#ffffff', x, y + 6, b > 11 ? 2 : 1, b > 11 ? 2 : 1);
    else if (back === 'spring' && b > 4) r(b > 10 ? '#f3b6c4' : '#f7d6dc', x, y + 4, 2, 1);
    r(back === 'snow' ? '#dbe3e9' : night ? '#40584d' : '#a4c67a', x, 60 + (y % 29), 2, 1);
  }
  if (night) for (const x of [14, 142]) { r('#4a4038', x, 34, 2, 28); r('#f7d774', x - 2, 28, 6, 6); r('#4a4038', x - 2, 27, 6, 1); }
  if (back === 'spring') for (const x of [6, 146]) { r('#7a5a43', x, 34, 4, 28); for (const [a, b] of [[-8, 18], [-4, 12], [2, 10], [7, 16], [-1, 22]]) { r('#f3b6c4', x + a, b, 10, 9); r('#f9d9e0', x + a + 2, b + 1, 4, 3); } }
}

/** Everyone in one picture (plan-2.1.md K349): who comes, which cloth is behind them, and in what order they stand. */
export async function showGroupPhoto(api: LamplightApi, avatar: number, taken: (png: string) => void) {
  const shop = await api.shopState();
  const staff = ALL_STAFF.filter((a) => a !== 'xiaodou' || shop.crew.xiaodou > 0);
  const all: Who[] = ['you', 'cat', ...staff, ...(shop.met ?? []).map((m) => m.id)];
  const nameOf = (w: Who) => (w === 'you' ? G.you : w === 'cat' ? G.cat : (strings.actors as Record<string, string>)[w] ?? (strings.guests as Record<string, string>)[w]);
  const sheets = new Map(await Promise.all(all.map(async (w) => [w, await load(w === 'you' ? YOU_SHEETS[avatar - 1] ?? YOU_SHEETS[0] : w === 'cat' ? catUrl : PEOPLE_SHEETS[w])] as const)));
  let here: Who[] = ['you', ...staff.slice(0, 5), 'cat'];
  let back: Back = 'curtain';
  const said = el('p.hint', { role: 'status' }, G.about);
  const look = el('canvas.group-look', { width: W * 2, height: H * 2, role: 'img' }) as HTMLCanvasElement;
  const paint = () => {
    const c = el('canvas', { width: W, height: H }) as HTMLCanvasElement;
    const g = c.getContext('2d')!;
    backdrop(g, back);
    const people = here.filter((w) => w !== 'cat');
    // Up to nine stand in front; the rest on a bench behind them.
    const front = people.length > ROW ? people.slice(0, Math.ceil(people.length / 2)) : people;
    const behind = people.slice(front.length);
    const stand = (list: Who[], y: number, shade: boolean) => {
      const gap = list.length > 7 ? 16 : 18;
      const x0 = Math.round((W - (list.length - 1) * gap - STAFF_FRAME.width) / 2);
      list.forEach((w, i) => {
        // Each a moment apart, as people are.
        const frames = staffFrames('idle', 'down');
        const f = frames[(i * 2) % frames.length];
        if (shade) { g.fillStyle = 'rgba(30, 20, 20, 0.25)'; g.fillRect(x0 + i * gap + 2, y + 30, 12, 2); }
        g.drawImage(sheets.get(w)!, (f % STAFF_FRAME.perRow) * STAFF_FRAME.width, Math.floor(f / STAFF_FRAME.perRow) * STAFF_FRAME.height, STAFF_FRAME.width, STAFF_FRAME.height, x0 + i * gap, y, STAFF_FRAME.width, STAFF_FRAME.height);
      });
      return x0;
    };
    if (behind.length) { const w = Math.min(W - 8, behind.length * 18 + 10); g.fillStyle = '#7a5a43'; g.fillRect((W - w) / 2, 66, w, 6); g.fillStyle = '#94704f'; g.fillRect((W - w) / 2, 66, w, 2); stand(behind, 36, false); }
    const left = stand(front, 52, true);
    if (here.includes('cat')) g.drawImage(sheets.get('cat')!, 0, 0, CAT_FRAME.width, CAT_FRAME.height, Math.max(0, front.length > 7 ? 56 : left - 30), front.length > 7 ? 74 : 70, CAT_FRAME.width, CAT_FRAME.height);
    const big = look.getContext('2d')!;
    big.imageSmoothingEnabled = false;
    big.drawImage(c, 0, 0, W * 2, H * 2);
    look.setAttribute('aria-label', fill(G.look, { names: here.map(nameOf).join(strings.app.listSeparator) }));
  };
  const chip = (w: Who) => {
    const b = el('button.kind-chip', { type: 'button', 'aria-pressed': String(here.includes(w)), onclick: () => {
      if (here.includes(w)) here = here.filter((x) => x !== w);
      else if (here.filter((x) => x !== 'cat').length >= ROW * 2 && w !== 'cat') return void (said.textContent = fill(G.full, { n: String(ROW * 2) }));
      else here = [...here, w];
      b.setAttribute('aria-pressed', String(here.includes(w)));
      take.disabled = !here.length;
      paint();
    } }, nameOf(w)) as HTMLButtonElement;
    return b;
  };
  const backs = BACKS.map((b) => el('button.kind-chip', { type: 'button', 'aria-pressed': String(b === back), onclick: () => { back = b; backs.forEach((x, i) => x.setAttribute('aria-pressed', String(BACKS[i] === b))); paint(); } }, G.backs[b])) as HTMLButtonElement[];
  const take = el('button.default', { type: 'button', onclick: () => taken(look.toDataURL('image/png')) }, G.take) as HTMLButtonElement;
  paint();
  replaceOpen(el('div.card.paper.group-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, G.title), look, said, el('div.card-scroll', {},
    el('div.kind-chips', { role: 'group', 'aria-label': G.back }, el('span.hint', {}, G.back), ...backs), el('div.kind-chips', { role: 'group', 'aria-label': G.who }, el('span.hint', {}, G.who), ...all.map(chip))),
  el('div.actions', {}, el('button', { type: 'button', onclick: () => { for (let i = here.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [here[i], here[j]] = [here[j], here[i]]; } paint(); } }, G.mix), take)));
  take.focus();
}

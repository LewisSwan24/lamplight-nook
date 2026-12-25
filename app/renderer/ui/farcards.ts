import { cardHere, FAR_CARDS } from '../../shared/farcards';
import { fill, locale, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const F = strings.ui.farCards;
const [W, H] = [96, 60];
type Brush = { box: (c: string, x: number, y: number, w: number, h: number) => void; hills: (c: string, y: number, high: number, wide: number, off?: number) => void; tree: (x: number, y: number, leaf: string, s?: number) => void; house: (x: number, y: number, wall: string, roof: string) => void; dots: (c: string, n: number, y: number, h: number, w?: number) => void };

function brush(g: CanvasRenderingContext2D): Brush {
  const box: Brush['box'] = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  return {
    box,
    hills: (c, y, high, wide, off = 0) => { for (let x = 0; x < W; x++) { const h = high * (0.5 + 0.5 * Math.sin((x + off) / wide)) + (high / 4) * Math.sin((x + off) / (wide / 2.7)); box(c, x, y - h, 1, H - y + h); } },
    tree: (x, y, leaf, s = 1) => { box('#5f4a36', x, y - 5 * s, 1, 5 * s); box(leaf, x - 2 * s, y - 9 * s, 5 * s, 5 * s); box(leaf, x - s, y - 11 * s, 3 * s, 2 * s); },
    house: (x, y, wall, roof) => { box(wall, x, y - 6, 9, 6); box(roof, x - 1, y - 9, 11, 3); box('#4a5a66', x + 2, y - 4, 2, 2); box('#6a4a34', x + 6, y - 4, 2, 4); },
    dots: (c, n, y, h, w = 1) => { for (let i = 0; i < n; i++) box(c, (i * 37 + 11) % W, y + ((i * 23) % h), w, 1); },
  };
}
/** In the order of `farCards.list`. */
const SCENES: ((b: Brush) => void)[] = [
  // Tea in rows up a hill.
  (b) => { b.box('#cfe6ea', 0, 0, W, H); b.hills('#a8c8a2', 26, 10, 14); b.hills('#6fa05c', 34, 8, 22, 30); for (let r = 0; r < 6; r++) for (let x = 0; x < W; x += 2) b.box(r % 2 ? '#4f8246' : '#5c9150', x, 38 + r * 4 + 2 * Math.sin((x + r * 9) / 12), 2, 2); b.house(70, 36, '#f0e6d0', '#7a4a3a'); },
  // A lighthouse over the sea.
  (b) => { b.box('#f3d9b8', 0, 0, W, 34); b.box('#f0b98a', 0, 24, W, 10); b.box('#5f8fa6', 0, 34, W, 26); b.dots('#9cc0cc', 22, 36, 22, 5); b.hills('#6a6258', 56, 10, 30, 70); b.box('#faf5ea', 66, 18, 7, 30); b.box('#b9503f', 66, 24, 7, 4); b.box('#b9503f', 66, 34, 7, 4); b.box('#4a4038', 65, 16, 9, 2); b.box('#ffe28a', 67, 12, 5, 4); b.box('#4a4038', 66, 10, 7, 2); },
  // Snow on the high peaks.
  (b) => { b.box('#9cc4e0', 0, 0, W, H); for (const [x, h] of [[20, 34], [52, 44], [80, 30]]) for (let i = 0; i < h; i++) { const w = i * 0.9; b.box(i < h * 0.4 ? '#fafcff' : '#76869a', x - w / 2, 56 - h + i, w, 1); } b.hills('#3f6a58', 54, 5, 9); for (let x = 4; x < W; x += 9) b.tree(x, 58, '#2f5546'); },
  // A night train.
  (b) => { b.box('#1f2b4a', 0, 0, W, H); b.dots('#f4efd2', 26, 2, 26); b.hills('#16203a', 40, 9, 17); b.box('#2b2a2e', 0, 50, W, 10); b.box('#8a909c', 0, 50, W, 1); for (let i = 0; i < 4; i++) { b.box('#3f6b58', 4 + i * 23, 38, 22, 11); b.box('#2d4f41', 4 + i * 23, 38, 22, 2); for (let k = 0; k < 4; k++) b.box('#ffdf8a', 6 + i * 23 + k * 5, 42, 3, 3); } },
  // A market under awnings.
  (b) => { b.box('#e9e0cc', 0, 0, W, H); for (let i = 0; i < 4; i++) { b.box(['#d8c5a0', '#cdb48c', '#dcc9aa', '#c9b294'][i], i * 24, 6, 24, 34); b.box('#5a4a3c', i * 24 + 8, 12, 7, 8); for (let k = 0; k < 6; k++) b.box(k % 2 ? '#faf3e2' : ['#b9503f', '#4a78a0', '#5f8f5a', '#c98f3f'][i], i * 24 + k * 4, 26, 4, 5); b.box('#8a6a48', i * 24 + 2, 38, 20, 6); b.dots(['#d0503f', '#e0b84a', '#7aa85a', '#e08a4a'][i], 0, 0, 1); for (let k = 0; k < 6; k++) b.box(['#d0503f', '#e0b84a', '#7aa85a', '#e08a4a'][(i + k) % 4], i * 24 + 3 + k * 3, 36, 2, 2); } b.box('#b8a88c', 0, 46, W, 14); },
  // A long bridge.
  (b) => { b.box('#d9e6ec', 0, 0, W, 38); b.hills('#b6c8cc', 38, 8, 20); b.box('#7aa4b4', 0, 38, W, 22); b.dots('#a8c8d2', 24, 40, 18, 6); b.box('#a8453a', 0, 32, W, 2); for (const x of [24, 72]) { b.box('#a8453a', x, 10, 3, 34); for (let i = 1; i < 12; i++) { b.box('#a8453a', x - i * 2, 10 + i * 1.8, 1, 32 - 10 - i * 1.8); b.box('#a8453a', x + 2 + i * 2, 10 + i * 1.8, 1, 32 - 10 - i * 1.8); } } },
  // A still lake with a boat.
  (b) => { b.box('#f6e3c8', 0, 0, W, 30); b.hills('#8fa6a8', 30, 11, 13); b.hills('#6a8a84', 30, 5, 21, 40); b.box('#a9c4c6', 0, 30, W, 30); b.dots('#cfe0de', 18, 32, 26, 8); b.box('#5a4232', 42, 45, 16, 3); b.box('#5a4232', 44, 48, 12, 1); b.box('#3a3a40', 49, 38, 3, 7); b.box('#c9a86a', 47, 37, 7, 2); },
  // Woods in autumn.
  (b) => { b.box('#e4ebe6', 0, 0, W, H); for (let i = 0; i < 26; i++) b.tree((i * 31) % W, 30 + (i % 5) * 5, ['#c9702f', '#d99a3a', '#b84a30', '#e0b84a'][i % 4], 1 + (i % 5) * 0.25); b.box('#b88a4a', 0, 54, W, 6); b.dots('#d99a3a', 22, 54, 6, 2); },
  // A beach with one umbrella.
  (b) => { b.box('#a9dcee', 0, 0, W, 22); b.box('#3f9ab4', 0, 22, W, 14); b.box('#f7fbf6', 0, 35, W, 2); b.box('#eed9a8', 0, 37, W, 23); b.dots('#dcc48c', 26, 40, 19); b.box('#8a6a48', 62, 32, 1, 18); for (let i = 0; i < 5; i++) b.box(i % 2 ? '#faf3e2' : '#d0503f', 52 + i * 4.4, 30 - (i === 2 ? 2 : i % 4 ? 1 : 0), 5, 4); b.box('#4a78a0', 66, 49, 12, 2); },
  // Windmills.
  (b) => { b.box('#cfe4f2', 0, 0, W, H); b.box('#fafcff', 10, 8, 18, 4); b.box('#fafcff', 58, 13, 22, 3); b.hills('#8fbf6a', 46, 5, 24); for (const [x, s] of [[22, 1], [52, 1.3], [80, 0.8]]) { b.box('#f4f0e6', x, 46 - 24 * s, 2, 24 * s); for (let i = 1; i < 11 * s; i++) { b.box('#f4f0e6', x + i, 46 - 24 * s - i * 0.6, 1, 1); b.box('#f4f0e6', x - i, 46 - 24 * s - i * 0.5, 1, 1); b.box('#f4f0e6', x + i * 0.2, 46 - 24 * s + i, 1, 1); } } },
  // A waterfall.
  (b) => { b.box('#c9e0dc', 0, 0, W, H); b.box('#5f7a5c', 0, 10, 38, 50); b.box('#6d8a66', 58, 6, 38, 54); b.box('#4f6a50', 0, 10, 38, 3); b.box('#587552', 58, 6, 38, 3); b.box('#eaf4f4', 38, 10, 20, 40); for (let x = 39; x < 58; x += 4) b.box('#bcd8dc', x, 11 + (x % 7), 1, 34); b.box('#7fb0b8', 20, 50, 58, 10); b.dots('#fafcff', 10, 48, 5, 5); b.tree(12, 10, '#3f7a4a'); b.tree(76, 6, '#3f7a4a', 1.3); },
  // Stars over tents.
  (b) => { b.box('#182444', 0, 0, W, H); b.dots('#fdf6d8', 40, 1, 36); for (let i = 0; i < 40; i++) b.box('#3a4a78', 20 + i * 1.3, 4 + i * 0.7, 3, 1); b.hills('#0f1830', 46, 5, 19); for (const [x, c] of [[26, '#d99a3a'], [58, '#b9503f']] as const) for (let i = 0; i < 10; i++) b.box(c, x - i, 42 + i, i * 2 + 1, 1); b.box('#ffdf8a', 26, 48, 2, 4); },
  // An island and gulls.
  (b) => { b.box('#bfe0ee', 0, 0, W, 34); b.box('#4f8fae', 0, 34, W, 26); b.dots('#86b8cc', 24, 36, 22, 5); for (let i = 0; i < 12; i++) b.box('#5f8f5a', 48 - i * 2, 22 + i, i * 4, 1); b.box('#e8d8aa', 22, 34, 52, 2); b.house(44, 30, '#f7efe0', '#b9503f'); for (const [x, y] of [[14, 10], [24, 14], [76, 8], [84, 13]]) { b.box('#fafcff', x, y, 2, 1); b.box('#fafcff', x + 3, y, 2, 1); b.box('#8a909c', x + 2, y + 1, 1, 1); } },
  // Bamboo and stone steps.
  (b) => { b.box('#dcebd8', 0, 0, W, H); for (let i = 0; i < 20; i++) { const x = (i * 29) % W; if (x > 38 && x < 56) continue; b.box(i % 2 ? '#5f8f4a' : '#4a7a3f', x, 0, 2, 58); for (let y = 6 + (i % 5); y < 56; y += 11) b.box('#b8d09a', x, y, 2, 1); } for (let i = 0; i < 9; i++) b.box(i % 2 ? '#a8aaa2' : '#bcbdb4', 47 - i * 1.4 - 3, 24 + i * 4, 8 + i * 2.8, 4); },
  // A field of yellow flowers.
  (b) => { b.box('#b4dcee', 0, 0, W, 26); b.box('#fafcff', 16, 8, 20, 3); b.hills('#8ab09a', 26, 6, 18); b.box('#e8c83a', 0, 26, W, 34); for (let y = 28; y < H; y += 3) b.dots(y % 2 ? '#f6e27a' : '#a8a83a', 18, y, 3, 2); b.box('#b89a6a', 44, 26, 3, 6); b.box('#b89a6a', 42, 32, 7, 10); b.box('#b89a6a', 38, 42, 14, 18); b.house(10, 27, '#fafaf4', '#4a4a50'); },
  // The street from the other bank.
  (b) => { b.box('#2f3a5c', 0, 0, W, 34); b.dots('#f4efd2', 12, 2, 14); for (let i = 0; i < 6; i++) { const x = 6 + i * 15; b.box(['#4a4458', '#544a5a', '#463f54'][i % 3], x, 18 + (i % 3) * 2, 13, 16); b.box('#ffd98a', x + 3, 24 + (i % 2), 3, 3); b.box('#ffd98a', x + 8, 24 + (i % 2), 3, 3); } b.box('#26304c', 0, 34, W, 26); for (let i = 0; i < 6; i++) for (let k = 0; k < 5; k++) b.box('#c9a058', 9 + i * 15 + (k % 2), 36 + k * 4, 3, 1); b.box('#4d7a5a', 40, 50, 18, 3); b.box('#e9c77a', 56, 44, 2, 3); },
];

const picture = (id: number) => {
  const c = el('canvas.far-picture', { width: W, height: H, role: 'img', 'aria-label': F.list[id].place }) as HTMLCanvasElement;
  SCENES[id](brush(c.getContext('2d')!));
  return c;
};
const day = (d: string) => new Intl.DateTimeFormat(locale(), { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${d}T00:00:00Z`));

/** The postcards from away (plan-2.1.md K301), the one just come on top; a click turns one over. */
export async function showFarCards(api: LamplightApi, today: string, ferry: boolean) {
  let desk = await api.desk();
  const fresh = ferry ? cardHere(desk.farCards, today) : null;
  if (fresh !== null) { desk = (await api.changeDesk({ do: 'getFarCard', id: fresh })) ?? desk; sfx('success'); }
  const cards = [...desk.farCards].reverse().map(({ id, day: came }, i) => {
    const c = F.list[id];
    const back = el('div.far-back', { hidden: true }, el('p', {}, c.text), el('p.far-from', {}, strings.guests[c.who as keyof typeof strings.guests] ?? F.ferryman), el('span.hint', {}, day(came)));
    const front = picture(id);
    const turn = el('button.far-card', { type: 'button', 'aria-label': fill(F.turn, { place: c.place }), onclick: () => { back.hidden = !back.hidden; front.hidden = !back.hidden; sfx('click'); } }, front, back);
    // The one just come is read at once.
    return el('li', {}, turn, el('div', {}, c.place, i === 0 && fresh !== null ? el('span.hint', {}, ` ${F.fresh}`) : null));
  });
  replaceOpen(el('div.card.paper.far-cards', { role: 'dialog' }, closeButton(), el('div.card-title', {}, F.title), el('p.hint', {}, cards.length ? fill(F.about, { n: String(cards.length), all: String(FAR_CARDS) }) : ferry ? F.none : F.noFerry), el('div.card-scroll', {}, el('ul.far-list', {}, ...cards))));
}

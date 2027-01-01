import oldmapUrl from '../../../assets/sprites/oldmap.png';
import oldmapData from '../../../assets/sprites/oldmap.json';
import { fill, strings } from '../../shared/i18n';
import { inHand, MAP_COLS, MAP_PIECE, MAP_PIECES, mapDone, type OldMap } from '../../shared/oldmap';
import { SHOP_STREET, type ShopId } from '../../shared/town';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

/**
 * Uncle Page's old map (plan-2.0.md J29). The puzzle on the reading table: four by three spaces and the pieces to hand
 * under them; pick a piece, then its space. And the map put together, with what each shop was when the clock still ran.
 */
const FRAMES = (oldmapData as { frames: Record<string, number[]> }).frames;
const SHEET_W = Math.max(...Object.values(FRAMES).map(([x, , w]) => x + w));
const SCALE = 3;

/** One piece of the map as a picture, `piece` 0 to 11 left to right and down. */
function pieceArt(piece: number): HTMLElement {
  const [mx, my] = FRAMES.map;
  const x = mx + (piece % MAP_COLS) * MAP_PIECE;
  const y = my + Math.floor(piece / MAP_COLS) * MAP_PIECE;
  return el('span.oldmap-art', {
    style: `background-image:url(${oldmapUrl});background-size:${SHEET_W * SCALE}px auto;background-position:-${x * SCALE}px -${y * SCALE}px;width:${MAP_PIECE * SCALE}px;height:${MAP_PIECE * SCALE}px`,
  });
}

/** The whole map. */
function wholeMap(): HTMLElement {
  const [x, y, w, h] = FRAMES.map;
  return el('div.oldmap-whole', {
    role: 'img', 'aria-label': strings.ui.oldmap.title,
    style: `background-image:url(${oldmapUrl});background-size:${SHEET_W * SCALE}px auto;background-position:-${x * SCALE}px -${y * SCALE}px;width:${w * SCALE}px;height:${h * SCALE}px`,
  });
}

export function showOldMapPuzzle(at: { map: OldMap; earned: number[] }, place: (piece: number) => Promise<OldMap>, done: () => void) {
  const O = strings.ui.oldmap;
  let map = at.map;
  let picked: number | null = null;
  const count = el('p.oldmap-count', {});
  const note = el('p.oldmap-note', { 'aria-live': 'polite' });
  const grid = el('div.oldmap-grid', { role: 'group', 'aria-label': O.title });
  const hand = el('div.oldmap-hand', { role: 'group', 'aria-label': O.hand });
  const body = el('div.oldmap-body', {});

  const redraw = () => {
    count.textContent = fill(O.count, { placed: String(map.placed.length) });
    grid.replaceChildren(...Array.from({ length: MAP_PIECES }, (_, slot) => {
      const there = map.placed.includes(slot);
      const b = el(`button.oldmap-slot${there ? '.placed' : ''}`, { type: 'button', 'data-slot': String(slot), 'aria-label': fill(O.slot, { n: String(slot + 1) }) },
        ...(there ? [pieceArt(slot)] : [])) as HTMLButtonElement;
      b.disabled = there;
      b.onclick = () => void drop(slot);
      return b;
    }));
    const left = inHand(map, at.earned);
    hand.replaceChildren(...(left.length ? left.map((p) => {
      const b = el('button.oldmap-piece', { type: 'button', 'data-piece': String(p), 'aria-pressed': String(p === picked), 'aria-label': fill(O.piece, { n: String(at.earned.indexOf(p) + 1) }) }, pieceArt(p)) as HTMLButtonElement;
      b.onclick = () => { picked = p === picked ? null : p; note.textContent = ''; redraw(); };
      return b;
    }) : [el('p.oldmap-empty', {}, O.empty)]));
  };
  const drop = async (slot: number) => {
    if (picked === null) return void (note.textContent = O.pickFirst);
    if (picked !== slot) return void (note.textContent = O.wrong);
    map = await place(picked);
    picked = null;
    note.textContent = '';
    if (mapDone(map)) {
      body.replaceChildren(wholeMap(), el('p.oldmap-done', {}, O.done));
      done();
      return;
    }
    redraw();
  };

  redraw();
  body.replaceChildren(el('p.oldmap-intro', {}, O.intro), count, grid, el('h4.oldmap-heading', {}, O.hand), hand, note);
  replaceOpen(el('div.card.paper.oldmap-card', {}, closeButton(), el('div.card-scroll', {}, el('div.card-title', {}, O.title), body)));
}

/** The map put together, and what each shop was then, now's name beside it. `back` goes back to the town map. */
export function showOldTown(back?: () => void) {
  const O = strings.ui.oldmap;
  // What came to town later was nothing then.
  const was: Partial<Record<ShopId, string>> = O.was;
  const rows = (Object.keys(SHOP_STREET) as ShopId[]).filter((id) => was[id]).map((id) => el('li.oldmap-was', { 'data-shop': id },
    el('span.oldmap-then', {}, was[id]!), el('span.oldmap-now', {}, strings.ui.town.shops[id])));
  replaceOpen(el('div.card.paper.oldmap-card.oldtown-card', {},
    closeButton(),
    el('div.card-scroll', {},
      el('div.card-title', {}, O.then),
      wholeMap(),
      el('ul.oldmap-list', {}, ...rows),
      ...(back ? [el('button.oldmap-back', { type: 'button', onclick: back }, O.back)] : []))));
}

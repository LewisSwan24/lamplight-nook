import { photoFile, type Photo } from '../../shared/album';
import { fill, strings } from '../../shared/i18n';
import { inOrder, isDone, mixed, readPuzzles, SIZES, slide, type Puzzles, type Size } from '../../shared/puzzle';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const P = strings.ui.puzzle;
let size: Size = 3;

/** Which picture, and into how many tiles (plan-2.1.md K55). */
export async function showPuzzles(api: LamplightApi) {
  const { town } = await api.shopState();
  const album = [...(town?.album ?? [])].reverse();
  let kept = readPuzzles(town?.puzzles);
  const best = el('p.hint');
  const sizes = el('div.kind-chips', {}, ...SIZES.map((s) => el('button.kind-chip', { type: 'button', 'data-size': s, onclick: () => { size = s; paint(); } }, fill(P.size, { n: String(s) }))));
  const paint = () => {
    for (const b of Array.from(sizes.children)) b.setAttribute('aria-pressed', String((b as HTMLElement).dataset.size === String(size)));
    const k = kept[size];
    best.textContent = k ? fill(P.best, { n: String(k.done), moves: String(k.best) }) : P.never;
  };
  paint();
  const seen = new IntersectionObserver((entries) => { for (const e of entries) if (e.isIntersecting) { seen.unobserve(e.target); void api.readPhoto((e.target as HTMLElement).dataset.file!).then((src) => { if (src) (e.target as HTMLImageElement).src = src; }); } });
  const pictures = album.map((p) => {
    const img = el('img', { alt: p.words ?? strings.ui.chronicle.album.alt, width: 160, height: 90, 'data-file': photoFile(p) });
    seen.observe(img);
    return el('button.puzzle-pick', { type: 'button', onclick: () => void play(api, p, size, (next) => { kept = next; }) }, img, el('span.hint', {}, p.words || p.day));
  });
  replaceOpen(el('div.card.paper.puzzle-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, P.title), el('p', {}, album.length ? P.hint : P.none),
    album.length ? sizes : null, album.length ? best : null, el('div.card-scroll', {}, el('div.puzzle-picks', {}, ...pictures))));
}

async function play(api: LamplightApi, photo: Photo, n: Size, keep: (p: Puzzles) => void) {
  const src = await api.readPhoto(photoFile(photo));
  if (!src) return;
  let tiles = mixed(n);
  let moves = 0;
  let over = false;
  const said = el('p', { role: 'status' }, P.start);
  const board = el('div.puzzle-board', { role: 'group', 'aria-label': P.title, style: `--n:${n}` });
  const cells = inOrder(n).map((t) => {
    const b = el('button.puzzle-tile', { type: 'button', style: `background-image:url(${src});background-size:${n * 100}% ${n * 100}%;background-position:${((t % n) / (n - 1)) * 100}% ${(Math.floor(t / n) / (n - 1)) * 100}%`, onclick: () => move(tiles.indexOf(t)) }, el('span', {}, String(t + 1)));
    return b as HTMLButtonElement;
  });
  board.append(...cells);
  const draw = () => {
    tiles.forEach((t, at) => {
      cells[t].style.gridArea = `${Math.floor(at / n) + 1} / ${(at % n) + 1}`;
      cells[t].classList.toggle('gap', t === tiles.length - 1 && !over);
      cells[t].setAttribute('aria-label', t === tiles.length - 1 && !over ? P.gap : fill(P.tile, { n: String(t + 1), row: String(Math.floor(at / n) + 1), col: String((at % n) + 1) }));
    });
  };
  const move = (at: number) => {
    if (over) return;
    const next = slide(tiles, n, at);
    if (!next) return;
    tiles = next;
    moves++;
    said.textContent = fill(P.moves, { n: String(moves) });
    if (isDone(tiles)) {
      over = true;
      board.classList.add('whole');
      sfx('success');
      said.textContent = fill(P.done, { n: String(moves) });
      void api.solvedPuzzle(n, moves).then((p) => { if (p) keep(p); });
    }
    draw();
  };
  const numbers = el('input', { type: 'checkbox', onchange: () => board.classList.toggle('numbered', numbers.checked) }) as HTMLInputElement;
  const card = el('div.card.paper.puzzle-card', { role: 'dialog', onkeydown: (e: KeyboardEvent) => {
    // An arrow slides a tile that way, into the gap.
    const gap = tiles.indexOf(tiles.length - 1);
    const from = { ArrowUp: gap + n, ArrowDown: gap - n, ArrowLeft: gap % n < n - 1 ? gap + 1 : -1, ArrowRight: gap % n ? gap - 1 : -1 }[e.key];
    if (from === undefined) return;
    e.preventDefault();
    if (from >= 0 && from < tiles.length) move(from);
  } }, closeButton(), el('div.card-title', {}, P.title), said, board,
  el('div.actions', {}, el('label.toggle', {}, numbers, P.numbers), el('button', { type: 'button', onclick: () => void showPuzzles(api) }, P.other), el('button', { type: 'button', onclick: () => void play(api, photo, n, keep) }, P.again)));
  draw();
  replaceOpen(card);
  board.querySelector<HTMLButtonElement>('button')?.focus();
}

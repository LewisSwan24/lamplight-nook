import { WORK_ICONS } from '../../shared/growth';
import { fill, strings } from '../../shared/i18n';
import { dealt, PAIR_SIZES, type Pairs, type PairSize } from '../../shared/pairs';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';
import { workIconEl } from './shelf';

const P = strings.ui.pairs;
const LOOK_MS = 900;
const ACROSS: Record<PairSize, number> = { 6: 4, 10: 5, 15: 6 };

/** Finding pairs (plan-2.1.md K87) on Clem's table: the little pictures of the works, face down. The arrows go from card to card. */
export function showPairs(api: LamplightApi, now: Pairs, size: PairSize = 6) {
  let kept = now;
  const cards = dealt(WORK_ICONS, size);
  const found = new Set<number>();
  let up: number[] = [];
  let turns = 0;
  const said = el('p', { role: 'status' }, P.start);
  const count = el('span.hint');
  const best = el('span.hint');
  const paintBest = () => { const b = kept.best[size]; best.textContent = b ? fill(P.best, { n: String(b) }) : ''; };
  const name = (i: number) => strings.ui.shelf.kinds[cards[i]];
  const cells = cards.map((_, i) => el('button.pair-card', { type: 'button', onclick: () => turn(i) }));
  const paint = (i: number) => {
    const open = found.has(i) || up.includes(i);
    cells[i].classList.toggle('up', open);
    cells[i].classList.toggle('found', found.has(i));
    cells[i].setAttribute('aria-label', open ? fill(found.has(i) ? P.foundAt : P.upAt, { n: String(i + 1), name: name(i) }) : fill(P.downAt, { n: String(i + 1) }));
    cells[i].replaceChildren(...(open ? [workIconEl(cards[i])] : []));
  };
  let hide: ReturnType<typeof setTimeout> | undefined;
  const cover = () => { clearTimeout(hide); hide = undefined; const were = up; up = []; were.forEach(paint); };
  const turn = (i: number) => {
    if (found.has(i) || (up.length === 1 && up[0] === i)) return;
    // The next card turned covers the two that did not match at once.
    if (up.length === 2) cover();
    up.push(i);
    paint(i);
    sfx('click');
    if (up.length < 2) return;
    turns++;
    count.textContent = fill(P.turns, { n: String(turns) });
    const [a, b] = up;
    if (cards[a] !== cards[b]) { said.textContent = P.no; hide = setTimeout(cover, LOOK_MS); return; }
    found.add(a).add(b);
    up = [];
    paint(a);
    paint(b);
    said.textContent = fill(P.yes, { name: name(a) });
    if (found.size === cards.length) void over();
  };
  const over = async () => {
    const before = kept.best[size];
    kept = (await api.pairsDone(size, turns)) ?? kept;
    sfx('success');
    said.textContent = fill(before && turns < before ? P.record : P.done, { n: String(turns) });
    paintBest();
    again.focus();
  };
  const grid = el('div.pairs', { role: 'group', 'aria-label': P.title, style: `grid-template-columns:repeat(${ACROSS[size]},1fr)`, onkeydown: (e: KeyboardEvent) => {
    const by = { ArrowUp: -ACROSS[size], ArrowDown: ACROSS[size], ArrowLeft: -1, ArrowRight: 1 }[e.key];
    const at = cells.indexOf(document.activeElement as HTMLButtonElement);
    if (!by || at < 0) return;
    e.preventDefault();
    cells[at + by]?.focus();
  } }, ...cells);
  const again = el('button.default', { type: 'button', onclick: () => showPairs(api, kept, size) }, P.again);
  cells.forEach((_, i) => paint(i));
  paintBest();
  replaceOpen(el('div.card.paper.pairs-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, P.title), said,
    el('div.kind-chips', { role: 'group', 'aria-label': P.how }, ...PAIR_SIZES.map((s) => el('button.kind-chip', { type: 'button', 'aria-pressed': String(s === size), onclick: () => showPairs(api, kept, s) }, fill(P.size, { n: String(s) })))),
    grid, el('div.actions', {}, count, best, again)));
  cells[0].focus();
}

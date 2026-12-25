import type { Handiwork } from '../../shared/handiwork';
import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { broken, live, plays, turned, type Radio } from '../../shared/wires';
import { putOnRecord, recordOn, takeOffRecord } from '../audio/band';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const W = strings.ui.wires;
const NS = 'http://www.w3.org/2000/svg';
/** Bigger sets as more are mended. */
const sizeFor = (radios: number) => (radios < 3 ? 4 : radios < 8 ? 5 : 6);

function wire(piece: number): SVGSVGElement {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 40 40');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(NS, 'path');
  path.setAttribute('d', [[1, 'M20 20V0'], [2, 'M20 20H40'], [4, 'M20 20V40'], [8, 'M20 20H0']].filter(([s]) => piece & (s as number)).map(([, d]) => d).join(''));
  svg.append(path);
  return svg;
}
const waysOf = (piece: number) => W.sides.filter((_, i) => piece & (1 << i)).join(W.and);

/** Mending a radio with Tack (plan-2.1.md K67): turn the pieces until the current gets through; then it says something. */
export function showWires(api: LamplightApi, now: Handiwork) {
  const mended = now.radios ?? 0;
  const size = sizeFor(mended);
  const r: Radio = broken(size);
  let turns = 0;
  let done = false;
  const said = el('p', { role: 'status' }, mended ? fill(W.next, { n: String(mended) }) : W.start);
  const speaker = el('span.radio-speaker', { style: `grid-row:${r.to + 1}`, 'aria-hidden': 'true' }, '\u266A');
  const cells = r.tiles.map((_, at) => el('button.radio-tile', { type: 'button', tabindex: at ? -1 : 0, onclick: () => turn(at), style: `grid-area:${Math.floor(at / size) + 1}/${(at % size) + 2}` }) as HTMLButtonElement);
  const draw = () => {
    const lit = live(r);
    cells.forEach((c, at) => {
      c.replaceChildren(wire(r.tiles[at]));
      c.classList.toggle('live', lit.includes(at));
      c.setAttribute('aria-label', fill(lit.includes(at) ? W.tileLive : W.tile, { row: String(Math.floor(at / size) + 1), col: String((at % size) + 1), ways: waysOf(r.tiles[at]) }));
    });
  };
  const turn = async (at: number) => {
    if (done) return;
    r.tiles[at] = turned(r.tiles[at]);
    turns++;
    draw();
    if (!plays(r)) return;
    done = true;
    const kept = await api.handiwork('radio');
    const n = kept?.radios ?? mended + 1;
    speaker.classList.add('on');
    said.textContent = fill(W.done, { turns: String(turns), heard: W.heard[(n - 1) % W.heard.length] });
    // A little music out of it, unless the record player is on already.
    if (recordOn()) sfx('success');
    else { putOnRecord('kettle', takeOffRecord); setTimeout(() => { if (recordOn() === 'kettle') takeOffRecord(); }, 12_000); }
    actions.replaceChildren(el('button.default', { type: 'button', onclick: () => showWires(api, kept ?? now) }, W.another));
    actions.querySelector('button')!.focus();
  };
  const actions = el('div.actions', {}, el('button', { type: 'button', onclick: () => showWires(api, now) }, W.swap));
  const board = el('div.radio-board', { role: 'group', 'aria-label': W.title, style: `--n:${size}`, onkeydown: (e: KeyboardEvent) => {
    const at = cells.indexOf(document.activeElement as HTMLButtonElement);
    const to = at < 0 ? -1 : { ArrowUp: at - size, ArrowDown: at + size, ArrowLeft: at % size ? at - 1 : -1, ArrowRight: at % size < size - 1 ? at + 1 : -1 }[e.key];
    if (to === undefined || at < 0) return;
    e.preventDefault();
    if (!cells[to]) return;
    cells[at].tabIndex = -1;
    cells[to].tabIndex = 0;
    cells[to].focus();
  } }, el('span.radio-battery', { style: `grid-row:${r.from + 1}`, 'aria-hidden': 'true' }, '\u26A1'), ...cells, speaker);
  draw();
  replaceOpen(el('div.card.paper.radio-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, W.title), said, board, el('p.hint', {}, fill(W.where, { from: String(r.from + 1), to: String(r.to + 1) })), actions));
  cells[0].focus();
}

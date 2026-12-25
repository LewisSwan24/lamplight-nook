import { BACK_MAX, boardOf, full, RIVALS, scoreWith, SIZE, think, threatens, turnOf, winner, yourSide, type Match, type Rival, type Table } from '../../shared/gomoku';
import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';
import { withPortrait } from './portraits';

const G = strings.ui.gomoku;
const THINK_MS = 550;
const nameOf = (who: Rival) => (who === 'jianbo' ? strings.actors.jianbo : strings.guests[who]);

/** Whom to play and who goes first, or the game left on the table (plan-2.1.md K23). */
export function showTable(api: LamplightApi, table: Table) {
  if (table.now) return play(api, table, table.now, G.lines[table.now.who].again);
  let first = true;
  const order = el('input', { type: 'checkbox', checked: true, onchange: (e: Event) => { first = (e.target as HTMLInputElement).checked; } });
  replaceOpen(el('div.card.paper.gomoku-pick', { role: 'dialog' }, closeButton(), el('div.card-title', {}, G.title), el('p', {}, G.rules),
    el('div.access-rows', {}, el('label.toggle', {}, order, G.first)),
    el('ul.rivals', {}, ...RIVALS.map((who) => {
      const s = scoreWith(table, who);
      return el('li', {}, el('div', {}, el('b', {}, nameOf(who)), el('div.hint', {}, G.about[who]), el('div.hint', {}, s.all ? fill(G.score, { all: String(s.all), won: String(s.won) }) : G.never)),
        el('button', { type: 'button', onclick: () => play(api, table, { who, first, moves: [] }, G.lines[who].start) }, G.play));
    }))));
}

function play(api: LamplightApi, table: Table, start: Match, opening: string) {
  let match = start;
  let over = false;
  const you = yourSide(match);
  const said = el('div.gomoku-said', { role: 'status' }, opening);
  const state = el('div.hint', { role: 'status' });
  const grid = el('div.gomoku-board', { role: 'grid', 'aria-label': G.title, style: `--n:${SIZE}` });
  const cells = Array.from({ length: SIZE * SIZE }, (_, p) => el('button.gomoku-point', { type: 'button', role: 'gridcell', tabindex: p === Math.floor((SIZE * SIZE) / 2) ? 0 : -1, onclick: () => void put(p) }) as HTMLButtonElement);
  for (let y = 0; y < SIZE; y++) grid.append(el('div.gomoku-row', { role: 'row' }, ...cells.slice(y * SIZE, (y + 1) * SIZE)));
  // One point at a time takes the focus; the arrow keys walk the board.
  grid.addEventListener('keydown', (e) => {
    const by = ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -SIZE, ArrowDown: SIZE } as Record<string, number>)[(e as KeyboardEvent).key];
    const at = cells.indexOf(document.activeElement as HTMLButtonElement);
    if (!by || at < 0) return;
    e.preventDefault();
    const to = at + by;
    if (to < 0 || to >= cells.length || (Math.abs(by) === 1 && Math.floor(to / SIZE) !== Math.floor(at / SIZE))) return;
    cells[at].tabIndex = -1;
    cells[to].tabIndex = 0;
    cells[to].focus();
  });
  const back = el('button', { type: 'button', onclick: () => void takeBack() }, G.back) as HTMLButtonElement;
  const again = el('button.default', { type: 'button', hidden: true, onclick: () => play(api, table, { who: match.who, first: !match.first, moves: [] }, G.lines[match.who].start) }, G.another);
  const draw = () => {
    const b = boardOf(match.moves);
    const won = winner(b);
    const last = match.moves.at(-1);
    cells.forEach((c, p) => {
      const stone = b[p] === 1 ? 'dark' : b[p] === 2 ? 'light' : '';
      c.className = `gomoku-point${stone ? ` ${stone}` : ''}${p === last ? ' last' : ''}${won?.line.includes(p) ? ' five' : ''}`;
      c.setAttribute('aria-label', fill(G.point, { row: String(Math.floor(p / SIZE) + 1), col: String((p % SIZE) + 1), what: stone ? G[stone as 'dark' | 'light'] : G.free }));
    });
    over = won !== null || full(b);
    const left = BACK_MAX - (match.back ?? 0);
    back.disabled = over || left <= 0 || turnOf(match) !== you || match.moves.length < 2;
    back.textContent = fill(G.back, { n: String(left) });
    again.hidden = !over;
    state.textContent = over ? (won ? (won.side === you ? G.youWon : fill(G.theyWon, { who: nameOf(match.who) })) : G.drawn) : turnOf(match) === you ? fill(G.yourTurn, { stone: you === 1 ? G.dark : G.light }) : fill(G.theirTurn, { who: nameOf(match.who) });
    if (over) said.textContent = G.lines[match.who][won ? (won.side === you ? 'lose' : 'win') : 'draw'];
    return won;
  };
  const keep = async () => { table = (await api.setGomoku(match)) ?? table; };
  const theirs = () => {
    if (over || turnOf(match) === you) return;
    const now = match;
    setTimeout(() => {
      // The card was closed meanwhile, or a new game begun: the board waits as it was kept.
      if (!grid.isConnected || match !== now) return;
      match = { ...match, moves: [...match.moves, think(match)] };
      sfx('click');
      if (!draw() && threatens(match.moves)) said.textContent = G.lines[match.who].press;
      if (over) sfx('ding');
      void keep();
    }, THINK_MS);
  };
  const put = async (p: number) => {
    if (over || turnOf(match) !== you || match.moves.includes(p)) return;
    match = { ...match, moves: [...match.moves, p] };
    const won = draw();
    if (!won && threatens(match.moves)) said.textContent = G.lines[match.who].pressed;
    if (won) sfx('success');
    await keep();
    theirs();
  };
  const takeBack = async () => {
    match = { ...match, moves: match.moves.slice(0, -2), back: (match.back ?? 0) + 1 };
    said.textContent = G.lines[match.who].back;
    draw();
    await keep();
  };
  replaceOpen(el('div.card.paper.gomoku-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, fill(G.with, { who: nameOf(match.who) })),
    match.who === 'jianbo' ? withPortrait('jianbo', 'calm', said) : said, grid, state,
    el('div.actions', {}, el('button', { type: 'button', onclick: async () => { const t = await api.setGomoku(null); showTable(api, t ?? { played: table.played }); } }, G.leave), back, again)));
  draw();
  cells[Math.floor((SIZE * SIZE) / 2)].focus();
  theirs();
}

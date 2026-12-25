import { fill, strings } from '../../shared/i18n';
import { colOf, linesRight, newNono, NONO_SIZES, nonoDone, rowOf, runsIn, type Nono, type NonoGame, type NonoSize } from '../../shared/nono';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const N = strings.ui.nono;
const clock = (secs: number) => `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;

/** Squares to fill by the numbers (plan-2.1.md K133): the picture half done if there is one, or a size to begin with. */
export async function showNono(api: LamplightApi) {
  const { nono } = await api.desk();
  if (nono.game) play(api, nono.game);
  else sizes(api, nono);
}

function sizes(api: LamplightApi, s: Nono, last?: { said: string; game: NonoGame }) {
  const start = (size: NonoSize) => {
    const game = newNono(size);
    void api.changeDesk({ do: 'nono', game });
    play(api, game);
  };
  replaceOpen(el('div.card.paper.nono-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, N.title),
    last ? el('p', { role: 'status' }, last.said) : null,
    last ? el('div.nono-made', { 'aria-hidden': 'true', style: `--n: ${last.game.size}` }, ...[...last.game.pic].map((c) => el(`i${c === '1' ? '.on' : ''}`))) : null,
    el('p', {}, N.about),
    el('div.sudoku-levels', {}, ...NONO_SIZES.map((n, i) => {
      const d = s.done[n];
      return el('button', { type: 'button', onclick: () => start(n) }, el('b', {}, fill(N.size, { name: N.sizes[i], n: String(n) })), el('span.hint', {}, d ? fill(N.record, { n: String(d.n), best: clock(d.best) }) : N.never));
    }))));
}

function play(api: LamplightApi, game: NonoGame) {
  const { size, pic } = game;
  let { now, secs } = game;
  const back: string[] = [];
  let at = 0;
  let tool = '1';
  let over = false;
  const time = el('span.sudoku-time', {}, clock(secs));
  const said = el('p.hint', { role: 'status' });
  const keep = () => api.changeDesk({ do: 'nono', game: { size, pic, now, secs } });
  const clue = (runs: number[], kind: string) => el(`div.nono-clue.${kind}`, {}, ...runs.map((n) => el('span', {}, String(n))));
  const rows = Array.from({ length: size }, (_, i) => clue(runsIn(rowOf(pic, size, i)), 'row'));
  const cols = Array.from({ length: size }, (_, i) => clue(runsIn(colOf(pic, size, i)), 'col'));
  // A square is painted on pressing, and so are the ones the pointer is drawn over until it is let go; the first says whether it fills or rubs out.
  let brush: string | null = null;
  const cells = Array.from({ length: size * size }, (_, i) => el('button.nono-cell', { type: 'button', tabindex: -1,
    onpointerdown: (e: PointerEvent) => {
      if (over || e.button > 2) return;
      e.preventDefault();
      (e.target as Element).releasePointerCapture?.(e.pointerId);
      const want = e.button === 2 ? '2' : tool;
      back.push(now);
      brush = now[i] === want ? '0' : want;
      put(i, brush);
      pick(i);
    },
    onpointerenter: () => { if (brush !== null && !over) { put(i, brush); pick(i); } },
    oncontextmenu: (e: Event) => e.preventDefault() }));
  const letGo = () => { if (brush === null) return; brush = null; settle(); };
  const draw = () => {
    const right = linesRight({ size, pic, now });
    cells.forEach((c, i) => {
      const [x, y] = [i % size, Math.floor(i / size)];
      c.className = ['nono-cell', now[i] === '1' && 'on', now[i] === '2' && 'no', i === at && 'at', x % 5 === 4 && x < size - 1 && 'edge-x', y % 5 === 4 && y < size - 1 && 'edge-y'].filter(Boolean).join(' ');
      c.tabIndex = i === at ? 0 : -1;
      c.setAttribute('aria-label', fill(N.cell, { row: String(y + 1), col: String(x + 1), what: N.states[Number(now[i])], across: runsIn(rowOf(pic, size, y)).join(' '), down: runsIn(colOf(pic, size, x)).join(' ') }));
    });
    rows.forEach((r, i) => { r.classList.toggle('right', right.rows[i]); r.classList.toggle('near', i === Math.floor(at / size)); });
    cols.forEach((c, i) => { c.classList.toggle('right', right.cols[i]); c.classList.toggle('near', i === at % size); });
  };
  const pick = (i: number) => { at = i; draw(); cells[i].focus({ preventScroll: true }); };
  const put = (i: number, v: string) => { now = now.slice(0, i) + v + now.slice(i + 1); };
  const settle = () => {
    draw();
    if (back.at(-1) !== now) sfx('click');
    if (!nonoDone({ size, pic, now })) return void keep();
    over = true;
    clearInterval(tick);
    sfx('success');
    void keep().then((desk) => { if (desk && card.isConnected) sizes(api, desk.nono, { said: fill(N.done, { time: clock(secs) }), game }); });
  };
  const byKey = (v: string) => { if (over) return; back.push(now); put(at, now[at] === v ? '0' : v); settle(); };
  const undo = () => { const b = back.pop(); if (b === undefined || over) return; now = b; draw(); void keep(); };
  /** One line, the first not right yet, filled in; it costs a minute. */
  const help = () => {
    if (over) return;
    const right = linesRight({ size, pic, now });
    const y = right.rows.findIndex((r, i) => !r || rowOf(now, size, i).replaceAll('2', '0') !== rowOf(pic, size, i));
    if (y < 0) return;
    back.push(now);
    now = now.slice(0, y * size) + rowOf(pic, size, y).replaceAll('0', '2') + now.slice((y + 1) * size);
    secs += 60;
    said.textContent = fill(N.helped, { n: String(y + 1) });
    at = y * size;
    settle();
  };
  const tools = (['1', '2'] as const).map((t) => el('button', { type: 'button', 'aria-pressed': String(t === tool), onclick: () => { tool = t; tools.forEach((b, i) => b.setAttribute('aria-pressed', String(i === Number(t) - 1))); } }, N.tools[Number(t) - 1]));
  const board = el('div.nono-board', { role: 'group', 'aria-label': N.title, style: `--n: ${size}` }, el('span'), ...cols, ...rows.flatMap((r, y) => [r, ...cells.slice(y * size, (y + 1) * size)]));
  board.addEventListener('keydown', (ev) => {
    const e = ev as KeyboardEvent;
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -size, ArrowDown: size }[e.key as 'ArrowUp'];
    if (step) { if (!(step === -1 && at % size === 0) && !(step === 1 && at % size === size - 1) && cells[at + step]) pick(at + step); }
    else if (e.key === ' ' || e.key === 'Enter') byKey('1');
    else if (e.key.toLowerCase() === 'x') byKey('2');
    else if (e.key.toLowerCase() === 'z' && (e.ctrlKey || e.metaKey)) undo();
    else return;
    e.preventDefault();
    e.stopPropagation();
  });
  const card = el('div.card.paper.nono-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, N.title), el('div.sudoku-head', {}, fill(N.size, { name: N.sizes[NONO_SIZES.indexOf(size)], n: String(size) }), time), board,
    el('div.actions', {}, ...tools, el('button', { type: 'button', onclick: undo }, N.undo), el('button', { type: 'button', onclick: help }, N.help),
      el('button.link', { type: 'button', onclick: async () => { over = true; clearInterval(tick); const desk = await api.changeDesk({ do: 'nono', game: null }); if (desk) sizes(api, desk.nono); } }, N.leave)), said, el('p.hint', {}, N.how));
  window.addEventListener('pointerup', letGo);
  window.addEventListener('pointercancel', letGo);
  const stop = () => { clearInterval(tick); window.removeEventListener('pointerup', letGo); window.removeEventListener('pointercancel', letGo); };
  // The time runs only while the paper is in front of someone.
  const tick = setInterval(() => {
    if (!card.isConnected) return stop();
    if (document.hidden) return;
    time.textContent = clock(++secs);
  }, 1000);
  card.addEventListener('panel-closed', () => { stop(); if (!over) void keep(); });
  replaceOpen(card);
  pick(0);
}

import { fill, strings } from '../../shared/i18n';
import { answerTo, clashes, isSolved, newSudoku, PEERS, SUDOKU_LEVELS, type Sudoku, type SudokuGame, type SudokuLevel } from '../../shared/sudoku';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const S = strings.ui.sudoku;
const clock = (secs: number) => `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;

/** Sudoku (plan-2.1.md K111): the one half done if there is one, or a level to begin at. */
export async function showSudoku(api: LamplightApi) {
  const { sudoku } = await api.desk();
  if (sudoku.game) play(api, sudoku.game);
  else levels(api, sudoku);
}

function levels(api: LamplightApi, s: Sudoku, said = '') {
  const start = (level: SudokuLevel) => {
    const game = newSudoku(level);
    void api.changeDesk({ do: 'sudoku', game });
    play(api, game);
  };
  replaceOpen(el('div.card.paper.sudoku-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, S.title), said ? el('p', { role: 'status' }, said) : null, el('p', {}, S.about),
    el('div.sudoku-levels', {}, ...SUDOKU_LEVELS.map((l) => {
      const d = s.done[l];
      return el('button', { type: 'button', onclick: () => start(l) }, el('b', {}, S.levels[l - 1]), el('span.hint', {}, d ? fill(S.record, { n: String(d.n), best: clock(d.best) }) : S.never));
    }))));
}

function play(api: LamplightApi, game: SudokuGame) {
  let { now, secs } = game;
  const marks = [...game.marks];
  const answer = answerTo(game.start);
  const back: { now: string; marks: number[] }[] = [];
  let at = Math.max(0, now.indexOf('0'));
  let small = false;
  let over = false;
  const time = el('span.sudoku-time', {}, clock(secs));
  const said = el('p.hint', { role: 'status' });
  const given = (i: number) => game.start[i] !== '0';
  const keep = () => api.changeDesk({ do: 'sudoku', game: { level: game.level, start: game.start, now, marks, secs } });

  const cells = Array.from({ length: 81 }, (_, i) => el('button.sudoku-cell', { type: 'button', tabindex: -1, onclick: () => pick(i) }));
  const board = el('div.sudoku-board', { role: 'group', 'aria-label': S.title }, ...cells);
  const digits = Array.from({ length: 9 }, (_, n) => el('button', { type: 'button', onclick: () => put(n + 1) }, String(n + 1)));
  const draw = () => {
    const wrong = clashes(now);
    cells.forEach((c, i) => {
      const v = now[i];
      c.className = ['sudoku-cell', given(i) && 'given', i === at && 'at', PEERS[at].includes(i) && 'near', v !== '0' && v === now[at] && 'same', wrong.has(i) && 'wrong'].filter(Boolean).join(' ');
      c.tabIndex = i === at ? 0 : -1;
      const notes = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => marks[i] & (1 << (n - 1)));
      c.replaceChildren(v !== '0' ? v : notes.length ? el('span.sudoku-marks', {}, ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => el('i', {}, notes.includes(n) ? String(n) : ''))) : '');
      c.setAttribute('aria-label', fill(S.cell, { row: String(Math.floor(i / 9) + 1), col: String((i % 9) + 1), what: v !== '0' ? v : notes.length ? fill(S.marked, { n: notes.join(' ') }) : S.blank }) + (wrong.has(i) ? `, ${S.clash}` : ''));
    });
    // A number with all nine in place is done with.
    digits.forEach((b, n) => { (b as HTMLButtonElement).disabled = !small && [...now].filter((v) => v === String(n + 1)).length >= 9 && now[at] !== String(n + 1); });
  };
  const pick = (i: number) => { at = i; draw(); cells[i].focus(); };
  const change = (to: () => void) => {
    back.push({ now, marks: [...marks] });
    to();
    draw();
    if (!isSolved(now)) return void keep();
    over = true;
    clearInterval(tick);
    sfx('success');
    void keep().then((desk) => { if (desk && card.isConnected) levels(api, desk.sudoku, fill(S.done, { level: S.levels[game.level - 1], time: clock(secs) })); });
  };
  const put = (n: number) => {
    if (over || given(at)) return;
    if (small && n) {
      if (now[at] === '0') change(() => { marks[at] ^= 1 << (n - 1); });
      return;
    }
    change(() => {
      const v = now[at] === String(n) ? 0 : n;
      now = now.slice(0, at) + v + now.slice(at + 1);
      if (!v) { if (!n) marks[at] = 0; return; }
      marks[at] = 0;
      for (const p of PEERS[at]) marks[p] &= ~(1 << (v - 1));
      sfx('click');
    });
  };
  const undo = () => { const b = back.pop(); if (!b || over) return; now = b.now; marks.splice(0, 81, ...b.marks); draw(); void keep(); };
  /** The square picked, or the first that is empty or wrong, filled in; it costs half a minute. */
  const help = () => {
    if (over) return;
    const i = now[at] !== answer[at] ? at : [...now].findIndex((v, n) => v !== answer[n]);
    if (i < 0) return;
    at = i;
    secs += 30;
    said.textContent = S.helped;
    change(() => { now = now.slice(0, i) + answer[i] + now.slice(i + 1); marks[i] = 0; for (const p of PEERS[i]) marks[p] &= ~(1 << (Number(answer[i]) - 1)); });
  };
  const smallKey = el('button', { type: 'button', 'aria-pressed': 'false', onclick: () => { small = !small; smallKey.setAttribute('aria-pressed', String(small)); draw(); } }, S.small);
  board.addEventListener('keydown', (ev) => {
    const e = ev as KeyboardEvent;
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -9, ArrowDown: 9 }[e.key as 'ArrowUp'];
    if (step) { if (!(step === -1 && at % 9 === 0) && !(step === 1 && at % 9 === 8) && cells[at + step]) pick(at + step); }
    else if (/^[1-9]$/.test(e.key)) put(Number(e.key));
    else if (e.key === '0' || e.key === 'Backspace' || e.key === 'Delete') put(0);
    else if (e.key === ' ') smallKey.click();
    else if (e.key.toLowerCase() === 'z' && (e.ctrlKey || e.metaKey)) undo();
    else return;
    e.preventDefault();
    e.stopPropagation();
  });
  const card = el('div.card.paper.sudoku-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, S.title), el('div.sudoku-head', {}, S.levels[game.level - 1], time), board,
    el('div.sudoku-keys', {}, ...digits), el('div.actions', {}, smallKey, el('button', { type: 'button', onclick: () => put(0) }, S.rub), el('button', { type: 'button', onclick: undo }, S.undo), el('button', { type: 'button', onclick: help }, S.help),
      el('button.link', { type: 'button', onclick: async () => { over = true; clearInterval(tick); const desk = await api.changeDesk({ do: 'sudoku', game: null }); if (desk) levels(api, desk.sudoku); } }, S.leave)), said, el('p.hint', {}, S.keys));
  // The time runs only while the grid is in front of someone.
  const tick = setInterval(() => {
    if (!card.isConnected) return clearInterval(tick);
    if (document.hidden) return;
    time.textContent = clock(++secs);
  }, 1000);
  card.addEventListener('panel-closed', () => { clearInterval(tick); if (!over) void keep(); });
  replaceOpen(card);
  pick(at);
}

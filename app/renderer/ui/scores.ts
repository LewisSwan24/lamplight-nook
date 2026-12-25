import { linesOf, type Desk } from '../../shared/desk';
import { fill, strings } from '../../shared/i18n';
import { ahead, PLAYER_CHARS, PLAYERS, totals } from '../../shared/scores';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const S = strings.ui.scores;
const show = (n: number) => (n < 0 ? `−${-n}` : String(n));

/** The score board (plan-2.1.md K173): who is playing, a row for each round, and who is ahead. It stays up until a new game is begun. */
export async function showScores(api: LamplightApi, desk?: Desk): Promise<void> {
  const { scores } = desk ?? await api.desk();
  const change = async (to: Parameters<LamplightApi['changeDesk']>[0]) => { const next = await api.changeDesk(to); if (next) { sfx('click'); void showScores(api, next); } };
  if (!scores.who.length) {
    const box = el('textarea', { rows: 4, placeholder: S.hint, 'aria-label': S.players }) as HTMLTextAreaElement;
    const said = el('span.hint', { role: 'status' });
    const start = () => {
      const who = linesOf(box.value).flatMap((l) => l.split(/[,\uff0c\u3001]/)).map((n) => n.trim()).filter(Boolean);
      if (who.length < 2) { said.textContent = S.few; return; }
      void change({ do: 'scores', who: who.slice(0, PLAYERS), rounds: [], low: low.checked });
    };
    const low = el('input', { type: 'checkbox' }) as HTMLInputElement;
    replaceOpen(el('div.card.paper.scores-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, S.title), el('p.hint', {}, fill(S.about, { n: String(PLAYERS), chars: String(PLAYER_CHARS) })), box, el('label.toggle', {}, low, S.low), el('div.actions', {}, said, el('button.default', { type: 'button', onclick: start }, S.start))));
    return void box.focus();
  }
  const sums = totals(scores);
  const first = ahead(scores);
  const inputs = scores.who.map((w) => el('input', { type: 'number', step: 'any', 'aria-label': fill(S.pointsOf, { who: w }) }) as HTMLInputElement);
  const add = () => void change({ do: 'scores', rounds: [...scores.rounds, inputs.map((i) => i.valueAsNumber || 0)] });
  inputs.forEach((input, i) => input.addEventListener('keydown', (e) => { if (e.key !== 'Enter' || e.isComposing) return; e.preventDefault(); if (inputs[i + 1]) inputs[i + 1].focus(); else add(); }));
  const table = el('table.weigh-table', {},
    el('thead', {}, el('tr', {}, el('th', {}, S.round), ...scores.who.map((w, i) => el('th', { scope: 'col' }, w, first.includes(i) ? el('div.hint', {}, S.ahead) : null)))),
    el('tbody', {}, ...scores.rounds.map((r, n) => el('tr', {}, el('th', { scope: 'row' }, String(n + 1)), ...r.map((p) => el('td', {}, show(p))))), el('tr', {}, el('th', { scope: 'row' }, S.now), ...inputs.map((i) => el('td', {}, i)))),
    el('tfoot', {}, el('tr', {}, el('th', { scope: 'row' }, S.total), ...sums.map((n, i) => el('td', {}, first.includes(i) ? el('strong', {}, show(n)) : show(n))))));
  let sure = false;
  const over = el('button.link', { type: 'button', onclick: () => {
    // The board is wiped: asked once more when there is something on it.
    if (scores.rounds.length && !sure) { sure = true; over.textContent = S.sure; return; }
    void change({ do: 'scores', who: [], rounds: [] });
  } }, S.over);
  replaceOpen(el('div.card.paper.scores-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, S.title), el('div.card-scroll', {}, table),
    el('div.actions', {}, over, el('button.link', { type: 'button', onclick: () => void change({ do: 'scores', rounds: [], who: scores.who }) }, S.again), scores.rounds.length ? el('button', { type: 'button', onclick: () => void change({ do: 'scores', rounds: scores.rounds.slice(0, -1) }) }, S.undo) : null, el('button.default', { type: 'button', onclick: add }, S.add))));
  inputs[0].focus();
}

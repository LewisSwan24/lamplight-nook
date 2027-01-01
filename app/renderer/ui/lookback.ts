import { fill, strings } from '../../shared/i18n';
import { roomFor } from '../../shared/dispatch';
import type { SceneId } from '../../shared/scenes';
import type { TownCounts } from '../../shared/towngrow';
import type { Work } from '../../shared/types';
import { el } from './dom';

const L = strings.ui.lookback;
const STEP_MS = 900;

/** The town as it was before the works from `k` on came back: what there is now, less those. `works` is oldest first. */
function townAt(now: TownCounts, works: readonly Work[], k: number, home: SceneId): TownCounts {
  const shops = { ...now.shops };
  const later = works.slice(k);
  for (const w of later) { const room = roomFor(w.shop, home); shops[room] = Math.max(0, shops[room] - 1); }
  return { total: Math.max(0, now.total - later.length), shops };
}

/**
 * How the street came to be (plan-2.1.md K217): a bar under the street that goes from the first work to today, and the lamps,
 * the bench and the signs come up along the way. Only what is shown changes; closing it puts today back.
 */
export function showLookback(at: { works: readonly Work[]; now: () => TownCounts; home: SceneId; show: (counts: TownCounts) => void; outside: () => boolean }) {
  document.querySelector('.lookback')?.remove();
  const works = [...at.works].reverse();
  let timer = 0;
  const range = el('input', { type: 'range', min: 0, max: works.length, step: 1, value: 0, 'aria-label': L.title, oninput: () => { stop(); draw(); } }) as HTMLInputElement;
  const words = el('span.lookback-words', { role: 'status' });
  const play = el('button', { type: 'button', onclick: () => (timer ? stop() : start()) }, L.pause);
  const draw = () => {
    const k = Number(range.value);
    const w = works[k - 1];
    words.textContent = w ? fill(L.line, { date: w.date, n: String(k), title: w.hushed ? strings.ui.health.lookback : w.title }) : L.first;
    range.setAttribute('aria-valuetext', words.textContent);
    at.show(k === works.length ? at.now() : townAt(at.now(), works, k, at.home));
  };
  const stop = () => { clearInterval(timer); timer = 0; play.textContent = L.play; };
  const start = () => {
    if (Number(range.value) >= works.length) range.value = '0';
    play.textContent = L.pause;
    // A shop with a great many works still gets there in about a minute.
    const by = Math.max(1, Math.round(works.length / 60));
    timer = window.setInterval(() => { range.value = String(Number(range.value) + by); draw(); if (Number(range.value) >= works.length) stop(); }, STEP_MS);
    draw();
  };
  const end = () => { stop(); clearInterval(watch); bar.remove(); at.show(at.now()); };
  const bar = el('div.lookback.paper', { role: 'group', 'aria-label': L.title, onkeydown: (e: KeyboardEvent) => { e.stopPropagation(); if (e.key === 'Escape') end(); } }, play, range, words, el('button', { type: 'button', onclick: end }, L.close));
  const watch = window.setInterval(() => { if (!at.outside()) end(); }, 500);
  document.querySelector('#ui')!.append(bar);
  play.focus();
  start();
}

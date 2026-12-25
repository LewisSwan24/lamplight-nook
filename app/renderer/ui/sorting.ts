import type { Handiwork } from '../../shared/handiwork';
import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const S = strings.ui.sorting;
const HOLES = ['street', 'river', 'away', 'back'] as const;
type Hole = (typeof HOLES)[number];
type Letter = { to: string; hole: Hole; stamp: boolean; ink: number };
const ROUND = 15;
/** A wrong hole costs this many seconds. */
const SLIP_S = 3;
const INKS = ['#c8483c', '#4868a0', '#689660', '#d99a3a'];

/** A round of letters: some for each of the places, and a few with no stamp, which go back whatever they say. */
function sack(random = Math.random): Letter[] {
  const from = (['street', 'river', 'away'] as const).flatMap((hole) => S.places[hole].map((to) => ({ to, hole })));
  const pick = <T>(list: T[]) => list.splice(Math.floor(random() * list.length), 1)[0];
  const pool = [...from];
  return Array.from({ length: ROUND }, () => {
    if (!pool.length) pool.push(...from);
    const l = pick(pool);
    const stamp = random() > 0.2;
    return { to: l.to, hole: stamp ? l.hole : 'back', stamp, ink: Math.floor(random() * INKS.length) };
  });
}

/** Sorting the post with Pip (plan-2.1.md K66): each letter into its pigeonhole, by a click or the keys 1 to 4, against the clock. */
export function showSorting(api: LamplightApi, now: Handiwork) {
  let kept = now;
  let letters: Letter[] = [];
  let at = 0;
  let wrong = 0;
  let began = 0;
  let clock: ReturnType<typeof setInterval> | undefined;
  const best = el('p.hint');
  const said = el('p', { role: 'status' }, S.start);
  const time = el('span.sort-time');
  const letter = el('div.post-letter', { 'aria-live': 'assertive' });
  const seconds = () => Math.round((performance.now() - began) / 1000) + wrong * SLIP_S;
  const holes = HOLES.map((h, i) => el('button.pigeonhole', { type: 'button', disabled: true, onclick: () => put(h) }, el('b', {}, `${i + 1}`), el('span', {}, S.holes[h]), el('i.pigeon-stack')) as HTMLButtonElement);
  const go = el('button.default', { type: 'button', onclick: () => start() }, S.go) as HTMLButtonElement;
  const paintBest = () => { best.textContent = kept.sorted ? fill(S.best, { n: String(kept.sorted.n), s: String(kept.sorted.best) }) : S.rules; };
  const show = () => {
    const l = letters[at];
    letter.replaceChildren(el('span.post-stamp', l.stamp ? { style: `background:${INKS[l.ink]}` } : { 'data-none': 'true' }, l.stamp ? '' : S.noStamp), el('span.post-to', {}, S.to), el('b', {}, l.to));
    time.textContent = fill(S.left, { n: String(ROUND - at), s: String(seconds()) });
  };
  const start = () => {
    letters = sack();
    at = wrong = 0;
    began = performance.now();
    for (const h of holes) { h.disabled = false; h.querySelector('i')!.style.height = '0'; }
    go.hidden = true;
    said.textContent = S.going;
    clearInterval(clock);
    clock = setInterval(() => { if (!letter.isConnected) clearInterval(clock); else time.textContent = fill(S.left, { n: String(ROUND - at), s: String(seconds()) }); }, 500);
    show();
    holes[0].focus();
  };
  const put = async (h: Hole) => {
    if (!letters[at]) return;
    const l = letters[at];
    if (h !== l.hole) {
      wrong++;
      sfx('fail');
      said.textContent = fill(l.stamp ? S.wrong : S.wrongStamp, { s: String(SLIP_S) });
      return;
    }
    sfx('click');
    said.textContent = S.right[at % S.right.length];
    const stack = holes[HOLES.indexOf(h)].querySelector('i')!;
    stack.style.height = `${Math.min(30, parseInt(stack.style.height || '0', 10) + 5)}px`;
    at++;
    if (at < ROUND) return show();
    clearInterval(clock);
    const took = Math.max(1, seconds());
    letters = [];
    for (const b of holes) b.disabled = true;
    letter.replaceChildren(el('b', {}, S.empty));
    time.textContent = '';
    const record = !kept.sorted || took < kept.sorted.best;
    kept = (await api.handiwork('sort', took)) ?? kept;
    sfx('success');
    said.textContent = fill(record ? S.record : S.done, { s: String(took), n: String(wrong) });
    paintBest();
    go.hidden = false;
    go.textContent = S.again;
    go.focus();
  };
  paintBest();
  letter.append(el('b', {}, S.waiting));
  replaceOpen(el('div.card.paper.sort-card', { role: 'dialog', onkeydown: (e: KeyboardEvent) => {
    const i = Number(e.key) - 1;
    if (!HOLES[i] || !letters.length) return;
    e.preventDefault();
    void put(HOLES[i]);
  } }, closeButton(), el('div.card-title', {}, S.title), said, letter, time, el('div.pigeonholes', {}, ...holes), best, el('div.actions', {}, go)));
  go.focus();
}

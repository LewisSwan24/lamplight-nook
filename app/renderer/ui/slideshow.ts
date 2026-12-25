import { fill, strings } from '../../shared/i18n';
import type { LamplightApi, Work } from '../../shared/types';
import { el } from './dom';
import { replaceOpen } from './panels';

const S = strings.ui.slideshow;
const EACH_MS = 6000;

/** The works one after another across the whole window (plan-2.1.md K99): by themselves every few seconds, or with the arrows; those with no picture are passed over. */
export function showSlides(api: LamplightApi, works: readonly Work[], back: () => void) {
  const frame = el('div.slide-frame', { 'aria-live': 'polite' });
  const words = el('div.slide-words');
  let at = -1;
  let going = true;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const pictures = new Map<string, Promise<string | undefined>>();
  const pictureOf = (w: Work) => {
    let p = pictures.get(w.id);
    if (!p) pictures.set(w.id, p = api.peekWork(w.id).then((k) => k?.picture, () => undefined));
    return p;
  };
  // Only the last call counts: the arrows may be pressed faster than a picture is made.
  let turn = 0;
  const go = async (by: 1 | -1) => {
    clearTimeout(timer);
    const mine = ++turn;
    for (let tried = 0, i = at; tried < works.length; tried++) {
      i = (i + by + works.length) % works.length;
      const src = await pictureOf(works[i]);
      if (mine !== turn || !card.isConnected) return;
      if (!src) continue;
      at = i;
      const w = works[i];
      frame.replaceChildren(el('img', { src, alt: w.title }));
      words.replaceChildren(el('b', {}, w.title), el('span', {}, w.date), el('span', {}, fill(S.at, { n: String(i + 1), all: String(works.length) })));
      if (going) timer = setTimeout(() => void go(1), EACH_MS);
      // The next one is made ready while this one is looked at.
      void pictureOf(works[(i + 1) % works.length]);
      return;
    }
    words.textContent = S.none;
  };
  const hold = el('button', { type: 'button', onclick: () => {
    going = !going;
    hold.textContent = going ? S.pause : S.play;
    clearTimeout(timer);
    if (going) timer = setTimeout(() => void go(1), 800);
  } }, S.pause);
  const card = el('div.card.slides', { role: 'dialog', 'aria-label': S.title, onkeydown: (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') void go(1);
    else if (e.key === 'ArrowLeft') void go(-1);
    else return;
    e.preventDefault();
  } }, frame, el('div.slide-foot', {}, words, el('div', {},
    el('button', { type: 'button', 'aria-label': S.before, onclick: () => void go(-1) }, '\u2190'), hold,
    el('button', { type: 'button', 'aria-label': S.after, onclick: () => void go(1) }, '\u2192'),
    el('button', { type: 'button', onclick: () => { clearTimeout(timer); back(); } }, S.stop))));
  words.textContent = S.wait;
  replaceOpen(card);
  hold.focus();
  void go(1);
}

import { strings } from '../../shared/i18n';
import { BOATS, type Boat } from '../game/festivals';
import { el } from './dom';
import { closeButton, closePanel, replaceOpen } from './panels';

/** The festivals' words (locales ui.festivals). */
type Riddle = { q: string; options: string[]; answer: number };
const words = () => (strings.ui as unknown as { festivals: {
  riddles: { title: string; right: string; wrong: string; next: string; done: string; list: Riddle[] };
  race: { title: string; ask: string; boats: Record<Boat, string>; no: string };
  moon: { title: string; ask: string; lay: string; no: string };
} }).festivals;

/**
 * A riddle lantern under a lamp at the lantern festival (plan-2.0.md J25): the riddle and three answers. A wrong one
 * says so and greys out; the right one says so and offers the next, `next()` giving it, or null when none are left.
 */
export function showRiddle(i: number, next: () => number | null, solved: (i: number) => void) {
  const R = words().riddles;
  const riddle = R.list[i];
  const said = el('p.riddle-said', { role: 'status' });
  const buttons = riddle.options.map((option, k) => el('button.riddle-option', { type: 'button', 'data-right': String(k === riddle.answer), onclick: () => {
    if (k !== riddle.answer) {
      said.textContent = R.wrong;
      buttons[k].disabled = true;
      return;
    }
    said.textContent = R.right;
    for (const b of buttons) b.disabled = true;
    buttons[k].classList.add('primary');
    solved(i);
    const after = next();
    more.replaceChildren(after === null
      ? el('p.riddle-done', {}, R.done)
      : el('button.primary.riddle-next', { type: 'button', onclick: () => showRiddle(after, next, solved) }, R.next));
  } }, option) as HTMLButtonElement);
  const more = el('div.riddle-more', {});
  replaceOpen(el('div.card.paper.riddle-card', {},
    closeButton(),
    el('div.card-title', {}, R.title),
    el('p.ride-say.riddle-q', {}, riddle.q),
    el('div.riddle-options', {}, ...buttons),
    said, more));
}

/** Before the dragon boat race (plan-2.0.md J25): which boat will be home first. `pick` is called with the guess. */
export function showRaceOffer(pick: (boat: Boat) => void) {
  const R = words().race;
  replaceOpen(el('div.card.paper.race-offer', {},
    closeButton(),
    el('div.card-title', {}, R.title),
    el('p.ride-say', {}, R.ask),
    el('div.ride-buttons', {},
      ...BOATS.map((boat) => el(`button.race-pick.race-${boat}`, { type: 'button', 'data-boat': boat, onclick: () => { closePanel(); pick(boat); } }, R.boats[boat])),
      el('button.race-no', { type: 'button', onclick: () => closePanel() }, R.no))));
}

/** At mid-autumn on the bench (plan-2.0.md J25): put out a plate of mooncakes? `lay` is called on yes. */
export function showMooncakeOffer(lay: () => void) {
  const M = words().moon;
  replaceOpen(el('div.card.paper.moon-offer', {},
    closeButton(),
    el('div.card-title', {}, M.title),
    el('p.ride-say', {}, M.ask),
    el('div.ride-buttons', {},
      el('button.primary.moon-lay', { type: 'button', onclick: () => { closePanel(); lay(); } }, M.lay),
      el('button.moon-no', { type: 'button', onclick: () => closePanel() }, M.no))));
}

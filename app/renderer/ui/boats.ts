import { BOAT_CHARS, BOAT_COLOURS, type BoatColour } from '../../shared/paperboats';
import { fill, locale, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, closePanel, replaceOpen } from './panels';

const B = strings.ui.boats;
let colour: BoatColour = 'white';

/** Fold a boat, write a line in it and put it on the river (plan-2.1.md K163); under it the lines read out of other people's. */
export async function showBoats(api: LamplightApi, launch: (colour: BoatColour) => void) {
  const { boats } = await api.desk();
  const words = el('input', { type: 'text', maxlength: BOAT_CHARS, placeholder: B.words, 'aria-label': B.words }) as HTMLInputElement;
  const chips = BOAT_COLOURS.map((c) => el('button.kind-chip', { type: 'button', onclick: () => { colour = c; mark(); } }, B.colours[c]));
  const mark = () => chips.forEach((b, i) => b.setAttribute('aria-pressed', String(BOAT_COLOURS[i] === colour)));
  mark();
  const form = el('form.riddle-form', {}, words, el('button.default', { type: 'submit' }, B.launch));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    await api.changeDesk({ do: 'boat', sent: words.value });
    sfx('click');
    closePanel();
    launch(colour);
  });
  const day = (d: string) => new Intl.DateTimeFormat(locale(), { month: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${d}T00:00:00Z`));
  replaceOpen(el('div.card.paper.boats-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, B.title), el('p', {}, B.about), el('div.kind-chips', { role: 'group', 'aria-label': B.paper }, el('span.hint', {}, B.paper), ...chips), form,
    el('div.card-scroll', {}, el('h4', {}, fill(B.found, { n: String(boats.read.length), all: String(B.lines.length) })), boats.read.length ? el('ul.week-list', {}, ...boats.read.filter((i) => B.lines[i]).map((i) => el('li', {}, B.lines[i]))) : el('p.hint', {}, B.how),
      boats.sent.some((s) => s.words) ? el('section', {}, el('h4', {}, B.sent), el('ul.week-list', {}, ...boats.sent.filter((s) => s.words).slice(-40).reverse().map((s) => el('li', {}, el('span.hint', {}, day(s.day)), ` ${s.words}`)))) : null)));
  words.focus();
}

/** Someone else's boat, picked out of the water. */
export function showTheirBoat(api: LamplightApi, line: number) {
  void api.changeDesk({ do: 'boat', read: line });
  replaceOpen(el('div.card.paper.boats-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, B.theirs), el('p.riddle-words', {}, B.lines[line]), el('div.actions', {}, el('button.default', { type: 'button', onclick: () => closePanel() }, B.back))));
}

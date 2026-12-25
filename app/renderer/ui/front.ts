import type { Desk } from '../../shared/desk';
import { repliesTo, FRONT_CHARS, FRONT_LIGHTS, FRONT_MARKS, MARKS, type FrontMark } from '../../shared/front';
import { strings } from '../../shared/i18n';
import { localDay } from '../../shared/localday';
import type { GuestId, LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const F = strings.ui.front;
const markEl = (m: FrontMark) => el('i.front-mark', { 'aria-hidden': 'true' }, ...MARKS[m].flatMap((row) => [...row].map((c) => el(c === '#' ? 'i.on' : 'i'))));

/** The blackboard outside the shop (plan-2.1.md K159): as it stands now, and what to chalk on it. */
export async function showFrontBoard(api: LamplightApi, changed: (desk: Desk) => void) {
  const [{ front }, shop] = await Promise.all([api.desk(), api.shopState()]);
  // What was chalked under it since (plan-2.1.md K183); new words begin with a clean board.
  const under = el('ul.front-replies', {}, ...repliesTo(front, localDay(new Date()), (shop.met ?? []).map((m) => m.id), 2).map((r) => el('li', {}, F.replies[r.who as GuestId][r.n], el('span', {}, ` ${strings.guests[r.who as GuestId]}`))));
  let mark = front.mark;
  const said = el('span.hint', { role: 'status' });
  const board = el('div.front-board');
  const words = el('textarea', { rows: 2, maxlength: FRONT_CHARS, placeholder: F.words, 'aria-label': F.words, oninput: () => draw() }) as HTMLTextAreaElement;
  words.value = front.words;
  const draw = () => { board.replaceChildren(markEl(mark), el('p', {}, words.value.trim() || F.blank), ...(words.value.trim() === front.words ? [under] : [])); marks.forEach((b, i) => b.setAttribute('aria-pressed', String(FRONT_MARKS[i] === mark))); };
  const marks = FRONT_MARKS.map((m) => el('button.kind-chip.front-pick', { type: 'button', 'aria-label': F.marks[m], title: F.marks[m], onclick: () => { mark = m; draw(); } }, markEl(m)));
  const keep = async (text: string) => {
    const desk = await api.changeDesk({ do: 'front', words: text, mark });
    if (!desk) return;
    changed(desk);
    sfx('click');
    words.value = desk.front.words;
    draw();
    said.textContent = desk.front.words ? F.out : F.in;
  };
  // The string of lights (plan-2.1.md K160) changes at once: the street is behind the card.
  let lights = front.lights;
  const strands = FRONT_LIGHTS.map((l) => el('button.kind-chip', { type: 'button', 'aria-pressed': String(l === lights), onclick: async () => {
    const desk = await api.changeDesk({ do: 'front', lights: l });
    if (!desk) return;
    lights = l;
    changed(desk);
    strands.forEach((b, i) => b.setAttribute('aria-pressed', String(FRONT_LIGHTS[i] === lights)));
  } }, F.lights[l]));
  draw();
  replaceOpen(el('div.card.paper.front-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, F.title), board, el('div.kind-chips', { role: 'group', 'aria-label': F.mark }, ...marks), words,
    el('div.try-row', {}, el('span.hint', {}, F.start), ...F.starts.map((s) => el('button.try-chip', { type: 'button', onclick: () => { words.value = s; draw(); } }, s))),
    el('div.kind-chips.front-lights', { role: 'group', 'aria-label': F.lightsTitle }, el('span.hint', {}, F.lightsTitle), ...strands),
    el('div.actions', {}, said, el('button', { type: 'button', onclick: () => void keep('') }, F.takeIn), el('button.default', { type: 'button', onclick: () => void keep(words.value) }, F.putOut))));
  words.focus();
}

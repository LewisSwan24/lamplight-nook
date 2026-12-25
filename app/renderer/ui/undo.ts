import { fill, locale, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import type { StepSaid } from '../../shared/undo';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const U = strings.ui.undo;
const STAYS_MS = 12_000;
/** What a step did, in words: "added “milk”", or only that something was changed. */
export const stepWords = (s: StepSaid) => (s.text ? fill(s.n > 1 ? U.many[s.how] : U.one[s.how], { text: s.text, n: String(s.n) }) : s.how === 'gone' ? U.goneOne : U.touched);

let show: ((words: string, id: number) => void) | null = null;
/** After something was put away somewhere by itself: what was done, and a way back. */
export const offerBack = async (api: LamplightApi, words: string) => { const last = (await api.steps())[0]; if (last?.can) show?.(words, last.id); };

/** "Taken away. Put it back" (plan-2.1.md K77), at the foot of the window for a little while; `again` draws the open card again. */
export function watchGone(api: LamplightApi, again: (tool: string) => void) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let last = 0;
  const words = el('span');
  const pill = el('div.undo-pill', { role: 'status', hidden: true }, words, el('button.link', { type: 'button', onclick: async () => {
    hide();
    const back = await api.takeBack(last);
    if (back) again(back.tool);
  } }, U.back));
  const hide = () => { clearTimeout(timer); pill.hidden = true; };
  // It waits while the pointer or the keyboard is on it.
  const wait = () => { clearTimeout(timer); timer = setTimeout(hide, STAYS_MS); };
  pill.addEventListener('pointerenter', () => clearTimeout(timer));
  pill.addEventListener('focusin', () => clearTimeout(timer));
  pill.addEventListener('pointerleave', wait);
  pill.addEventListener('focusout', wait);
  document.querySelector('#ui')!.append(pill);
  show = (text, id) => { last = id; words.textContent = text; pill.hidden = false; wait(); };
  api.onDeskGone((s) => show!(stepWords(s), s.id));
}

/** What was changed since the shop was opened, the latest first, each with a way back (plan-2.1.md K407). */
export async function showSteps(api: LamplightApi, nameOf: (tool: string) => string, open: (tool: string) => void) {
  const said = el('p.hint', { role: 'status' });
  const list = el('ul.aim-list.steps');
  const time = (at: number) => new Date(at).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });
  const draw = async () => {
    const steps = await api.steps();
    list.replaceChildren(...(steps.length ? steps.map((s) => el('li', {}, el('div.aim-head', {},
      el('span', {}, el('span.hint', {}, `${time(s.at)} `), el('button.link', { type: 'button', onclick: () => open(s.tool) }, nameOf(s.tool)), ` ${stepWords(s)}`),
      s.can ? el('button', { type: 'button', 'aria-label': `${U.back} ${nameOf(s.tool)} ${stepWords(s)}`, onclick: async () => {
        const back = await api.takeBack(s.id);
        sfx(back ? 'success' : 'fail');
        said.textContent = back ? fill(U.done, { what: `${nameOf(back.tool)} ${stepWords(back)}` }) : U.later;
        void draw();
      } }, U.back) : el('span.hint', {}, U.later)))) : [el('li.hint', {}, U.none)]));
  };
  await draw();
  replaceOpen(el('div.card.paper.plan-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, U.title), el('p.hint', {}, U.about), said, el('div.card-scroll', {}, list)));
}

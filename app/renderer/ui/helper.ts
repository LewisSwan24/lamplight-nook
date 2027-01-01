import { strings } from '../../shared/i18n';
import { el } from './dom';

const H = strings.ui.helper;
type Topic = keyof typeof H.topics;

/** Which of the questions a kind of work is asked, the most useful first; the rest of the kinds get the usual ones. */
const FOR: Partial<Record<string, Topic[]>> = {
  slides: ['reader', 'pages', 'tone', 'must'], speech: ['reader', 'minutes', 'tone', 'must'], letter: ['reader', 'tone', 'length', 'must'], poster: ['reader', 'look', 'words', 'must'],
  page: ['reader', 'look', 'words', 'must'], infographic: ['reader', 'look', 'words'], card: ['reader', 'tone', 'look'], invitation: ['reader', 'tone', 'look', 'must'], logo: ['look', 'words', 'must'],
  chart: ['reader', 'look', 'words'], sheet: ['reader', 'must'], research: ['reader', 'length', 'must'], health: ['must'], copyin: ['must'], notes: ['length', 'must'], certificate: ['reader', 'look', 'words'], wallpaper: ['look'], partyplan: ['must'], notice: ['reader', 'tone', 'length'], howto: ['reader', 'must'], timetable: ['look', 'must'], familytree: ['look'], costing: ['must'], moving: ['must'], naturelog: ['reader', 'look'], interview: ['reader', 'length', 'must'], yearbook: ['reader', 'tone', 'look'], programme: ['look', 'must'], colouring: ['reader', 'look'], explainer: ['reader', 'must'], allergycard: ['must'], messagebook: ['reader', 'look'], glossary: ['reader', 'length', 'must'], essentials: ['reader', 'must'], zine: ['reader', 'look'], dashboard: ['reader', 'must'], stocktake: ['must'], replies: ['tone', 'length'], remembrance: ['tone', 'must'], studyplan: ['must'], errand: ['must'], pricelist: ['look', 'must'], floorplan: ['must'], complaint: ['tone', 'must'], flowerplan: ['look', 'must'], bedtime: ['reader', 'tone'], document: ['reader', 'length', 'tone', 'must'],
};
const USUAL: Topic[] = ['reader', 'length', 'tone', 'must'];

/**
 * Help with the words of a slip (plan-2.1.md K72): the few things worth saying about this kind of work, each a row of
 * answers. A click writes one as a sentence into the box; another from the same row takes its place, the same again takes
 * it out. All of it done here, from a list; nothing is sent anywhere.
 */
export function slipHelper(want: HTMLTextAreaElement, kind: () => string | undefined) {
  const box = el('div.slip-helper', { hidden: true });
  const answered = new Map<Topic, string>();
  const has = (t: Topic) => { const s = answered.get(t); return s !== undefined && want.value.includes(s) ? s : null; };
  const write = (t: Topic, sentence: string) => {
    const old = has(t);
    let text = want.value;
    if (old) text = text.replace(old, () => (old === sentence ? '' : sentence));
    else text = `${text.trimEnd()}${text.trim() ? (/[。.!！?？\n]$/.test(text.trimEnd()) ? '' : H.stop) + H.space : ''}${sentence}`;
    if (old === sentence) answered.delete(t);
    else answered.set(t, sentence);
    want.value = text.trim();
    want.dispatchEvent(new Event('input'));
    draw();
  };
  const draw = () => {
    const topics = FOR[kind() ?? ''] ?? USUAL;
    box.replaceChildren(...topics.map((t) => el('div.helper-row', { role: 'group', 'aria-label': H.topics[t].ask }, el('span.hint', {}, H.topics[t].ask),
      ...H.topics[t].answers.map((a) => el('button.kind-chip', { type: 'button', 'aria-pressed': String(has(t) === a.say), onclick: () => write(t, a.say) }, a.name)))));
  };
  const toggle = el('button.link.helper-open', { type: 'button', 'aria-expanded': 'false', onclick: () => {
    box.hidden = !box.hidden;
    toggle.setAttribute('aria-expanded', String(!box.hidden));
    toggle.textContent = box.hidden ? H.open : H.close;
    if (!box.hidden) draw();
  } }, H.open);
  return { row: el('div', {}, toggle, box), draw: () => { if (!box.hidden) draw(); } };
}

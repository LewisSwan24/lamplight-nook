import { fill, locale, strings } from '../../shared/i18n';
import { WRITE_INS, type WriteIn } from '../../shared/writein';
import { TEMPLATES, type TemplateId } from '../../shared/templates';
import type { Work } from '../../shared/types';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';
import { workIconEl } from './shelf';

/** What usually comes next after each kind; the rest are a list below. */
const NEXT: Partial<Record<string, TemplateId[]>> = {
  research: ['slides', 'infographic', 'flashcards', 'document'], document: ['slides', 'infographic', 'poster', 'flashcards'], slides: ['speech', 'document', 'infographic', 'quizgame'],
  notes: ['flashcards', 'quizgame', 'slides', 'infographic'], sheet: ['chart', 'document', 'slides', 'infographic'], chart: ['slides', 'document', 'infographic', 'poster'],
  plan: ['sheet', 'slides', 'letter'], travel: ['album', 'sheet', 'card'], recipe: ['mealplan', 'card', 'menu', 'labels'], menu: ['poster', 'sheet', 'labels', 'page'],
  minutes: ['letter', 'plan', 'slides'], booklist: ['bookmarks', 'bookclub', 'infographic', 'poster'], resume: ['page', 'letter', 'speech', 'card'], timeline: ['slides', 'infographic', 'quizgame', 'poster'],
};
const USUAL: TemplateId[] = ['slides', 'document', 'infographic', 'poster'];

/**
 * One work made into another kind (plan-2.1.md K54): the ones that usually follow, and every other below. Choosing one
 * opens a slip with the work handed over and its words written.
 */
export function showInto(w: Work, go: (into: TemplateId) => void, translate: (to: WriteIn) => void, back: () => void) {
  const I = strings.ui.into;
  const names = strings.ui.templates as unknown as Record<string, string>;
  // Kinds that start from a file or a folder of the user's own are no use here.
  const kinds = TEMPLATES.filter((t) => !('source' in t) && !('photos' in t) && t.id !== w.template).map((t) => t.id as TemplateId);
  const first = (NEXT[w.template ?? ''] ?? USUAL).filter((id) => kinds.includes(id));
  const button = (id: TemplateId) => el('button.into-kind', { type: 'button', onclick: () => go(id) }, workIconEl(id), names[id]);
  // The same work in another language (plan-2.1.md K219), each named in its own.
  const to = el('select', { 'aria-label': I.translate }, ...WRITE_INS.map((l) => el('option', { value: l, lang: l }, new Intl.DisplayNames(l, { type: 'language' }).of(l) ?? l))) as HTMLSelectElement;
  to.value = locale().startsWith('zh') ? 'en' : 'zh-Hans';
  const card = el('div.card.paper.into-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, fill(I.title, { title: w.title })), el('p', {}, I.hint),
    el('div.into-translate', {}, el('span', {}, I.translate), to, el('button', { type: 'button', onclick: () => translate(to.value as WriteIn) }, I.translateGo)),
    el('div.card-scroll', {}, el('div.into-kinds.first', {}, ...first.map(button)), el('h4', {}, I.others), el('div.into-kinds', {}, ...kinds.filter((id) => !first.includes(id)).map(button))),
    el('div.actions', {}, el('button', { type: 'button', onclick: back }, strings.ui.peek.back)));
  replaceOpen(card);
  card.querySelector<HTMLButtonElement>('.into-kind')?.focus();
}

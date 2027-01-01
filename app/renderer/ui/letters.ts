import { dateFormat, fill, strings } from '../../shared/i18n';
import { LETTERS, type Answer } from '../../shared/letters';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';
import { readButton } from './speak';

const L = strings.ui.letters;
const dayOf = (day: string) => dateFormat({ month: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));

/** One letter on its paper: first a word on what was answered to the one before. */
function sheet(i: number, answers: readonly Answer[]): HTMLElement {
  const letter = L.list[i];
  const before = answers[i - 1];
  const paper: HTMLElement = el('div.letter-sheet', {}, readButton(() => Array.from(paper.querySelectorAll('p'), (p) => p.textContent).join('\n')), el('p', {}, L.hello),
    before && letter.after.length ? el('p', {}, letter.after[before.reply]) : null,
    ...letter.body.map((p) => el('p', {}, p)), el('p.letter-sign', {}, L.sign));
  return paper;
}

/** Miss Willow's letters (plan-2.1.md K24): the one waiting with its three replies, and those answered under it. */
export function showLetters(answers: readonly Answer[], waiting: number | null, answer: (reply: number) => Promise<Answer[] | null>) {
  const old = answers.map((a, i) => el('details.letter-old', {}, el('summary', {}, fill(L.nth, { n: String(i + 1), title: L.list[i].title })),
    sheet(i, answers), el('p.hint', {}, fill(L.answered, { day: dayOf(a.day), text: L.list[i].replies[a.reply] })))).reverse();
  const note = answers.length >= LETTERS ? L.all : answers.length ? L.wait : L.none;
  replaceOpen(el('div.card.paper.letters-card', { role: 'dialog', 'data-tool': 'letters' }, closeButton(),
    el('div.card-title', {}, waiting === null ? L.title : fill(L.nth, { n: String(waiting + 1), title: L.list[waiting].title })),
    el('div.card-scroll', {},
      waiting === null ? el('p.hint', {}, note) : sheet(waiting, answers),
      waiting === null ? null : el('div.letter-replies', { role: 'group', 'aria-label': L.reply }, el('h4', {}, L.reply),
        ...L.list[waiting].replies.map((text, i) => el('button', { type: 'button', onclick: async () => {
          const next = await answer(i);
          if (next) showLetters(next, null, answer);
        } }, text))),
      old.length ? el('h4', {}, L.old) : null, ...old)));
}

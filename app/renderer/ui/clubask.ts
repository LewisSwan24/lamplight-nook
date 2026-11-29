import { CLUB_ANSWERS, type ClubAnswer } from '../../shared/clubnights';
import { strings } from '../../shared/i18n';
import { el } from './dom';
import { closePanel, replaceOpen } from './panels';

/**
 * The book club's question (plan-2.0.md J42): the reader beside the empty stool asks whether you have read the book,
 * and the card offers three answers. Choosing one closes it; closing it without one is no answer.
 */
export function showClubAsk(question: string, answer: (a: ClubAnswer) => void) {
  const C = strings.ui.club;
  const card = el('div.card.paper.club-ask', { role: 'dialog', 'aria-label': question },
    el('p.club-question', {}, question),
    el('div.club-answers', {}, ...CLUB_ANSWERS.map((a) => {
      const b = el('button.club-answer', { type: 'button', 'data-answer': a }, C.answers[a]) as HTMLButtonElement;
      b.onclick = () => {
        closePanel();
        answer(a);
      };
      return b;
    })));
  replaceOpen(card);
}

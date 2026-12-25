import type { Desk, DeskChange } from '../../shared/desk';
import { answered, canQuiz, cardsFrom, DECK_NAME, dueCards, knownWell, quizOf, type Deck } from '../../shared/decks';
import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { showDeckPrint } from './deckprint';
import { closeButton, replaceOpen } from './panels';

const D = strings.ui.decks;

/** The decks and what is due in each (plan-2.1.md K74); a new one is made out of pasted lines. */
export async function showDecks(api: LamplightApi, today: string, changed: (desk: Desk) => void) {
  const change = async (c: DeskChange) => { const next = await api.changeDesk(c); if (next) changed(next); return next; };
  const desk = await api.desk();
  const again = () => void showDecks(api, today, changed);
  const row = (d: Deck) => {
    const due = dueCards(d, today).length;
    const drop = el('button.link', { type: 'button', onclick: async () => {
      if (!drop.dataset.sure) { drop.dataset.sure = '1'; drop.textContent = D.dropSure; return; }
      if (await change({ do: 'dropDeck', id: d.id })) again();
    } }, D.drop);
    return el('li.deck', {}, el('div', {}, el('b', {}, d.name), el('span.hint', {}, fill(D.count, { n: String(d.cards.length), known: String(knownWell(d)) }))),
      el('button.link', { type: 'button', 'aria-label': `${D.look} ${d.name}`, onclick: () => pages(d) }, D.look), drop, d.cards.length ? el('button.link', { type: 'button', 'aria-label': `${strings.ui.deckPrint.title} ${d.name}`, onclick: () => showDeckPrint(api, d, again) }, strings.ui.deckPrint.title) : null, canQuiz(d) ? el('button', { type: 'button', 'aria-label': fill(D.quizOne, { name: d.name }), onclick: () => quiz(d, false) }, D.quiz) : null, el('button.default', { type: 'button', disabled: !due, onclick: () => study(d) }, due ? fill(D.go, { n: String(due) }) : D.restToday));
  };
  /** Every card of a deck, to look through and put right (plan-2.1.md K409). How well each is known stays with it. */
  const pages = (deck: Deck) => {
    let now = deck;
    const told = el('p.hint', { role: 'status' });
    const list = el('ul.deck-pages');
    const save = async (cards: Deck['cards']) => { const next = await change({ do: 'putRight', of: 'decks', id: deck.id, patch: { cards } }); now = next?.decks.find((x) => x.id === deck.id) ?? now; told.textContent = next ? D.kept : D.both; return next; };
    const side = (value: string, label: string, keep: (v: string) => void) => { const b = el('input', { type: 'text', maxlength: 400, value, 'aria-label': label, onchange: () => keep(b.value.trim()) }) as HTMLInputElement; return b; };
    const paint = () => {
      const typed = find.value.trim().toLowerCase();
      const some = now.cards.flatMap((c, i) => (!typed || `${c.q} ${c.a}`.toLowerCase().includes(typed) ? [[c, i] as const] : []));
      list.replaceChildren(...some.slice(0, 80).map(([c, i]) => el('li', {}, side(c.q, D.front, (q) => { if (q) void save(now.cards.map((x, j) => (j === i ? { ...x, q } : x))); }), side(c.a, D.behind, (a) => { if (a) void save(now.cards.map((x, j) => (j === i ? { ...x, a } : x))); }),
        el('button.link', { type: 'button', 'aria-label': fill(strings.ui.things.dropOne, { name: c.q }), onclick: () => void save(now.cards.filter((_, j) => j !== i)).then(paint) }, '\u00D7'))),
        ...(some.length > 80 ? [el('li.hint', {}, fill(D.moreCards, { n: String(some.length - 80) }))] : some.length ? [] : [el('li.hint', {}, D.noneFound)]));
    };
    const find = el('input', { type: 'search', placeholder: D.find, 'aria-label': D.find, oninput: () => paint() }) as HTMLInputElement;
    const [q, a] = [D.front, D.behind].map((l) => el('input', { type: 'text', maxlength: 400, required: true, placeholder: l, 'aria-label': l }) as HTMLInputElement);
    const one = el('form.deck-one', {}, q, a, el('button', { type: 'submit' }, D.addOne));
    one.addEventListener('submit', (e) => { e.preventDefault(); void save([{ q: q.value.trim(), a: a.value.trim(), box: 0 }, ...now.cards]).then((ok) => { if (ok) { q.value = a.value = find.value = ''; paint(); q.focus(); } }); });
    const called = side(deck.name, D.name, (name) => { if (name) void change({ do: 'putRight', of: 'decks', id: deck.id, patch: { name } }).then((ok) => { told.textContent = ok ? D.kept : D.sameName; }); });
    paint();
    replaceOpen(el('div.card.paper.decks-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, deck.name), el('label.fix-box', {}, el('span.hint', {}, D.name), called), one, now.cards.length > 8 ? find : null, told, el('div.card-scroll', {}, list), el('div.actions', {}, el('button.default', { type: 'button', onclick: again }, D.back))));
  };
  /** Ten questions with answers to pick from (plan-2.1.md K140). It changes nothing about when a card is asked next. */
  const quiz = (deck: Deck, back: boolean) => {
    const all = quizOf(deck, back);
    const missed: { q: string; a: string }[] = [];
    const ask = (i: number) => {
      if (i >= all.length) {
        sfx(missed.length ? 'click' : 'success');
        return replaceOpen(el('div.card.paper.study-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, deck.name), el('p', {}, fill(missed.length ? D.quizDone : D.quizAll, { n: String(all.length), right: String(all.length - missed.length) })),
          el('div.card-scroll', {}, el('ul.week-list', {}, ...missed.map((m) => el('li', {}, el('b', {}, m.q), ` ${m.a}`)))),
          el('div.actions', {}, el('button', { type: 'button', onclick: again }, D.back), el('button', { type: 'button', onclick: () => quiz(deck, !back) }, back ? D.quizFront : D.quizBack), el('button.default', { type: 'button', onclick: () => quiz(deck, back) }, D.quizAgain))));
      }
      const { q, of, right } = all[i];
      let said = false;
      const next = el('button.default', { type: 'button', hidden: true, onclick: () => ask(i + 1) }, D.quizNext);
      const told = el('p.hint', { role: 'status' }, D.quizKeys);
      const picks = of.map((a, n) => el('button.quiz-pick', { type: 'button', onclick: () => {
        if (said) return;
        said = true;
        if (n !== right) missed.push({ q, a: of[right] });
        picks[right].classList.add('right');
        if (n !== right) picks[n].classList.add('wrong');
        told.textContent = n === right ? D.quizRight : fill(D.quizWrong, { a: of[right] });
        sfx('click');
        next.hidden = false;
        next.focus();
      } }, el('span', { 'aria-hidden': 'true' }, String(n + 1)), a));
      replaceOpen(el('div.card.paper.study-card', { role: 'dialog', onkeydown: (e: KeyboardEvent) => { const n = Number(e.key); if (n >= 1 && n <= picks.length && !said) { e.preventDefault(); picks[n - 1].click(); } } },
        closeButton(), el('div.card-title', {}, deck.name), el('p.hint', {}, `${i + 1} / ${all.length}`), el('div.study-question', {}, q), el('div.quiz-picks', {}, ...picks), told, el('div.actions', {}, next)));
      picks[0].focus();
    };
    ask(0);
  };
  /** One card after another; one not known comes round again before the end. */
  const study = (deck: Deck) => {
    let now = deck;
    const line = dueCards(deck, today);
    const all = line.length;
    let done = 0;
    let missed = 0;
    // A card asked again in the same sitting only has its first answer counted.
    const seen = new Set<number>();
    const ask = () => {
      const at = line[0];
      if (at === undefined) {
        sfx('success');
        return replaceOpen(el('div.card.paper.study-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, deck.name), el('p', {}, fill(missed ? D.done : D.doneAll, { n: String(all), missed: String(missed) })),
          el('div.actions', {}, el('button.default', { type: 'button', onclick: again }, D.back))));
      }
      const card = now.cards[at];
      const say = async (known: boolean) => {
        line.shift();
        if (!seen.has(at)) {
          seen.add(at);
          now = { ...now, cards: now.cards.map((c, i) => (i === at ? answered(c, known, today) : c)) };
          await change({ do: 'answerCard', id: deck.id, at, known });
          if (!known) missed++;
        }
        if (known) done++;
        else line.splice(Math.min(4, line.length), 0, at);
        ask();
      };
      const answer = el('div.study-answer', { hidden: true, 'aria-live': 'polite' }, card.a);
      const no = el('button', { type: 'button', hidden: true, onclick: () => void say(false) }, D.no);
      const yes = el('button.default', { type: 'button', hidden: true, onclick: () => void say(true) }, D.yes);
      const show = el('button.default', { type: 'button', onclick: () => { answer.hidden = no.hidden = yes.hidden = false; show.hidden = true; yes.focus(); } }, D.show);
      replaceOpen(el('div.card.paper.study-card', { role: 'dialog', onkeydown: (e: KeyboardEvent) => {
        if (answer.hidden || (e.key !== '1' && e.key !== '2')) return;
        e.preventDefault();
        void say(e.key === '2');
      } }, closeButton(), el('div.card-title', {}, deck.name), el('p.hint', {}, fill(D.at, { done: String(done), all: String(all) })),
      el('div.study-question', {}, card.q), answer, el('div.actions', {}, no, yes, show), el('p.hint', {}, D.keys)));
      show.focus();
    };
    ask();
  };
  const name = el('input', { type: 'text', maxlength: DECK_NAME, placeholder: D.name, 'aria-label': D.name, required: true }) as HTMLInputElement;
  const text = el('textarea', { rows: 5, placeholder: D.paste, 'aria-label': D.paste, required: true }) as HTMLTextAreaElement;
  const said = el('p.hint', { role: 'status' }, D.how);
  text.addEventListener('input', () => { const { cards, left } = cardsFrom(text.value); said.textContent = text.value.trim() ? fill(left ? D.foundSome : D.found, { n: String(cards.length), left: String(left) }) : D.how; });
  const form = el('form.deck-form', {}, el('h4', {}, D.add), name, text, said, el('div.actions', {}, el('button', { type: 'submit' }, D.make)));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!cardsFrom(text.value).cards.length) return void (said.textContent = D.noCards);
    if (await change({ do: 'addDeck', name: name.value, text: text.value })) again();
    else said.textContent = D.full;
  });
  replaceOpen(el('div.card.paper.decks-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, D.title),
    el('div.card-scroll', {}, desk.decks.length ? el('ul.decks', {}, ...desk.decks.map(row)) : el('p.hint', {}, D.none), form)));
}

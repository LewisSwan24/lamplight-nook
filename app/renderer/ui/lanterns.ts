import riverData from '../../../assets/sprites/river-life.json';
import riverUrl from '../../../assets/sprites/river-life.png';
import { fill, locale, strings } from '../../shared/i18n';
import { floatedOn, LANTERN_ANSWERS, LANTERN_KINDS, lanternBack, WISH_CHARS, type Lantern, type LanternAnswer, type LanternKind } from '../../shared/lanterns';
import { el } from './dom';
import { closeButton, closePanel, replaceOpen } from './panels';

const L = strings.ui.lanterns;
const FRAMES = (riverData as unknown as { frames: Record<string, number[]> }).frames;
const dayOf = (day: string) => new Intl.DateTimeFormat(locale(), { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
/** A lantern off the river's own picture, three times its size. */
const picture = (kind: LanternKind) => {
  const [x, y, w, h] = FRAMES[kind];
  const c = el('canvas.lantern-picture', { width: w, height: h, style: `width:${w * 3}px;height:${h * 3}px`, 'aria-hidden': 'true' }) as HTMLCanvasElement;
  const img = new Image();
  img.onload = () => c.getContext('2d')!.drawImage(img, x, y, w, h, 0, 0, w, h);
  img.src = riverUrl;
  return c;
};

/** Writing the wish and setting the lantern on the water (plan-2.1.md K36). */
export function showFloat(float: (kind: LanternKind, wish: string) => Promise<void>) {
  let kind: LanternKind = LANTERN_KINDS[0];
  const kinds = LANTERN_KINDS.map((k) => el('button.lantern-kind', { type: 'button', 'aria-pressed': String(k === kind), onclick: () => {
    kind = k;
    kinds.forEach((b, i) => b.setAttribute('aria-pressed', String(LANTERN_KINDS[i] === k)));
  } }, picture(k), L.kinds[k]));
  const wish = el('textarea.week-words', { rows: 2, maxlength: WISH_CHARS, placeholder: L.hint, 'aria-label': L.wish }) as HTMLTextAreaElement;
  const form = el('form.card.paper.lantern-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, L.floatTitle), el('p', {}, L.floatText),
    el('div.lantern-kinds', { role: 'group', 'aria-label': L.which }, ...kinds), wish, el('div.actions', {}, el('button.default', { type: 'submit' }, L.float)));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!wish.value.trim()) return wish.focus();
    await float(kind, wish.value);
    closePanel();
  });
  replaceOpen(form);
  wish.focus();
}

/** The lantern that is back, if one is, and all that were ever set out. */
export function showLanterns(list: readonly Lantern[], today: string, answer: (day: string, how: LanternAnswer) => Promise<Lantern[] | null>, said = '') {
  const back = lanternBack(list, today);
  const how = (l: Lantern) => (l.end ? fill(l.end.how === 'true' ? L.cameTrue : L.letGo, { day: dayOf(l.end.day) }) : fill(L.out, { day: dayOf(l.back) }));
  const others = [...list].reverse().filter((l) => l !== back);
  replaceOpen(el('div.card.paper.lantern-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, back ? L.backTitle : L.title),
    el('div.card-scroll', {},
      said ? el('p', { role: 'status' }, said) : null,
      back ? el('section.lantern-back', {}, picture(back.kind), el('p', {}, fill(L.backText, { day: dayOf(back.day) })), el('blockquote', {}, back.wish),
        el('div.letter-replies', { role: 'group', 'aria-label': L.ask }, el('h4', {}, L.ask), ...LANTERN_ANSWERS.map((a) => el('button', { type: 'button', onclick: async () => {
          const next = await answer(back.day, a);
          if (next) showLanterns(next, today, answer, L.answered[a]);
        } }, L.answers[a])))) : null,
      !back && !floatedOn(list, today) ? el('p.hint', {}, L.where) : null,
      others.length ? el('ul.lantern-list', {}, ...others.map((l) => el('li', {}, picture(l.kind), el('div', {}, el('b', {}, l.wish), el('span.hint', {}, `${dayOf(l.day)} \u00B7 ${how(l)}`))))) : null)));
}

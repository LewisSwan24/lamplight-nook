import type { CatDay } from '../../shared/catdays';
import { CAT_GIFTS, FOODS, PATS_A_DAY, stageOf, STAGES, wants, type Cat, type CatGift, type Food } from '../../shared/cat';
import { fill, locale, strings } from '../../shared/i18n';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';
import { withPortrait } from './portraits';

const C = strings.ui.cat;
const dayOf = (day: string) => new Intl.DateTimeFormat(locale(), { month: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));

/** The things carried in, 8 by 8, drawn here. */
const COLORS: Record<string, string> = { k: '#7a5236', o: '#b08050', y: '#e8b84a', w: '#faf6ec', r: '#c8483c', g: '#689660', u: '#4868a0', a: '#70accc', p: '#d69696', d: '#96826e', x: '#2a2233' };
const SHAPES: Record<CatGift, string[]> = {
  button: ['..uuuu..', '.uaaaau.', 'uaxaaxau', 'uaaaaaau', 'uaaaaaau', 'uaxaaxau', '.uaaaau.', '..uuuu..'],
  leaf: ['......r.', '...rrro.', '..rrorr.', '.rrorrr.', '.rorrr..', '.orrr...', 'k.......', '........'],
  cork: ['........', '..oooo..', '..okoo..', '..oooo..', '..ooko..', '..oooo..', '..kooo..', '........'],
  yarn: ['..pppp..', '.pprrpp.', 'pprpprpp', 'prpprppp', 'pprpprpp', '.pprrpp.', '..pppp.r', '......r.'],
  feather: ['......aa', '....aaaw', '...aawaa', '..aawaa.', '.aawaa..', '.awaa...', '.w......', 'w.......'],
  pencap: ['..xx....', '..xxy...', '..xxy...', '..xxy...', '..xxy...', '..xx....', '..xx....', '..xx....'],
  bell: ['...yy...', '..yyyy..', '.yyywyy.', '.yyyyyy.', 'yyyyyyyy', 'yxxxxxxy', '.yyxyyy.', '...yy...'],
  acorn: ['...k....', '.kkkkkk.', 'kokokokk', '.oooooo.', '.oywooo.', '.oyoooo.', '..oooo..', '...oo...'],
  ribbon: ['........', 'rr....rr', 'rrr..rrr', 'rrrrrrrr', '...rr...', '..rrrr..', '.rr..rr.', 'rr....rr'],
  coin: ['..yyyy..', '.yooooy.', 'yooyyooy', 'yoyooooy', 'yoyooooy', 'yooyyooy', '.yooooy.', '..yyyy..'],
  sock: ['..wwww..', '..rrrr..', '..wwww..', '..rrrr..', '..wwwww.', '.wwwwwww', '.rwwwwrr', '........'],
  marble: ['..gggg..', '.gwggag.', 'gwgggaag', 'gggaaagg', 'gggaaggg', 'gagggggg', '.gaaggg.', '..gggg..'],
  note: ['wwwwwww.', 'wddddww.', 'wwwwwww.', 'wdddwww.', 'wwwwwww.', 'wddddpp.', 'wwwwwp..', '........'],
  star: ['...yy...', '...yy...', 'yyyyyyyy', '.yywyyy.', '..yyyy..', '.yyyyyy.', '.yy..yy.', '........'],
};
function picture(id: CatGift): HTMLElement {
  const c = el('canvas.cat-gift', { width: 8, height: 8, 'aria-hidden': 'true' }) as HTMLCanvasElement;
  const ctx = c.getContext('2d')!;
  SHAPES[id].forEach((row, y) => [...row].forEach((k, x) => { if (COLORS[k]) { ctx.fillStyle = COLORS[k]; ctx.fillRect(x, y, 1, 1); } }));
  return c;
}

/** Chestnut's card (plan-2.1.md K39): how the two of you get on, a pat, a bowl, and what has been carried in. */
const whatOf = (d: CatDay) => strings.ui.catDays.list[d.when][d.n];
/** Today's, and the days before folded away. */
function catDays(days: readonly CatDay[], today: string): HTMLElement {
  const now = days.find((d) => d.day === today);
  const before = days.filter((d) => d !== now).reverse();
  return el('div', {}, el('h4', {}, strings.ui.catDays.title), now ? el('p', {}, whatOf(now)) : null,
    before.length ? el('details', {}, el('summary', {}, fill(strings.ui.catDays.before, { n: String(before.length) })), el('ul.week-list', {}, ...before.map((d) => el('li', {}, el('span.hint', {}, `${dayOf(d.day)} `), whatOf(d))))) : null);
}
export function showCat(cat: Cat, act: { pat: () => Promise<Cat>; feed: (food: Food) => Promise<Cat | null>; /** What it did today and before (plan-2.1.md K370). */ days?: readonly CatDay[] }, said = '') {
  const after = (next: Cat, words: string) => {
    const came = next.gifts.length > cat.gifts.length ? next.gifts.at(-1)! : null;
    if (came) sfx('open');
    showCat(next, act, came ? `${words} ${fill(C.brought, { what: C.gifts[came.id].name })}` : words);
  };
  const stage = stageOf(cat.fond);
  const card = el('div.card.paper.cat-card', { role: 'dialog' }, closeButton(),
    el('div.card-scroll', {},
      withPortrait('cat', 'happy', el('div.card-title', {}, strings.actors.cat), el('div', {}, C.stages[stage]),
        el('span.cat-hearts', { role: 'img', 'aria-label': fill(C.stageOf, { n: String(stage + 1), all: String(STAGES.length) }) }, '\u2665'.repeat(stage + 1) + '\u2661'.repeat(STAGES.length - 1 - stage))),
      el('p', { role: 'status' }, said || (cat.fed ? C.full : C.hints[wants(cat.day)])),
      el('div.cat-acts', {},
        el('button.default', { type: 'button', onclick: async () => {
          const more = cat.pats < PATS_A_DAY;
          after(await act.pat(), more ? C.pats[cat.pats % C.pats.length] : C.enough);
        } }, C.pat),
        ...(cat.fed ? [] : FOODS.map((f) => el('button', { type: 'button', onclick: async () => {
          const next = await act.feed(f);
          if (next) after(next, f === wants(cat.day) ? fill(C.loved, { food: C.foods[f] }) : fill(C.ate, { food: C.foods[f] }));
        } }, C.foods[f])))),
      act.days?.length ? catDays(act.days, cat.day) : null,
      el('h4', {}, fill(C.shelf, { n: String(cat.gifts.length), all: String(CAT_GIFTS.length) })),
      cat.gifts.length ? el('ul.cat-gifts', {}, ...[...cat.gifts].reverse().map((g) => el('li', {}, picture(g.id), el('div', {}, el('b', {}, C.gifts[g.id].name), el('span', {}, C.gifts[g.id].about), el('span.hint', {}, dayOf(g.day)))))) : el('p.hint', {}, C.noGifts)));
  replaceOpen(card);
  card.querySelector<HTMLButtonElement>('.cat-acts button')?.focus();
}

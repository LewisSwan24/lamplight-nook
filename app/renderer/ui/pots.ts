import { DAYS, growthOf, inBloom, PLANTS, seeds, thirsty, type Plant, type Pot, type Pots } from '../../shared/pots';
import { fill, locale, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const P = strings.ui.pots;
const dayOf = (day: string) => new Intl.DateTimeFormat(locale(), { month: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));

/** Everything here is drawn in code, 16 by 24 to a pot. */
const COLORS: Record<string, string> = { g: '#4f7a3a', l: '#7fa85a', y: '#e8b84a', o: '#d98032', r: '#c8483c', p: '#e39aa8', w: '#faf6ec', v: '#8a6bb0', V: '#a98bcb', u: '#5a7fc0', k: '#6b4a33' };
/** In flower or in fruit: 12 rows of 16, down to the rim. */
const FLOWERS: Record<Plant, string[]> = {
  mint: ['................', '......w.........', '.....lwl..w.....', '....lglgl.w.....', '......g..lwl....', '...ll.g.lglgl...', '..lglllgl.g.....', '.....lgl..g.ll..', '..ll..g.llgllgl.', '.lglllg..lgl....', '....lgg...g.....', '......gggg......'],
  marigold: ['................', '.....oyo........', '....oyyyo.......', '....yoooy..oyo..', '....oyyyo.oyyyo.', '.....oyo..yoooy.', '......g...oyyyo.', '..ll..g....oyo..', '..lgl.g.ll..g...', '....lgglgl..g...', '......gg...g....', '.......gggg.....'],
  tulip: ['......p.p.......', '.....ppppp......', '.....pprpp......', '.....prrrp......', '......prp..r.r..', '.......g..rrrrr.', '.......g..rrrrr.', '..l....g...rrr..', '..ll...g..l.g...', '..lgl..g.ll.g...', '...lgl.gllgg....', '....lgggggg.....'],
  strawberry: ['................', '................', '.....ll..ll.....', '....lggllggl....', '...llglgglgll...', '..lgg.lggl.ggl..', '..lgl.wgg..lgl..', '.g..g.yw.g...g..', '.rr.g....g..rr..', 'rryr.g..g..ryrr.', 'ryrr.g..g..rrry.', '.rr...gg....rr..'],
  lavender: ['....v.....V.....', '...vVv...vvv....', '...VvV.v.VvV....', '...vVv.Vvvvv.v..', '...VvVvvvVvVvVv.', '....g.vVv.g.vvv.', '....g.VvV.g.VvV.', '.v..g..g..g..g..', 'vVv.g..g..g..g..', 'VvV..g.g.g..g...', '.g.ll.ggg.ll....', '..gglllgllgg....'],
  tomato: ['.......l........', '.....llgll......', '...rr..g..l.....', '..rrrr.gllgl....', '..rwrrlg........', '...rr.lgl..rr...', '....l..g..rwrr..', '...lglgg..rrrr..', '.......glll.rr..', '..oo.llg..gl....', '.oyoo..g........', '..oo..ggg.......'],
  morningglory: ['...uu......uu...', '..uwwu.l..uwwu..', '..uwwu.gl.uwwu..', '...uu..g...uu...', '..l..ggkg..g.l..', '.lgl.g.k.gg.lgl.', '...ggg.k..uu....', '..g..g.k.uwwu...', '.uu...gkguwwu...', 'uwwu..gk.guu....', 'uwwugg.kg.......', '.uu...ggkg......'],
  sunflower: ['.....yyyyy......', '....yykkkyy.....', '...yykokokyy....', '...ykkokkoky....', '...yykokokyy....', '....yykkkyy.....', '.....yyyyy......', '.......g........', '..lll..g..ll....', '...lgglg.lgl....', '......lggg......', '......gggg......'],
};
const YOUNG: string[][] = [
  [],
  ['.......l.l......', '........g.......', '........g.......'],
  ['.....ll..ll.....', '......lgl.......', '...ll..g..ll....', '....lgggggl.....', '.......g........', '.......g........'],
  ['.......lg.......', '......lgyl......', '.......gg.......', '....ll.g..ll....', '.....lgg.lg.....', '..ll...ggg......', '...lgl.g..ll....', '.....lgg.lg.....', '.......gg.......'],
];
const POT = ['.kkkkkkkkkkkkkk.', '.oooooooooooooo.', '..oooooooooooo..', '..oooooooooooo..', '..oooooooooooo..', '...oooooooooo...', '...oooooooooo...', '...kkkkkkkkkk...'];

function picture(pot: Pot | null): HTMLElement {
  const c = el('canvas.pot-picture', { width: 16, height: 24, 'aria-hidden': 'true' }) as HTMLCanvasElement;
  const ctx = c.getContext('2d')!;
  const draw = (rows: string[], top: number) => rows.forEach((row, y) => [...row].forEach((k, x) => { if (COLORS[k]) { ctx.fillStyle = COLORS[k]; ctx.fillRect(x, top + y, 1, 1); } }));
  draw(POT, 16);
  if (pot) {
    const n = growthOf(pot);
    const rows = n === 4 ? FLOWERS[pot.plant] : YOUNG[n];
    draw(rows, 16 - rows.length);
  }
  return c;
}

/** The windowsill's card (plan-2.1.md K51): the three pots, today's water, a packet to sow, and what has been grown. */
export async function showPots(api: LamplightApi, now: Pots, today: string, said = '') {
  const act = async (words: string, ...how: Parameters<LamplightApi['tendPot']>) => {
    const next = await api.tendPot(...how);
    if (!next) return;
    const more = seeds(next).length > seeds(now).length ? ` ${fill(P.packet, { plant: P.plants[seeds(next).at(-1)!].name })}` : '';
    if (how[0] === 'pick') sfx('open');
    void showPots(api, next, today, words + more);
  };
  const one = (pot: Pot | null, at: number) => {
    if (!pot) {
      const pick = el('select', { 'aria-label': P.sow }, ...seeds(now).map((s) => el('option', { value: s }, fill(P.seed, { plant: P.plants[s].name, n: String(DAYS[s]) })))) as HTMLSelectElement;
      return el('li.pot', {}, picture(null), el('b', {}, P.empty), pick,
        el('button', { type: 'button', onclick: () => void act(P.sown, 'sow', at, pick.value as Plant) }, P.sow));
    }
    const name = P.plants[pot.plant].name;
    const left = DAYS[pot.plant] - pot.waters;
    // Digging one up is asked twice.
    const dig = el('button.link', { type: 'button', onclick: () => { if (dig.dataset.sure) void act(P.dug, 'dig', at); else { dig.dataset.sure = '1'; dig.textContent = P.digSure; } } }, P.dig);
    return el('li.pot', {}, picture(pot), el('b', {}, name),
      el('span.hint', {}, inBloom(pot) ? P.ready : fill(left === 1 ? P.leftOne : P.left, { n: String(left) })),
      inBloom(pot) ? el('button.default', { type: 'button', onclick: () => void act(P.plants[pot.plant].picked, 'pick', at) }, P.pick)
        : thirsty(pot, today) ? el('button.default', { type: 'button', onclick: () => void act(P.stages[growthOf({ ...pot, waters: pot.waters + 1 })], 'water', at) }, P.water)
          : el('span.hint', {}, P.wet),
      inBloom(pot) ? null : dig);
  };
  const grown = PLANTS.flatMap((p) => now.grown.filter((g) => g.plant === p));
  const card = el('div.card.paper.pots-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, P.title),
    el('p', { role: 'status' }, said || P.hint),
    el('div.card-scroll', {}, el('ul.pots', {}, ...now.pots.map(one)),
      el('h4', {}, fill(P.grown, { n: String(grown.length), all: String(PLANTS.length) })),
      grown.length ? el('ul.grown', {}, ...grown.map((g) => el('li', {}, picture({ plant: g.plant, sown: g.first, waters: DAYS[g.plant] }),
        el('div', {}, el('b', {}, P.plants[g.plant].name), el('span', {}, P.plants[g.plant].about), el('span.hint', {}, fill(P.times, { n: String(g.n), day: dayOf(g.first) })))))) : el('p.hint', {}, P.none)));
  replaceOpen(card);
  card.querySelector<HTMLButtonElement>('.pot button')?.focus();
}

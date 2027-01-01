import { findThings } from '../../shared/find';
import { byInitials } from '../../shared/initials';
import { familyOf, toolsOf, type FamilyId } from '../../shared/families';
import { fill, strings } from '../../shared/i18n';
import { frontPage, toTry, type Tools } from '../../shared/tools';
import { el } from './dom';
import type { FinderThing } from './finder';
import { closeButton, closePanel, replaceOpen } from './panels';

const A = strings.ui.allThings;
type About = keyof typeof A.about;

/** Everything there is to do in the shop, sorted by what it is for (plan-2.1.md K91); one not named here comes last. */
type Group = keyof typeof A.groups;
const GROUPS: Record<Group, readonly About[]> = {
  mine: [],
  work: ['order', 'queue', 'regular', 'inbox', 'sets', 'packs', 'knows', 'palette', 'carry', 'projects', 'shelf', 'portfolio', 'clips', 'spend'],
  desk: ['survey', 'receipts', 'worktime', 'applied', 'marks', 'homework', 'manuscript', 'roster', 'seats', 'notes', 'daylog', 'habits', 'pills', 'visits', 'gauges', 'chores', 'aims', 'timers', 'zones', 'meals', 'recipes', 'buying', 'reading', 'decks', 'dictation', 'counts', 'people', 'things', 'dues', 'bookings', 'stock', 'purse', 'claim', 'split', 'reckon', 'convert', 'lots', 'scores', 'weigh', 'calendar', 'undo'],
  files: ['manyOwn', 'screenshot', 'copyout', 'flatten', 'drawon', 'cutout', 'seal', 'cutpic', 'joinPics', 'picture', 'movingpic', 'fromvideo', 'idphoto', 'signsheet', 'papergames', 'sums', 'ruled', 'foldbook', 'photosheet', 'wallcalendar', 'poster', 'linesdrawn', 'chartof', 'tablefix', 'labels', 'renamefiles', 'samefiles', 'sortfolder', 'tidy', 'twoTexts', 'practice', 'qr'],
  days: ['today', 'dayPlan', 'weekly', 'backward', 'dayPrint', 'monthPrint', 'focus', 'week', 'month', 'later', 'farcards', 'record', 'notebook'],
  home: ['records', 'tunemaker', 'ownfilm', 'crewBook', 'sounds', 'bar', 'pots', 'cat', 'tank', 'drawings', 'greeting', 'pairs', 'sudoku', 'nono', 'riddles', 'puzzle', 'bake', 'sorting', 'wires'],
  town: ['gazette', 'street', 'map', 'front', 'stroll', 'lookback', 'skate', 'stones', 'clouds', 'sights', 'boats', 'seeds', 'lanterns', 'camera', 'groupphoto', 'swapshelf', 'gomoku', 'folk', 'favour', 'letters', 'stamps'],
  shop: ['news', 'cover', 'keys', 'captions', 'sound'],
};
/** What the shop had before 2.1; the rest is marked as new until 2.2. */
const OLD: readonly string[] = ['order', 'projects', 'shelf', 'notebook', 'record', 'street', 'map', 'captions', 'sound'];
/** The twelve on the news card and no more (plan-2.1.md K441): a mark on nearly everything says nothing. */
const NEW = new Set<string>(strings.ui.news.items.map((x) => x.act).filter(Boolean));
/** What to put in front to begin with, by what the shop is for (plan-2.1.md K441). No more than `PINS` each. */
const STARTS: Record<keyof typeof A.starts, readonly About[]> = {
  school: ['homework', 'weekly', 'decks', 'dictation', 'focus', 'reading', 'backward', 'ruled'],
  work: ['order', 'notes', 'dayPlan', 'queue', 'knows', 'projects', 'picture', 'twoTexts'],
  home: ['buying', 'meals', 'recipes', 'chores', 'purse', 'dues', 'people', 'things'],
  play: ['records', 'cat', 'pots', 'sudoku', 'gomoku', 'stones', 'camera', 'favour'],
};
let at: Group | null = null;

/** `tools`: what is in front (plan-2.1.md K182); `pin` puts one there or takes it away again; to a `newcomer` nothing is marked as new. */
export function showAll(acts: readonly FinderThing[], tools: Tools, newcomer: boolean, pin: (id: string) => Promise<Tools | null>, quiet: (on: boolean) => Promise<Tools | null>, day: string) {
  at ??= 'mine';
  const known = new Set<string>(Object.values(GROUPS).flat());
  const body = el('ul.all-things');
  const star = (id: string, name: string) => {
    const on = tools.pins.includes(id);
    const b: HTMLElement = el('button.all-pin', { type: 'button', 'aria-pressed': String(on), 'aria-label': fill(on ? A.unpin : A.pin, { name }), title: fill(on ? A.unpin : A.pin, { name }), onclick: async () => {
      const next = await pin(id);
      if (!next) { foot.textContent = A.full; return; }
      tools = next;
      draw();
      body.querySelector<HTMLElement>(`[data-pin='${id}']`)?.focus();
    }, 'data-pin': id }, on ? '\u2605' : '\u2606');
    return b;
  };
  const foot = el('p.hint', { role: 'status' }, A.foot);
  const names = strings.ui.bench.names;
  const newIn = (id: string) => (newcomer || !NEW.has(id) || tools.tried.includes(id) ? null : el('i.all-new', {}, A.fresh));
  /** A family in one row, each of its tools a click away (plan-2.1.md K393). */
  const family = (f: FamilyId) => el('li.all-family', {}, el('b', {}, names[f]), el('div.kind-chips', { role: 'group', 'aria-label': names[f] }, ...toolsOf(f).flatMap((id) => {
    const act = acts.find((a) => a.id === id);
    return act ? [el('button.kind-chip', { type: 'button', title: A.about[id as About] ?? '', onclick: () => { closePanel(); act.go(); } }, act.name, newIn(id))] : [];
  })));
  /** Nothing put in front yet: a handful to begin with, one click for all of them. */
  const begin = () => el('li.all-begin', {}, el('b', {}, A.start), ...(Object.keys(STARTS) as (keyof typeof STARTS)[]).map((k) => {
    const some = STARTS[k].filter((id) => acts.some((a) => a.id === id));
    return el('div', {}, el('button.kind-chip', { type: 'button', onclick: async () => {
      for (const id of some) if (!tools.pins.includes(id)) tools = (await pin(id)) ?? tools;
      draw();
      foot.textContent = A.started;
      body.querySelector<HTMLElement>('.all-thing')?.focus();
    } }, A.starts[k]), el('span.hint', {}, some.map((id) => acts.find((a) => a.id === id)!.name).join(strings.app.listSeparator)));
  }));
  const draw = () => {
    const word = find.value.trim().toLowerCase();
    const fits = (a: FinderThing) => [a.name, a.also ?? '', (A.about as Record<string, string>)[a.id] ?? '', familyOf(a.id) ? names[familyOf(a.id)!] : ''].some((s) => s.toLowerCase().includes(word)) || byInitials(a.name, word) > 0;
    const whole = word ? acts.filter(fits) : [];
    const ids: string[] = word ? (whole.length ? whole : findThings(acts, word)).map((a) => a.id) : at === 'mine' ? frontPage(tools) : [...GROUPS[at!], ...(at === 'shop' ? acts.filter((a) => !known.has(a.id)).map((a) => a.id) : [])];
    const shown = new Set<FamilyId>();
    body.replaceChildren(...ids.flatMap((id) => {
      // Typed for or put in front, each stands for itself; else the family comes where the first of it would.
      const f = word || at === 'mine' ? null : familyOf(id);
      if (f) { if (shown.has(f)) return []; shown.add(f); return [family(f)]; }
      const act = acts.find((a) => a.id === id);
      return act ? [el('li', {}, el('button.all-thing', { type: 'button', onclick: () => { closePanel(); act.go(); } }, el('b', {}, tools.pins.includes(id) ? el('kbd', {}, `Alt+${tools.pins.indexOf(id) + 1}`) : null, act.name, newIn(id)), el('span.hint', {}, A.about[id as About] ?? '')), star(id, act.name))] : [];
    }));
    if (!ids.length) body.replaceChildren(el('li.hint', {}, A.nothing));
    if (!word && at === 'mine' && !tools.pins.length) body.append(el('li.hint.all-wide', {}, A.none));
    if (!word && at === 'mine' && !tools.pins.length) body.append(begin());
    for (const t of tabs) t.setAttribute('aria-pressed', String(!word && t.dataset.group === at));
  };
  // One not opened yet, another every day (plan-2.1.md K314).
  const tip = el('div.all-tip');
  let skip = 0;
  const drawTip = () => {
    const id = toTry(tools, Object.values(GROUPS).flat().filter((x) => !OLD.includes(x) && acts.some((a) => a.id === x)), day, skip);
    const act = acts.find((a) => a.id === id);
    tip.replaceChildren(...(act ? [el('span', {}, A.tip, ' ', el('b', {}, act.name), ' ', (A.about as Record<string, string>)[act.id] ?? ''), ' ', el('button.link', { type: 'button', onclick: () => { closePanel(); act.go(); } }, A.tipGo), ' ',
      el('button.link', { type: 'button', onclick: () => { skip++; drawTip(); } }, A.tipNext), ' ', el('button.link', { type: 'button', onclick: () => void hush(true) }, A.tipOff)]
      : tools.quiet ? [el('button.link', { type: 'button', onclick: () => void hush(false) }, A.tipOn)] : []));
  };
  const hush = async (on: boolean) => { tools = (await quiet(on)) ?? tools; drawTip(); };
  drawTip();
  // A word typed looks through all of them (plan-2.1.md K332).
  const find = el('input', { type: 'search', maxlength: 30, placeholder: A.find, 'aria-label': A.find, oninput: () => draw() }) as HTMLInputElement;
  const tabs = (Object.keys(GROUPS) as (keyof typeof GROUPS)[]).map((g) => el('button.kind-chip', { type: 'button', 'data-group': g, onclick: () => { at = g; find.value = ''; draw(); } }, A.groups[g]));
  draw();
  replaceOpen(el('div.card.paper.all-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, A.title), find, tip, el('div.kind-chips', { role: 'group', 'aria-label': A.title }, ...tabs), el('div.card-scroll', {}, body), foot));
  tabs.find((t) => t.dataset.group === at)?.focus();
}

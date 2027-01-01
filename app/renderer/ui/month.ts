import { later } from '../../shared/dayplan';
import { timeIn } from '../../shared/when';
import { comesBack, openTool } from './bench';
import { planTabs } from './weekahead';
import { onDay, type OnDay } from '../../shared/onday';
import { lunarWords } from './counts';
import { dayName as lunarDayName, feastOf, lunarOf, monthName } from '../../shared/lunar';
import { dateFormat, fill, locale, strings } from '../../shared/i18n';
import { DAY_CHARS, monthly, monthsFrom, type MonthDay } from '../../shared/month';
import { MOODS } from '../../shared/desk';
import { mealsOn } from '../../shared/meals';
import type { LamplightApi } from '../../shared/types';
import { el } from './dom';
import { minutesWords } from './focus';
import { closeButton, replaceOpen } from './panels';
import { showMonthPrint } from './monthprint';
import { showPeek } from './peek';
import { workIconEl } from './shelf';

const M = strings.ui.month;
const say = (day: string, how: Intl.DateTimeFormatOptions) => dateFormat({ ...how, timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));

/** The lunar day in two or three letters: a feast by its name, the first of a month by the month's. */
export const lunarShort = (day: string) => { const [l, feast] = [lunarOf(day), feastOf(day)]; return { text: feast ? strings.ui.month.feasts[feast] : l.day === 1 ? monthName(l) : lunarDayName(l.day), feast: !!feast }; };
/** Whether calendars tell the lunar day: in Chinese, unless it is turned off in the settings. */
export const lunarOn = () => locale() === 'zh-CN' && !document.documentElement.classList.contains('no-lunar');
/** The lunar day in a square of the calendar (plan-2.1.md K382): a feast by its name, the first of a month by the month's. Chinese only. */
function lunarSmall(day: string): HTMLElement | null {
  if (locale() !== 'zh-CN') return null;
  const { text, feast } = lunarShort(day);
  return el(feast ? 'small.month-lunar.feast' : 'small.month-lunar', {}, text);
}
/** Something with a day, in words. */
/** The tool that keeps each kind of thing a day holds. */
const KEEPS: Record<OnDay['kind'], string> = { birth: 'people', count: 'counts', project: 'projects', bill: 'dues', aim: 'aims', letter: 'later', chore: 'chores', booking: 'bookings', applied: 'applied', visit: 'visits', plan: 'dayPlan' };
export const datedWords = (x: OnDay) => (x.kind === 'plan' ? x.text : fill(strings.ui.month.on[x.kind], { name: x.text }));

/** The month on a page (plan-2.1.md K34): a square a day, and under it the day that is picked, with room for a few words. */
export async function showMonth(api: LamplightApi, today: string, month = today.slice(0, 7), picked = month === today.slice(0, 7) ? today : `${month}-01`) {
  // The last week on the page may run a few days into the month after.
  const [shop, { commissions, projects }, desk, coming] = await Promise.all([api.shopState(), api.getMemory(), api.desk(), api.comingUp(`${monthsFrom(month, 1)}-08`)]);
  const days = monthly(month, { works: shop.works, commissions, desk, coming });
  const titles = new Map(projects.map((p) => [p.id, p.title]));
  const dated = new Map(days.map((d) => [d.day, onDay(desk, d.day, today, titles)]));
  const below = el('section.month-day', { 'aria-live': 'polite' });
  let save: () => Promise<unknown> = async () => {};
  const go = async (by: number) => { await save(); await showMonth(api, today, monthsFrom(month, by)); };
  const list = (title: string, rows: (string | Node)[][]) => (rows.length ? [el('h4', {}, title), el('ul.week-list', {}, ...rows.map((r) => el('li', {}, ...r)))] : []);

  /** Something put on a day from the page itself (plan-2.1.md K418): a note due then, an hour of its plan when a time is said, or a day to count down to. */
  const writeOn = (day: string) => {
    const text = el('input', { type: 'text', maxlength: 120, required: true, placeholder: M.put.hint, 'aria-label': M.put.hint }) as HTMLInputElement;
    const as = el('select', { 'aria-label': M.put.as }, ...(['note', 'plan', 'count'] as const).map((k) => el('option', { value: k }, M.put.kinds[k]))) as HTMLSelectElement;
    // A time in the words makes it an hour of the day's plan, unless something was picked by hand.
    let chosen = false;
    as.addEventListener('change', () => { chosen = true; });
    text.addEventListener('input', () => { if (!chosen) as.value = timeIn(text.value) ? 'plan' : 'note'; });
    const told = el('span.hint', { role: 'status' });
    const form = el('form.todo-add', {}, text, as, el('button', { type: 'submit' }, M.put.go), told);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const [words, at] = [text.value.trim(), timeIn(text.value)];
      const next = await api.changeDesk(as.value === 'count' ? { do: 'addCount', name: words, day } : as.value === 'plan' ? { do: 'planDay', day, blocks: [...(desk.plan[day] ?? []), { at: at ?? '09:00', to: later(at ?? '09:00', 60), text: words }].sort((a, b) => a.at.localeCompare(b.at)) } : { do: 'addNote', text: words, due: day, ...(at ? { at } : {}) });
      if (!next) return void (told.textContent = M.put.full);
      await save();
      await showMonth(api, today, month, day);
      document.querySelector<HTMLInputElement>('.month-day .todo-add input')?.focus();
    });
    return form;
  };
  const pick = (d: MonthDay) => {
    void save();
    picked = d.day;
    for (const c of cells) c.setAttribute('aria-pressed', String(c.dataset.day === picked));
    const words = el('textarea.week-words', { rows: 2, maxlength: DAY_CHARS, placeholder: M.wordsHint, 'aria-label': M.words }) as HTMLTextAreaElement;
    words.value = d.words;
    let timer: ReturnType<typeof setTimeout> | undefined;
    save = async () => {
      clearTimeout(timer);
      const now = words.value.trim();
      if (now === d.words) return;
      d.words = now;
      cells.find((c) => c.dataset.day === d.day)?.replaceChildren(...inside(d));
      await api.changeDesk({ do: 'writeDay', day: d.day, words: now });
    };
    // A question for a day with nothing written yet (plan-2.1.md K108): the same one all day, or another for the asking.
    let asked = Math.round(Date.parse(d.day) / 86_400_000) % M.prompts.length;
    const question = el('span', {}, M.prompts[asked]);
    // What was written on the same day of other years (plan-2.1.md K154).
    const others = Object.keys(desk.days).filter((x) => x.slice(5) === d.day.slice(5) && x !== d.day).sort().reverse();
    const before = others.length ? el('div.month-before', {}, ...others.map((x) => el('p', {}, el('b', {}, x.slice(0, 4)), ` ${desk.days[x]}`))) : null;
    const prompt = el('p.hint.month-prompt', { hidden: !!d.words }, question, ' ', el('button.link', { type: 'button', onclick: () => { asked = (asked + 7) % M.prompts.length; question.textContent = M.prompts[asked]; words.focus(); } }, M.another));
    words.addEventListener('input', () => { prompt.hidden = !!words.value.trim(); });
    words.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => void save(), 600); });
    words.addEventListener('change', () => void save());
    const works = shop.works.filter((w) => w.date === d.day);
    // How the day was (plan-2.1.md K107); the one already picked, clicked again, takes it back.
    const moods = MOODS.map((m) => el('button', { type: 'button', 'aria-pressed': String(d.mood === m), onclick: async () => {
      const desk = await api.changeDesk({ do: 'setMood', day: d.day, mood: d.mood === m ? 0 : m });
      if (!desk) return;
      d.mood = desk.moods[d.day] ?? 0;
      moods.forEach((b, i) => b.setAttribute('aria-pressed', String(d.mood === MOODS[i])));
      cells.find((c) => c.dataset.day === d.day)?.replaceChildren(...inside(d));
    } }, el('i.year-day', { 'data-level': m, 'aria-hidden': 'true' }), M.moods[m - 1]));
    below.replaceChildren(el('h3', {}, say(d.day, { month: 'long', day: 'numeric', weekday: 'long' }), locale() === 'zh-CN' ? el('span.hint.month-lunar', {}, ` ${lunarWords(d.day)}`) : null),
      ...(d.day <= today ? [el('div.pick-row.month-moods', { role: 'group', 'aria-label': M.mood }, el('span', {}, M.mood), ...moods)] : []),
      ...list(M.made, works.map((w, i) => [workIconEl(w.icon), el('button.link', { type: 'button', onclick: () => void showPeek(api, works, i, () => void showMonth(api, today, month, d.day)) }, w.title)])),
      ...list(M.changed, d.changed.map((c) => [el('b', {}, c.title), ` ${c.ask}`])),
      ...list(M.dated, dated.get(d.day)!.map((x) => [x.time ? el('b', {}, `${x.time} `) : '', el('button.link', { type: 'button', onclick: () => openTool(KEEPS[x.kind]) }, datedWords(x))])),
      ...list(strings.ui.lan.page.todayMeals, mealsOn(desk.meals, d.day, strings.ui.meals.meals).map((m) => [el('button.link', { type: 'button', onclick: () => openTool('meals') }, m)])),
      ...list(M.coming, d.coming.map((c) => [el('b', {}, c.time), ` ${c.title}`])),
      ...list(M.due, d.due.map((t) => [t])),
      ...list(M.ticked, d.ticked.map((t) => [t])),
      ...(d.day >= today ? [writeOn(d.day)] : []),
      ...(d.minutes ? [el('p.hint', {}, fill(M.focus, { time: minutesWords(d.minutes) }))] : []),
      prompt, words, ...(before ? [before] : []));
  };
  const inside = (d: MonthDay): Node[] => [
    el('span.month-n', {}, String(Number(d.day.slice(8))), lunarSmall(d.day)),
    el('span.month-marks', { 'aria-hidden': 'true' }, ...d.made.slice(0, 3).map((w) => workIconEl(w.icon)), d.made.length > 3 ? el('span', {}, `+${d.made.length - 3}`) : null),
    el('span.month-dots', { 'aria-hidden': 'true' }, dated.get(d.day)!.length ? el('i.dated') : null, d.coming.length ? el('i.coming') : null, d.due.length ? el('i.due') : null, d.ticked.length ? el('i.ticked') : null, d.minutes ? el('i.focus') : null, d.words ? el('i.words') : null, d.mood ? el('i.year-day', { 'data-level': d.mood }) : null),
  ];
  const about = (d: MonthDay) => [say(d.day, { month: 'long', day: 'numeric' }), d.made.length ? fill(M.madeN, { n: String(d.made.length) }) : '', d.coming.length ? fill(M.comingN, { n: String(d.coming.length) }) : '', d.due.length ? fill(M.dueN, { n: String(d.due.length) }) : '', dated.get(d.day)!.map(datedWords).join(strings.app.listSeparator), d.words ? M.words : ''].filter(Boolean).join(strings.app.listSeparator);
  const cells = days.map((d) => el(`button.month-cell${d.inMonth ? '' : '.out'}${d.day === today ? '.today' : ''}`, { type: 'button', 'data-day': d.day, 'aria-label': about(d), 'aria-pressed': 'false', onclick: () => pick(d) }, ...inside(d)));
  const grid = el('div.month-grid', { role: 'group', 'aria-label': M.title }, ...days.slice(0, 7).map((d) => el('span.month-head', { 'aria-hidden': 'true' }, say(d.day, { weekday: 'short' }))), ...cells);
  // The arrow keys walk the days; a step off the page is left to the buttons.
  grid.addEventListener('keydown', (e) => {
    const by = ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 } as Record<string, number>)[(e as KeyboardEvent).key];
    const i = cells.indexOf(document.activeElement as HTMLElement);
    if (!by || i < 0 || !cells[i + by]) return;
    e.preventDefault();
    cells[i + by].focus();
  });
  const told = el('span.hint', { role: 'status' });
  const card = el('div.card.paper.month-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, M.title), planTabs(api, today, () => picked, 'month'),
    el('div.peek-turn', {},
      el('button.peek-step', { type: 'button', 'aria-label': M.before, onclick: () => void go(-1) }, '\u2190'),
      el('b', {}, say(`${month}-01`, { year: 'numeric', month: 'long' })),
      el('button.peek-step', { type: 'button', 'aria-label': M.after, onclick: () => void go(1) }, '\u2192'),
      month === today.slice(0, 7) ? null : el('button.link', { type: 'button', onclick: async () => { await save(); await showMonth(api, today); } }, M.today)),
    el('div.actions.month-out', {}, told, el('button.link', { type: 'button', onclick: async () => { await save(); await showMonthPrint(api, today, month); } }, strings.ui.pages.print),
      // A calendar from elsewhere in, and this one out (plan-2.1.md D45).
      el('button.link', { type: 'button', onclick: async () => { await save(); openTool('calendar'); } }, strings.ui.icsIn.take), el('button.link', { type: 'button', onclick: async () => { await save(); const n = await api.saveCalendar(); if (n !== null) told.textContent = n ? fill(strings.ui.calendarFile.saved, { n: String(n) }) : strings.ui.calendarFile.none; } }, strings.ui.calendarFile.save)),
    el('div.card-scroll', {}, grid,
      el('p.month-key.hint', {}, el('i.dated'), M.dated, el('i.coming'), M.comingKey, el('i.due'), M.due, el('i.ticked'), M.ticked, el('i.focus'), M.focusKey, el('i.words'), M.words), below));
  card.addEventListener('panel-closed', () => void save());
  comesBack(card, () => void showMonth(api, today, month, picked));
  replaceOpen(card);
  pick(days.find((d) => d.day === picked) ?? days.find((d) => d.inMonth)!);
}

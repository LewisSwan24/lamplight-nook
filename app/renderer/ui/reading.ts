import type { Desk, DeskChange } from '../../shared/desk';
import { fill, locale, strings } from '../../shared/i18n';
import { onShelf, READING_CHARS, READING_STATES, READING_WORDS, type Reading, type ReadingPatch, type ReadingState } from '../../shared/reading';
import type { LamplightApi } from '../../shared/types';
import { el } from './dom';
import { takeLines } from './eachline';
import { readOwnBook } from './ownbooks';
import { openTool } from './bench';
import { related } from './related';
import { closeButton, replaceOpen } from './panels';

const R = strings.ui.reading;
const say = (day: string) => new Intl.DateTimeFormat(locale(), { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
let at: ReadingState = 'now';

/** The user's own reading (plan-2.1.md K117): three shelves, a bookmark to move, and a few words and stars once a book is read. */
export async function showReading(api: LamplightApi, today: string) {
  let desk: Desk = await api.desk();
  let open = '';
  const said = el('p.hint', { role: 'status' });
  const change = async (c: DeskChange) => {
    const next = await api.changeDesk(c);
    said.textContent = next ? '' : R.full;
    if (next) { desk = next; draw(); }
    return next;
  };
  const edit = (b: Reading, patch: ReadingPatch) => change({ do: 'editBook', id: b.id, patch });
  const tabs = READING_STATES.map((s) => el('button.kind-chip', { type: 'button', onclick: () => { at = s; open = ''; draw(); } }));
  const title = el('input', { type: 'text', required: true, maxlength: READING_CHARS, placeholder: R.title2, 'aria-label': R.title2 }) as HTMLInputElement;
  const by = el('input', { type: 'text', maxlength: READING_CHARS, placeholder: R.by, 'aria-label': R.by }) as HTMLInputElement;
  const form = el('form.key-form', {}, title, by, el('button.default', { type: 'submit' }, R.add));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (title.value.trim() && await change({ do: 'addBook', title: title.value, by: by.value, state: at })) { title.value = ''; by.value = ''; title.focus(); }
  });
  const list = el('ul.reading-list');

  const stars = (b: Reading) => el('span.reading-stars', { role: 'group', 'aria-label': R.stars }, ...[1, 2, 3, 4, 5].map((n) => el('button', { type: 'button', 'aria-label': fill(R.starsN, { n: String(n) }), 'aria-pressed': String(n <= (b.stars ?? 0)), onclick: () => void edit(b, { stars: n === b.stars ? 0 : n }) }, n <= (b.stars ?? 0) ? '\u2605' : '\u2606')));
  const sit = async (b: Reading) => {
    said.textContent = R.opening;
    const pages = await api.openOwnBook(b.id);
    if (!pages) return void (said.textContent = R.gone);
    // A book read already is opened from its beginning.
    readOwnBook(api, b.id, { ...pages, title: b.title }, b.state === 'done' ? { chapter: 0, line: 0 } : b.file!, () => void showReading(api, today));
  };
  const bring = el('button', { type: 'button', onclick: async () => {
    const r = await api.bringBook();
    if (!r) return;
    if ('error' in r) return void (said.textContent = r.error === 'full' ? R.full : R.cannot);
    desk = r.desk;
    at = 'now';
    draw();
    await sit(desk.reading.find((b) => b.id === r.id)!);
  } }, R.bring);
  const row = (b: Reading) => {
    const page = el('input', { type: 'number', min: 0, max: b.pages ?? 100_000, value: b.page ?? '', 'aria-label': R.page, onchange: () => void edit(b, { page: page.valueAsNumber || 0 }) }) as HTMLInputElement;
    const pages = el('input', { type: 'number', min: 0, max: 100_000, value: b.pages ?? '', 'aria-label': R.pages, onchange: () => void edit(b, { pages: pages.valueAsNumber || 0 }) }) as HTMLInputElement;
    const words = el('textarea', { rows: 3, maxlength: READING_WORDS, placeholder: R.words, 'aria-label': R.words, onchange: () => void edit(b, { words: words.value }) }) as HTMLTextAreaElement;
    words.value = b.words ?? '';
    const part = b.file ? b.file.far : b.pages && b.page ? Math.round((b.page / b.pages) * 100) : 0;
    const more = open === b.id;
    const cut = desk.clips.filter((c) => c.from === b.title);
    return el('li', {}, el('div.reading-head', {}, el('button.link', { type: 'button', 'aria-expanded': String(more), onclick: () => { open = more ? '' : b.id; draw(); } }, el('b', {}, b.title)), b.by ? el('span.hint', {}, b.by) : null, b.state === 'done' ? stars(b) : null),
      b.state === 'now' ? el('div.reading-page', {}, ...(b.file ? [] : [R.pageAt, ' ', page, ' / ', pages]), el('div.focus-goal-line', { 'aria-hidden': 'true' }, el('i', { style: `width:${part}%` })), el('span', {}, part ? `${part}%` : '')) : null,
      b.done ? el('span.hint', {}, fill(R.doneOn, { day: say(b.done) })) : null,
      b.words && !more ? el('p.reading-words', {}, b.words) : null,
      more ? words : null,
      more && cut.length ? el('div', {}, el('span.hint', {}, fill(R.cut, { n: String(cut.length) })), ...cut.map((c) => el('blockquote', {}, c.text))) : null,
      more ? related(desk, b.title, (m) => m.where === 'reading' && m.id === b.id) : null,
      el('div.reading-acts', {}, b.file ? el('button.default', { type: 'button', onclick: () => void sit(b) }, b.state === 'done' ? R.again : b.file.far ? R.goOn : R.sit) : null, ...READING_STATES.filter((s) => s !== b.state).map((s) => el('button.link', { type: 'button', onclick: () => void edit(b, { state: s }) }, R.move[s])),
        more && desk.decks.some((d) => d.name === [...b.title].slice(0, 40).join('')) ? el('button.link', { type: 'button', onclick: () => openTool('decks') }, R.words2) : null,
        more && (b.words || cut.length) ? el('button.link', { type: 'button', onclick: async () => { if (await api.saveText([`# ${b.title}`, '', ...(b.by ? [b.by, ''] : []), ...(b.words ? [b.words, ''] : []), ...cut.flatMap((c) => [c.text.split('\n').map((l) => `> ${l}`).join('\n'), ''])].join('\n'), b.title)) said.textContent = strings.ui.picture.saved; } }, R.notes) : null,
        more ? el('button.link', { type: 'button', onclick: () => void change({ do: 'dropBook', id: b.id }) }, R.drop) : null));
  };
  const draw = () => {
    tabs.forEach((t, i) => { const s = READING_STATES[i]; t.textContent = `${R.states[s]} ${desk.reading.filter((b) => b.state === s).length}`; t.setAttribute('aria-pressed', String(s === at)); });
    const here = onShelf(desk.reading, at);
    const year = today.slice(0, 4);
    const read = desk.reading.filter((b) => b.done?.startsWith(year)).length;
    list.replaceChildren(...(here.length ? here.map(row) : [el('li.hint', {}, R.none[at])]));
    sum.textContent = read ? fill(R.year, { year, n: String(read) }) : '';
  };
  const sum = el('p.hint');
  draw();
  replaceOpen(el('div.card.paper.reading-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, R.title), el('div.kind-chips', { role: 'group', 'aria-label': R.title }, ...tabs), form, takeLines(api, title, 'reading', today, change), said, el('div', {}, bring, ' ', el('span.hint', {}, R.bringNote)), el('div.card-scroll', {}, list), sum));
}

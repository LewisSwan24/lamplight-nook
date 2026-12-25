import { fill, strings } from '../../shared/i18n';
import type { LamplightApi, OwnBookPages } from '../../shared/types';
import { clipButton, wordButton } from './clips';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';
import { readLines } from './speak';

const B = strings.ui.reading;
const R = strings.ui.readThrough;
const SIZES = [16, 19, 23, 28, 34];
let size = 1;

/** A book off this computer on a quiet page (plan-2.1.md K386), a chapter at a time, the place kept as one goes. `back`: the list it was opened from. */
export function readOwnBook(api: LamplightApi, id: string, book: OwnBookPages, from: { chapter: number; line: number }, back: () => void) {
  const all = book.chapters.reduce((n, c) => n + c.lines.length, 0);
  const before = book.chapters.map((_, i) => book.chapters.slice(0, i).reduce((n, c) => n + c.lines.length, 0));
  let at = Math.min(from.chapter, book.chapters.length - 1);
  let paras: HTMLElement[] = [];
  const said = el('span.hint', { role: 'status' });
  const page = el('div.read-page', { tabindex: 0 });
  const title = (i: number) => book.chapters[i].title || fill(B.part, { n: String(i + 1) });
  const pick = el('select', { 'aria-label': B.chapters, onchange: () => show(Number(pick.value), 0) }, ...book.chapters.map((_, i) => el('option', { value: i }, title(i)))) as HTMLSelectElement;
  const here = () => { const top = page.getBoundingClientRect().top; return Math.max(0, paras.findIndex((p) => p.getBoundingClientRect().bottom > top + 4)); };
  const atEnd = () => page.scrollTop + page.clientHeight >= page.scrollHeight - 4;
  const far = () => (at === book.chapters.length - 1 && atEnd() ? 100 : Math.min(99, Math.round(((before[at] + here()) / all) * 100)));
  const tell = () => { said.textContent = fill(R.far, { n: String(far()) }); };
  const keep = async () => { await api.changeDesk({ do: 'bookAt', id, chapter: at, line: here(), far: far() }); };
  let timer: ReturnType<typeof setTimeout> | undefined;
  page.addEventListener('scroll', () => { tell(); clearTimeout(timer); timer = setTimeout(() => void keep(), 800); });
  let hush: (() => void) | null = null;
  const quiet = () => { hush?.(); hush = null; paras.forEach((p) => p.classList.remove('read-now')); aloud.textContent = R.aloud; aloud.setAttribute('aria-pressed', 'false'); };
  const aloud = el('button.link', { type: 'button', 'aria-pressed': 'false', onclick: () => {
    if (hush) return quiet();
    const now = paras;
    hush = readLines(book.chapters[at].lines, here(), (i) => {
      if (!card.isConnected || now !== paras) return quiet();
      paras.forEach((p, k) => p.classList.toggle('read-now', k === i));
      paras[i].scrollIntoView({ block: 'center' });
    }, quiet);
    if (!hush) return void (said.textContent = R.noVoice);
    aloud.textContent = R.stop;
    aloud.setAttribute('aria-pressed', 'true');
  } }, R.aloud);
  const turn = (by: -1 | 1) => el('button', { type: 'button', onclick: () => show(at + by, 0) }, by < 0 ? B.prev : B.next) as HTMLButtonElement;
  const [prev, next] = [turn(-1), turn(1)];
  const show = (i: number, line: number) => {
    quiet();
    at = i;
    pick.value = String(i);
    paras = book.chapters[i].lines.map((l) => el('p', {}, l));
    page.replaceChildren(...paras);
    prev.disabled = i === 0;
    next.disabled = i === book.chapters.length - 1;
    paras[Math.min(line, paras.length - 1)].scrollIntoView({ block: 'start' });
    tell();
    void keep();
    page.focus();
  };
  const bigger = (by: number) => { const line = here(); size = Math.min(SIZES.length - 1, Math.max(0, size + by)); page.style.fontSize = `${SIZES[size]}px`; paras[line]?.scrollIntoView({ block: 'start' }); };
  const card = el('div.card.paper.read-card', { role: 'dialog', 'aria-label': book.title }, closeButton(), el('div.card-title', {}, book.title),
    el('div.read-tools', {}, pick, el('button.link', { type: 'button', 'aria-label': R.smaller, onclick: () => bigger(-1) }, 'A\u2212'), el('button.link', { type: 'button', 'aria-label': R.larger, onclick: () => bigger(1) }, 'A+'), aloud, clipButton(api, () => page, { id, title: book.title }), wordButton(api, () => page, book.title), said),
    page, el('div.actions', {}, prev, next, el('button.default', { type: 'button', onclick: () => { quiet(); void keep().then(back); } }, strings.ui.peek.back)));
  card.addEventListener('panel-closed', () => { clearTimeout(timer); quiet(); });
  replaceOpen(card);
  page.style.fontSize = `${SIZES[size]}px`;
  show(at, from.line);
}

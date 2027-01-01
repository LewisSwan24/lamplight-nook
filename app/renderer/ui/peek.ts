import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';
import { readButton } from './speak';
import { clipButton } from './clips';
import { askWork } from './askwork';
import { fillIn } from './fillblanks';
import { addContents, bringHome, sayPictures } from './pagefixes';
import { workTools } from './worktools';
import { toOffice } from './tooffice';
import { seenBy, type Sight } from '../coloursight';
import { ownCells } from './owncells';
import { lookOver } from './lookover';
import { fixLines } from './fixedlines';
import { howLong, legible, linksOut, recorded, slimmed } from './beforeout';
import { comesBack } from './bench';
import { manyOutOf } from './manyout';
import { takeOut } from './takeout';
import { showCopied } from './copied';
import { showReadThrough } from './readthrough';
import { recallAnswers } from './kept';
import { findIn } from './findin';
import { recolourWork } from './recolour';
import { swapPictures } from './swappicture';
import { givenTo } from './given';
import { otherSizes } from './sizes';
import { workTables } from './worktables';
import { drawOut, feedback, neighbours, proof } from './readings';
import { markUp } from './markup';
import { ownWords } from './ownwords';
import { handIn, picksFor } from './picks';

const P = strings.ui.peek;
/** The picture as others have it (plan-2.1.md K319): eyes that tell some colours apart less well, or a printer with none. */
function otherEyes(img: () => HTMLImageElement): HTMLElement {
  const E = strings.ui.otherEyes;
  const how = el('select', { 'aria-label': E.label, onchange: () => { img().style.filter = seenBy(how.value === 'own' ? null : how.value as Sight | 'grey'); }, onkeydown: (e: KeyboardEvent) => { if (e.key.startsWith('Arrow')) e.stopPropagation(); } },
    ...(['own', 'red', 'green', 'blue', 'grey'] as const).map((k) => el('option', { value: k }, E.how[k]))) as HTMLSelectElement;
  return el('label.other-eyes', {}, ' ', E.label, ' ', how);
}
/** Looked at this long, a work is not only being passed. */
const STAY_MS = 250;

/**
 * A look at a finished work without opening it (plan-2.1.md K17): its picture, the words in it, and the arrow keys to go
 * through the shelf as it is listed now.
 */
export async function showPeek(api: LamplightApi, works: { id: string; title: string; date: string }[], i: number, back: () => void, backTo: string = P.back) {
  const w = works[i];
  await recallAnswers(api, w.id);
  const body = el('div.peek-body', { tabindex: 0, 'aria-live': 'polite' }, el('div.hint', {}, P.looking));
  const go = (by: number) => { if (works[i + by]) void showPeek(api, works, i + by, back, backTo); };
  const step = (by: number, label: string, arrow: string) => el('button.peek-step', { type: 'button', 'aria-label': label, disabled: !works[i + by], onclick: () => go(by) }, arrow);
  // The picture and all that can be done with it go up and down together; what leads away stays in view.
  const all = el('div.card-scroll.peek-all', {}, body);
  const foot = el('div.actions', {}, el('button', { type: 'button', onclick: back }, backTo),
    el('button.default', { type: 'button', onclick: async () => { if (!(await api.openWork(w.id))) body.replaceChildren(el('div.hint', {}, strings.ui.shelf.gone)); } }, P.open));
  const card = el('div.card.paper.peek-card', { role: 'dialog', 'aria-label': w.title, onkeydown: (e: KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    go(e.key === 'ArrowLeft' ? -1 : 1);
  } },
  closeButton(), el('div.card-title', {}, w.title),
  el('div.peek-turn', {}, step(-1, P.before, '\u2190'), el('span', {}, `${w.date} \u00B7 ${fill(P.count, { n: String(i + 1), all: String(works.length) })}`), step(1, P.after, '\u2192')),
  all, foot);
  // What can be done with it, in three rows (plan-2.1.md K274): asked about, changed by hand, taken away. A row with nothing in it stays away.
  const group = (title: string) => el('section.peek-group', { hidden: true }, el('h4', {}, title));
  const [asks, ready, hands, takes] = [group(P.groupAsk), group(P.groupReady), group(P.groupOwn), group(P.groupTake)];
  // What takes the shop a while to find out comes after the picture, one thing at a time, and not at all for a work only passed on
  // the way to another (plan-2.1.md K316).
  let shown = () => {};
  let line: Promise<unknown> = new Promise<void>((done) => { shown = () => setTimeout(done, STAY_MS); });
  const soon = <T>(ask: () => Promise<T>): Promise<T> => {
    const mine = line.then(() => (card.isConnected ? ask() : new Promise<never>(() => {})));
    line = mine.catch(() => {});
    return mine;
  };
  const { put, find } = workTools(api, [asks, ready, hands, takes], (await api.desk()).workTools);
  all.append(find, asks, ready, hands, takes);
  comesBack(card, () => void showPeek(api, works, i, back, backTo));
  replaceOpen(card);
  body.focus();
  put(asks, askWork(api, w), feedback(api, w), neighbours(api, w), drawOut(api, w), lookOver(api, w), proof(api, w, () => void showPeek(api, works, i, back, backTo)));
  // Its links, asked for one by one (plan-2.1.md K288).
  void soon(() => api.linksIn(w.id)).then((n) => { if (n && card.isConnected) put(ready, linksOut(api, w, n)); });
  // Heavy pictures, before it is sent (plan-2.1.md K302).
  void soon(() => api.slimLook(w.id)).then((look) => { if (look && look.was - look.now > 500_000 && card.isConnected) put(ready, slimmed(api, w, look, () => void showPeek(api, works, i, back, backTo))); });
  // What a page may lack (plan-2.1.md K304).
  const over = () => void showPeek(api, works, i, back, backTo);
  void soon(() => api.barePictures(w.id)).then((list) => { if (list.length && card.isConnected) put(ready, sayPictures(api, w, list, over)); });
  void soon(() => api.fromTheWeb(w.id)).then((n) => { if (n && card.isConnected) put(ready, bringHome(api, w, n, over)); });
  void soon(() => api.headings(w.id)).then((n) => { if (n && card.isConnected) put(hands, addContents(api, w, n, over)); });
  // Lines copied down for one's own books, whether or not they went in on the day (docs/copied.md).
  void soon(() => api.copiedIn(w.id)).then((got) => { if (got?.rows.length && card.isConnected) put(ready, el('button.peek-copied', { type: 'button', onclick: () => void showCopied(api, w.id, () => void showPeek(api, works, i, back, backTo)) }, fill(strings.ui.copied.open, { n: String(got.rows.length) }))); });
  // Who has it (plan-2.1.md K268).
  put(takes, givenTo(api, w));
  // A word or two put right by hand (plan-2.1.md K208).
  void soon(() => api.workLines(w.id)).then((lines) => {
    if (!lines?.length || !card.isConnected) return;
    put(takes, manyOutOf(api, w, lines), takeOut(api, w, lines));
    put(hands, fixLines(api, w.id, lines));
    // Places left open in it (plan-2.1.md K297).
    const open0 = fillIn(api, w.id, lines, () => void showPeek(api, works, i, back, backTo));
    if (open0) put(ready, open0);
    const open = el('button.own-words-open', { type: 'button', onclick: () => {
      const whole = Array.from(body.childNodes);
      open.disabled = true;
      body.replaceChildren(ownWords(api, w.id, lines, () => { open.disabled = false; body.replaceChildren(...whole); }, () => void showPeek(api, works, i, back, backTo)));
    } }, strings.ui.ownWords.open) as HTMLButtonElement;
    foot.firstElementChild!.after(open);
  });
  // Other colours, or all of it larger (plan-2.1.md K272).
  void soon(() => api.workLook(w.id)).then((look) => { if (look && (look.colours.length || look.zoom) && card.isConnected) put(hands, recolourWork(api, w.id, look, () => void showPeek(api, works, i, back, backTo))); });
  // Another picture in place of one of its own (plan-2.1.md K271).
  void soon(() => api.swappablePictures(w.id)).then((list) => { if (list.length && card.isConnected) put(hands, swapPictures(api, w.id, list, () => void showPeek(api, works, i, back, backTo))); });
  // Its cells, when it is a table itself (plan-2.1.md K323).
  void soon(() => api.workSheets(w.id)).then((sheets) => { if (sheets.length && card.isConnected) put(hands, ownCells(api, w.id, sheets, over)); });
  // Its tables, to take elsewhere (plan-2.1.md K259).
  void soon(() => api.tablesOf(w.id)).then((tables) => { if (tables.length && card.isConnected) put(takes, workTables(api, w.id, tables)); });
  // Everything in it, when it is more than the one file (plan-2.1.md K201).
  void soon(() => api.filesInWork(w.id)).then((files) => {
    if (files.length < 2 || !card.isConnected) return;
    const size = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);
    put(takes, el('details.peek-files', {}, el('summary', {}, fill(P.files, { n: String(files.length) })), el('ul', {}, ...files.map((f) => el('li', {},
      el('button.link', { type: 'button', onclick: () => void api.openWorkFile(w.id, f.name, 'open') }, f.name), el('span.hint', {}, ` ${size(f.size)} `),
      el('button.link', { type: 'button', 'aria-label': fill(P.showOf, { file: f.name }), onclick: () => void api.openWorkFile(w.id, f.name, 'reveal') }, P.show))))));
  });
  const seen = await api.peekWork(w.id);
  shown();
  if (!card.isConnected) return;
  if (!seen) return body.replaceChildren(el('div.hint', {}, strings.ui.shelf.gone));
  // A ring round what is not right yet (plan-2.1.md K188).
  const seenPicture = seen.picture;
  const picture: HTMLElement | null = seenPicture ? el('div', {}, el('button.link.markup-open', { type: 'button', onclick: () => {
    const whole = Array.from(body.childNodes);
    body.replaceChildren(markUp(api, w, seenPicture, () => body.replaceChildren(...whole)));
  } }, strings.ui.markUp.open), otherEyes(() => picture!.querySelector('img')!), el('img.peek-picture', { src: seenPicture, alt: w.title })) : null;
  // A word looked for in it, one place after the other (plan-2.1.md K274).
  const lookFor = seen.words.length > 8 ? findIn(() => Array.from(words?.querySelectorAll('p') ?? [])) : null;
  // A long one on a page of its own (plan-2.1.md K283).
  const through = lookFor ? el('button.link.read-through', { type: 'button', onclick: () => void showReadThrough(api, w, () => void showPeek(api, works, i, back, backTo)) }, strings.ui.readThrough.open) : null;
  const words: HTMLElement | null = seen.words.length ? el('div.peek-words', {}, clipButton(api, () => words, w), readButton(() => seen.words.join('\n')), through, lookFor, ...seen.words.map((line) => el('p', {}, line)), seen.more ? el('p.hint', {}, P.more) : null) : null;
  if (seen.words.length) put(takes, recorded(api, w));
  // How long it is (plan-2.1.md K291); a table's cells are no text to read.
  if (seen.words.length && !/\.(xlsx|csv)$/i.test(seen.file)) void soon(() => api.readWork(w.id)).then((all) => { if (!all || !card.isConnected) return; const long = howLong(w, all); put(ready, long); ready.querySelector('h4')!.after(long); });
  // To go on with in Word (plan-2.1.md K310).
  if (/\.(html?|md|txt)$/i.test(seen.file)) put(takes, toOffice(api, w, ['docx', 'pptx']));
  else if (/\.docx$/i.test(seen.file)) put(takes, toOffice(api, w, ['pptx']));
  // Letters too faint or too small for some (plan-2.1.md K289).
  if (/\.html?$/i.test(seen.file)) put(ready, legible(api, w));
  // The same picture for other places (plan-2.1.md K264).
  if (/\.(png|jpe?g|webp|svg)$/i.test(seen.file)) put(hands, otherSizes(w));
  // As it looks on a phone (plan-2.1.md K221), beside a way to have it put right when it does not fit.
  if (/\.html?$/i.test(seen.file)) foot.firstElementChild!.after(el('button.peek-phone', { type: 'button', onclick: async (e: Event) => {
    const button = e.currentTarget as HTMLButtonElement;
    button.disabled = true;
    const whole = Array.from(body.childNodes);
    body.replaceChildren(el('div.hint', {}, P.looking));
    const look = await api.phoneLook(w.id).catch(() => null);
    if (!card.isConnected) return;
    const leave = () => { button.disabled = false; body.replaceChildren(...whole); };
    if (!look) return leave();
    body.replaceChildren(el('div', {}, el('button.link', { type: 'button', onclick: leave }, P.phoneBack), ' ', el('span', {}, look.over > 4 ? fill(P.phoneOver, { n: String(look.over) }) : P.phoneFits),
      ' ', el('button.link', { type: 'button', onclick: () => handIn(w.id, w.title, look.over > 4 ? P.phoneAskOver : P.phoneAsk, () => {}) }, P.phoneFix)),
    el('img.peek-phone-picture', { src: look.picture, alt: fill(P.phoneAlt, { title: w.title }) }));
    body.scrollTop = 0;
  } }, P.phone));
  all.append(picksFor(w, () => words));
  if (!picture || !words) return body.replaceChildren(picture ?? words ?? el('div.hint', {}, fill(P.nothing, { file: seen.file })));
  // Both: one at a time, the picture first.
  const show = (which: 'picture' | 'words') => {
    body.replaceChildren(tabs, which === 'picture' ? picture : words);
    for (const t of Array.from(tabs.children)) t.setAttribute('aria-pressed', String((t as HTMLElement).dataset.show === which));
  };
  const tabs = el('div.kind-chips.peek-tabs', {}, ...(['picture', 'words'] as const).map((t) => el('button.kind-chip', { type: 'button', 'data-show': t, onclick: () => show(t) }, P.tabs[t])));
  show('picture');
}

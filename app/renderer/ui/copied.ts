import { BOOKS, BOXES, boxName, changesOf, hadAlready, lacking, pickName, twice, type BookId, type Copied } from '../../shared/copied';
import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { openTool } from './bench';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const C = strings.ui.copied;
type Line = Copied & { on: boolean; in?: true };
/** The lines as they were left, ticks and corrections, while the app is open: a card put away by mistake loses nothing. */
const left = new Map<string, { as: string; lines: Line[] }>();

/** What the staff copied off a photo or a message (docs/copied.md): each line beside the picture it came from, to be put right, ticked, and only then in its book. */
export async function showCopied(api: LamplightApi, id: string, back?: () => void) {
  const [got, desk0] = await Promise.all([api.copiedIn(id), api.desk()]);
  if (!got) return;
  let desk = desk0;
  const as = JSON.stringify(got.rows);
  const again = twice(got.rows);
  const kept = left.get(id);
  // Nothing uncertain, half empty or already there is ticked: that is for the user to say.
  const lines: Line[] = kept?.as === as ? kept.lines : got.rows.map((r, i) => ({ ...r, is: { ...r.is }, on: !r.unsure && !again[i] && !lacking(r).length && !hadAlready(r, desk) }));
  // Put in, and then taken out again with a step back: they can go in once more.
  for (const l of lines) if (l.in && !hadAlready(l, desk)) delete l.in;
  left.set(id, { as, lines });
  const said = el('p.hint', { role: 'status' });
  const put = el('button.default', { type: 'button', onclick: () => void go() }) as HTMLButtonElement;
  const chosen = () => lines.filter((l) => l.on && !l.in);
  const count = () => { const n = chosen().length; put.textContent = n ? fill(C.put, { n: String(n) }) : C.putNone; put.disabled = !n; };
  const list = el('div.copied-books');

  const row = (l: Line, i: number): HTMLElement => {
    if (l.in) return el('li.copied-in', {}, `\u2713 ${BOXES[l.book].map((b) => (b.as === 'pick' ? '' : l.is[b.key])).filter(Boolean).join(' \u00B7 ')}`);
    const tick = el('input', { type: 'checkbox', checked: l.on, 'aria-label': C.tick, onchange: () => { l.on = tick.checked; count(); } }) as HTMLInputElement;
    const note = el('span.hint.copied-note', { role: 'status' });
    const boxes = BOXES[l.book].map((b) => {
      const label = boxName(l.book, b.key);
      const now = l.is[b.key] ?? '';
      const on = (v: string) => { l.is[b.key] = v; l.on = !lacking(l).length; look(); count(); };
      const input = b.as === 'pick' ? el('select', { onchange: () => on((input as HTMLSelectElement).value) }, ...b.of!.map((v) => el('option', { value: v, selected: v === now }, pickName(b.key, v))))
        : b.as === 'long' ? el('textarea', { rows: 3, maxlength: b.most, oninput: () => on((input as HTMLTextAreaElement).value) }, now)
          : el('input', { type: b.as === 'day' ? 'date' : b.as === 'time' ? 'time' : 'text', value: now, maxlength: b.most ?? 20, ...(b.as === 'sum' || b.as === 'number' ? { inputmode: 'decimal' } : {}), oninput: () => on((input as HTMLInputElement).value) });
      input.classList.add(`copied-${b.as}`);
      return { b, input, whole: el('label.copied-box', {}, el('span.hint', {}, label), input) };
    });
    const look = () => {
      const lacks = lacking(l);
      tick.disabled = lacks.length > 0;
      tick.checked = l.on;
      for (const { b, input } of boxes) input.setAttribute('aria-invalid', String(lacks.includes(b.key)));
      note.textContent = [l.unsure && fill(C.unsureOne, { why: l.unsure }), lacks.length ? fill(C.lacks, { list: lacks.map((k) => boxName(l.book, k)).join(strings.app.listSeparator) }) : again[i] ? C.twice : hadAlready(l, desk) ? C.had : '', l.from && fill(C.from, { where: l.from })].filter(Boolean).join(' ');
      li.classList.toggle('unsure', Boolean(l.unsure) || lacks.length > 0);
    };
    const li = el('li.copied-line', {}, tick, el('div.copied-boxes', {}, ...boxes.map((x) => x.whole), note));
    look();
    return li;
  };
  const draw = () => {
    list.replaceChildren(...BOOKS.flatMap((book) => {
      const mine = lines.map((l, i) => ({ l, i })).filter((x) => x.l.book === book);
      if (!mine.length) return [];
      const done = mine.some((x) => x.l.in);
      return [el('section', { 'data-book': book }, el('h4', {}, `${C.books[book]} \u00B7 ${mine.length} `, done ? el('button.link', { type: 'button', onclick: () => openTool(toolOf(book)) }, C.look) : null), el('ul.copied-lines', {}, ...mine.map((x) => row(x.l, x.i))))];
    }));
    count();
  };
  const go = async () => {
    const now = chosen();
    // Read anew: another window or a phone may have written in the meantime.
    desk = await api.desk();
    if (!changesOf(now, desk)) return void (said.textContent = C.full);
    const next = await api.changeDesk({ do: 'copyIn', rows: now.map((l) => ({ book: l.book, is: l.is, at: `${id}:${lines.indexOf(l)}` })) });
    if (!next) return void (said.textContent = C.full);
    desk = next;
    for (const l of now) l.in = true;
    sfx('success');
    said.replaceChildren(`${fill(C.done, { n: String(now.length) })} `, el('button.link', { type: 'button', onclick: () => openTool('undo') }, C.undo));
    draw();
  };
  draw();
  said.textContent = lines.length ? C.about : C.none;
  const pictures = got.pictures.length ? el('details.copied-pictures', { open: true }, el('summary', {}, C.pictures), ...got.pictures.map((p) => el('figure', {}, el('img', { src: p.data, alt: p.name, tabindex: 0, onclick: (e: Event) => (e.target as Element).classList.toggle('whole'), onkeydown: (e: KeyboardEvent) => { if (e.key === 'Enter') (e.target as Element).classList.toggle('whole'); } }), el('figcaption.hint', {}, p.name)))) : null;
  replaceOpen(el('div.card.paper.copied-card', { role: 'dialog' }, closeButton(), back ? el('button.link.came-back', { type: 'button', onclick: back }, `\u2190 ${C.back}`) : null, el('div.card-title', {}, C.title), said,
    el('div.card-scroll', {}, el('div.copied-side', {}, pictures, el('div.copied-rows', {}, list, got.left.length ? el('details.copied-left', { open: true }, el('summary', {}, fill(C.leftN, { n: String(got.left.length) })), el('ul', {}, ...got.left.map((t) => el('li', {}, t)))) : null))),
    lines.length ? el('div.actions', {}, put) : null));
}
const toolOf = (book: BookId): string => book;

/** The tools whose card offers to have a photo copied in, and the book it is for. */
export const copiesInto = (tool: string): BookId | undefined => BOOKS.find((b) => b === tool);
/** The button on a tool's card: opens a slip with its words written, waiting for the photo. */
export const copyButton = (book: BookId, order: (want: string) => void): HTMLElement =>
  el('button.link.copy-in', { type: 'button', title: C.askHint, onclick: () => order(fill(C.want, { book: C.books[book] })) }, C.ask);

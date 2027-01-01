import { answerSaid, answersTo, unitSaid } from '../../shared/answers';
import { meant, whenSaid, surely } from '../../shared/oneline';
import { COLOR_CHARS, NOTE_CHARS, NOTE_COLORS, NOTE_EVERY, type NoteEvery, notesDue, notesInOrder, type Desk, type DeskChange, type DeskNote } from '../../shared/desk';
import { dateFormat, fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { nextDay } from '../../shared/dayend';
import { doneWords } from '../../shared/echo';
import { offerBack } from './undo';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';
import { offerLines } from './lines';

const N = strings.ui.notes;
const dayName = (day: string) => {
  const [y, m, d] = day.split('-').map(Number);
  return dateFormat({ month: 'long', day: 'numeric', weekday: 'short' }).format(new Date(y, m - 1, d));
};

/**
 * The notes by the board (plan-2.1.md K4): written here, pinned in four colours, with a day to be reminded on if one is
 * set. One can be handed in as a commission: the slip opens with its words, and it is ticked off once the slip goes in.
 */
export async function showNotes(api: LamplightApi, today: string, order: (note: DeskNote) => void, changed: (desk: Desk) => void) {
  const board = el('ul.notes-board', { 'aria-label': N.title });
  const said = el('div.hint.notes-said', { role: 'status' });
  let desk = await api.desk();
  const change = async (c: DeskChange, then = '') => {
    const next = await api.changeDesk(c);
    said.textContent = next ? then : N.full;
    if (!next) return false;
    desk = next;
    changed(desk);
    draw();
    return true;
  };
  const dueInput = (value = '') => el('input.note-due', { type: 'date', value, 'aria-label': N.due }) as HTMLInputElement;

  /** How often it comes round (plan-2.1.md K32); without a day there is nothing to come round from, so today is filled in. */
  const everyPick = (due: HTMLInputElement, value?: NoteEvery) => {
    const pick = el('select.note-every', { 'aria-label': N.every }, el('option', { value: '' }, N.once), ...NOTE_EVERY.map((e) => el('option', { value: e }, N.everys[e]))) as HTMLSelectElement;
    pick.value = value ?? '';
    pick.addEventListener('change', () => { if (pick.value && !due.value) due.value = today; });
    return pick;
  };
  const everyOf = (pick: HTMLSelectElement) => (pick.value || null) as NoteEvery | null;

  /** The time to be told at (plan-2.1.md K52); it needs a day, so today is filled in. */
  const atInput = (due: HTMLInputElement, value = '') => {
    const at = el('input.note-at', { type: 'time', value, 'aria-label': N.at, title: N.at }) as HTMLInputElement;
    at.addEventListener('change', () => { if (at.value && !due.value) due.value = today; });
    return at;
  };
  const editing = (n: DeskNote): HTMLElement => {
    const words = el('textarea', { rows: 3, maxlength: NOTE_CHARS, 'aria-label': N.text }) as HTMLTextAreaElement;
    words.value = n.text;
    const due = dueInput(n.due);
    const every = everyPick(due, n.every);
    const at = atInput(due, n.at);
    const keep = () => void change({ do: 'editNote', id: n.id, text: words.value, due: due.value || null, every: everyOf(every), at: at.value || null });
    words.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
      e.preventDefault();
      keep();
    });
    const row = el('li.note.editing', { 'data-color': n.color }, words, el('label.note-due-row', {}, N.due, ' ', due, at), every,
      el('div.note-actions', {}, el('button.link', { type: 'button', onclick: draw }, N.cancel), el('button.link', { type: 'button', onclick: keep }, N.keep)));
    setTimeout(() => words.focus());
    return row;
  };
  const pinned = (n: DeskNote): HTMLElement => {
    const late = !n.done && n.due !== undefined && n.due <= today;
    const tick = el('input', { type: 'checkbox', 'aria-label': fill(N.tick, { text: n.text }) }) as HTMLInputElement;
    tick.checked = Boolean(n.done);
    tick.addEventListener('change', () => void change({ do: 'editNote', id: n.id, done: tick.checked }));
    const row: HTMLElement = el(`li.note${n.done ? '.done' : ''}${late ? '.late' : ''}`, { 'data-id': n.id, 'data-color': n.color },
      el('label.note-text', {}, tick, el('span', {}, n.text)),
      el('div.note-day', {}, n.done ? fill(N.doneOn, { day: dayName(n.done) }) : n.due ? fill(late ? N.dueNow : N.dueOn, { day: `${dayName(n.due)}${n.at ? ` ${n.at}` : ''}` }) + (n.every ? ` \u00B7 ${N.everys[n.every]}` : '') : fill(N.writtenOn, { day: dayName(n.day) })),
      el('div.note-actions', {},
        n.work ? el('button.link', { type: 'button', onclick: async () => { if (!(await api.openWork(n.work!))) said.textContent = N.workGone; } }, N.openWork) : null,
        n.done ? null : el('button.link.note-order', { type: 'button', onclick: () => order(n) }, N.order),
        late ? el('button.link', { type: 'button', 'aria-label': `${N.tomorrow} ${n.text}`, onclick: () => void change({ do: 'editNote', id: n.id, due: nextDay(today) }) }, N.tomorrow) : null,
        n.done ? null : el('button.link', { type: 'button', onclick: () => row.replaceWith(editing(n)) }, N.edit),
        n.done ? null : el('button.link', { type: 'button', onclick: () => void change({ do: 'editNote', id: n.id, color: (n.color + 1) % NOTE_COLORS }) }, N.color),
        el('button.link', { type: 'button', onclick: () => void change({ do: 'dropNote', id: n.id }, N.dropped) }, N.drop)));
    return row;
  };
  const clear = el('button.link.notes-clear', { type: 'button', onclick: () => void change({ do: 'clearDone' }, N.dropped) }, N.clearDone);
  /** The colours (plan-2.1.md K106): one picked shows only its notes, and can be given a name; a new note takes it. */
  let only: number | null = null;
  const colors = el('div.note-colors', { role: 'group', 'aria-label': N.colors });
  function drawColors() {
    const name = (c: number) => desk.colors[c] || fill(N.colorN, { n: String(c + 1) });
    const chips = Array.from({ length: NOTE_COLORS }, (_, c) => el('button.note-color', { type: 'button', 'data-color': c, 'aria-pressed': String(only === c), onclick: () => { only = only === c ? null : c; draw(); } }, `${name(c)} ${desk.notes.filter((n) => n.color === c && !n.done).length}`));
    const at = only;
    const rename = at === null ? null : el('input', { type: 'text', maxlength: COLOR_CHARS, value: desk.colors[at], placeholder: N.colorFor, 'aria-label': N.colorFor, onchange: (e: Event) => void change({ do: 'nameColor', color: at, name: (e.target as HTMLInputElement).value }) });
    colors.replaceChildren(...chips, ...(rename ? [rename] : []));
    colors.hidden = !desk.notes.length;
  }
  function draw() {
    const list = notesInOrder(desk.notes).filter((n) => only === null || n.color === only);
    drawColors();
    board.replaceChildren(...(list.length ? list.map(pinned) : [el('li.notes-empty', {}, N.empty)]));
    clear.hidden = !list.some((n) => n.done);
  }

  const words = el('input.note-new', { type: 'text', maxlength: NOTE_CHARS, placeholder: N.placeholder, 'aria-label': N.placeholder }) as HTMLInputElement;
  const due = dueInput();
  const every = everyPick(due);
  const at = atInput(due);
  const add = el('form.note-form', {}, words, el('label.note-due-row', {}, N.due, ' ', due, at), every, el('button.sticker', { type: 'submit' }, N.add));
  add.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!words.value.trim()) return words.focus();
    if (!(await change({ do: 'addNote', text: words.value, due: due.value || undefined, every: everyOf(every) ?? undefined, at: at.value || undefined, color: only ?? undefined }, N.added))) return;
    words.value = filled = '';
    belongs.replaceChildren();
    due.value = '';
    at.value = '';
    every.value = '';
    words.focus();
  });
  // A line that has a place of its own can go there instead (plan-2.1.md K406), and a day said in it is filled in.
  const belongs = el('div.note-belongs');
  let filled = '';
  words.addEventListener('input', () => {
    const said2 = whenSaid(words.value, new Date(), strings.ui.mini.dayWords);
    // Only what was not chosen by hand.
    if (`${due.value}|${at.value}` === (filled || '|')) { due.value = said2.due ?? ''; at.value = said2.at ?? ''; due.dispatchEvent(new Event('change')); filled = `${due.value}|${at.value}`; }
    // A question is answered on the spot (plan-2.1.md K498).
    const [answer] = answersTo(words.value, desk, new Date(), today, unitSaid);
    belongs.replaceChildren(...(answer ? [el('span.hint', { role: 'status' }, answerSaid(answer))] : []), ...((all) => [...(all[0]?.ask ? [el('span.hint', { role: 'status' }, strings.ui.oneLine.which)] : []), ...all.slice(0, all[0]?.ask ? 8 : 2)])(meant(words.value, desk, today)).map((m) => m instanceof Node ? m : el('button.try-chip', { type: 'button', onclick: async () => { if (await change(m.change, fill(strings.ui.oneLine.done, { what: m.what }))) { words.value = filled = ''; belongs.replaceChildren(); words.focus(); void offerBack(api, doneWords(desk, m, today)); } } }, fill(strings.ui.oneLine[m.to], { what: m.what }))));
  });
  const ask = offerLines(words, (lines) => change({ do: 'addNotes', texts: lines }, N.added), async () => (await api.desk()).notes.length, {
    of: (line) => { const m = surely(meant(line, desk, today)); return m ? fill(strings.ui.oneLine[m.to], { what: m.what }) : null; }, stays: N.add,
    // Looked at again for each: the one before may have changed the count.
    put: async (line) => { const now = await api.desk(); return change(surely(meant(line, now, today))?.change ?? { do: 'addNote', text: line, ...whenSaid(line, new Date(), strings.ui.mini.dayWords) }); },
  });
  draw();
  replaceOpen(el('div.card.paper.notes-card', { role: 'dialog', 'aria-label': N.title },
    closeButton(), el('div.card-title', {}, N.title), add, belongs, ask, said, colors, board, clear,
    el('button.link.notes-calendar', { type: 'button', onclick: async () => {
      const n = await api.saveCalendar();
      if (n !== null) said.textContent = n ? fill(strings.ui.calendarFile.saved, { n: String(n) }) : strings.ui.calendarFile.none;
    } }, strings.ui.calendarFile.save)));
  words.focus();
}

/** What the toolbar's button counts. */
export const noteCounts = (desk: Desk, today: string) => ({ open: desk.notes.filter((n) => !n.done).length, due: notesDue(desk.notes, today).length });

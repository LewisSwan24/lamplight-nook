import { fill, strings } from '../../shared/i18n';
import type { CellChange, LamplightApi, SheetCell, WorkSheet } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';

const C = strings.ui.ownCells;
const ONCE = 200;
const letter = (i: number): string => (i < 26 ? '' : letter(Math.floor(i / 26) - 1)) + String.fromCharCode(65 + (i % 26));

/** A table's cells changed in place (plan-2.1.md K323), with the keys a spreadsheet has. `done` after they are saved. */
export function ownCells(api: LamplightApi, id: string, sheets: readonly WorkSheet[], done: () => void): HTMLElement {
  const box = el('details.own-cells', {}, el('summary', {}, C.open));
  if (sheets[0].fixed) { box.append(el('p.hint', {}, C.fixed)); return box; }
  const changes = new Map<string, CellChange>();
  const said = el('span.hint', { role: 'status' });
  const where = el('div.hint.cells-at', { 'aria-live': 'polite' }, C.how);
  const view = el('div.cells-view');
  const save = el('button', { type: 'button', disabled: true, onclick: async () => {
    leave();
    if (!changes.size) return;
    save.disabled = true;
    const r = await api.changeCells(id, [...changes.values()]).catch(() => 'locked' as const);
    if (r === 'done') { sfx('success'); return done(); }
    save.disabled = false;
    said.textContent = r === 'formula' ? C.formula : strings.ui.ownWords[r];
  } }) as HTMLButtonElement;
  const count = () => { save.disabled = !changes.size; save.textContent = changes.size ? fill(C.save, { n: String(changes.size) }) : C.saveNone; };
  let s = 0;
  let shown = ONCE;
  let added = 0;
  let at = { r: 0, c: 0 };
  let leave = () => {};
  const rowsOf = () => { const own = sheets[s].rows; const last = own.at(-1)?.n ?? 0; return [...own, ...Array.from({ length: added }, (_, i) => ({ n: last + i + 1, cells: [] as SheetCell[] }))]; };
  const wide = () => Math.max(1, ...sheets[s].rows.map((r) => r.cells.length));
  const cell = (r: number, c: number) => view.querySelector<HTMLElement>(`[data-at='${r} ${c}']`);
  const textAt = (r: number, c: number) => { const row = rowsOf()[r]; return changes.get(`${s} ${row.n} ${c}`)?.now ?? row.cells[c]?.t ?? ''; };
  const paint = (td: HTMLElement, r: number, c: number) => {
    const row = rowsOf()[r];
    const changed = changes.get(`${s} ${row.n} ${c}`);
    td.textContent = changed ? changed.now : row.cells[c]?.v ?? row.cells[c]?.t ?? '';
    td.classList.toggle('changed', !!changed);
  };
  const go = (r: number, c: number) => {
    const next = cell(Math.max(0, r), Math.max(0, c));
    if (!next) return;
    cell(at.r, at.c)?.setAttribute('tabindex', '-1');
    at = { r: Math.max(0, r), c: Math.max(0, c) };
    next.tabIndex = 0;
    next.focus();
    const t = textAt(at.r, at.c);
    where.textContent = fill(C.at, { cell: `${letter(at.c)}${rowsOf()[at.r].n}`, text: t || C.empty });
  };
  const set = (r: number, c: number, now: string) => {
    const row = rowsOf()[r];
    const was = row.cells[c]?.t ?? '';
    const key = `${s} ${row.n} ${c}`;
    if (now === was) changes.delete(key); else changes.set(key, { s, row: row.n, col: c, was, now });
    said.textContent = '';
    count();
  };
  const write = (r: number, c: number, first?: string) => {
    leave();
    const td = cell(r, c)!;
    const input = el('input', { type: 'text', maxlength: 5000, 'aria-label': `${letter(c)}${rowsOf()[r].n}`, value: first ?? textAt(r, c) }) as HTMLInputElement;
    let over = false;
    const end = (keep: boolean) => {
      if (over) return;
      over = true;
      leave = () => {};
      if (keep) set(r, c, input.value.trim());
      paint(td, r, c);
    };
    leave = () => end(true);
    input.onblur = () => end(true);
    input.onkeydown = (e) => {
      e.stopPropagation();
      if (e.isComposing) return;
      const by = e.key === 'Enter' ? [1, 0] : e.key === 'Tab' ? [0, e.shiftKey ? -1 : 1] : e.key === 'Escape' ? [0, 0] : null;
      if (!by) return;
      e.preventDefault();
      end(e.key !== 'Escape');
      go(r + by[0], c + by[1]);
    };
    td.replaceChildren(input);
    input.focus();
    if (first === undefined) input.select();
  };
  const draw = () => {
    leave();
    const rows = rowsOf();
    const cols = wide();
    at = { r: 0, c: 0 };
    const upTo = Math.min(rows.length, shown);
    view.replaceChildren(el('table', { role: 'grid', 'aria-label': sheets[s].name },
      el('tr', {}, el('th', {}), ...Array.from({ length: cols }, (_, c) => el('th', { scope: 'col' }, letter(c)))),
      ...rows.slice(0, upTo).map((row, r) => el('tr', {}, el('th', { scope: 'row' }, String(row.n)), ...Array.from({ length: cols }, (_, c) => {
        const td = el('td', { role: 'gridcell', tabindex: r || c ? -1 : 0, 'data-at': `${r} ${c}`, onclick: (e: Event) => { if ((e.target as HTMLElement).tagName !== 'INPUT') go(r, c); }, ondblclick: () => write(r, c) });
        paint(td, r, c);
        return td;
      })))));
    more.hidden = upTo >= rows.length;
  };
  view.addEventListener('keydown', ((e: KeyboardEvent) => {
    const step: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    const by = step[e.key];
    if (by) { e.preventDefault(); e.stopPropagation(); return go(at.r + by[0], at.c + by[1]); }
    if (e.key === 'Enter' || e.key === 'F2') { e.preventDefault(); return write(at.r, at.c); }
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); set(at.r, at.c, ''); return paint(cell(at.r, at.c)!, at.r, at.c); }
    // An input method is at work: the cell opens empty, and what it writes goes in there.
    if (e.key === 'Process') return write(at.r, at.c, '');
    if (e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) { e.preventDefault(); e.stopPropagation(); write(at.r, at.c, e.key); }
  }) as EventListener);
  const more = el('button.link', { type: 'button', onclick: () => { shown += ONCE; draw(); } }, C.more);
  const tabs = sheets.map((x, i) => el('button.kind-chip', { type: 'button', 'aria-pressed': String(!i), onclick: () => {
    leave(); s = i; shown = ONCE; added = 0;
    tabs.forEach((t, k) => t.setAttribute('aria-pressed', String(k === i)));
    draw();
  } }, x.name));
  box.addEventListener('toggle', () => { if ((box as HTMLDetailsElement).open && !view.firstChild) draw(); });
  count();
  box.append(...(sheets.length > 1 ? [el('div.kind-chips', { role: 'group', 'aria-label': C.sheets }, ...tabs)] : []), where, view, more, el('div.actions', {},
    el('button', { type: 'button', onclick: () => { added++; shown = Math.max(shown, rowsOf().length); draw(); go(rowsOf().length - 1, 0); } }, C.addRow),
    el('button', { type: 'button', onclick: () => { leave(); changes.clear(); added = 0; count(); draw(); } }, C.undo), save), said);
  return box;
}

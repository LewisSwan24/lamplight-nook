import { fill, strings } from '../../shared/i18n';
import { bestKey, compareTables, differSheet, headsOf, shared } from '../../shared/twotables';
import type { LamplightApi, WorkTable } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';
import { showTwoTexts, twoWays } from './twotexts';
import { noTableIn } from './notable';

const T = strings.ui.twoTables;
const SHOWN = 100;

/** Two tables held against each other (plan-2.1.md K299): last month's list and this month's, the old price list and the new. Read here, at no cost. */
export function showTwoTables(api: LamplightApi) {
  const sides: (WorkTable | null)[] = [null, null];
  const out = el('div', { 'aria-live': 'polite' });
  const key = el('select', { onchange: () => draw() }) as HTMLSelectElement;
  const keyRow = el('label.slip-blank', { hidden: true }, el('span', {}, T.key), key);
  const side = (at: 0 | 1) => {
    const said = el('span.hint', { role: 'status' }, T.none);
    const which = el('select', { hidden: true, 'aria-label': T.which }) as HTMLSelectElement;
    let tables: WorkTable[] = [];
    const use = (i: number) => { sides[at] = tables[i] ?? null; ready(); };
    which.addEventListener('change', () => use(Number(which.value)));
    return el('div.two-tables-side', {}, el('button', { type: 'button', onclick: async () => {
      const r = await api.tablesFrom();
      if (!r) return;
      tables = r.tables;
      said.textContent = tables.length ? r.name : noTableIn(r);
      which.replaceChildren(...tables.map((t, i) => el('option', { value: i }, t.name)));
      which.hidden = tables.length < 2;
      use(0);
    } }, at ? T.pickNew : T.pickOld), ' ', said, ' ', which,
    // Copied out of a sheet, the cells are parted by tabs.
    el('textarea', { rows: 2, placeholder: T.paste, 'aria-label': `${at ? T.pickNew : T.pickOld} ${T.paste}`, oninput: (e: Event) => {
      const rows = (e.target as HTMLTextAreaElement).value.split(/\r?\n/).filter((l) => l.trim()).map((l) => l.split('\t'));
      if (rows.length < 2) return;
      tables = [{ name: T.pasted, rows }];
      said.textContent = T.pasted;
      which.hidden = true;
      use(0);
    } }));
  };
  const ready = () => {
    const [a, b] = sides;
    out.replaceChildren();
    keyRow.hidden = true;
    if (!a || !b) return;
    const heads = shared(a.rows, b.rows);
    if (!heads.length) return void out.replaceChildren(el('p.hint', {}, T.nothingShared));
    key.replaceChildren(...heads.map((h) => el('option', { value: h }, h)));
    key.value = bestKey(a.rows, b.rows)!;
    keyRow.hidden = false;
    draw();
  };
  const draw = () => {
    const [a, b] = sides as WorkTable[];
    const d = compareTables(a.rows, b.rows, key.value);
    const at = { a: headsOf(a.rows).indexOf(key.value), b: headsOf(b.rows).indexOf(key.value) };
    const some = (title: string, items: (Node | string)[]) => (items.length ? el('details', { open: items.length <= 20 }, el('summary', {}, `${title} ${items.length}`), el('ul', {}, ...items.slice(0, SHOWN).map((x) => el('li', {}, x))), items.length > SHOWN ? el('p.hint', {}, fill(T.more, { n: String(items.length - SHOWN) })) : null) : null);
    const row = (r: readonly string[], i: number) => el('span', {}, el('b', {}, r[i] || T.unnamed), el('span.hint', {}, ` ${r.filter((_, k) => k !== i).filter(Boolean).slice(0, 5).join(' \u00B7 ')}`));
    const n = d.gone.length + d.came.length + d.changed.length;
    out.replaceChildren(...[
      el('p', {}, el('b', {}, n ? fill(T.sum, { gone: String(d.gone.length), came: String(d.came.length), changed: String(d.changed.length), same: String(d.same) }) : T.alike)),
      d.headsGone.length ? el('p.hint', {}, fill(T.headsGone, { list: d.headsGone.join(T.join) })) : null, d.headsCame.length ? el('p.hint', {}, fill(T.headsCame, { list: d.headsCame.join(T.join) })) : null,
      some(T.changed, d.changed.map((c) => el('span', {}, el('b', {}, c.key), ...c.cells.map((x) => el('div', {}, `${x.head}: `, el('del', {}, x.was || T.empty), ' \u2192 ', el('ins', {}, x.now || T.empty)))))),
      some(T.came, d.came.map((r) => row(r, at.b))), some(T.gone, d.gone.map((r) => row(r, at.a))),
      n ? el('div.actions', {}, el('button', { type: 'button', onclick: async () => { if (await api.saveText(differSheet(d, { ...T.sheet, gone: T.gone, came: T.came, changed: T.changed }, at), T.file, 'csv')) sfx('success'); } }, T.save)) : null].filter((x) => x !== null));
  };
  replaceOpen(el('div.card.paper.two-tables', { role: 'dialog' }, closeButton(), el('div.card-title', {}, strings.ui.twoTexts.title), twoWays(true, () => showTwoTexts(api)), el('p.hint', {}, T.about), side(0), side(1), keyRow, el('div.card-scroll', {}, out)));
}

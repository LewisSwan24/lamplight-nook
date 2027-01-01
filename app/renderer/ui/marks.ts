import type { Desk, DeskChange } from '../../shared/desk';
import { fill, strings } from '../../shared/i18n';
import { changed, markCsv, markLines, markRows, marksIn, meanOf, mixed, summed, TEST_CHARS, withMarks, type MarkBook } from '../../shared/marks';
import type { LamplightApi } from '../../shared/types';
import { slipPage } from '../../shared/markslips';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const M = strings.ui.marks;

/** A class and its tests (D3): marks pasted in from a table, and what a teacher works out of them by hand. */
export async function showMarks(api: LamplightApi, synced: (desk: Desk) => void, order: (want: string) => void, which?: string) {
  let all = (await api.desk()).marks;
  let at = which ?? all.at(-1)?.id ?? '';
  let test = -1;
  let size = 4;
  const said = el('p.hint', { role: 'status' }, M.about);
  const change = async (c: DeskChange) => { const desk = await api.changeDesk(c); if (desk) { synced(desk); all = desk.marks; } return desk; };
  const chips = el('div.kind-chips', { role: 'group', 'aria-label': M.classes });
  const body = el('div');
  const paste = el('textarea', { rows: 4, required: true, 'aria-label': M.paste, placeholder: M.pasteHint }) as HTMLTextAreaElement;
  const name = el('input', { type: 'text', maxlength: TEST_CHARS, required: true, 'aria-label': M.name, placeholder: M.name }) as HTMLInputElement;
  const called = el('input', { type: 'text', maxlength: TEST_CHARS, 'aria-label': M.test, placeholder: M.test }) as HTMLInputElement;
  const full = el('input', { type: 'number', min: 1, max: 10000, step: 'any', value: 100, 'aria-label': M.full, title: M.full }) as HTMLInputElement;
  const go = el('button.default', { type: 'submit' });
  const form = el('form.marks-form', {}, paste, el('div.plan-form', {}, name, called, el('label', {}, M.full, ' ', full), go));
  const now = () => all.find((b) => b.id === at);
  let grouping = false;
  /** Groups to work in, strong and weak together: names alone, without a mark, so that they can be read out. */
  const grouped = (b: MarkBook) => {
    const list = el('ol.marks-groups');
    const words = () => mixed(b, size).map((g) => g.join(strings.app.listSeparator));
    const fillIn = () => list.replaceChildren(...words().map((w) => el('li', {}, w)));
    const pick = el('select', { 'aria-label': M.groupSize, onchange: () => { size = Number(pick.value); fillIn(); } }, ...[2, 3, 4, 5, 6, 8].map((n) => el('option', { value: n, selected: n === size }, fill(M.groupOf, { n: String(n) })))) as HTMLSelectElement;
    fillIn();
    const box = el('details.marks-mixed', { open: grouping, ontoggle: () => { grouping = box.open; } }, el('summary', {}, M.groups), el('p.hint', {}, M.groupsHint), el('div.plan-form', {}, pick, el('button', { type: 'button', onclick: async () => { await api.copyText(words().map((w, i) => fill(M.groupLine, { n: String(i + 1), list: w })).join('\n')); said.textContent = M.groupsCopied; } }, M.groupsCopy)), list) as HTMLDetailsElement;
    return box;
  };
  const draw = () => {
    const b = now();
    chips.hidden = !all.length;
    chips.replaceChildren(...all.map((x) => el('button.kind-chip', { type: 'button', 'aria-pressed': String(x.id === at), onclick: () => { at = x.id; test = -1; draw(); } }, x.name)), el('button.kind-chip', { type: 'button', 'aria-pressed': String(!b), onclick: () => { at = ''; draw(); name.focus(); } }, M.another));
    name.hidden = full.parentElement!.hidden = !!b;
    name.required = !b;
    go.textContent = b ? M.addTest : M.make;
    if (!b) return body.replaceChildren();
    if (test < 0 || test >= b.tests.length) test = b.tests.length - 1;
    const t = b.tests[test];
    const sum = summed(b, t);
    const moves = changed(b, test);
    const most = Math.max(1, ...(sum?.bands.map((x) => x.n) ?? []));
    const rows = markRows(b, { name: M.pupil, mean: M.mean });
    body.replaceChildren(
      ...(b.tests.length > 1 ? [el('div.kind-chips.marks-tests', { role: 'group', 'aria-label': M.tests }, ...b.tests.map((x, i) => el('button.kind-chip', { type: 'button', 'aria-pressed': String(i === test), onclick: () => { test = i; draw(); } }, x.name)))] : []),
      ...(sum ? [
        el('p.marks-sum', {}, fill(M.sum, { test: t.name, n: String(sum.there), mean: String(sum.mean), middle: String(sum.middle), most: String(sum.most), least: String(sum.least) })),
        el('ul.marks-bands', {}, ...sum.bands.map((x, i) => el('li', {}, el('span', {}, i === 0 ? fill(M.bandTop, { from: String(x.from) }) : i === sum.bands.length - 1 ? fill(M.bandLow, { to: String(x.to) }) : fill(M.band, { from: String(x.from), to: String(x.to) })), el('i', { style: `width:${(x.n / most) * 60}%` }), ` ${x.n}`))),
        ...(sum.away.length ? [el('p.hint', {}, fill(M.away, { list: sum.away.join(strings.app.listSeparator) }))] : []),
        ...(moves.length ? [el('p.hint', {}, fill(M.moved, { list: moves.slice(0, 12).map((m) => fill(m.by > 0 ? M.up : M.down, { who: m.who, n: String(Math.abs(m.by)) })).join(strings.app.listSeparator) }))] : []),
      ] : []),
      el('div.marks-scroll', { tabindex: 0, role: 'region', 'aria-label': b.name }, el('table.marks-table', {}, el('thead', {}, el('tr', {}, ...rows[0].map((c) => el('th', { scope: 'col' }, c)))), el('tbody', {}, ...rows.slice(1).map((r, i) => el(i === rows.length - 2 ? 'tr.marks-foot' : 'tr', {}, el('th', { scope: 'row' }, r[0]), ...r.slice(1).map((c) => el('td', {}, c || '\u2013'))))))),
      el('div.actions', {},
        el('button', { type: 'button', onclick: async () => { if (await api.saveText(`\uFEFF${markCsv(rows)}`, b.name, 'csv')) said.textContent = strings.ui.picture.saved; } }, M.save),
        el('button', { type: 'button', onclick: async () => { await api.copyText(b.who.map((w, i) => [w, t.got[i] === null ? M.absent : String(t.got[i]), String(meanOf(b.tests.map((x) => x.got[i])) ?? '')].join('\t')).join('\n')); said.textContent = M.eachCopied; } }, M.each),
        el('button', { type: 'button', title: M.slipsHint, onclick: async () => { if (await api.printPage(slipPage(b), `${b.name} ${M.slips}`)) { said.textContent = M.slipsSaid; sfx('success'); } } }, M.slips),
        // Names stay here: the staff are given numbers in the order of the class.
        el('button', { type: 'button', title: M.commentsHint, onclick: () => order([fill(M.commentsWant, { n: String(b.who.length), full: String(b.full) }), '', ...markLines(b, test, { no: M.lineNo, test: M.lineTest, away: M.lineAway, mean: M.lineMean, and: M.lineAnd })].join('\n')) }, M.comments),
        el('button.link', { type: 'button', onclick: async () => { if (await change({ do: 'dropTest', id: b.id, test: t.name })) { at = now() ? at : all.at(-1)?.id ?? ''; test = -1; draw(); } } }, fill(M.dropTest, { test: t.name })),
        el('button.link', { type: 'button', onclick: async () => { if (await change({ do: 'dropMarks', id: b.id })) { at = all.at(-1)?.id ?? ''; test = -1; draw(); } } }, fill(M.drop, { name: b.name }))), el('p.hint', {}, M.commentsHint), ...(b.who.length > 3 ? [grouped(b)] : []));
  };
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const b = now();
    const read = marksIn(paste.value, called.value.trim() || fill(M.testN, { n: String((b?.tests.length ?? 0) + 1) }));
    if (!read) return void (said.textContent = M.unread);
    const next = b ? withMarks(b, read) : { name: name.value, full: full.valueAsNumber, ...read };
    if (!await change({ do: 'keepMarks', book: next, ...(b ? { id: b.id } : {}) })) return void (said.textContent = M.full2);
    sfx('success');
    const newer = b ? read.who.filter((w) => !b.who.includes(w)) : [];
    said.textContent = newer.length ? fill(M.tookNew, { n: String(read.who.length), list: newer.slice(0, 8).join(strings.app.listSeparator) }) : fill(M.took, { n: String(read.who.length) });
    if (!b) at = all.at(-1)!.id;
    test = -1;
    paste.value = called.value = name.value = '';
    draw();
  });
  draw();
  replaceOpen(el('div.card.paper.plan-card.marks-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, M.title), said, el('div.card-scroll', {}, chips, body, form)));
  (now() ? chips.querySelector<HTMLElement>('[aria-pressed=true]') : paste)?.focus();
}

import { carryIn, carryOut, readCarried, type Carried } from '../../shared/carry';
import { CARD_NAME_CHARS, SLIP_NAME_CHARS } from '../../shared/desk';
import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const C = strings.ui.carry;
/** Bigger than any file of ours could be. */
const MAX_BYTES = 2_000_000;

/** A list to tick, all of it to begin with: what goes along, or what comes in. */
function picks({ slips, cards }: Carried) {
  const on = { slips: new Set(slips.map((s) => s.id)), cards: new Set(cards.map((c) => c.id)) };
  const row = (set: Set<string>, id: string, name: string, text: string) => {
    const box = el('input', { type: 'checkbox', onchange: () => { if (box.checked) set.add(id); else set.delete(id); } }) as HTMLInputElement;
    box.checked = true;
    return el('li', {}, el('label', {}, box, el('span', {}, el('b', {}, name), el('span.hint', {}, [...text].length > 70 ? `${[...text].slice(0, 69).join('')}\u2026` : text))));
  };
  const node = el('div', {},
    slips.length ? el('section', {}, el('h4', {}, strings.ui.desk.slips), el('ul.carry-list', {}, ...slips.map((s) => row(on.slips, s.id, s.name, s.want)))) : null,
    cards.length ? el('section', {}, el('h4', {}, strings.ui.cards.title), el('ul.carry-list', {}, ...cards.map((c) => row(on.cards, c.id, c.name, c.text)))) : null);
  return { node, on };
}

/** Giving slips and cards to someone, and taking in theirs (plan-2.1.md K38). */
export async function showCarry(api: LamplightApi, said = '') {
  const desk = await api.desk();
  const mine = picks(desk);
  const has = desk.slips.length + desk.cards.length > 0;
  const note = el('div.hint', { role: 'status' }, said);
  const file = el('input', { type: 'file', accept: '.json,application/json', hidden: true }) as HTMLInputElement;
  file.addEventListener('change', async () => {
    const f = file.files?.[0];
    file.value = '';
    if (!f) return;
    const got = f.size > MAX_BYTES ? null : readCarried(await f.text());
    if (got) showIn(got, f.name);
    else note.textContent = fill(C.notOurs, { name: f.name });
  });
  const showIn = (got: Carried, name: string) => {
    const theirs = picks(got);
    const take = async () => {
      const now = await api.desk();
      const changes = carryIn(now, { slips: got.slips.filter((s) => theirs.on.slips.has(s.id)), cards: got.cards.filter((c) => theirs.on.cards.has(c.id)) }, { slip: SLIP_NAME_CHARS, card: CARD_NAME_CHARS });
      let n = 0;
      for (const c of changes) if (await api.changeDesk(c)) n++;
      await showCarry(api, n < changes.length ? fill(C.someIn, { n: String(n), all: String(changes.length) }) : n ? fill(C.allIn, { n: String(n) }) : C.noneNew);
    };
    replaceOpen(el('div.card.paper.carry-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, C.inTitle), el('p.hint', {}, fill(C.inText, { name })),
      el('div.card-scroll', {}, theirs.node),
      el('div.actions', {}, el('button', { type: 'button', onclick: () => void showCarry(api) }, C.back), el('button.default', { type: 'button', onclick: () => void take() }, C.take))));
  };
  replaceOpen(el('div.card.paper.carry-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, C.title), el('p.hint', {}, C.text),
    el('div.card-scroll', {}, has ? mine.node : el('p', {}, C.empty)), note, file,
    el('div.actions', {}, el('button', { type: 'button', onclick: () => file.click() }, C.open),
      has ? el('button.default', { type: 'button', onclick: async () => {
        if (!mine.on.slips.size && !mine.on.cards.size) return void (note.textContent = C.pickSome);
        if (await api.saveText(carryOut(desk, mine.on), C.file, 'json')) note.textContent = C.saved;
      } }, C.save) : null)));
}

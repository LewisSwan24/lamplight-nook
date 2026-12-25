import { type AnyTune, recordsHere, RECORD_IDS, SHELF, type RecordId } from '../../shared/records';
import type { TuneId } from '../../shared/bandstand';
import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import type { Desk } from '../../shared/desk';
import { asTune, type MyTunes } from '../../shared/mytunes';
import { putOnRecord, recordOn, takeOffRecord, type Playing } from '../audio/band';
import { showTuneMaker } from './tunemaker';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const R = strings.ui.records;
const LABELS = ['#c8483c', '#4868a0', '#689660', '#d99a3a', '#8a6bb0', '#3f8f8f'];
/** How it goes on after a record: this one again, or the next on the shelf. */
let all = true;

const isOwn = (id: AnyTune): id is RecordId => (RECORD_IDS as readonly string[]).includes(id);
let mine: MyTunes = { list: [] };
export const recordName = (id: Playing): string => (id.startsWith('own:') ? mine.list.find((t) => `own:${t.id}` === id)?.name ?? strings.ui.tuneMaker.untitled : ourName(id as AnyTune));
const ourName = (id: AnyTune) => (isOwn(id) ? R.list[id].name : strings.ui.concert.tunes[id as TuneId]);

/** The record player (plan-2.1.md K47): it plays on when the card is closed, until it is stopped or you walk up to the band. */
export async function showRecords(api: LamplightApi, synced: (desk: Desk) => void) {
  const M = strings.ui.tuneMaker;
  mine = (await api.desk()).myTunes;
  const have = recordsHere(await api.shopState());
  const shelf = SHELF.filter((id) => have.has(id));
  const now = el('p', { role: 'status' });
  const disc = el('div.record-disc', { 'aria-hidden': 'true' });
  const stop = el('button', { type: 'button', onclick: () => { takeOffRecord(); paint(); } }, R.stop) as HTMLButtonElement;
  // One's own come after the shelf's (plan-2.1.md K328).
  const play = (id: Playing) => {
    const order: Playing[] = [...shelf, ...mine.list.map((t) => `own:${t.id}` as const)];
    const own = mine.list.find((t) => `own:${t.id}` === id);
    putOnRecord(id, () => { play(all ? order[(order.indexOf(id) + 1) % order.length] : id); }, own && asTune(own));
    paint();
  };
  const rows = SHELF.map((id, i) => {
    const got = have.has(id);
    const b = el('button.record', { type: 'button', disabled: !got, 'aria-pressed': 'false', onclick: () => play(id) },
      el('span.record-label', { style: `background:${got ? LABELS[i % LABELS.length] : '#b8ab98'}`, 'aria-hidden': 'true' }),
      el('span', {}, el('b', {}, got ? recordName(id) : R.locked), el('span.hint', {}, isOwn(id) ? (got ? R.list[id].about : R.list[id].how) : got ? strings.ui.concert.about[id as TuneId] : R.bandHow)));
    b.dataset.id = id;
    return b;
  });
  const paint = () => {
    const on = recordOn();
    now.textContent = on ? fill(R.now, { name: recordName(on) }) : R.quiet;
    disc.classList.toggle('on', !!on);
    stop.disabled = !on;
    for (const r of [...rows, ...Array.from(own.querySelectorAll<HTMLElement>('.record'))]) r.setAttribute('aria-pressed', String(r.dataset.id === on));
  };
  const own = el('div');
  const change = async (c: Parameters<LamplightApi['changeDesk']>[0]) => { const desk = await api.changeDesk(c); if (!desk) return; mine = desk.myTunes; synced(desk); drawOwn(); paint(); };
  const again = () => void showRecords(api, synced);
  const drawOwn = () => own.replaceChildren(...mine.list.map((t) => el('div.own-tune', {},
    el('button.record', { type: 'button', 'aria-pressed': 'false', 'data-id': `own:${t.id}`, onclick: () => play(`own:${t.id}`) }, el('span.record-label', { style: 'background:#3b2a1e', 'aria-hidden': 'true' }), el('span', {}, el('b', {}, t.name), el('span.hint', {}, mine.band === t.id ? M.bandOn : M.players[t.by]))),
    el('button.link', { type: 'button', 'aria-label': fill(M.editOf, { name: t.name }), onclick: () => showTuneMaker(api, t, again, synced) }, M.edit),
    el('button.link', { type: 'button', onclick: () => void change({ do: 'bandTune', id: mine.band === t.id ? null : t.id }) }, mine.band === t.id ? M.bandNo : M.bandYes),
    el('button.link', { type: 'button', 'aria-label': fill(M.dropOf, { name: t.name }), onclick: () => { if (recordOn() === `own:${t.id}`) takeOffRecord(); void change({ do: 'dropTune', id: t.id }); } }, M.drop))));
  drawOwn();
  const onward = el('input', { type: 'checkbox', onchange: () => { all = onward.checked; } }) as HTMLInputElement;
  onward.checked = all;
  paint();
  // The next record comes on by itself while the card is open.
  const watch = setInterval(() => { if (disc.isConnected) paint(); else clearInterval(watch); }, 1000);
  replaceOpen(el('div.card.paper.records-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, R.title),
    el('div.record-top', {}, disc, el('div', {}, now, el('label.toggle', {}, onward, R.onward), stop)),
    el('div.card-scroll', {}, el('div.record-shelf', {}, ...rows), el('h4', {}, M.own), own, el('button', { type: 'button', onclick: () => showTuneMaker(api, null, again, synced) }, M.title))));
}

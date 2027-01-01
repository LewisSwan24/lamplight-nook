import type { Desk, DeskChange } from '../../shared/desk';
import { fill, strings } from '../../shared/i18n';
import { hasKept } from '../../shared/kept';
import { PAIR_SIZES, readPairs } from '../../shared/pairs';
import type { LamplightApi } from '../../shared/types';
import { weighed, type Weigh } from '../../shared/weigh';
import { timeThere, type Zone } from '../../shared/zones';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const K = strings.ui.putAway;
/** One line for the day's card: "妈妈那边 21:05". */
export const zoneWords = (z: Zone, now: Date) => { const t = timeThere(z.zone, now); return fill(K.zone, { name: z.name, time: t.time, day: t.day > 0 ? K.tomorrow : t.day < 0 ? K.yesterday : '' }).trim(); };
const inWords = (w: Weigh) => { const { sums, best } = weighed(w); return [w.name, ...w.points.map((p) => `${p.name}: ${w.options.map((o, i) => `${o} ${p.marks[i]}`).join(strings.app.listSeparator)}`), `${K.sum}: ${w.options.map((o, i) => `${o} ${sums[i]}`).join(strings.app.listSeparator)}`, ...(best === null ? [] : [fill(K.leads, { name: w.options[best] })])].join('\n'); };

/** What was written with the five tools the shop no longer has (plan-2.1.md D46): to read, to copy, to take off. */
export async function showKept(api: LamplightApi, changed: (desk: Desk) => void) {
  let [desk, { town }] = await Promise.all([api.desk(), api.shopState()]);
  const pairs = readPairs(town?.pairs);
  const said = el('p.hint', { role: 'status' });
  const body = el('div.card-scroll');
  const change = async (c: DeskChange) => { const next = await api.changeDesk(c); if (next) { desk = next; changed(next); draw(); } };
  const off = (name: string, c: DeskChange) => el('button.link', { type: 'button', 'aria-label': fill(K.drop, { name }), title: fill(K.drop, { name }), onclick: () => void change(c) }, '\u00D7');
  const part = (title: string, ...rows: (Node | null)[]) => el('section.day-log-part', {}, el('h4', {}, title), ...rows);
  const draw = () => {
    const now = new Date();
    body.replaceChildren(...(hasKept(desk, pairs) ? [] : [el('p.hint', {}, K.none)]),
      ...(desk.zones.length ? [part(K.zones, el('ul.week-list', {}, ...desk.zones.map((z) => el('li', {}, zoneWords(z, now), ' ', off(z.name, { do: 'dropZone', id: z.id })))))] : []),
      ...(desk.weighs.length ? [part(K.weighs, ...[...desk.weighs].reverse().map((w) => {
        const { sums, best } = weighed(w);
        return el('details.kept-weigh', {}, el('summary', {}, w.name, el('span.hint', {}, ` ${best === null ? w.options.join(strings.app.listSeparator) : fill(K.leads, { name: w.options[best] })}`)),
          el('table.weigh-table', {}, el('thead', {}, el('tr', {}, el('th', {}), ...w.options.map((o) => el('th', { scope: 'col' }, o)))),
            el('tbody', {}, ...w.points.map((p) => el('tr', {}, el('th', { scope: 'row' }, p.name), ...p.marks.map((m) => el('td', {}, String(m)))))),
            el('tfoot', {}, el('tr', {}, el('th', { scope: 'row' }, K.sum), ...sums.map((s, i) => el(`td${i === best ? '.best' : ''}`, {}, String(s)))))),
          el('button.link', { type: 'button', onclick: () => { void api.copyText(inWords(w)); said.textContent = strings.ui.askWork.copied; } }, K.copy), ' ', off(w.name, { do: 'dropWeigh', id: w.id }));
      }))] : []),
      ...(desk.riddles.length ? [part(fill(K.riddles, { n: String(desk.riddles.length) }), el('ul.week-list', {}, ...desk.riddles.flatMap((i) => { const r = strings.ui.riddles.list[i]; return r ? [el('li', {}, el('b', {}, r.a[0]), ` ${r.q}`)] : []; })))] : []),
      ...(pairs.played ? [part(fill(K.pairs, { n: String(pairs.played) }), el('p', {}, PAIR_SIZES.flatMap((s) => (pairs.best[s] ? [fill(K.best, { size: String(s), n: String(pairs.best[s]) })] : [])).join(strings.app.listSeparator)))] : []));
  };
  draw();
  replaceOpen(el('div.card.paper.kept-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, K.title), el('p.hint', {}, K.about), said, body));
}

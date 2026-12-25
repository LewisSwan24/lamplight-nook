import { BAND, type TuneId } from '../../shared/bandstand';
import { fill, strings } from '../../shared/i18n';
import { el } from './dom';
import { closeButton, closePanel, replaceOpen } from './panels';

/**
 * The concert by the river (plan-2.1.md K6): what the band is playing now, the evening's programme and who is on the
 * stage. Sitting down closes the card and turns to the stage; the evening is written in the town's record.
 */
export function showConcert(at: { /** One the user wrote (plan-2.1.md K328). */ own?: string; tune: TuneId; turn: number; list: TuneId[]; heard: boolean }, sit: () => void) {
  const C = strings.ui.concert;
  replaceOpen(el('div.card.paper.concert-card', { role: 'dialog', 'data-tune': at.tune },
    closeButton(),
    el('div.card-title', {}, C.title),
    el('p.concert-now', {}, fill(C.now, { tune: at.own ?? C.tunes[at.tune] })),
    el('p.hint', {}, at.own ? strings.ui.tuneMaker.atConcert : C.about[at.tune]),
    el('h4', {}, C.program),
    el('ol.concert-list', {}, ...at.list.map((t, i) => el('li', !at.own && i === at.turn % at.list.length ? { 'aria-current': 'true' } : {}, C.tunes[t]))),
    el('h4', {}, C.players),
    el('ul.concert-players', {}, ...BAND.map((who) => el('li', {}, fill(C.plays, { who: strings.guests[who], what: C.instruments[who] })))),
    el('p.hint', {}, at.heard ? C.again : C.when),
    el('div.actions', {}, el('button.default.concert-sit', { type: 'button', onclick: () => { closePanel(); sit(); } }, C.sit))));
}

import type { Desk } from '../../shared/desk';
import { fill, strings } from '../../shared/i18n';
import { isKind, type KindRules } from '../../shared/kindrules';
import type { LamplightApi } from '../../shared/types';
import { showCards } from './cards';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';
import { showRemembered } from './remembered';
import { showVoice } from './voice';
import { showWording } from './wording';

const K = strings.ui.knows;
const kindName = (id: string) => (strings.ui.templates as Record<string, string>)[id] ?? id;

/**
 * What the staff are told about the user, all of it on one card (plan-2.1.md K404): what goes with every slip, what only with some, and how
 * to change each. Nothing else about the user is ever added to a slip.
 */
export async function showKnows(api: LamplightApi) {
  let [desk, answers]: [Desk, Awaited<ReturnType<LamplightApi['remembered']>>] = await Promise.all([api.desk(), api.remembered()]);
  const told = answers.filter((a) => a.told);
  const some = (l: readonly string[]) => l.slice(0, 4).join(strings.app.listSeparator) + (l.length > 4 ? fill(K.more, { n: String(l.length - 4) }) : '');
  const part = (title: string, now: string, open: () => void) => el('li', {}, el('div.aim-head', {}, el('b', {}, title), el('button', { type: 'button', 'aria-label': `${title} ${K.change}`, onclick: open }, K.change)), el('span.hint', {}, now));
  const always = desk.cards.filter((c) => c.always);
  const words = [...desk.wording.shun, ...desk.wording.terms.map((t) => t.to)];
  const rules = el('div');
  const said = el('p.hint', { role: 'status' });
  const drawRules = () => {
    const all = Object.entries(desk.kindRules as KindRules) as [string, string[]][];
    rules.replaceChildren(...(all.length ? all.map(([id, list]) => {
      const box = el('textarea', { rows: Math.min(6, list.length + 1), 'aria-label': kindName(id), onchange: async () => {
        if (!isKind(id)) return;
        const next = await api.changeDesk({ do: 'kindRules', kind: id, rules: box.value.split('\n') });
        if (next) { desk = next; said.textContent = K.kept; drawRules(); }
      } }, list.join('\n')) as HTMLTextAreaElement;
      return el('label.knows-rule', {}, el('b', {}, kindName(id)), box);
    }) : [el('p.hint', {}, K.noRules)]));
  };
  drawRules();
  // The files that go in with every slip (plan-2.1.md K449), each to be taken off here.
  const files = el('ul.aim-list');
  const drawFiles = () => files.replaceChildren(...(desk.always.length ? desk.always.map((path) => {
    const name = path.split(/[\\/]/).at(-1)!;
    return el('li', {}, el('div.aim-head', {}, el('b', {}, name), el('button', { type: 'button', 'aria-label': fill(strings.ui.materials.standingDrop, { name }), onclick: async () => {
      const next = await api.changeDesk({ do: 'alwaysFile', path, on: false });
      if (next) { desk = next; drawFiles(); }
    } }, K.dropFile)));
  }) : [el('li.hint', {}, K.filesNone)]));
  drawFiles();
  replaceOpen(el('div.card.paper.plan-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, K.title), el('p.hint', {}, K.about), said, el('div.card-scroll', {},
    el('h4', {}, K.every), el('ul.aim-list', {},
      part(strings.ui.cards.title, desk.cards.length ? fill(always.length ? K.cardsAlways : K.cardsTick, { n: String(desk.cards.length), list: some(always.map((c) => c.name)) }) : K.cardsNone, () => void showCards(api)),
      part(strings.ui.wording.title, words.length ? some(words) : K.wordsNone, () => void showWording(api)),
      part(strings.ui.remembered.title, told.length ? some(told.map((a) => a.a)) : K.answersNone, () => void showRemembered(api, () => void showWording(api)))),
    el('h4', {}, strings.ui.materials.standing), files,
    el('h4', {}, K.some), el('ul.aim-list', {}, part(strings.ui.myVoice.title, desk.voice.samples.length ? (desk.voice.on ? K.voiceOn : K.voiceOff) : K.voiceNone, () => void showVoice(api))),
    el('h4', {}, K.rules), rules)));
}

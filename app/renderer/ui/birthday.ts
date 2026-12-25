import { neighbourBirthday, PRESENTS, readBirthdays, type Present } from '../../shared/birthdays';
import { readHandiwork } from '../../shared/handiwork';
import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { el } from './dom';
import { guestFigure } from './folk';
import { closeButton, closePanel, replaceOpen } from './panels';

const B = strings.ui.birthday;

/** A neighbour's birthday (plan-2.1.md K125): one thing to give, and what they say to it. */
export async function showBirthday(api: LamplightApi, today: string) {
  const [{ town }, desk] = await Promise.all([api.shopState(), api.desk()]);
  const who = neighbourBirthday(today);
  if (!who) return;
  const name = strings.guests[who];
  const gave = readBirthdays(town?.birthdays).find((b) => b.day === today)?.gave;
  const can: Record<Present, boolean> = { wish: true, drawing: desk.drawings.length > 0, bread: readHandiwork(town?.handiwork).breads.length > 0 };
  const give = async (p: Present) => { if (await api.giveBirthday(who, p)) void showBirthday(api, today); };
  replaceOpen(el('div.card.paper.folk-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, fill(B.title, { name })),
    el('div.folk-page', {}, guestFigure(who, 6), el('div', { role: 'status' }, ...(gave
      ? [el('p', {}, B.said[gave]), el('p', {}, B.own[who])]
      : [el('p', {}, fill(B.ask, { name })), el('div.birthday-presents', {}, ...PRESENTS.map((p) => el('button', { type: 'button', disabled: !can[p], onclick: () => void give(p) }, el('b', {}, B.presents[p]), can[p] ? null : el('span.hint', {}, B.need[p]))))]))),
    gave ? el('div.actions', {}, el('button.default', { type: 'button', onclick: () => closePanel() }, B.done)) : null));
}

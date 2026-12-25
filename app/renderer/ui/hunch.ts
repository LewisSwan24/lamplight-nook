import { fill, strings } from '../../shared/i18n';
import type { SlipStart } from '../../shared/desk';
import type { Hunch } from '../../shared/hunches';
import type { LamplightApi } from '../../shared/types';
import { el } from './dom';
import { portraitEl } from './portraits';

const H = strings.ui.hunch;
const KIND = { born: 'card', count: 'plan', purse: 'chart', book: 'notes', recipes: 'document' } as const;

/** What one of the staff would make next (plan-2.1.md K213), on the day's card: a slip filled in to look over, another day, or never again. */
export function hunchCard(api: LamplightApi, h: Hunch, act: { slip: (start: SlipStart) => void; revise: (work: { id: string; title: string }) => void }): HTMLElement {
  const box = el('div.hunch', {}, portraitEl(h.who, 'happy'), el('div', {},
    el('div', {}, el('b', {}, strings.actors[h.who]), ' ', fill(H.say[h.kind], h.vars)),
    el('div.hunch-acts', {},
      el('button', { type: 'button', onclick: () => (h.work ? act.revise(h.work) : act.slip({ want: fill(H.want[h.kind as keyof typeof KIND], h.vars), template: KIND[h.kind as keyof typeof KIND], ...(h.details ? { details: h.details } : {}) })) }, H.go),
      el('button.link', { type: 'button', onclick: async () => { await api.changeDesk({ do: 'dropHunch', id: h.id }); box.remove(); } }, H.no),
      el('button.link', { type: 'button', onclick: async () => {
        await api.changeDesk({ do: 'noHunches', off: true });
        box.replaceChildren(el('span.hint', {}, H.stopped), el('button.link', { type: 'button', onclick: async () => { await api.changeDesk({ do: 'noHunches', off: false }); box.remove(); } }, H.again));
      } }, H.stop))));
  return box;
}

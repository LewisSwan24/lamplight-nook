import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { el } from './dom';
import { closeButton, closePanel, replaceOpen } from './panels';
import { plain, scheduleLines, showProjects, showSchedule } from './projects';

const R = strings.ui.regular;
const S = strings.ui.projects.schedule;

/** Everything set to be done by itself (plan-2.1.md K269), whatever project it is for: the next one first, then those resting. */
export async function showRegular(api: LamplightApi, said = '') {
  const [rows, settings, later] = await Promise.all([api.projectBoard(), api.getSettings(), api.laterList()]);
  const all = rows.flatMap((p) => (p.schedules ?? []).map((sc) => ({ p, sc }))).sort((a, b) => Number(b.sc.enabled) - Number(a.sc.enabled) || a.sc.next.localeCompare(b.sc.next));
  const again = (words = '') => void showRegular(api, words);
  const on = all.filter((x) => x.sc.enabled);
  const act = (label: string, go: () => Promise<unknown>, words: string) => el('button.link', { type: 'button', onclick: async () => { await go(); again(words); } }, label);
  const row = ({ p, sc }: (typeof all)[number]) => el('li.schedule-item', {}, el('div.schedule-what', {}, plain(sc.form.want)), el('div.hint', {}, fill(R.of, { title: p.title }), ...scheduleLines(sc).map((l) => el('div', {}, l))),
    el('button.link', { type: 'button', onclick: async () => { await api.changeSchedule(sc.id, { now: true }); closePanel(); } }, S.now), ' ',
    sc.enabled && sc.every.kind !== 'once' ? act(S.skipNext, () => api.changeSchedule(sc.id, { skip: true }), S.skippedNext) : null, ' ',
    sc.enabled || sc.every.kind !== 'once' ? act(sc.enabled ? R.rest : R.resume, () => api.changeSchedule(sc.id, { enabled: !sc.enabled }), sc.enabled ? S.rested : S.resumed) : null, ' ',
    el('button.link', { type: 'button', onclick: () => void showSchedule(api, p) }, S.change));
  replaceOpen(el('div.card.paper.project-card.regular-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, R.title),
    settings.schedulesPaused ? el('div.hint.projects-schedule-note', { role: 'note' }, S.paused) : on.length && !settings.openAtLogin ? el('div.hint.projects-schedule-note', { role: 'note' }, S.closedNote) : null,
    said ? el('div.hint', { role: 'status' }, said) : null,
    el('div.card-scroll', {}, all.length ? el('ul.schedules', {}, ...all.map(row)) : el('p', {}, R.none),
      later.length ? el('p.hint', {}, fill(R.later, { n: String(later.length) })) : null),
    el('div.actions', {},
      // All at once, for a holiday.
      on.length > 1 ? el('button', { type: 'button', onclick: async () => { await Promise.all(on.map((x) => api.changeSchedule(x.sc.id, { enabled: false }))); again(R.allRested); } }, R.restAll) : null,
      el('button.default', { type: 'button', onclick: () => void showProjects(api) }, R.add))));
}

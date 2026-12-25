import type { Desk } from '../../shared/desk';
import { fill, strings } from '../../shared/i18n';
import { SET_NAME_CHARS, sameLevels, SOUNDS, STARTERS, STOP_AFTER, type Levels, type Sounds, type Starter } from '../../shared/sounds';
import type { LamplightApi } from '../../shared/types';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const N = strings.ui.sounds;

/** The sound shelf (plan-2.1.md K22): a slider for each, a few sets to start from, and the user's own sets. */
export async function showSounds(api: LamplightApi, changed: (desk: Desk) => void) {
  let now: Sounds = (await api.desk()).sounds;
  let timer: ReturnType<typeof setTimeout> | undefined;
  // Heard at once; written down a moment after the slider rests.
  const set = (patch: Partial<Pick<Sounds, 'on' | 'focus' | 'levels'>>, wait = 0) => {
    now = { ...now, ...patch };
    clearTimeout(timer);
    timer = setTimeout(async () => { const desk = await api.changeDesk({ do: 'setSounds', on: now.on, focus: now.focus, levels: now.levels }); if (desk) changed(desk); }, wait);
    paintSets();
  };
  const on = el('input', { type: 'checkbox', checked: now.on, onchange: () => set({ on: on.checked }) }) as HTMLInputElement;
  const focus = el('input', { type: 'checkbox', checked: now.focus, onchange: () => set({ focus: focus.checked }) }) as HTMLInputElement;
  const sliders = SOUNDS.map((s) => {
    const input = el('input', { type: 'range', min: 0, max: 100, step: 5, value: String(now.levels[s] ?? 0), 'aria-label': N.names[s], oninput: () => {
      const levels: Levels = { ...now.levels, [s]: Number(input.value) };
      if (!Number(input.value)) delete levels[s];
      // Moving one is wanting to hear it.
      on.checked = true;
      set({ levels, on: true }, 250);
    } }) as HTMLInputElement;
    return { s, input };
  });
  const take = (levels: Levels) => {
    for (const { s, input } of sliders) input.value = String(levels[s] ?? 0);
    on.checked = true;
    set({ levels: { ...levels }, on: true });
  };
  const sets = el('div.kind-chips', { role: 'group', 'aria-label': N.sets });
  const paintSets = () => sets.replaceChildren(
    ...(Object.keys(STARTERS) as Starter[]).map((k) => el('button.kind-chip', { type: 'button', 'aria-pressed': String(sameLevels(STARTERS[k], now.levels)), onclick: () => take(STARTERS[k]) }, N.starters[k])),
    ...now.saved.map((m) => el('span.sound-set', {},
      el('button.kind-chip', { type: 'button', 'aria-pressed': String(sameLevels(m.levels, now.levels)), onclick: () => take(m.levels) }, m.name),
      el('button.link', { type: 'button', 'aria-label': fill(N.dropSet, { name: m.name }), onclick: () => void own({ do: 'dropSounds', id: m.id }) }, '\u00D7'))));
  const said = el('div.hint', { role: 'status' });
  const own = async (change: Parameters<LamplightApi['changeDesk']>[0]) => {
    const desk = await api.changeDesk(change);
    if (!desk) { said.textContent = N.full; return; }
    now = { ...now, saved: desk.sounds.saved };
    said.textContent = '';
    paintSets();
  };
  const name = el('input', { type: 'text', maxlength: SET_NAME_CHARS, placeholder: N.nameHint, 'aria-label': N.nameHint }) as HTMLInputElement;
  const form = el('form.sound-save', {}, name, el('button', { type: 'submit' }, N.keep));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!name.value.trim() || !Object.keys(now.levels).length) return;
    await own({ do: 'saveSounds', name: name.value, levels: now.levels });
    name.value = '';
  });
  // Off by itself in a while (plan-2.1.md K103).
  const stopSaid = el('span.hint');
  const stopWords = (until?: number) => { stopSaid.textContent = until && until > Date.now() ? fill(N.stopAt, { at: new Date(until).toTimeString().slice(0, 5) }) : ''; };
  const stop = el('select', { 'aria-label': N.stop }, ...STOP_AFTER.map((m) => el('option', { value: m }, m ? fill(N.stopIn, { n: String(m) }) : N.stopNever))) as HTMLSelectElement;
  stop.addEventListener('change', async () => { const desk = await api.changeDesk({ do: 'stopSounds', after: Number(stop.value) }); if (desk) { changed(desk); stopWords(desk.sounds.until); } });
  stopWords(now.until);
  paintSets();
  replaceOpen(el('div.card.paper.sounds-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, N.title),
    el('div.card-scroll', {}, el('p.hint', {}, N.about),
      el('div.access-rows', {}, el('label.toggle', {}, on, N.on), el('label.toggle', {}, focus, N.focusOnly), el('label', {}, N.stop, ' ', stop, ' ', stopSaid)),
      el('h4', {}, N.sets), sets,
      el('div.sound-rows', {}, ...sliders.map(({ s, input }) => el('label', {}, el('span', {}, N.names[s]), input))),
      form, said)));
}

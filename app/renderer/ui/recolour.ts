import { fill, strings } from '../../shared/i18n';
import type { LamplightApi, WorkLook } from '../../shared/types';
import { sfx } from '../audio/sound';
import { comesBack, el } from './dom';

const C = strings.ui.recolour;
const SIZES = [90, 100, 110, 125, 150];

/** The colours of a page, each to be picked anew, and the whole of it larger or smaller (plan-2.1.md K272). `done` after a change. */
export function recolourWork(api: LamplightApi, id: string, look: WorkLook, done: () => void): HTMLElement {
  const said = el('span.hint', { role: 'status' });
  const save = el('button', { type: 'button', disabled: true }, C.save) as HTMLButtonElement;
  const picks = look.colours.map((c) => el('input', { type: 'color', value: c.colour, 'aria-label': fill(C.one, { colour: c.colour, n: String(c.times) }), oninput: () => count() }) as HTMLInputElement);
  const size = look.zoom === undefined ? null : el('select', { 'aria-label': C.size, onchange: () => count() }, ...[...new Set([...SIZES, look.zoom])].sort((a, b) => a - b).map((z) => el('option', { value: z, selected: z === look.zoom }, `${z}%`))) as HTMLSelectElement;
  const changed = () => Object.fromEntries(look.colours.flatMap((c, i) => (picks[i].value.toLowerCase() === c.colour ? [] : [[c.colour, picks[i].value.toLowerCase()]])));
  const count = () => { save.disabled = !Object.keys(changed()).length && (!size || Number(size.value) === look.zoom); };
  save.addEventListener('click', comesBack(async () => {
    save.disabled = true;
    const r = await api.changeLook(id, changed(), size && Number(size.value) !== look.zoom ? Number(size.value) : undefined);
    if (r === 'done') { sfx('success'); return done(); }
    said.textContent = strings.ui.ownWords[r];
    count();
  }));
  return el('details.recolour', {}, el('summary', {}, size ? C.open : C.openColours), el('div.hint', {}, C.about),
    el('div.recolour-row', {}, ...look.colours.map((c, i) => el('label', { title: c.colour }, picks[i], el('span.hint', {}, fill(C.times, { n: String(c.times) }))))),
    size ? el('label', {}, C.size, ' ', size) : null, el('div', {}, save, ' ', said));
}

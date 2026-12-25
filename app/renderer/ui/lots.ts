import { LOT_CHARS, LOTS_IN, linesOf, SLIP_NAME_CHARS, type Desk, type LotSet } from '../../shared/desk';
import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { luckTabs } from './luck';
import { closeButton, replaceOpen } from './panels';

const L = strings.ui.lots;
const SHAKE_MS = 1100;

/** Drawing one of several (plan-2.1.md K88): the choices go into the jar, a shake, and one comes out. A jar can be kept for the next time. */
export async function showLots(api: LamplightApi, start?: LotSet) {
  const desk = await api.desk();
  const calm = document.body.classList.contains('reduce-motion');
  const box = el('textarea', { rows: 5, placeholder: L.hint, 'aria-label': L.choices }) as HTMLTextAreaElement;
  box.value = start?.of.join('\n') ?? '';
  const choices = () => [...new Set(linesOf(box.value).map((l) => [...l].slice(0, LOT_CHARS).join('')))].slice(0, LOTS_IN);
  const stick = el('div.lot-stick', { hidden: true });
  const jar = el('div.lot-jar', { 'aria-hidden': 'true' }, ...Array.from({ length: 7 }, (_, i) => el('i', { style: `left:${14 + i * 12}%;height:${46 + ((i * 7) % 5) * 5}%;transform:rotate(${(i - 3) * 4}deg)` })), el('b', {}, L.jar));
  const said = el('p.lot-said', { role: 'status' });
  /** Drawn one after another without being put back, until the jar is changed or empty. */
  let out: string[] = [];
  const keepOut = el('input', { type: 'checkbox' }) as HTMLInputElement;
  const draw = el('button.default', { type: 'button', onclick: () => {
    const left = choices().filter((c) => !keepOut.checked || !out.includes(c));
    if (left.length < (keepOut.checked && out.length ? 1 : 2)) { said.textContent = keepOut.checked && out.length ? L.empty : L.few; if (keepOut.checked && out.length) out = []; return; }
    draw.disabled = true;
    stick.hidden = true;
    said.textContent = '';
    jar.classList.add('shaking');
    sfx('click');
    setTimeout(() => {
      jar.classList.remove('shaking');
      const one = left[Math.floor(Math.random() * left.length)];
      out.push(one);
      stick.textContent = one;
      stick.hidden = false;
      said.textContent = fill(L.drawn, { one });
      sfx('open');
      draw.disabled = false;
      draw.textContent = L.again;
      draw.focus();
    }, calm ? 0 : SHAKE_MS);
  } }, L.draw) as HTMLButtonElement;
  box.addEventListener('input', () => { out = []; stick.hidden = true; said.textContent = ''; });
  const name = el('input', { type: 'text', maxlength: SLIP_NAME_CHARS, placeholder: L.name, 'aria-label': L.name, value: start?.name ?? '' }) as HTMLInputElement;
  const saved = (d: Desk) => el('div.kind-chips', {}, ...d.lots.flatMap((s) => [el('button.kind-chip', { type: 'button', 'aria-pressed': String(s.id === start?.id), title: s.of.join(L.join), onclick: () => void showLots(api, s) }, s.name),
    s.id === start?.id ? el('button.link', { type: 'button', onclick: async () => { if (await api.changeDesk({ do: 'dropLots', id: s.id })) void showLots(api); } }, L.drop) : null]));
  replaceOpen(el('div.card.paper.lots-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, strings.ui.luck.title), luckTabs(api, 'lots'),
    desk.lots.length ? saved(desk) : null,
    el('div.lots-both', {}, el('div', {}, box, el('label.toggle', {}, keepOut, L.keepOut)), el('div.lot-side', {}, stick, jar)), said,
    el('div.actions', {}, name, el('button', { type: 'button', onclick: async () => {
      const next = await api.changeDesk({ do: 'saveLots', name: name.value, of: choices() });
      if (next) void showLots(api, next.lots.find((s) => s.name === name.value.trim()));
      else said.textContent = L.notKept;
    } }, L.keep), draw)));
  (start ? draw : box).focus();
}

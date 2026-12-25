import { extras, sizeWords, type SameFound } from '../../shared/folders';
import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const S = strings.ui.sameFiles;
const SHOWN = 200;

/** The same file more than once in a folder (plan-2.1.md K341): shown lot by lot, and those ticked go to the recycle bin. */
export function showSameFiles(api: LamplightApi) {
  let found: SameFound | null = null;
  const ticked = new Set<string>();
  const said = el('p.hint', { role: 'status' }, S.about);
  const list = el('div.same-list');
  const draw = () => {
    const groups = found?.groups.slice(0, SHOWN) ?? [];
    const room = groups.reduce((n, g) => n + g.size * g.files.filter((f) => ticked.has(f.path)).length, 0);
    list.replaceChildren(...groups.map((g) => {
      const left = g.files.filter((f) => !ticked.has(f.path)).length;
      return el('fieldset.same-lot', {}, el('legend', {}, fill(S.lot, { n: String(g.files.length), size: sizeWords(g.size) })), ...g.files.map((f) => {
        const box = el('input', { type: 'checkbox', checked: ticked.has(f.path), disabled: left === 1 && !ticked.has(f.path), onchange: () => { if (box.checked) ticked.add(f.path); else ticked.delete(f.path); draw(); } }) as HTMLInputElement;
        return el('label.toggle', { title: f.path }, box, f.name, el('span.hint', {}, ` ${[f.where || S.here, f.day].join(' \u00B7 ')}`));
      }));
    }));
    go.disabled = !ticked.size;
    go.textContent = ticked.size ? fill(S.goN, { n: String(ticked.size), size: sizeWords(room) }) : S.go;
    first.hidden = !groups.length;
  };
  const first = el('button', { type: 'button', hidden: true, onclick: () => { ticked.clear(); for (const g of found!.groups.slice(0, SHOWN)) for (const f of extras(g)) ticked.add(f.path); draw(); } }, S.keepFirst);
  const go = el('button.default', { type: 'button', disabled: true, onclick: async () => {
    go.disabled = true;
    const asked = ticked.size;
    const went = await api.dropSame([...ticked]);
    for (const p of went) ticked.delete(p);
    found = { ...found!, groups: found!.groups.map((g) => ({ ...g, files: g.files.filter((f) => !went.includes(f.path)) })).filter((g) => g.files.length > 1) };
    said.textContent = fill(went.length < asked ? S.some : S.done, { n: String(went.length), left: String(asked - went.length) });
    if (went.length) sfx('success');
    draw();
  } }, S.go) as HTMLButtonElement;
  const pick = el('button', { type: 'button', onclick: async () => {
    pick.disabled = true;
    said.textContent = S.looking;
    const r = await api.lookForSame().catch(() => null);
    pick.disabled = false;
    if (!r) return void (said.textContent = found ? '' : S.about);
    found = r;
    ticked.clear();
    said.textContent = [fill(r.groups.length ? S.found : S.none, { looked: String(r.looked), n: String(r.groups.length) }), r.cut ? S.cut : '', r.cloud ? fill(S.cloud, { n: String(r.cloud) }) : '', r.groups.length > SHOWN ? fill(S.first, { n: String(SHOWN) }) : ''].filter(Boolean).join(' ');
    draw();
  } }, S.pick) as HTMLButtonElement;
  replaceOpen(el('div.card.paper.same-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, S.title), pick, said, el('div.card-scroll', {}, list), el('div.actions', {}, first, go)));
}

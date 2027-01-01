import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { localDay } from '../../shared/localday';
import { takeaway } from '../../shared/takeaway';
import { comesBack, el } from './dom';
import { closeButton, closePanel, replaceOpen } from './panels';

const M = strings.ui.moving;
const mb = (bytes: number) => fill(M.mb, { n: bytes < 1_000_000 ? '<1' : String(Math.round(bytes / 1_000_000)) });

/** What the user has written, as one readable file (plan-2.1.md K127). */
export function takeawayRow(api: LamplightApi): HTMLElement {
  const T = strings.ui.takeaway;
  const said = el('span.hint', { role: 'status' });
  return el('div', {}, el('div.hint', {}, T.about), el('div.actions', {}, said, el('button.sticker', { type: 'button', onclick: async () => {
    const [desk, { projects }] = await Promise.all([api.desk(), api.getMemory()]);
    if (await api.saveText(takeaway(desk, localDay(new Date()), new Map(projects.map((p) => [p.id, p.title]))), T.file, 'md')) said.textContent = T.saved;
  } }, T.button)));
}

/** The whole shop as one file, and a shop out of such a file (plan-2.1.md K16), in the settings. */
export function movingRow(api: LamplightApi): HTMLElement {
  const said = el('div.hint', { role: 'status' });
  const works = el('input', { type: 'checkbox' }) as HTMLInputElement;
  const size = el('span', {}, M.works);
  const save = el('button.sticker', { type: 'button' }, M.save) as HTMLButtonElement;
  const open = el('button.sticker', { type: 'button' }, M.open) as HTMLButtonElement;
  void api.movingSize().then((s) => {
    size.textContent = fill(s.tooBig ? M.worksTooBig : M.worksSize, { size: mb(s.works) });
    works.disabled = s.tooBig;
  });
  const busy = (on: boolean) => { save.disabled = open.disabled = on; };
  save.addEventListener('click', async () => {
    busy(true);
    said.textContent = M.packing;
    said.textContent = M.saved[await api.saveMoving(works.checked)];
    busy(false);
  });
  open.addEventListener('click', comesBack(async () => {
    busy(true);
    said.textContent = '';
    const r = await api.pickMoving();
    busy(false);
    if (r === null) return;
    if ('why' in r) { said.textContent = M.refused[r.why]; return; }
    const note = el('div.hint', { role: 'status' });
    const yes = el('button.default', { type: 'button' }, M.yes) as HTMLButtonElement;
    yes.addEventListener('click', comesBack(async () => {
      yes.disabled = true;
      note.textContent = M.unpacking;
      // On success the app starts again by itself.
      const why = await api.moveShopIn();
      note.textContent = M.refused[why];
      yes.disabled = false;
    }));
    replaceOpen(el('div.card.paper', { role: 'dialog' }, closeButton(), el('div.card-title', {}, M.confirm),
      el('p', {}, fill(r.name ? M.whose : M.whoseNoName, { name: r.name, day: r.day, n: String(r.works) })),
      el('p', {}, r.files ? M.withFiles : M.withoutFiles), el('p', {}, M.aside), note,
      el('div.actions', {}, el('button', { type: 'button', onclick: () => closePanel() }, M.no), yes)));
  }));
  return el('div.moving-row', {}, el('div.hint', {}, M.about), el('div.access-rows', {}, el('label.toggle', {}, works, size)), el('div.actions', {}, open, save), said);
}

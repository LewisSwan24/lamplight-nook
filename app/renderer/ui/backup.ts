import { fill, strings } from '../../shared/i18n';
import type { BackupView, LamplightApi } from '../../shared/types';
import { el } from './dom';

const B = strings.ui.backup;

/** Copies made by itself (plan-2.1.md K64), in the settings under the file for moving. */
export function backupRow(api: LamplightApi): HTMLElement {
  const box = el('div.backup-row');
  const draw = (v: BackupView, said = '') => {
    const pick = el('button.sticker', { type: 'button', onclick: async () => { const next = await api.chooseBackupFolder(); if (next) draw(next); } }, v.dir ? B.other : B.choose);
    const often = el('select', { 'aria-label': B.often, disabled: !v.dir }, ...([0, 1, 7] as const).map((n) => el('option', { value: n, selected: n === v.every }, B.every[n]))) as HTMLSelectElement;
    often.addEventListener('change', async () => draw(await api.setBackupEvery(Number(often.value))));
    const now = el('button.sticker', { type: 'button', disabled: !v.dir, onclick: async () => {
      now.disabled = true;
      note.textContent = B.making;
      const r = await api.backupNow();
      draw(r.view, B.done[r.how]);
    } }, B.now) as HTMLButtonElement;
    const note = el('div.hint', { role: 'status' }, said || (v.failed ? B.failed : v.last ? fill(B.last, { day: v.last, n: String(v.made.length) }) : ''));
    box.replaceChildren(el('div.hint', {}, B.about), v.dir ? el('div.backup-dir', {}, v.dir) : '', el('div.actions', {}, pick, el('label', {}, B.often, ' ', often), now), note);
  };
  void api.backupView().then((v) => draw(v));
  return box;
}

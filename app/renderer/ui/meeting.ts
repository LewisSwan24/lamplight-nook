import { DEFAULT_AVATAR } from '../../shared/avatars';
import { fill, strings } from '../../shared/i18n';
import type { ActorId, LamplightApi, Material } from '../../shared/types';
import { moreFiles } from './morefiles';
import { unlessUrgent } from './urgentcard';
import { el } from './dom';
import { closeButton, closePanel, replaceOpen } from './panels';
import { withPortrait, youPortraitEl } from './portraits';

const M = strings.ui.meeting;

/**
 * The meeting card at the big table: what the user wants to add or change, written beside their own
 * portrait (`look`, shared/avatars.ts). Resolves with it, or null. `project`: the meeting is about that project's round
 * (B9), and the card names it; `lead` is who leads that round's crew, and asks.
 */
export function showMeeting(look = DEFAULT_AVATAR, project?: string, lead: ActorId = 'adeng', files?: { api: LamplightApi; items: Material[] }): Promise<string | null> {
  return new Promise((resolve) => {
    const note = el('textarea', { rows: 3, maxlength: 500, placeholder: M.placeholder, 'aria-label': M.text }) as HTMLTextAreaElement;
    const done = (text: string | null) => { resolve(text); closePanel(); };
    const more = files ? moreFiles(files.api, files.items, M.files) : null;
    const card = el('form.card.paper.meeting', {},
      closeButton(),
      withPortrait(lead, 'calm', el('div.card-title', {}, M.title), el('div', {}, project ? fill(M.projectText, { title: project }) : M.text)),
      el('div.speaker.you-says', {}, youPortraitEl(look), note),
      more?.row,
      el('div.actions', {},
        el('button', { type: 'button', onclick: () => done(null) }, M.never),
        el('button.default', { type: 'submit' }, M.send)),
    );
    card.addEventListener('panel-closed', () => resolve(null));
    card.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = note.value.trim();
      // A file on its own says enough (plan-2.1.md K230).
      if (text || files?.items.length) unlessUrgent(text, () => done(text || M.onlyFiles));
    });
    more?.listen(card);
    replaceOpen(card);
    note.focus();
  });
}

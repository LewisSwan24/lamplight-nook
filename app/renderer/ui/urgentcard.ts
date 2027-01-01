import { fill, strings } from '../../shared/i18n';
import { urgent, type Help, type Urgent } from '../../shared/urgent';
import { sfx } from '../audio/sound';
import { el, layer } from './dom';

const U = strings.ui.urgent;
/** Said to be about nobody in danger: the same words are not stopped a second time on their way. */
const cleared = new Set<string>();

/** What the card says of a number: whose it is, since the region of a computer may be somewhere else. */
export const helpLines = (kind: Urgent, help: Help | null): string[] =>
  help ? [fill(U.call, { n: help.call }), fill(U.where, { place: help.place }), ...(kind === 'self' && help.talk ? [fill(U.talk, { n: help.talk })] : [])] : [U.unknown];

/**
 * Words that cannot wait (docs/clinic.md): help is named before anything is handed to anybody, acted out or paid for. `go` runs at once for
 * everything else, and after the card only when the person says that nobody is in danger; until then what they wrote stays where it is.
 */
export function unlessUrgent(text: string, go: () => void) {
  const kind = cleared.has(text) ? null : urgent(text);
  if (!kind) return go();
  void window.lamplight.helpNumbers().then((help) => {
    const [first, ...rest] = helpLines(kind, help);
    const backdrop = el('div.backdrop');
    const back = document.activeElement as HTMLElement | null;
    const close = (on: boolean) => {
      document.removeEventListener('keydown', onKey, true);
      backdrop.remove();
      back?.focus();
      if (on) { cleared.add(text); go(); }
    };
    const onKey = (e: KeyboardEvent) => {
      const all = document.querySelectorAll('.backdrop');
      if (e.key !== 'Escape' || all[all.length - 1] !== backdrop) return;
      e.preventDefault();
      e.stopPropagation();
      close(false);
    };
    document.addEventListener('keydown', onKey, true);
    const label = 'urgent-says';
    backdrop.append(el('div.serious.urgent-card', { role: 'alertdialog', 'aria-modal': 'true', 'aria-label': U.title, 'aria-describedby': label },
      el('div.serious-title', {}, U.title),
      el('div', { id: label }, el(help ? 'p.urgent-number' : 'p', {}, first), el('p', {}, U[kind]), ...rest.map((line) => el('p', {}, line))),
      el('div.actions', {},
        el('button.default', { type: 'button', onclick: () => close(false) }, U.close),
        el('button.urgent-go', { type: 'button', onclick: () => close(true) }, U.goOn))));
    layer().append(backdrop);
    sfx('serious');
    backdrop.querySelector<HTMLButtonElement>('button.default')!.focus();
  });
}

import { fill, strings } from '../../shared/i18n';
import { el, layer } from './dom';

/** A file dropped or pasted goes into the tool that is open (plan-2.1.md K367), as if it had been picked there. */
const I = strings.ui.intoTool;
const wants = (input: HTMLInputElement, f: File) => {
  const all = input.accept.split(',').map((a) => a.trim().toLowerCase()).filter(Boolean);
  return !all.length || all.some((a) => (a.startsWith('.') ? f.name.toLowerCase().endsWith(a) : a.endsWith('/*') ? f.type.startsWith(a.slice(0, -1)) : f.type === a));
};
const openCard = () => Array.from(layer().querySelectorAll<HTMLElement>(".card[role='dialog']")).at(-1) ?? null;
const inputsOf = (card: HTMLElement) => Array.from(card.querySelectorAll<HTMLInputElement>("input[type='file']")).filter((i) => !i.disabled);

/** Whether the files went into the open tool; also true when it takes files but not of this kind, which is said on the card. */
export function intoTool(files: readonly File[]): boolean {
  const card = openCard();
  if (!card || !files.length) return false;
  const inputs = inputsOf(card);
  if (!inputs.length) return false;
  // On a card with several, the one beside where you are.
  const near = document.activeElement?.closest('fieldset, li, section');
  const input = inputs.find((i) => near && card.contains(near) && near.contains(i)) ?? inputs[0];
  const fit = files.filter((f) => wants(input, f));
  if (!fit.length) {
    const said = card.querySelector<HTMLElement>("[role='status']");
    if (said) said.textContent = fill(I.wrong, { name: files[0].name });
    return true;
  }
  const put = new DataTransfer();
  (input.multiple ? fit : fit.slice(0, 1)).forEach((f) => put.items.add(f));
  input.files = put.files;
  input.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
}
/** Says so beside the place to pick a file. */
export function tellInto(card: HTMLElement) {
  const input = inputsOf(card).find((i) => !i.hidden);
  if (input && !card.querySelector('.into-tool')) input.after(el('span.hint.into-tool', {}, I.tip));
}
export function watchPaste() {
  document.addEventListener('paste', (e) => {
    // A card that sees to it itself has already.
    if (e.defaultPrevented) return;
    const files = Array.from(e.clipboardData?.files ?? []);
    if (files.length && intoTool(files)) e.preventDefault();
  });
}

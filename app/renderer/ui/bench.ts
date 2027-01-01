import { FAMILIES, familyOf, toolsOf, type FamilyId } from '../../shared/families';
import { fill, strings } from '../../shared/i18n';
import { cardName, hostOf, tabsOf } from '../../shared/pages';
import type { Findable } from '../../shared/find';
import type { Mine } from '../../shared/mine';
import { placeOf } from '../../shared/places';
import { el, layer } from './dom';
import { intoTool } from './intotool';
import { copiesInto, copyButton } from './copied';

/**
 * From one tool to the next (plan-2.1.md K393): the rest of a tool's family on its own card, and the picture, the words or the list in hand
 * taken along, so that nothing has to be saved and picked again.
 */
const B = strings.ui.bench;
type Tool = { id: string; name: string; go: () => void; front?: () => void };
export type Bench = { /** Opens one of the user's own things where it is kept (plan-2.1.md K416). */ own: (m: Mine, typed: string) => void; load: () => Promise<unknown>; hand: (what: File[]) => void; /** The lists of names, for a box that takes one (plan-2.1.md K403). */ names: (box: HTMLTextAreaElement) => HTMLElement; /** A slip with these words written, waiting for a photo. */ order: (want: string) => void };
type InHand = { files: File[] } | { text: string };
let bench: Bench | null = null;
let tools: readonly Tool[] = [];
let every: readonly Tool[] = [];
export const setBench = (b: Bench) => { bench = b; };
/** Opens a tool by its id among all things. */
export const openTool = (id: string) => { leave(); void bench?.load().then((r) => (r as { acts: readonly Tool[] }).acts.find((a) => a.id === id)?.go()); };
/** The tools that live somewhere in town (shared/places.ts), by all the words they answer to. */
export const placedTools = async () => ((await bench?.load()) as { acts: readonly (Findable & Tool)[] } | undefined)?.acts.filter((a) => placeOf(a.id)) ?? [];
/** Which tool a card is, by what it says at its top. */
export const toolTitled = (title: string) => every.find((t) => t.name === title)?.id;
export const openOwn = (m: Mine, typed: string) => { leave(); bench?.own(m, typed); };
export const knowTools = (list: readonly Tool[]) => { every = list; tools = list.filter((t) => familyOf(hostOf(t.id) ?? t.id) || tabsOf(t.id).length); };

/** The card a link was followed from (plan-2.1.md K431): the one it led to has a way back to it, for as long as that tool is open. */
let came: { name: string; go: () => void; to: string | null } | null = null;
const returns = new WeakMap<Element, () => void>();
/** A card that knows how to be opened again as it is, on its month or with its work. */
export const comesBack = (card: Element, go: () => void) => { returns.set(card, go); };
export function leave() {
  const card = top();
  const name = card ? titleOf(card) : '';
  const go = card && (returns.get(card) ?? every.find((t) => t.name === name)?.go);
  came = go ? { name, go, to: null } : null;
}
function wayBack(card: HTMLElement) {
  if (!came) return;
  came.to ??= titleOf(card);
  if (came.to !== titleOf(card)) { came = null; return; }
  const { name, go } = came;
  card.querySelector('.card-title')?.before(el('button.link.came-back', { type: 'button', onclick: () => { came = null; go(); } }, `\u2190 ${fill(B.back, { name })}`));
  // Closed, and nothing opened in its place: the way back is forgotten.
  card.addEventListener('panel-closed', () => setTimeout(() => { if (!top()) came = null; }));
}

/** What a tool has made, asked for only when it is taken along: a picture as a data address, or words. */
const made = new WeakMap<Element, { get: () => string | null; name: () => string }>();
export function offer<T extends HTMLElement>(button: T, get: () => string | null, name: () => string = () => ''): T {
  made.set(button, { get, name });
  button.dataset.makes = '';
  return button;
}
/** What was picked last on the card that is open. */
let picked: { card: Element; files: File[] } | null = null;
export function watchPicked() {
  document.addEventListener('change', (e) => {
    const input = e.target as HTMLInputElement;
    const card = input.type === 'file' ? input.closest('.card') : null;
    if (card && input.files?.length) picked = { card, files: Array.from(input.files) };
  }, true);
}
const fileOf = (data: string, name: string) => {
  const [head, body] = data.split(',');
  const type = /:(.*?);/.exec(head)?.[1] ?? 'image/png';
  return new File([Uint8Array.from(atob(body), (c) => c.charCodeAt(0))], `${name.replace(/[\\/:*?"<>|]/g, ' ').trim() || B.unnamed}.${type.split('/')[1].replace('jpeg', 'jpg')}`, { type });
};
function inHand(card: HTMLElement, carries: 'picture' | 'text' | null): InHand | null {
  if (!carries) return null;
  const by = Array.from(card.querySelectorAll<HTMLButtonElement>('[data-makes]')).find((b) => !b.disabled && !b.closest('[hidden]'));
  const its = by && made.get(by);
  const now = its?.get();
  if (carries === 'picture') return now ? { files: [fileOf(now, its!.name())] } : picked?.card === card && picked.files.some((f) => f.type.startsWith('image/')) ? { files: picked.files } : null;
  const text = now ?? card.querySelector('textarea')?.value ?? '';
  return text.trim() ? { text } : null;
}
const titleOf = (card: Element) => card.querySelector('.card-title')?.textContent ?? '';
const top = () => Array.from(layer().querySelectorAll<HTMLElement>(".card[role='dialog']")).at(-1) ?? null;

async function moveTo(tool: Tool, from: HTMLElement, carries: 'picture' | 'text' | null, page = false) {
  const what = inHand(from, carries);
  (page ? tool.go : tool.front ?? tool.go)();
  if (!what) return;
  // Some open only after asking for what they keep.
  for (let i = 0; i < 60 && titleOf(top() ?? from) !== tool.name; i++) await new Promise((r) => requestAnimationFrame(r));
  const card = top();
  if (!card || titleOf(card) !== tool.name) return;
  if ('files' in what) { if (!intoTool(what.files)) return; }
  else {
    const box = card.querySelector('textarea');
    if (!box) return;
    box.value = what.text;
    box.dispatchEvent(new Event('input', { bubbles: true }));
  }
  card.querySelector('.bench-said')?.replaceChildren('files' in what ? fill(B.brought, { name: what.files[0].name }) : B.broughtWords);
}

const wasOpen = new Set<FamilyId>();
/** Puts the family on a card that has just opened. A card is known by its title. */
export function besides(card: HTMLElement) {
  if (!card.querySelector('.came-back')) wayBack(card);
  // A book that can be copied into from a photo says so on its own card (docs/copied.md).
  const book = bench && !card.querySelector('.copy-in') ? copiesInto((card.dataset.tool ?? toolTitled(titleOf(card))) ?? '') : undefined;
  if (book) card.querySelector('.card-title')!.after(copyButton(book, bench!.order));
  if (!tools.length) return void bench?.load().then(() => { if (tools.length && card.isConnected) besides(card); });
  const here = card.querySelector('.bench') ? null : tools.find((t) => (card.dataset.tool ? t.id === card.dataset.tool : t.name === titleOf(card)));
  if (!here) return;
  const host = hostOf(here.id) ?? here.id;
  const id = familyOf(host);
  // The pages of one card, side by side under its title (plan-2.1.md D45).
  const tabs = tabsOf(here.id).flatMap((x) => every.find((a) => a.id === x) ?? []);
  if (tabs.length && !card.querySelector('.page-tabs')) {
    const mine = cardName(host, every.find((a) => a.id === host)?.name ?? '');
    card.querySelector('.card-title')!.after(el('div.page-tabs', { role: 'group', 'aria-label': mine }, ...tabs.map((x) => el('button.page-tab', { type: 'button', 'data-page': x.id, 'aria-pressed': String(x.id === here.id), onclick: () => { if (x.id !== here.id) void moveTo(x, card, id && FAMILIES[id].carries, true); } }, x.name))));
  }
  if (!id) return;
  const { carries, beside } = FAMILIES[id];
  const chips = (f: FamilyId) => el('div.kind-chips', { role: 'group', 'aria-label': B.names[f] }, ...toolsOf(f).flatMap((x) => {
    const t = tools.find((a) => a.id === x);
    return t ? [el('button.kind-chip', { type: 'button', 'aria-current': x === host ? 'true' : false, disabled: x === host, onclick: () => void moveTo(t, card, carries) }, cardName(x, t.name))] : [];
  }));
  const said = el('span.hint.bench-said', { role: 'status' });
  // The staff can have it as well.
  const give = carries && !card.querySelector('[data-hands]') ? el('button.link', { type: 'button', onclick: () => {
    const what = inHand(card, carries);
    if (!what) return void (said.textContent = B.nothing);
    bench!.hand('files' in what ? what.files : [new File([what.text], `${here.name}.txt`, { type: 'text/plain' })]);
  } }, B.hand) : null;
  const box = el('details.bench', { open: wasOpen.has(id) }, el('summary', {}, el('b', {}, B.names[id]), ' ', carries ? B.takeAlong : B.also), chips(id), beside ? el('div', {}, el('span.hint', {}, B.names[beside]), chips(beside)) : null, give) as HTMLDetailsElement;
  box.addEventListener('toggle', () => { if (box.open) wasOpen.add(id); else wasOpen.delete(id); });
  (card.querySelector('.page-tabs') ?? card.querySelector('.card-title'))!.after(box, said);
  const names = id === 'names' ? card.querySelector('textarea') : null;
  names?.before(bench!.names(names));
}

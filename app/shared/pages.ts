import { strings } from './i18n';

/**
 * Tools that are a page of another tool's card (plan-2.1.md D45). Each keeps its own id, so a star, a key of one's own, Alt and a digit and
 * a link still open the very page; only the list of all things names the card it is in. Pure.
 */
export const PAGES: Record<string, readonly string[]> = {
  notes: ['clips'], regular: ['inbox'], sets: ['packs', 'carry'], knows: ['palette'],
  dayPlan: ['weekly'], habits: ['aims'], reckon: ['convert'],
  ruled: ['practice'], sums: ['papergames'], cutpic: ['joinPics'], fromvideo: ['movingpic'],
  records: ['sounds'], favour: ['bake', 'sorting', 'wires'], record: ['lookback', 'stamps'], clouds: ['sights'], folk: ['crewBook'], letters: ['farcards'],
};
/** Those that are a button on another card, or on the street, and no page of it. */
export const BUTTONS: Record<string, readonly string[]> = {
  order: ['greeting'],
  dayPlan: ['dayPrint'], month: ['monthPrint', 'calendar'],
  street: ['stroll'], camera: ['groupphoto'],
};
const HOST = new Map([PAGES, BUTTONS].flatMap((m) => Object.entries(m).flatMap(([host, of]) => of.map((id) => [id, host] as const))));
/** The card a tool is in; null for one with a place of its own among all things. */
export const hostOf = (id: string): string | null => HOST.get(id) ?? null;
export const within = (id: string): string[] => [...(PAGES[id] ?? []), ...(BUTTONS[id] ?? [])];
/** The tabs on a card: the first page and the rest, whichever of them is open. Empty where there is only the one. */
export const tabsOf = (id: string): string[] => { const host = PAGES[id] ? id : HOST.get(id); return host && PAGES[host]?.includes(id) || PAGES[id] ? [host!, ...PAGES[host!]] : []; };
/** What a card is called among all things, where two that stand side by side share a new name. */
export const cardName = (id: string, name: string): string => (strings.ui.pages.names as Record<string, string>)[id] ?? name;

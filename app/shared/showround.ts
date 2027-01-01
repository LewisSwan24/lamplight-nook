import { PLACES } from './places';
import type { RoomId } from './scenes';

/**
 * Being shown round a shop (docs/clinic.md): on a first visit whoever keeps it offers, and then goes from thing to thing with a word
 * about how to begin with each. What is said is in `ui.showRound.says`, a line for every stop; a shop is on this list once it has them. Pure.
 */
export const SHOWN_IN = ['clinic', 'school', 'countinghouse'] as const satisfies readonly (keyof typeof PLACES)[];
export type ShownIn = (typeof SHOWN_IN)[number];
export const isShownIn = (room: RoomId): room is ShownIn => (SHOWN_IN as readonly RoomId[]).includes(room);
/** The things one is shown, in the order they are listed everywhere else, and last the counter, where a commission is handed in. */
export const stopsIn = (room: ShownIn): string[] => [...Object.keys(PLACES[room]), 'counter'];
/** Offered until it has been answered once; kept with the other things told only once. */
export const shownKey = (room: ShownIn) => `shown_${room}`;

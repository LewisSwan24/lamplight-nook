import type { RoomId } from './scenes';

/**
 * Where in town the small tools live (docs/clinic.md): each is a thing in a room, and clicking the thing opens the tool. The list of
 * everything names the place; a star, Alt and a digit, a key of one's own and the finder open it from anywhere, as they always did, so
 * nobody has to walk. What a tool keeps stays where it was. Room, then the thing in it, then its tools: more than one is a drawer. Pure.
 */
export const PLACES = {
  clinic: { shelf: ['pills'], visitsbook: ['visits'], workbench: ['gauges'] },
  school: { longboard: ['homework'], shelf: ['decks', 'dictation'], rollbook: ['marks', 'signsheet'], workbench: ['seats'], scoreboard: ['scores', 'lots'] },
  countinghouse: { shelf: ['purse', 'split', 'dues'], table: ['receipts', 'claim'], workbench: ['stock'], orderbook: ['bookings'], timecards: ['worktime', 'roster'], figures: ['closing'] },
  bakery: { cookbook: ['recipes'], menuboard: ['meals'], buylist: ['buying'] },
  bookshop: { readinglist: ['reading'], papertrays: ['tidy'], typewriter: ['manuscript'], twopages: ['twoTexts'], copystand: ['copyout'], folkbook: ['folk'] },
  studio: {
    plandrawers: ['picture'],
    projector: ['fromvideo', 'ownfilm'],
    cuttingtable: ['cutpic', 'cutout'],
    lighttable: ['drawon', 'flatten'],
    pixelboard: ['drawings'],
    portraitcorner: ['groupphoto', 'portfolio'],
  },
  print: {
    photorack: ['photosheet', 'idphoto'],
    sampletrays: ['ruled', 'sums'],
    posterrolls: ['poster', 'wallcalendar'],
    foldingtable: ['foldbook'],
    labelstand: ['labels', 'manyOwn', 'qr'],
    newsrack: ['gazette'],
  },
  post: { cardindex: ['people'], letterrack: ['letters'], ballotbox: ['survey'], applyboard: ['applied'] },
  workshop: {
    filebox: ['sortfolder', 'renamefiles'],
    graphboard: ['chartof', 'linesdrawn'],
    twinboxes: ['samefiles'],
    keyhooks: ['things', 'chores'],
    sortingtable: ['tablefix'],
  },
  flowershop: { daybook: ['daylog'], seedchart: ['habits'], lanternshelf: ['lanterns'] },
} as const satisfies Partial<Record<RoomId, Record<string, readonly string[]>>>;
/** The shop's own, in the home shop, be it the cafe or the study: the same things in both. They are at hand anyway, so no list says where. */
export const HOME = {
  noteboard: ['notes'],
  planner: ['month', 'dayPlan', 'backward', 'week'],
  routeboard: ['round'],
  timershelf: ['timers', 'focus', 'counts'],
  writingdesk: ['notebook', 'later', 'reckon'],
  tripod: ['screenshot'],
  cabinet: ['queue', 'regular', 'sets', 'knows', 'spend', 'undo'],
  gamebox: ['sudoku', 'nono', 'puzzle'],
} as const satisfies Record<string, readonly string[]>;
export type PlaceId = keyof typeof PLACES;
export const PLACE_IDS = Object.keys(PLACES) as PlaceId[];

const things = (room: RoomId): Record<string, readonly string[]> => (room === 'cafe' || room === 'study' ? HOME : (PLACES as Partial<Record<RoomId, Record<string, readonly string[]>>>)[room] ?? {});
/** The tools a thing in a room opens. */
export const toolsAt = (room: RoomId, thing: string): readonly string[] => things(room)[thing] ?? [];
/** Everything that lives in a room, thing by thing. */
export const livesIn = (room: RoomId): string[] => Object.values(things(room)).flat();
/** The thing in a room that opens a tool, the home shop's own as well. */
export const thingAt = (room: RoomId, tool: string): string | null => Object.entries(things(room)).find(([, tools]) => tools.includes(tool))?.[0] ?? null;
/** The room a tool lives in; null for the shop's own. */
export const placeOf = (tool: string): PlaceId | null => PLACE_IDS.find((room) => livesIn(room).includes(tool)) ?? null;
/** The thing in its room that opens it. */
export const thingOf = (tool: string): string | null => { const room = placeOf(tool); return room && Object.keys(things(room)).find((t) => toolsAt(room, t).includes(tool)) || null; };

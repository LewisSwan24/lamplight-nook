import { NAME_LISTS_MOST, readNameLists, type NameList } from './namelists';
import { changesOf, readCopied, type Copied } from './copied';
import { DRAWN, readSkated, type Skated } from './skating';
import { emptyClaim, readClaim, type Claim } from './claim';
import { isKind, readKindRules, type KindRules } from './kindrules';
import { OWN_FILMS_MOST, readOwnFilm, readOwnFilms, type OwnFilm } from './ownfilm';
import { FILM_IDS, readFilms, type FilmId } from './films';
import { GAUGES_MOST, markAt, partNow, readGauges, readMark, withMark, type Gauge, type Mark, type Part } from './gauges';
import { nextWeek, BOOKINGS_MOST, owed, readBooking, readBookings, stillOpen, type Booking } from './bookings';
import { goesWith, moved, readStock, readStocks, STOCK_MOST, toGet, type Stock } from './stock';
import { MARK_BOOKS_MOST, readMarkBook, readMarkBooks, type MarkBook } from './marks';
import { PILLS_MOST, readPill, readPills, take, untake, type Pill } from './pills';
import { BAG_MOST, HOMEWORK_MOST, newOnes, readBag, readBagItem, readHomework, readHomeworks, tidied, type BagItem, type Homework } from './homework';
import { looked, MANUSCRIPTS_MOST, readManuscripts, type Manuscript } from './manuscript';
import { emptyReceipts, readReceipt, readReceipts, RECEIPTS_MOST, sumOf, toPay, unpaid, type Giver, type Receipt, type Receipts } from './receipts';
import { emptyWorktime, readWork, readWorktime, stopped, WORK_MOST, type Work, type Worktime } from './worktime';
import { localDay } from './localday';
import { goneOn, readRoute, readRoutes, ROUTES_MOST, type Route } from './route';
import { closingChanged, emptyClosing, readClosing, type Closing, type ClosingChange } from './closing';
import { APPLIED_MOST, changed as changedApplied, readApplied, readApplieds, type Applied } from './applied';
import { readVisit, readVisits, VISITS_MOST, type Visit } from './visits';
import { DUES_MOST, paid, readDue, readBills, type Due } from './dues';
import { catDayOf, readCatDays, type CatDay } from './catdays';
import { addToBuy, AISLES, BUY_CHARS, BUY_MOST, gotIt, moveBuy, nameOf, putAway, readBuying, type Aisle, type Buying } from './buying';
import { readFixedTimes, readWeekly, WEEKLY_MOST, withFixed, type Fixed, type Weekly } from './weekly';
import { readNearTales, tellNear, type NearTales } from './neartales';
import { cleanFixed, readFixed, type FixedLines } from './fixedlines';
import { readSeatPlan, type SeatPlan } from './seats';
import { readRoster, type Roster } from './roster';
import { readSurvey, type Survey } from './survey';
import { FIND_IDS, type FindId } from './finds';
import { readSwapShelf, swapped, type SwapShelf } from './swapshelf';
import { readTape, reckon, SUM_CHARS, type TapeLine } from './reckon';
import { MAX_TIMERS, minutesOk, readTimers, TIMER_CHARS, pressWatch, readWatch, type Watch, type WatchPress, type Timer } from './timers';
import { HABIT_CHARS, MAX_HABITS, readHabits, tickHabit, type Habit } from './habits';
import { answered, cardsFrom, DECK_NAME, DECKS_MAX, readDecks, type Deck } from './decks';
import { cleanClip, MAX_CLIPS, readClips, type Clip } from './clips';
import { cleanCount, MAX_COUNTS, readCounts, type CountDay } from './counts';
import { readRows, rowed, type Rows } from './rowing';
import { readMyTunes, readTune, TUNES_MOST, type MyTune, type MyTunes } from './mytunes';
import { cardHere, readFarCards, type FarCard } from './farcards';
import { momentOf, timeOk } from './when';
import { readDays } from './month';
import { ask, readAsked, type Asked } from './asked';
import { readWording, type Wording } from './wording';
import { readHunches, type Hunches } from './hunches';
import { cleanLook, type LookId } from './looks';
import { readVoice, type Voice } from './voice';
import { readGiven, type Given } from './given';
import { THEN_MOST, type AfterStep } from './types';
import { markRound, readRounds, type RoundMarks } from './roundmarks';
import { opened, pinned, readTools, type Tools } from './tools';
import { readSplit, type Split } from './split';
import { readScores, type Scores } from './scores';
import { readBoats, type Boats } from './paperboats';
import type { ConstellationId } from './constellations';
import { readSights, type Sights } from './sights';
import { readFront, type Front } from './front';
import { readWater, type Water } from './water';
import { readThing, readThings, THINGS_MAX, type Thing } from './things';
import { CHORES_MAX, readChore, readChores, type Chore } from './chores';
import { readWeighs, type Weigh } from './weigh';
import { CLOUDS_MAX, readCloud, readClouds, type Cloud } from './clouds';
import { readRiddles } from './riddles';
import { readRecipe, readRecipes, RECIPES_MAX, type Recipe } from './recipes';
import { BLOCK_CHARS, readBlocks, readPlans, type Block, type Plans } from './dayplan';
import { AIMS_MAX, readAim, readAims, type Aim } from './aims';
import { SHOPS, type Shop } from './dispatch';
import { PEOPLE_MAX, readPeople, readPerson, type Person } from './people';
import { keptNono, readNono, type Nono, type NonoGame } from './nono';
import { LATER_CHARS, LATER_MAX, readLater, type Later } from './later';
import { readZones, type Zone } from './zones';
import { keysLedOn, ledOn } from './kept';
import { MEALS, readMeals, setMeal, type Meals } from './meals';
import { readView, readViews, VIEWS_MAX, type ShelfView } from './shelf';
import { placeIn, withFile, changedBook, readBook, READING_MAX, readReading, type Reading, type ReadingPatch, type ReadingState } from './reading';
import { billKind, PURSE_CHARS, PURSE_MAX, readLine, readPurse, type PurseLine, readMost, type MostKey, type PurseMost } from './purse';
import { DRAWINGS_MAX, readDrawing, readDrawings, type Drawing } from './drawings';
import { keptSudoku, readSudoku, type Sudoku, type SudokuGame } from './sudoku';
import { cleanGoal, FOCUS_KEPT, nextClock, readClock, readFocus, startClock, stretchOf, type FocusClock, type FocusEntry } from './focus';
import { readPortfolio, type Portfolio } from './portfolio';
import { FRAMED_MAX, readFramed, type Framed } from './framed';
import { readWeeks, WEEK_CHARS, type WeekWords } from './week';
import { readLevels, readSounds, SETS_MAX, STOP_AFTER, type Levels, type Sounds } from './sounds';
import type { ModelTier } from './models';
import { cleanTier } from './models';
import { cleanWriteIn, type WriteIn } from './writein';
import { cleanMusts } from './musts';
import { slipCap, type CommissionForm } from './types';
import { template, type TemplateId, type TemplateLayout } from './templates';

/**
 * What the user keeps on the counter for themselves (plan-2.1.md K2, K4): slips saved to use again, and notes pinned by
 * the board. In the notebook file under `desk`; nothing of it goes to Claude until it is handed in as a commission.
 */
export type SlipStart = { /** A neighbour's own wish (plan-2.1.md K265); never kept with a saved slip. */ neighbour?: CommissionForm['neighbour']; want: string; details?: string; audience?: string; template?: TemplateId; layout?: TemplateLayout; model?: ModelTier; writeIn?: WriteIn; look?: LookId; musts?: string[]; sketch?: boolean; sample?: boolean; capUsd?: number; after?: CommissionForm['after'] };
export type SavedSlip = SlipStart & {
  /** s<time> */
  id: string;
  name: string;
  /** How often it was used, and the day it last was (YYYY-MM-DD). */
  used: number;
  last?: string;
};
/** A note pinned by the board (plan-2.1.md K4): something to do, a colour, and a day to be reminded on if it has one. */
export type DeskNote = {
  /** n<time> */
  id: string;
  text: string;
  color: number;
  /** The day it was written, and the day it was ticked off. */
  day: string;
  due?: string;
  done?: string;
  /** Comes round again (plan-2.1.md K32): ticked off, the next one is pinned up with its day. */
  every?: NoteEvery;
  /** The day of the month it began with, where the month it is in now has none (plan-2.1.md K507). */
  on?: number;
  /** The time of its day to be told of it, HH:MM (plan-2.1.md K52). */
  at?: string;
  /** The work it is about (plan-2.1.md K98), to open from the note. */
  work?: string;
};
export const NOTE_EVERY = ['day', 'week', 'month', 'year'] as const;
export type NoteEvery = (typeof NOTE_EVERY)[number];
export type Desk = { /** The months closed at the counting house (closing.ts). */ closing: Closing; /** The rounds one goes from shop to shop (route.ts). */ routes: Route[]; /** What goes in the school bag every week (D14). */ schoolBag: BagItem[]; /** What people have ordered and come for (D1). */ bookings: Booking[]; /** Visits to a doctor (D11). */ visits: Visit[]; /** Where one has applied for work (D10). */ applied: Applied[]; /** Hours worked for others (D9). */ worktime: Worktime; /** Receipts and quotes made out (D8). */ receipts: Receipts; /** Long pieces of writing, each in the user's own file (D6). */ manuscripts: Manuscript[]; /** What a school asks for (D5). */ homework: Homework[]; /** What is to be taken every day, and whether it was (D4). */ pills: Pill[]; /** Classes and their tests (D3). */ marks: MarkBook[]; /** What there is, and when to get more (D2). */ stock: Stock[]; /** The most to spend in a month (plan-2.1.md K424). */ purseMost: PurseMost; /** Lists of names used in more than one tool (plan-2.1.md K403). */ nameLists: NameList[]; /** What was drawn on the ice of the pond, and when first (plan-2.1.md K387). */ skated: Skated; /** An expense claim being put together (plan-2.1.md K385). */ claim: Claim; /** What every work of a kind must have in it (plan-2.1.md K384). */ kindRules: KindRules; /** Silent films of one's own (plan-2.1.md K378). */ ownFilms: OwnFilm[]; /** The films seen on the bank, and when first (plan-2.1.md K377). */ films: Partial<Record<FilmId, string>>; /** Numbers written down day by day (plan-2.1.md K375). */ gauges: Gauge[]; /** What is paid again and again, and what runs out (plan-2.1.md K374). */ bills: Due[]; /** What the cat did on the days you looked (plan-2.1.md K370). */ catDays: CatDay[]; /** What is to be bought (plan-2.1.md K364). */ buying: Buying; /** What comes at the same time every week (plan-2.1.md K363). */ weekly: Weekly; /** The short stories of eight neighbours (plan-2.1.md K359). */ nearTales: NearTales; /** Lines of works that are to stay as they are (plan-2.1.md K356). */ fixedLines: FixedLines; /** Who sits where, as last worked out (plan-2.1.md K353). */ seats?: SeatPlan; /** Who is on when, as last worked out (plan-2.1.md K352). */ roster?: Roster; /** The questions last sent round, and what came back (plan-2.1.md K351). */ survey?: Survey; /** The little shelf under the lamp (plan-2.1.md K350). */ swapShelf: SwapShelf; /** The Monday of the last weekly paper read (plan-2.1.md K334). */ gazette?: string; /** Tunes the user wrote (plan-2.1.md K328). */ myTunes: MyTunes; /** The ferry rowed over oneself (plan-2.1.md K322). */ rows: Rows; /** The version whose news was read (plan-2.1.md K315), and the one the shop was first opened with: to them nothing in it is new. */ news?: string; since?: string; /** How often each tool on a work's card was opened, by its name (plan-2.1.md K309). */ workTools: Record<string, number>; /** How often each place on the far bank was called at (plan-2.1.md K303). */ farBank: Record<string, number>; /** Postcards from the neighbours who are away (plan-2.1.md K301). */ farCards: FarCard[]; slips: SavedSlip[]; notes: DeskNote[]; /** The focus clock running, and the stretches kept (plan-2.1.md K11, shared/focus.ts). */ clock?: FocusClock; focus: FocusEntry[]; /** The book of works as it was last put together (K13, shared/portfolio.ts). */ book?: Portfolio; /** Pictures framed for the home wall (K15, shared/framed.ts). */ framed: Framed[]; /** The user's own words about a week (K20, shared/week.ts). */ weeks: WeekWords[]; /** The sound shelf (K22, shared/sounds.ts). */ sounds: Sounds; /** Changes the user often asks for, in their words, the latest first (K28). */ asks: string[]; /** What goes on many slips, to tick on one (K31). */ cards: InfoCard[]; /** What is still to do on a project, by its id (K33). */ lists: Record<string, ListItem[]>; /** A few words for a day, by its date (K34, shared/month.ts). */ days: Record<string, string>; /** The days counted down to (K60, shared/counts.ts). */ counts: CountDay[]; /** The scrapbook (K57, shared/clips.ts). */ clips: Clip[]; /** Minutes of focus to reach in a day (K68), 0 for none. */ goal: number; /** The user's own keys (K69): a letter, and the id of what the finder does for it. */ keys: Record<string, string>; /** Cards to learn by heart (K74, shared/decks.ts). */ decks: Deck[]; /** The three things that matter today (K76). */ three: Three; /** The materials handed in lately, the last ones first (K81). */ files: UsedFile[]; /** Saved slips done together (K82). */ sets: SlipSet[]; /** Small things done every day (K84, shared/habits.ts). */ habits: Habit[]; /** The timers going (K85, shared/timers.ts). */ timers: Timer[]; /** The abacus's paper tape (K86, shared/reckon.ts). */ tape: TapeLine[]; /** Jars of choices to draw one from (K88). */ lots: LotSet[]; /** The day a project is due (K97), by its id. */ dues: Record<string, string>; /** What each colour of note is for (K106), empty for none. */ colors: string[]; /** How a day was (K107), 1 to 4. */ moods: Record<string, number>; /** The notes ticked off and since cleared away (K110), the oldest first. */ did: { text: string; day: string }[]; /** The sudoku half done, and the ones finished (K111). */ sudoku: Sudoku; /** Small pictures (K115). */ drawings: Drawing[]; /** The user's own accounts (K116), as they were written. */ purse: PurseLine[]; /** The user's own reading (K117). */ reading: Reading[]; /** Ways of looking at the shelf (K118). */ views: ShelfView[]; /** What there is to eat, by the day (K119). */ meals: Meals; /** The stopwatch (K121). */ watch: Watch; /** The kinds of commission kept in the first row of the slip (K124). */ kinds: string[]; /** What the corner window shows under the shop (K128). */ mini: MiniPart[]; /** The time where other people are (K130). */ zones: Zone[]; /** Letters to oneself, for a day to come (K132). */ later: Later[]; /** Squares filled by the numbers: the one half done, and what was finished (K133). */ nono: Nono; /** The people to keep up with (K136). */ people: Person[]; /** Things added to bit by bit (K139). */ aims: Aim[]; /** Days hour by hour (K143), by their date. */ plan: Plans; /** The user's own recipes (K145). */ recipes: Recipe[]; /** The riddles guessed (K148). */ riddles: number[]; /** Clouds given a name (K149). */ clouds: Cloud[]; /** Choices held side by side (K152). */ weighs: Weigh[]; /** Things done every so many days (K156). */ chores: Chore[]; /** Where things are, and who has them (K157). */ things: Thing[]; /** Glasses of water, by the day (K158). */ water: Water; /** The board and the lights outside the shop (K159, K160). */ front: Front; /** Seen by the river (K161, K162). */ sights: Sights; /** Paper boats (K163). */ boats: Boats; /** The score board (K173). */ scores: Scores; /** What was paid together (K175). */ split: Split; /** What is used most (K182). */ tools: Tools; /** What the staff were asked, by the days (K185). */ asked: Asked; /** Words not wanted, and words always written one way (plan-2.1.md K200, shared/wording.ts). */ wording: Wording; /** Notes on the rounds of a project, and the final one (plan-2.1.md K202, shared/roundmarks.ts). */ rounds: Record<string, RoundMarks>; /** Files that go in with every slip (plan-2.1.md K204), by their paths. */ always: string[]; /** Suggestions turned down, or no more of them (plan-2.1.md K213, shared/hunches.ts). */ hunches: Hunches; /** How the user writes (plan-2.1.md K248). */ voice: Voice; /** Who has which work (plan-2.1.md K268). */ /** What was put in the basket on the ferry, oldest first (plan-2.1.md K285). */ fares: { day: string; what: string }[]; /** The line reached in each long work read in the shop (plan-2.1.md K283). */ places: Record<string, number>; given: Given[]; /** The slip closed half written (K83). */ draft?: SlipStart };
/** What on the desk belongs to works, or to what the town has told so far: it goes when those are forgotten (plan-2.1.md K448). */
const OF_THE_SHOP = ['fixedLines', 'book', 'lists', 'files', 'dues', 'rounds', 'given', 'hunches', 'asks', 'asked', 'nearTales', 'farCards', 'farBank', 'gazette'] as const satisfies readonly (keyof Desk)[];
/** The desk with only what the user wrote for themselves: notes, accounts, habits, recipes and the like. */
export function ownDesk(desk: Desk): Desk {
  const fresh: Partial<Desk> = emptyDesk();
  // A picture of a work goes from the wall; one's own drawing stays there.
  return { ...desk, ...Object.fromEntries(OF_THE_SHOP.map((k) => [k, fresh[k]])), framed: desk.framed.filter((f) => !f.work) };
}
export const COLOR_CHARS = 8;
const readColors = (v: unknown): string[] => Array.from({ length: NOTE_COLORS }, (_, i) => text((Array.isArray(v) ? v : [])[i], COLOR_CHARS));
export const DID_KEPT = 10_000;
const readDid = (v: unknown): { text: string; day: string }[] => (Array.isArray(v) ? v : []).flatMap((x) => { const words = text(x?.text, NOTE_CHARS); return words && dayOk(x.day) ? [{ text: words, day: x.day as string }] : []; }).slice(-DID_KEPT);
/** Done notes that leave the board are written down before they go. */
const writtenDown = (desk: Desk, gone: readonly DeskNote[]) => [...desk.did, ...gone.flatMap((n) => (n.done ? [{ text: n.text, day: n.done }] : []))].slice(-DID_KEPT);
/** What can stand in the corner window (plan-2.1.md K128), in this order; the time of day is not there until asked for. */
export const MINI_PARTS = ['time', 'focus', 'timer', 'notes', 'three', 'counts', 'plan', 'log'] as const;
export type MiniPart = (typeof MINI_PARTS)[number];
const MINI_FIRST: readonly MiniPart[] = ['focus', 'timer', 'notes', 'three', 'counts', 'plan', 'log'];
const readKinds = (v: unknown): string[] => [...new Set((Array.isArray(v) ? v : []).filter((k): k is string => typeof k === 'string' && /^[a-z]{1,30}$/i.test(k)))].slice(0, 40);
/** How a day was, from not good to very good (plan-2.1.md K107). */
export const MOODS = [1, 2, 3, 4] as const;
const readMoods = (v: unknown): Record<string, number> => Object.fromEntries(Object.entries(v && typeof v === 'object' ? v : {}).filter(([d, m]) => dayOk(d) && MOODS.some((x) => x === m)));
const readDues = (v: unknown): Record<string, string> => Object.fromEntries(Object.entries(v && typeof v === 'object' ? v : {}).filter(([id, d]) => idOk(id) && dayOk(d)));
/** Whole days from one day to another. */
export const daysTo = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
/** A jar of choices (plan-2.1.md K88): l<time>, its name and what is in it. */
export type LotSet = { id: string; name: string; of: string[] };
export const MAX_LOTS = 20;
export const LOTS_IN = 40;
export const LOT_CHARS = 40;
const readLots = (v: unknown): LotSet[] => (Array.isArray(v) ? v : []).flatMap((s): LotSet[] => {
  const name = text(s?.name, SLIP_NAME_CHARS);
  const of = [...new Set((Array.isArray(s?.of) ? s.of : []).map((o: unknown) => text(o, LOT_CHARS)).filter(Boolean) as string[])].slice(0, LOTS_IN);
  return name && of.length > 1 && idOk(s.id) ? [{ id: s.id, name, of }] : [];
}).slice(0, MAX_LOTS);
/** Saved slips that go in together (plan-2.1.md K82): e<time>, a name and the slips' ids, in order. */
export type SlipSet = { id: string; name: string; slips: string[] };
export const MAX_SETS = 20;
export const SET_SLIPS = 8;
const readSets = (v: unknown): SlipSet[] => (Array.isArray(v) ? v : []).flatMap((s): SlipSet[] => {
  const name = text(s?.name, SLIP_NAME_CHARS);
  const slips = [...new Set((Array.isArray(s?.slips) ? s.slips : []).filter(idOk) as string[])].slice(0, SET_SLIPS);
  return name && slips.length && idOk(s.id) ? [{ id: s.id, name, slips }] : [];
}).slice(0, MAX_SETS);
/** A file handed in with a commission (plan-2.1.md K81): where it is, how often it went in and when it last did. */
export type UsedFile = { path: string; used: number; last: string };
export const FILES_KEPT = 24;
const readFiles = (v: unknown): UsedFile[] => (Array.isArray(v) ? v : []).flatMap((f): UsedFile[] =>
  (typeof f?.path === 'string' && f.path && f.path.length < 1000 && dayOk(f.last) ? [{ path: f.path, used: Number.isInteger(f.used) && f.used > 0 ? f.used : 1, last: f.last }] : [])).slice(0, FILES_KEPT);
/** Files that go in with every slip (plan-2.1.md K204): a logo, a price list. */
export const ALWAYS_FILES = 3;
const readAlways = (v: unknown): string[] => [...new Set((Array.isArray(v) ? v : []).filter((p): p is string => typeof p === 'string' && p.length > 0 && p.length < 1000))].slice(0, ALWAYS_FILES);
/** Three things for a day (plan-2.1.md K76), an empty one being a line not written. Yesterday's stay until today's are. */
export type Three = { day: string; items: { text: string; done: boolean }[] };
export const THREE = 3;
export const THREE_CHARS = 60;
const readThree = (v: unknown): Three => {
  const t = (v && typeof v === 'object' ? v : {}) as Partial<Three>;
  const items = Array.from({ length: THREE }, (_, i) => { const words = text(t.items?.[i]?.text, THREE_CHARS); return { text: words, done: !!words && t.items?.[i]?.done === true }; });
  return { day: dayOk(t.day) ? t.day : '', items };
};
/** Today's three; on a new day they are blank again. */
export const threeOn = (t: Three, today: string): Three => (t.day === today ? t : readThree({ day: today }));
/** What was left undone on the last day anything was written. */
export const threeLeft = (t: Three, today: string): string[] => (t.day && t.day < today ? t.items.filter((i) => i.text && !i.done).map((i) => i.text) : []);
/** One thing on a project's list (plan-2.1.md K33): t<time>; `done` the day it was ticked off. */
export type ListItem = { id: string; text: string; done?: string };
/** Something about the user or their shop, written once (plan-2.1.md K31): i<time>, a name and the words. */
export type InfoCard = { id: string; name: string; text: string; /** On every slip without being ticked (plan-2.1.md K92). */ always?: true; /** Only on the slips of these shops (K138); every shop's when there are none. */ shops?: Shop[] };
const readShops = (v: unknown): Shop[] => SHOPS.filter((s) => Array.isArray(v) && v.includes(s));

export type DeskChange =
  /** A round written down, or with `id` one of them put right; how many of its stops are behind one, or null to give it up for today. */
  | { do: 'saveRoute'; id?: string; name: string; stops: string[] } | { do: 'dropRoute'; id: string } | { do: 'routeAt'; id: string; at: number | null }
  | { do: 'saveSlip'; name: string; slip: SlipStart }
  | { do: 'renameSlip'; id: string; name: string }
  | { do: 'useSlip'; id: string }
  | { do: 'dropSlip'; id: string }
  | { do: 'addNote'; text: string; due?: string; every?: NoteEvery; at?: string; work?: string; color?: number }
  | { do: 'editNote'; id: string; text?: string; due?: string | null; color?: number; done?: boolean; every?: NoteEvery | null; at?: string | null }
  /** One for each of the words (plan-2.1.md K78), as many as there is room for; a project's list the same way. */
  | { do: 'addNotes'; texts: string[] }
  | { do: 'addItems'; project: string; texts: string[] }
  | { do: 'dropNote'; id: string }
  | { do: 'clearDone' }
  | { do: 'startClock'; minutes: number; what?: string; note?: string; /** How many, and the minutes of rest between them (K102). */ count?: number; rest?: number }
  /** `keep`: write down the time it ran. */
  | { do: 'endClock'; keep: boolean; /** It ran out by itself: the rest or the next stretch begins, if there is one (K102). */ next?: boolean }
  | { do: 'keepBook'; book: Portfolio }
  /** One always on the wall, or with null a new one each day. */
  | { do: 'pinFramed'; id: string | null }
  | { do: 'dropFramed'; id: string }
  | { do: 'writeWeek'; week: string; words: string }
  | { do: 'setSounds'; on: boolean; focus: boolean; levels: Levels }
  /** Off by itself after so many minutes (plan-2.1.md K103); 0 for not. */
  | { do: 'stopSounds'; after: number }
  | { do: 'saveSounds'; name: string; levels: Levels }
  | { do: 'dropSounds'; id: string }
  | { do: 'keepAsk'; text: string }
  | { do: 'dropAsk'; text: string }
  /** With an id, that card written over. */
  | { do: 'saveCard'; id?: string; name: string; text: string }
  | { do: 'alwaysCard'; id: string; on: boolean }
  | { do: 'cardShops'; id: string; shops: Shop[] }
  | { do: 'dropCard'; id: string }
  | { do: 'addItem'; project: string; text: string }
  | { do: 'tickItem'; project: string; id: string; done: boolean }
  /** No words: the day has none any more. */
  | { do: 'writeDay'; day: string; words: string }
  | { do: 'setGoal'; minutes: number }
  /** The same name again adds to that deck what it does not have. */
  | { do: 'addDeck'; name: string; text: string; /** Cards that are cards already (plan-2.1.md K256), in place of the lines. */ cards?: { q: string; a: string }[] }
  | { do: 'answerCard'; id: string; at: number; known: boolean }
  | { do: 'dropDeck'; id: string }
  /** The same name again is that jar changed. */
  | { do: 'saveLots'; name: string; of: string[] }
  | { do: 'dropLots'; id: string }
  /** Null: no day any more. */
  | { do: 'projectDue'; project: string; day: string | null }
  | { do: 'nameColor'; color: number; name: string }
  /** 0 takes it back. */
  | { do: 'setMood'; day: string; mood: number }
  /** As it stands; null to leave it. */
  | { do: 'sudoku'; game: SudokuGame | null }
  /** Put away: a new one without an id. */
  | { do: 'keepDrawing'; id?: string; drawing: Omit<Drawing, 'id'> }
  | { do: 'dropDrawing'; id: string }
  /** A line of the accounts: a new one without an id. */
  | { do: 'keepLine'; id?: string; line: Omit<PurseLine, 'id'> }
  | { do: 'keepLines'; lines: Omit<PurseLine, 'id'>[] }
  | { do: 'dropLine'; id: string }
  | { do: 'addBook'; title: string; by?: string; state: ReadingState }
  | { do: 'editBook'; id: string; patch: ReadingPatch }
  | { do: 'dropBook'; id: string }
  /** The same name again takes the place of the old one. */
  | { do: 'keepView'; view: Omit<ShelfView, 'id'> }
  | { do: 'dropView'; id: string }
  | { do: 'setMeal'; day: string; meal: number; words: string }
  | { do: 'watch'; press: WatchPress }
  | { do: 'starKind'; kind: string; on: boolean }
  | { do: 'miniPart'; part: MiniPart; on: boolean }
  | { do: 'askStaff'; who: string }
  | { do: 'setWording'; wording: Wording }
  | { do: 'setVoice'; voice: Voice }
  | { do: 'dropHunch'; id: string }
  | { do: 'noHunches'; off: boolean }
  | { do: 'alwaysFile'; path: string; on: boolean }
  | { do: 'markRound'; project: string; n: number; note?: string; final?: boolean }
  | { do: 'openedTool' | 'pinTool'; id: string } | { do: 'quietTools'; on: boolean } | { do: 'readNews'; of: string; first?: boolean }
  | ({ do: 'split' } & Partial<Split>)
  | ({ do: 'scores' } & Partial<Scores>)
  | { do: 'boat'; sent?: string; read?: number }
  | { do: 'sight'; wish?: string; rainbow?: true; fly?: true; stars?: ConstellationId }
  | ({ do: 'front' } & Partial<Front>)
  /** How many today, or how many are meant. */
  | { do: 'water'; n?: number; goal?: number }
  | { do: 'keepThing'; thing: Omit<Thing, 'id' | 'day'> & { id?: string } }
  | { do: 'dropThing'; id: string }
  | { do: 'addChore'; name: string; every: number }
  | { do: 'didChore'; id: string; done: boolean }
  | { do: 'dropChore'; id: string }
  | { do: 'dropWeigh'; id: string }
  | { do: 'nameCloud'; seed: number; name: string }
  | { do: 'dropCloud'; id: string }
  | { do: 'keepRecipe'; recipe: Omit<Recipe, 'id'> & { id?: string } }
  | { do: 'dropRecipe'; id: string }
  | { do: 'planDay'; day: string; blocks: Block[] }
  | { do: 'addAim'; name: string; unit: string; goal: number; by?: string }
  | { do: 'addToAim'; id: string; n: number }
  | { do: 'backAim'; id: string }
  | { do: 'dropAim'; id: string }
  | { do: 'keepPerson'; id?: string; name: string; born?: string; every: number; note?: string }
  | { do: 'sawPerson'; id: string }
  | { do: 'dropPerson'; id: string }
  /** Handing something over is being in touch, too. */
  | { do: 'each'; /** Several told in one line: all of them, or none (D34). */ all: DeskChange[] }
  /** Lines the staff copied down, looked over and ticked (docs/copied.md): all of them, or none. */
  | { do: 'copyIn'; rows: Pick<Copied, 'book' | 'is' | 'at'>[] }
  | ClosingChange
  | { do: 'keepBooking'; booking: Omit<Booking, 'id'>; id?: string; /** What is paid goes into the accounts too. */ purse?: boolean; on?: string } | { do: 'skipBooking'; id: string } | { do: 'cameBooking'; id: string; purse?: boolean; /** The day it was, when it is written down later; in the accounts too. */ on?: string; /** What leaves comes off the stock. */ stock?: boolean } | { do: 'dropBooking'; id: string }
  | { do: 'keepStock'; stock: Omit<Stock, 'id'>; id?: string } | { do: 'moveStock'; id: string; by: number } | { do: 'dropStock'; id: string } | { do: 'buyStock'; ids: string[] }
  | { do: 'keepMarks'; book: Omit<MarkBook, 'id'>; id?: string } | { do: 'dropTest'; id: string; test: string } | { do: 'dropMarks'; id: string }
  | { do: 'keepPill'; pill: Omit<Pill, 'id'>; id?: string } | { do: 'takePill'; id: string; at: string; /** The hour it is by the clock. */ when: string } | { do: 'untakePill'; id: string; at: string } | { do: 'dropPill'; id: string }
  | { do: 'keepBag'; who?: string; text: string; days: number[] } | { do: 'dropBag'; id: string }
  | { do: 'addHomework'; items: Omit<Homework, 'id'>[]; /** Packed or done as it is put there. */ done?: boolean } | { do: 'tickHomework'; id: string; done: boolean } | { do: 'dropHomework'; id: string }
  /** Only the main process says this one: the window never names a file. */
  | { do: 'keepManuscript'; file: string; name: string; n: number } | { do: 'manuscriptGoal'; id: string; goal: number | null; /** Left out, the day stays as it is. */ due?: string | null } | { do: 'dropManuscript'; id: string }
  | { do: 'keepReceipt'; receipt: Omit<Receipt, 'id'>; id?: string } | { do: 'dropReceipt'; id: string } | { do: 'settleReceipt'; id: string; /** The rest of it into the accounts too. */ purse?: boolean; on?: string } | { do: 'keepGiver'; giver: Giver }
  | { do: 'beginWork'; who: string; what?: string } | { do: 'endWork'; keep: boolean } | { do: 'addWork'; work: Omit<Work, 'id'> } | { do: 'dropWork'; id: string } | { do: 'workRate'; who: string; rate: number | null } | { do: 'payHours'; who: string; /** Null: not kept count of any more. */ minutes: number | null }
  | { do: 'keepApplied'; applied: Partial<Omit<Applied, 'id'>>; id?: string } | { do: 'dropApplied'; id: string }
  | { do: 'keepVisit'; visit: Omit<Visit, 'id'>; id?: string } | { do: 'dropVisit'; id: string }
  | { do: 'readGazette'; monday: string } | { do: 'keepNames'; name: string; names: string } | { do: 'dropNames'; id: string } | { do: 'purseMost'; key: MostKey; sum: number | null } | { do: 'putRight'; of: Fixable; id: string; patch: Record<string, unknown>; /** Whose list, for a project's. */ project?: string } | { do: 'skated'; what: (typeof DRAWN)[number] } | { do: 'bringBook'; path: string; title: string; by?: string } | { do: 'bookAt'; id: string; chapter: number; line: number; far: number } | { do: 'keepClaim'; claim: Claim } | /** None: that kind has no rules of its own any more. */ { do: 'kindRules'; kind: TemplateId; rules: string[] } | { do: 'keepFilm'; film: Omit<OwnFilm, 'id'>; id?: string } | { do: 'dropFilm'; id: string } | { do: 'sawFilm'; id: FilmId } | { do: 'addGauge'; name: string; unit: string; two?: boolean; mark?: Mark } | { do: 'markGauge'; id: string; mark: Mark; /** Said for now, with no word of morning or evening: the clock decides (D44). */ byHour?: boolean } | { do: 'unmarkGauge'; id: string; day: string; part?: Part } | { do: 'dropGauge'; id: string } | { do: 'keepDue'; due: Omit<Due, 'id'>; id?: string } | { do: 'dropDue'; id: string } | /** `purse`: written in the small accounts too. */ { do: 'paidDue'; id: string; purse?: boolean; on?: string } | { do: 'catDay'; sky: string; season: string } | { do: 'addBuy'; texts: string[] } | { do: 'gotBuy'; id: string; got: boolean } | { do: 'moveBuy'; id: string; aisle: Aisle } | { do: 'dropBuy'; id: string } | { do: 'putAway' } | { do: 'setWeekly'; list: Fixed[] } | { do: 'weekToday' } | { do: 'tellNear'; who: string } | { do: 'fixLines'; id: string; lines: string[] } | { do: 'keepSeats'; seats: SeatPlan } | { do: 'keepRoster'; roster: Roster } | { do: 'keepSurvey'; survey: Survey } | { do: 'leaveSwap'; id: string } | { do: 'swapBack' } | { do: 'takeSwap' } | { do: 'keepTune'; tune: MyTune } | { do: 'dropTune'; id: string } | { do: 'bandTune'; id: string | null } | { do: 'rowedOver'; seconds: number } | { do: 'useWorkTool'; name: string } | { do: 'walkFar'; spot: string } | { do: 'getFarCard'; id: number } | /** Something put in the ferry's basket (plan-2.1.md K285). */ { do: 'payFare'; what: string } | /** The line reached in a long work (plan-2.1.md K283); 0 forgets it. */ { do: 'keepPlace'; work: string; line: number } | { do: 'giveWork'; work: string; title: string; person: string }
  | { do: 'dropGiven'; work: string; person: string }
  | { do: 'nono'; game: NonoGame | null }
  | { do: 'addLater'; text: string; open: string }
  | { do: 'readLater'; id: string }
  | { do: 'dropLater'; id: string }
  | { do: 'dropZone'; id: string }
  | { do: 'keepSum'; q: string }
  | { do: 'tearTape' }
  | { do: 'startTimer'; name: string; minutes: number }
  /** A minute more. */
  | { do: 'moreTimer'; id: string }
  | { do: 'dropTimer'; id: string }
  | { do: 'addHabit'; name: string; on: number[]; at?: string }
  | { do: 'timeHabit'; id: string; at: string | null }
  | { do: 'tickHabit'; id: string; day: string; done: boolean }
  | { do: 'dropHabit'; id: string }
  /** A slip closed half written (plan-2.1.md K83), or with null gone. */
  | { do: 'keepDraft'; slip: SlipStart | null }
  /** The same name again is that set changed. */
  | { do: 'saveSet'; name: string; slips: string[] }
  | { do: 'dropSet'; id: string }
  | { do: 'usedFiles'; paths: string[] }
  | { do: 'forgetFiles' }
  | { do: 'writeThree'; at: number; text: string }
  | { do: 'tickThree'; at: number; done: boolean }
  /** What was left undone the last time, taken into today. */
  | { do: 'carryThree' }
  /** Null gives the letter back. */
  | { do: 'setKey'; key: string; to: string | null }
  | { do: 'addClip'; text: string; from?: string; work?: string }
  | { do: 'dropClip'; id: string }
  | { do: 'addCount'; name: string; day: string; yearly?: boolean; lunar?: boolean }
  | { do: 'dropCount'; id: string }
  /** One place up the list. */
  | { do: 'raiseItem'; project: string; id: string }
  | { do: 'dropItem'; project: string; id: string };

export const MAX_SLIPS = 40;
export const SLIP_NAME_CHARS = 30;
export const MAX_NOTES = 60;
export const NOTE_CHARS = 200;
/** The colours of the notes, as the card's styles have them. */
export const NOTE_COLORS = 4;
/** A request on a saved slip, which may have a whole essay pasted into it. */
const WANT_CHARS = 40_000;

export const MAX_ASKS = 20;
export const ASK_CHARS = 200;
const readAsks = (v: unknown): string[] =>
  [...new Set((Array.isArray(v) ? v : []).filter((a): a is string => typeof a === 'string').map((a) => [...a.trim()].slice(0, ASK_CHARS).join('')).filter(Boolean))].slice(0, MAX_ASKS);

/** The places kept at most; those longest untouched go first. */
const PLACES_MOST = 200;
const readPlaces = (v: unknown): Record<string, number> => Object.fromEntries(Object.entries(v && typeof v === 'object' && !Array.isArray(v) ? v : {}).filter(([, n]) => Number.isInteger(n) && (n as number) > 0).slice(-PLACES_MOST) as [string, number][]);
export const FARE_CHARS = 24;
const readFares = (v: unknown): Desk['fares'] => (Array.isArray(v) ? v : []).flatMap((x) => (typeof x?.day === 'string' && text(x.what, FARE_CHARS) ? [{ day: x.day as string, what: text(x.what, FARE_CHARS) }] : [])).slice(-300);
const TOOLS_KEPT = 120;
/** The ones used most, when there are too many to keep. */
const readWorkTools = (v: unknown): Record<string, number> => Object.fromEntries(Object.entries((v && typeof v === 'object' ? v : {}) as Record<string, unknown>)
  .filter((e): e is [string, number] => !!e[0] && e[0].length <= 40 && Number.isInteger(e[1]) && (e[1] as number) > 0).sort((a, b) => b[1] - a[1]).slice(0, TOOLS_KEPT));
/** The lists whose lines can be put right after they were written (plan-2.1.md K409), and what of each. */
const FIX = { chores: ['name', 'every'], aims: ['name', 'unit', 'goal', 'by'], gauges: ['name', 'unit'], habits: ['name', 'on'], counts: ['name', 'day', 'yearly', 'lunar'], clips: ['text'], decks: ['name', 'cards'], sets: ['name', 'slips'], buying: ['text'], lists: ['text'] } as const;
export type Fixable = keyof typeof FIX;
function putRight(desk: Desk, c: Extract<DeskChange, { do: 'putRight' }>, today: string): Desk | null {
  if (!Object.hasOwn(FIX, c.of)) return null;
  const patch = Object.fromEntries(FIX[c.of].flatMap((k) => (k in c.patch ? [[k, c.patch[k] === '' ? undefined : c.patch[k]]] : [])));
  const put = <T extends { id: string }>(list: readonly T[], read: (x: T) => T | null | undefined): T[] | null => {
    const old = list.find((x) => x.id === c.id);
    const next = old && read({ ...old, ...patch });
    // Two of one name in a list could not be told apart.
    if (!next || ('name' in next && list.some((x) => x !== old && (x as { name?: unknown }).name === next.name))) return null;
    return list.map((x) => (x === old ? next : x));
  };
  const as = <K extends keyof Desk>(key: K, list: Desk[K] | null) => list && { ...desk, [key]: list };
  switch (c.of) {
    case 'chores': return as('chores', put(desk.chores, readChore));
    case 'aims': return as('aims', put(desk.aims, readAim));
    case 'gauges': return as('gauges', put(desk.gauges, (g) => readGauges([g])[0]));
    case 'habits': return as('habits', put(desk.habits, (h) => readHabits([h])[0]));
    case 'counts': return as('counts', put(desk.counts, (d) => cleanCount(d.id, d)));
    case 'clips': return as('clips', put(desk.clips, (q) => cleanClip(q.id, q.day ?? today, q)));
    case 'decks': return as('decks', put(desk.decks, (d) => readDecks([d])[0]));
    case 'sets': return as('sets', put(desk.sets, (s) => readSets([s])[0]));
    case 'buying': { const list = put(desk.buying.list, (t) => { const words = text(t.text, BUY_CHARS); return words ? { ...t, text: words } : null; }); return list && { ...desk, buying: { ...desk.buying, list } }; }
    case 'lists': { const of = c.project && desk.lists[c.project]; const list = of && put(of, (t) => { const words = text(t.text, ITEM_CHARS); return words ? { ...t, text: words } : null; }); return list ? { ...desk, lists: { ...desk.lists, [c.project!]: list } } : null; }
  }
}
const takeOff = (stock: Stock[], by: readonly { id: string; by: number }[], day: string): Stock[] => by.reduce((all, m) => all.map((s) => (s.id === m.id ? moved(s, m.by, day) : s)), stock);
const takenFor = (purse: PurseLine[], b: Pick<Booking, 'who' | 'what'>, sum: number, day: string, now: number): PurseLine[] => readPurse([...purse, { id: freeId('a', purse, now), day, sum, kind: 'income', note: [...`${b.who} ${b.what}`].slice(0, PURSE_CHARS).join('') }]);
export const emptyDesk = (): Desk => ({ closing: emptyClosing(), routes: [], schoolBag: [], bookings: [], visits: [], applied: [], worktime: emptyWorktime(), receipts: emptyReceipts(), manuscripts: [], homework: [], pills: [], marks: [], stock: [], purseMost: {}, nameLists: [], skated: {}, claim: emptyClaim(), kindRules: {}, ownFilms: [], films: {}, gauges: [], bills: [], catDays: [], buying: { list: [], often: {} }, weekly: { list: [] }, nearTales: { told: {} }, fixedLines: {}, swapShelf: { on: null, had: [] }, myTunes: { list: [] }, rows: { n: 0 }, workTools: {}, farBank: {}, farCards: [], fares: [], places: {}, slips: [], notes: [], focus: [], framed: [], weeks: [], sounds: readSounds(null), asks: [], cards: [], lists: {}, days: {}, counts: [], clips: [], goal: 0, keys: {}, decks: [], three: readThree(null), files: [], sets: [], habits: [], timers: [], tape: [], lots: [], dues: {}, colors: readColors(null), moods: {}, did: [], sudoku: { done: {} }, drawings: [], purse: [], reading: [], views: [], meals: {}, watch: readWatch(null), kinds: [], mini: [...MINI_FIRST], zones: [], later: [], nono: readNono(null), people: [], aims: [], plan: {}, recipes: [], riddles: [], clouds: [], weighs: [], chores: [], things: [], water: readWater(null), front: readFront(null), sights: readSights(null), boats: readBoats(null), scores: readScores(null), split: readSplit(null), tools: readTools(null), asked: {}, wording: { shun: [], terms: [] }, rounds: {}, always: [], hunches: { gone: [] }, voice: { on: false, samples: [] }, given: [] });

const text = (v: unknown, max: number) => (typeof v === 'string' ? [...v.trim()].slice(0, max).join('') : '');
const dayOk = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
/** The day something was, when it is written down later; never one to come. */
const dayOf = (on: unknown, today: string): string => (dayOk(on) && on <= today ? on : today);
const idOk = (v: unknown): v is string => typeof v === 'string' && /^[a-z]\d{1,16}$/.test(v);

/** What a saved slip goes on with (plan-2.1.md K207). */
const stepOf = (v: unknown): AfterStep[] => {
  const a = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  const want = text(a.want, WANT_CHARS);
  return want ? [{ want, ...(typeof a.template === 'string' && template(a.template as TemplateId) ? { template: a.template as TemplateId } : {}) }] : [];
};
function afterOf(v: unknown): { after?: CommissionForm['after'] } {
  const [first] = stepOf(v);
  const then = Array.isArray((v as { then?: unknown } | null)?.then) ? (v as { then: unknown[] }).then.flatMap(stepOf).slice(0, THEN_MOST) : [];
  return first ? { after: { ...first, ...(then.length ? { then } : {}) } } : {};
}
function slipOf(v: unknown): SlipStart | null {
  if (!v || typeof v !== 'object') return null;
  const s = v as Record<string, unknown>;
  const want = text(s.want, WANT_CHARS);
  if (!want) return null;
  const kind = typeof s.template === 'string' ? template(s.template as TemplateId) : undefined;
  const layout = kind?.layouts?.find((l) => l === s.layout);
  const model = cleanTier(s.model);
  const writeIn = cleanWriteIn(s.writeIn);
  const look = cleanLook(s.look);
  const musts = cleanMusts(s.musts);
  const details = text(s.details, WANT_CHARS);
  const audience = text(s.audience, WANT_CHARS);
  return {
    want, ...(details ? { details } : {}), ...(audience ? { audience } : {}),
    ...(kind ? { template: s.template as TemplateId } : {}), ...(layout ? { layout } : {}), ...(model ? { model } : {}), ...(writeIn ? { writeIn } : {}), ...(look ? { look } : {}), ...(musts.length ? { musts } : {}), ...(s.sketch === true ? { sketch: true } : {}), ...(s.sample === true ? { sample: true } : {}), ...(slipCap(s.capUsd) ? { capUsd: slipCap(s.capUsd) } : {}), ...afterOf(s.after),
  };
}

export const MAX_CARDS = 30;
export const CARD_NAME_CHARS = 20;
export const CARD_CHARS = 800;
const readCards = (v: unknown): InfoCard[] => (Array.isArray(v) ? v : []).flatMap((c): InfoCard[] => {
  const [name, words] = [text(c?.name, CARD_NAME_CHARS), text(c?.text, CARD_CHARS)];
  const shops = readShops(c?.shops);
  return name && words && idOk(c.id) ? [{ id: c.id, name, text: words, ...(c.always === true ? { always: true as const } : {}), ...(shops.length ? { shops } : {}) }] : [];
}).slice(0, MAX_CARDS);

export const MAX_ITEMS = 60;
export const ITEM_CHARS = 200;
const readLists = (v: unknown): Record<string, ListItem[]> => Object.fromEntries(Object.entries(v && typeof v === 'object' ? v : {}).flatMap(([project, list]): [string, ListItem[]][] => {
  const items = (Array.isArray(list) ? list : []).flatMap((i): ListItem[] => {
    const words = text(i?.text, ITEM_CHARS);
    return words && idOk(i.id) ? [{ id: i.id, text: words, ...(dayOk(i.done) ? { done: i.done } : {}) }] : [];
  }).slice(0, MAX_ITEMS);
  return idOk(project) && items.length ? [[project, items]] : [];
}));

const readKeys = (v: unknown): Record<string, string> => Object.fromEntries(Object.entries(v && typeof v === 'object' ? v : {}).filter(([k, id]) => /^[a-z]$/.test(k) && typeof id === 'string' && /^[\w-]{1,40}$/.test(id)));

/** The desk as it was saved; anything that cannot be read is left out. */
export function readDesk(v: unknown): Desk {
  const d = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  const slips = (Array.isArray(d.slips) ? d.slips : []).flatMap((s): SavedSlip[] => {
    const slip = slipOf(s);
    const name = text(s?.name, SLIP_NAME_CHARS);
    if (!slip || !name || !idOk(s.id)) return [];
    return [{ ...slip, id: s.id, name, used: Number.isInteger(s.used) && s.used > 0 ? s.used : 0, ...(typeof s.last === 'string' ? { last: s.last } : {}) }];
  });
  const notes = (Array.isArray(d.notes) ? d.notes : []).flatMap((n): DeskNote[] => {
    const words = text(n?.text, NOTE_CHARS);
    if (!words || !idOk(n.id) || !dayOk(n.day)) return [];
    return [{ id: n.id, text: words, day: n.day, ...(idOk(n.work) ? { work: n.work } : {}), color: Number.isInteger(n.color) ? Math.abs(n.color) % NOTE_COLORS : 0, ...(dayOk(n.due) ? { due: n.due, ...(everyOk(n.every) ? { every: n.every, ...(Number.isInteger(n.on) && n.on! > 28 && n.on! <= 31 ? { on: n.on } : {}) } : {}), ...(timeOk(n.at) ? { at: n.at } : {}) } : {}), ...(dayOk(n.done) ? { done: n.done } : {}) }];
  });
  const clock = readClock(d.clock);
  const book = readPortfolio(d.book);
  const roster = readRoster(d.roster);
  const seats = readSeatPlan(d.seats);
  // Written with tools the shop no longer has: kept as it was (plan-2.1.md D46).
  const left = { zones: readZones(d.zones), weighs: readWeighs(d.weighs), riddles: readRiddles(d.riddles) };
  // What a later version put on it stays (plan-2.1.md K439).
  return { ...(d as Partial<Desk>), ...left, slips, notes, closing: readClosing(d.closing), routes: readRoutes(d.routes), bookings: readBookings(d.bookings), visits: readVisits(d.visits), applied: readApplieds(d.applied), worktime: readWorktime(d.worktime), receipts: readReceipts(d.receipts), manuscripts: readManuscripts(d.manuscripts), homework: readHomeworks(d.homework), schoolBag: readBag(d.schoolBag), pills: readPills(d.pills), marks: readMarkBooks(d.marks), stock: readStocks(d.stock), purseMost: readMost(d.purseMost), nameLists: readNameLists(d.nameLists), skated: readSkated(d.skated), claim: readClaim(d.claim), kindRules: readKindRules(d.kindRules), ownFilms: readOwnFilms(d.ownFilms), films: readFilms(d.films), gauges: readGauges(d.gauges), bills: readBills(d.bills), catDays: readCatDays(d.catDays), buying: readBuying(d.buying), weekly: readWeekly(d.weekly), nearTales: readNearTales(d.nearTales), fixedLines: readFixed(d.fixedLines), ...(roster ? { roster } : {}), ...(seats ? { seats } : {}), ...(d.survey ? { survey: readSurvey(d.survey) } : {}), swapShelf: readSwapShelf(d.swapShelf), ...(typeof d.gazette === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.gazette) ? { gazette: d.gazette } : {}), myTunes: readMyTunes(d.myTunes), rows: readRows(d.rows), ...(typeof d.news === 'string' && /^[\d.]{1,10}$/.test(d.news) ? { news: d.news } : {}), ...(typeof d.since === 'string' && /^[\d.]{1,10}$/.test(d.since) ? { since: d.since } : {}), workTools: readWorkTools(d.workTools), farBank: Object.fromEntries(Object.entries((d.farBank ?? {}) as Record<string, unknown>).filter((e): e is [string, number] => /^[a-z]{2,20}$/.test(e[0]) && Number.isInteger(e[1]) && (e[1] as number) > 0).slice(0, 40)), farCards: readFarCards(d.farCards), places: readPlaces(d.places), fares: readFares(d.fares), voice: readVoice(d.voice), given: readGiven(d.given), focus: readFocus(d.focus), framed: readFramed(d.framed), weeks: readWeeks(d.weeks), sounds: readSounds(d.sounds), asks: readAsks(d.asks), cards: readCards(d.cards), lists: readLists(d.lists), days: readDays(d.days), counts: readCounts(d.counts), clips: readClips(d.clips), goal: cleanGoal(d.goal), keys: keysLedOn(readKeys(d.keys), left), decks: readDecks(d.decks), three: readThree(d.three), files: readFiles(d.files), sets: readSets(d.sets), habits: readHabits(d.habits), timers: readTimers(d.timers), tape: readTape(d.tape), lots: readLots(d.lots), dues: readDues(d.dues), colors: readColors(d.colors), moods: readMoods(d.moods), did: readDid(d.did), sudoku: readSudoku(d.sudoku), drawings: readDrawings(d.drawings), purse: readPurse(d.purse), reading: readReading(d.reading), views: readViews(d.views), meals: readMeals(d.meals), watch: readWatch(d.watch), kinds: readKinds(d.kinds), mini: Array.isArray(d.mini) ? MINI_PARTS.filter((p) => (d.mini as unknown[]).includes(p)) : [...MINI_FIRST], later: readLater(d.later), nono: readNono(d.nono), people: readPeople(d.people), aims: readAims(d.aims), plan: readPlans(d.plan), recipes: readRecipes(d.recipes), clouds: readClouds(d.clouds), chores: readChores(d.chores), things: readThings(d.things), water: readWater(d.water), front: readFront(d.front), sights: readSights(d.sights), boats: readBoats(d.boats), scores: readScores(d.scores), split: readSplit(d.split), tools: ledOn(readTools(d.tools), left), asked: readAsked(d.asked), wording: readWording(d.wording), rounds: readRounds(d.rounds), always: readAlways(d.always), hunches: readHunches(d.hunches), ...(slipOf(d.draft) ? { draft: slipOf(d.draft)! } : {}), ...(clock ? { clock } : {}), ...(book ? { book } : {}) };
}

const everyOk = (v: unknown): v is NoteEvery => NOTE_EVERY.includes(v as NoteEvery);
/** The next day a note comes round, after `today`: the 31st falls on the last day of a shorter month, and goes back to the 31st. */
export function nextDue(due: string, every: NoteEvery, today: string, on?: number): string {
  const [y, m, was] = due.split('-').map(Number);
  const d = (every === 'month' || every === 'year') && on ? on : was;
  for (let i = 1; ; i++) {
    const months = every === 'month' ? i : every === 'year' ? i * 12 : 0;
    const last = new Date(Date.UTC(y, m - 1 + months + 1, 0)).getUTCDate();
    const at = months ? Date.UTC(y, m - 1 + months, Math.min(d, last)) : Date.UTC(y, m - 1, d + i * (every === 'week' ? 7 : 1));
    const day = new Date(at).toISOString().slice(0, 10);
    if (day > today) return day;
  }
}

/** An id no other thing in the list has: its letter and the time. */
const freeId = (letter: string, list: { id: string }[], now: number) => {
  let t = now;
  while (list.some((x) => x.id === `${letter}${t}`)) t++;
  return `${letter}${t}`;
};

/** The lines of a pasted list (plan-2.1.md K78), without their bullets, numbers and boxes; one already ticked is left out. */
export const linesOf = (pasted: string): string[] => pasted.split(/\r?\n/).map((l) => l.trim())
  .filter((l) => !/^([-*+] )?\[x\]/i.test(l))
  .map((l) => l.replace(/^(?:[-*+\u2022\u00B7]\s*(?:\[ ?\]\s*)?|\[ ?\]\s*|\d{1,3}[.)\u3001\uFF0E](?!(?<=[.\uFF0E])\d)\s*|[\u25A1\u2610]\s*)/, '').trim()).filter(Boolean);

/** The desk after a change, or null when the change makes no sense (a slip that is gone, an empty one, too many). */
/** Whether two are the same thing to do: the plan of a day keeps only the beginning of a long one. */
const sameWords = (s: string) => [...s.trim().toLowerCase().replace(/\s+/g, ' ')].slice(0, BLOCK_CHARS).join('');
const TICKS: readonly DeskChange['do'][] = ['editNote', 'tickThree', 'planDay', 'tickItem'];
/** The next thing on each project's list but those put `away`, for the plan of a day and the focus clock (plan-2.1.md K435). */
export const nextItems = (desk: Desk, away: ReadonlySet<string>, most = 6): string[] => Object.entries(desk.lists).flatMap(([p, l]) => away.has(p) ? [] : l.find((i) => !i.done)?.text ?? []).slice(0, most);

/** What was ticked just now is done wherever else it is written (plan-2.1.md K435): on the board, among the three, in today's plan, on a project's list. */
function doneElsewhere(before: Desk, after: Desk, day: string, now: number): Desk {
  const words = new Set<string>();
  const was = new Set(before.notes.filter((n) => n.done).map((n) => n.id));
  for (const n of after.notes) if (n.done && !was.has(n.id) && before.notes.some((x) => x.id === n.id)) words.add(sameWords(n.text));
  const three = threeOn(before.three, day).items;
  threeOn(after.three, day).items.forEach((i, at) => { if (i.done && i.text && !three[at]?.done) words.add(sameWords(i.text)); });
  const plan = before.plan[day] ?? [];
  for (const b of after.plan[day] ?? []) if (b.done && plan.some((x) => x.at === b.at && x.text === b.text && !x.done)) words.add(sameWords(b.text));
  for (const [p, l] of Object.entries(after.lists)) for (const i of l) if (i.done && before.lists[p]?.some((x) => x.id === i.id && !x.done)) words.add(sameWords(i.text));
  if (!words.size) return after;
  const same = (t: string) => words.has(sameWords(t));
  let desk = after;
  const go = (c: DeskChange) => { desk = changed(desk, c, day, now) ?? desk; };
  // One for a later day is another turn of it.
  for (const n of after.notes) if (!n.done && (!n.due || n.due <= day) && same(n.text)) go({ do: 'editNote', id: n.id, done: true });
  threeOn(after.three, day).items.forEach((i, at) => { if (!i.done && i.text && same(i.text)) go({ do: 'tickThree', at, done: true }); });
  if (after.plan[day]?.some((b) => !b.done && same(b.text))) go({ do: 'planDay', day, blocks: after.plan[day].map((b) => (same(b.text) ? { ...b, done: true as const } : b)) });
  // The same words on two projects are two things.
  const items = Object.entries(after.lists).flatMap(([project, l]) => l.filter((i) => !i.done && same(i.text)).map((i) => ({ project, id: i.id })));
  if (items.length === 1) go({ do: 'tickItem', ...items[0], done: true });
  return desk;
}
/** All that several told in one line can come to; whatever has a guard of its own in the main process stays out. */
const IN_ONE_LINE: readonly DeskChange['do'][] = ['takePill', 'moveStock', 'cameBooking', 'keepBooking', 'settleReceipt', 'addHomework', 'tickHomework', 'beginWork', 'endWork', 'addBuy'];
export function changeDesk(desk: Desk, change: DeskChange, day: string, now: number): Desk | null {
  const next = changed(desk, change, day, now);
  return next && TICKS.includes(change.do) ? doneElsewhere(desk, next, day, now) : next;
}
function changed(desk: Desk, change: DeskChange, day: string, now: number): Desk | null {
  switch (change?.do) {
    case 'saveSlip': {
      const slip = slipOf(change.slip);
      const name = text(change.name, SLIP_NAME_CHARS);
      if (!slip || !name) return null;
      // The same name again is the same slip, written over.
      const old = desk.slips.find((s) => s.name === name);
      if (!old && desk.slips.length >= MAX_SLIPS) return null;
      const saved: SavedSlip = { ...slip, id: old?.id ?? freeId('s', desk.slips, now), name, used: old?.used ?? 0, ...(old?.last ? { last: old.last } : {}) };
      return { ...desk, slips: old ? desk.slips.map((s) => (s === old ? saved : s)) : [...desk.slips, saved] };
    }
    case 'renameSlip': {
      const name = text(change.name, SLIP_NAME_CHARS);
      if (!name || !desk.slips.some((s) => s.id === change.id) || desk.slips.some((s) => s.id !== change.id && s.name === name)) return null;
      return { ...desk, slips: desk.slips.map((s) => (s.id === change.id ? { ...s, name } : s)) };
    }
    case 'useSlip':
      if (!desk.slips.some((s) => s.id === change.id)) return null;
      return { ...desk, slips: desk.slips.map((s) => (s.id === change.id ? { ...s, used: s.used + 1, last: day } : s)) };
    case 'dropSlip':
      if (!desk.slips.some((s) => s.id === change.id)) return null;
      return { ...desk, slips: desk.slips.filter((s) => s.id !== change.id) };
    case 'addNote': {
      const words = text(change.text, NOTE_CHARS);
      if (!words || desk.notes.length >= MAX_NOTES) return null;
      const id = freeId('n', desk.notes, now);
      return { ...desk, notes: [...desk.notes, { id, text: words, day, ...(idOk(change.work) ? { work: change.work } : {}), color: Number.isInteger(change.color) ? Math.abs(change.color!) % NOTE_COLORS : desk.notes.length % NOTE_COLORS, ...(dayOk(change.due) ? { due: change.due, ...(everyOk(change.every) ? { every: change.every } : {}), ...(timeOk(change.at) ? { at: change.at } : {}) } : {}) }] };
    }
    case 'addNotes':
    case 'addItems': {
      // Each as if it were written by hand, one after the other.
      const each = (change.texts ?? []).slice(0, Math.max(MAX_NOTES, MAX_ITEMS));
      const after = each.reduce<Desk>((d, t) => changeDesk(d, change.do === 'addNotes' ? { do: 'addNote', text: t } : { do: 'addItem', project: change.project, text: t }, day, now) ?? d, desk);
      return after === desk ? null : after;
    }
    case 'editNote': {
      const old = desk.notes.find((n) => n.id === change.id);
      const words = change.text === undefined ? old?.text : text(change.text, NOTE_CHARS);
      if (!old || !words) return null;
      const { due, done, every, at, on: began, ...rest } = old;
      const atNow = change.at === undefined ? at : timeOk(change.at) ? change.at : undefined;
      const dueNow = change.due === undefined ? due : dayOk(change.due) ? change.due : undefined;
      const again = change.every === undefined ? every : change.every ?? undefined;
      // Moved to another day by hand, it goes by that one.
      const on = dueNow && dueNow === due && again === every ? began : undefined;
      const nextDone = change.done === undefined ? done : change.done ? done ?? day : undefined;
      const next: DeskNote = { ...rest, text: words, color: Number.isInteger(change.color) ? Math.abs(change.color!) % NOTE_COLORS : old.color, ...(dueNow ? { due: dueNow, ...(again ? { every: again, ...(on ? { on } : {}) } : {}), ...(atNow ? { at: atNow } : {}) } : {}), ...(nextDone ? { done: nextDone } : {}) };
      const notes = desk.notes.map((n) => (n === old ? next : n));
      // Ticked off just now, and it comes round again: this one is done, and the next is pinned up.
      if (nextDone && !done && dueNow && again) {
        const { every: _, on: __, ...over } = next;
        const from = on ?? Number(dueNow.slice(8));
        const coming: DeskNote = { id: freeId('n', desk.notes, now), text: words, color: next.color, day, due: nextDue(dueNow, again, day, on), every: again, ...((again === 'month' || again === 'year') && from > 28 ? { on: from } : {}), ...(atNow ? { at: atNow } : {}) };
        // With no more room, the one done makes way.
        return { ...desk, notes: notes.length < MAX_NOTES ? [...notes.map((n) => (n === next ? over : n)), coming] : notes.map((n) => (n === next ? coming : n)) };
      }
      return { ...desk, notes };
    }
    case 'dropNote':
      if (!desk.notes.some((n) => n.id === change.id)) return null;
      return { ...desk, notes: desk.notes.filter((n) => n.id !== change.id), did: writtenDown(desk, desk.notes.filter((n) => n.id === change.id)) };
    case 'pinFramed':
      return { ...desk, framed: desk.framed.map(({ pinned: _, ...f }) => (f.id === change.id ? { ...f, pinned: true as const } : f)) };
    case 'setSounds': {
      // Switched off, or on again after it had stopped: the time set for it is over.
      const { until, ...kept } = desk.sounds;
      return { ...desk, sounds: readSounds({ ...kept, ...(change.on && until !== undefined && until > now ? { until } : {}), on: change.on, focus: change.focus, levels: change.levels }) };
    }
    case 'stopSounds': {
      const { until: _, ...kept } = desk.sounds;
      const minutes = STOP_AFTER.find((m) => m === change.after);
      return { ...desk, sounds: { ...kept, ...(minutes ? { until: now + minutes * 60_000 } : {}) } };
    }
    case 'saveSounds': {
      // The same name again is that set changed.
      const name = String(change.name).trim();
      const others = desk.sounds.saved.filter((s) => s.name !== name);
      if (!name || others.length >= SETS_MAX) return null;
      return { ...desk, sounds: readSounds({ ...desk.sounds, saved: [...others, { id: freeId('m', desk.sounds.saved, now), name, levels: readLevels(change.levels) }] }) };
    }
    case 'saveCard': {
      const [name, words] = [text(change.name, CARD_NAME_CHARS), text(change.text, CARD_CHARS)];
      const old = desk.cards.find((c) => c.id === change.id);
      if (!name || !words || (!old && desk.cards.length >= MAX_CARDS)) return null;
      const card: InfoCard = { id: old?.id ?? freeId('i', desk.cards, now), name, text: words, ...(old?.always ? { always: true as const } : {}), ...(old?.shops ? { shops: old.shops } : {}) };
      return { ...desk, cards: old ? desk.cards.map((c) => (c === old ? card : c)) : [...desk.cards, card] };
    }
    case 'alwaysCard':
      return { ...desk, cards: desk.cards.map(({ always: _, ...c }) => ((c.id === change.id ? change.on : _) ? { ...c, always: true as const } : c)) };
    case 'cardShops': {
      const shops = readShops(change.shops);
      return { ...desk, cards: desk.cards.map(({ shops: old, ...c }) => ({ ...c, ...(c.id === change.id ? (shops.length ? { shops } : {}) : old ? { shops: old } : {}) })) };
    }
    case 'dropCard':
      return { ...desk, cards: desk.cards.filter((c) => c.id !== change.id) };
    case 'addItem': {
      const words = text(change.text, ITEM_CHARS);
      const list = desk.lists[change.project] ?? [];
      if (!words || !idOk(change.project) || list.length >= MAX_ITEMS) return null;
      return { ...desk, lists: { ...desk.lists, [change.project]: [...list, { id: freeId('t', list, now), text: words }] } };
    }
    case 'tickItem':
    case 'raiseItem':
    case 'dropItem': {
      const list = [...(desk.lists[change.project] ?? [])];
      const i = list.findIndex((x) => x.id === change.id);
      if (i < 0) return null;
      if (change.do === 'dropItem') list.splice(i, 1);
      else if (change.do === 'raiseItem') { if (i) list.splice(i - 1, 2, list[i], list[i - 1]); }
      else list[i] = { id: list[i].id, text: list[i].text, ...(change.done ? { done: day } : {}) };
      return { ...desk, lists: readLists({ ...desk.lists, [change.project]: list }) };
    }
    case 'sudoku': {
      const sudoku = keptSudoku(desk.sudoku, change.game);
      return sudoku && { ...desk, sudoku };
    }
    case 'keepDrawing': {
      const made = readDrawing(change.drawing);
      if (!made) return null;
      if (desk.drawings.some((d) => d.id === change.id)) return { ...desk, drawings: desk.drawings.map((d) => (d.id === change.id ? { id: d.id, ...made } : d)) };
      return desk.drawings.length >= DRAWINGS_MAX ? null : { ...desk, drawings: [...desk.drawings, { id: freeId('g', desk.drawings, now), ...made }] };
    }
    case 'dropDrawing':
      return { ...desk, drawings: desk.drawings.filter((d) => d.id !== change.id) };
    case 'keepLine': {
      const line = readLine(change.line);
      if (!line) return null;
      if (desk.purse.some((l) => l.id === change.id)) return { ...desk, purse: desk.purse.map((l) => (l.id === change.id ? { id: l.id, ...(l.from ? { from: l.from } : {}), ...line } : l)) };
      return desk.purse.length >= PURSE_MAX ? null : { ...desk, purse: [...desk.purse, { id: freeId('a', desk.purse, now), ...line }] };
    }
    case 'keepLines': {
      const lines = (Array.isArray(change.lines) ? change.lines : []).flatMap((l) => readLine(l) ?? []);
      if (!lines.length || desk.purse.length + lines.length > PURSE_MAX) return null;
      const purse = [...desk.purse];
      for (const l of lines) purse.push({ id: freeId('a', purse, now), ...l });
      return { ...desk, purse };
    }
    case 'dropLine':
      return { ...desk, purse: desk.purse.filter((l) => l.id !== change.id) };
    case 'addBook': {
      const bare = readBook({ id: freeId('r', desk.reading, now), title: change.title, by: change.by, state: 'want', added: day });
      const book = bare && changedBook(bare, { state: change.state }, day);
      return book && desk.reading.length < READING_MAX ? { ...desk, reading: [...desk.reading, book] } : null;
    }
    case 'editBook': {
      const old = desk.reading.find((b) => b.id === change.id);
      const next = old && changedBook(old, change.patch ?? {}, day);
      return next ? { ...desk, reading: desk.reading.map((b) => (b === old ? next : b)) } : null;
    }
    case 'dropBook':
      return { ...desk, reading: desk.reading.filter((b) => b.id !== change.id) };
    case 'keepView': {
      const view = readView(change.view);
      if (!view) return null;
      const old = desk.views.find((w) => w.name === view.name);
      if (!old && desk.views.length >= VIEWS_MAX) return null;
      return { ...desk, views: old ? desk.views.map((w) => (w === old ? { id: old.id, ...view } : w)) : [...desk.views, { id: freeId('w', desk.views, now), ...view }] };
    }
    case 'dropView':
      return { ...desk, views: desk.views.filter((w) => w.id !== change.id) };
    case 'setMeal':
      return dayOk(change.day) && Number.isInteger(change.meal) && change.meal >= 0 && change.meal < MEALS ? { ...desk, meals: setMeal(desk.meals, change.day, change.meal, String(change.words)) } : null;
    case 'starKind':
      return { ...desk, kinds: readKinds(change.on ? [...desk.kinds, change.kind] : desk.kinds.filter((k) => k !== change.kind)) };
    case 'miniPart':
      return { ...desk, mini: MINI_PARTS.filter((p) => (p === change.part ? change.on : desk.mini.includes(p))) };
    case 'dropHunch':
      return { ...desk, hunches: readHunches({ ...desk.hunches, gone: [...desk.hunches.gone, change.id] }) };
    case 'noHunches':
      return { ...desk, hunches: readHunches({ ...desk.hunches, off: change.off }) };
    case 'alwaysFile':
      return { ...desk, always: readAlways(change.on ? [...desk.always, change.path] : desk.always.filter((p) => p !== change.path)) };
    case 'markRound':
      return { ...desk, rounds: markRound(desk.rounds, change.project, change.n, change) };
    case 'setVoice':
      return { ...desk, voice: readVoice(change.voice) };
    case 'setWording':
      return { ...desk, wording: readWording(change.wording) };
    case 'askStaff': {
      const asked = /^[a-z]{1,16}$/.test(change.who) ? ask(desk.asked, change.who, day) : null;
      return asked && { ...desk, asked };
    }
    case 'openedTool':
      return { ...desk, tools: opened(desk.tools, change.id) };
    case 'readNews':
      return /^[\d.]{1,10}$/.test(change.of) ? { ...desk, news: change.of, ...(change.first ? { since: change.of } : {}) } : null;
    case 'quietTools':
      return { ...desk, tools: readTools({ ...desk.tools, quiet: change.on || undefined }) };
    case 'pinTool': {
      const tools = pinned(desk.tools, change.id);
      return tools && { ...desk, tools };
    }
    case 'split': {
      const { do: _, ...of } = change;
      return { ...desk, split: readSplit({ ...desk.split, ...of }) };
    }
    case 'scores': {
      const { do: _, ...of } = change;
      return { ...desk, scores: readScores({ ...desk.scores, ...of }) };
    }
    case 'boat':
      return { ...desk, boats: readBoats({ sent: change.sent === undefined ? desk.boats.sent : [...desk.boats.sent, { day, words: change.sent }], read: change.read === undefined ? desk.boats.read : [...desk.boats.read, change.read] }) };
    case 'sight': {
      const s = desk.sights;
      return { ...desk, sights: readSights({ rainbows: change.rainbow ? [...s.rainbows, day] : s.rainbows, wishes: change.wish ? [...s.wishes, { day, words: change.wish }] : s.wishes, flies: s.flies + (change.fly ? 1 : 0), stars: change.stars ? [...s.stars, change.stars] : s.stars }) };
    }
    case 'front': {
      const { do: _, ...of } = change;
      const front = readFront({ ...desk.front, ...of });
      return { ...desk, front: { ...front, ...(front.words === desk.front.words ? {} : { since: day }) } };
    }
    case 'water':
      return { ...desk, water: readWater({ goal: change.goal ?? desk.water.goal, days: change.n === undefined ? desk.water.days : { ...desk.water.days, [day]: change.n } }) };
    case 'keepThing': {
      const old = desk.things.find((t) => t.id === change.thing.id);
      const t = readThing({ ...change.thing, id: old?.id ?? freeId('h', desk.things, now), day });
      if (!t || (!old && desk.things.length >= THINGS_MAX)) return null;
      return { ...desk, things: old ? desk.things.map((x) => (x === old ? t : x)) : [...desk.things, t] };
    }
    case 'dropThing':
      return { ...desk, things: desk.things.filter((t) => t.id !== change.id) };
    case 'addChore': {
      const c = readChore({ id: freeId('u', desk.chores, now), name: change.name, every: change.every, added: day, done: [] });
      return c && desk.chores.length < CHORES_MAX ? { ...desk, chores: [...desk.chores, c] } : null;
    }
    case 'didChore':
      return { ...desk, chores: desk.chores.map((c) => (c.id === change.id ? { ...c, done: [...c.done.filter((d) => d !== day), ...(change.done ? [day] : [])] } : c)) };
    case 'dropChore':
      return { ...desk, chores: desk.chores.filter((c) => c.id !== change.id) };
    case 'dropWeigh':
      return { ...desk, weighs: desk.weighs.filter((w) => w.id !== change.id) };
    case 'nameCloud': {
      const c = readCloud({ id: freeId('x', desk.clouds, now), seed: change.seed, name: change.name, day });
      return c && { ...desk, clouds: [...desk.clouds, c].slice(-CLOUDS_MAX) };
    }
    case 'dropCloud':
      return { ...desk, clouds: desk.clouds.filter((c) => c.id !== change.id) };
    case 'keepRecipe': {
      const old = desk.recipes.find((r) => r.id === change.recipe.id);
      const r = readRecipe({ ...change.recipe, id: old?.id ?? freeId('y', desk.recipes, now) });
      if (!r || (!old && desk.recipes.length >= RECIPES_MAX)) return null;
      return { ...desk, recipes: old ? desk.recipes.map((x) => (x === old ? r : x)) : [...desk.recipes, r] };
    }
    case 'dropRecipe':
      return { ...desk, recipes: desk.recipes.filter((r) => r.id !== change.id) };
    case 'planDay':
      return dayOk(change.day) && readBlocks(change.blocks).length === change.blocks.length ? { ...desk, plan: readPlans({ ...desk.plan, [change.day]: change.blocks }) } : null;
    case 'addAim': {
      const aim = readAim({ ...change, id: freeId('o', desk.aims, now), log: [] });
      return aim && desk.aims.length < AIMS_MAX ? { ...desk, aims: [...desk.aims, aim] } : null;
    }
    case 'addToAim':
      return { ...desk, aims: desk.aims.map((a) => (a.id === change.id ? readAim({ ...a, log: [...a.log, { day, n: change.n }] }) ?? a : a)) };
    case 'backAim':
      return { ...desk, aims: desk.aims.map((a) => (a.id === change.id ? { ...a, log: a.log.slice(0, -1) } : a)) };
    case 'dropAim':
      return { ...desk, aims: desk.aims.filter((a) => a.id !== change.id) };
    case 'keepPerson': {
      const old = desk.people.find((p) => p.id === change.id);
      if (!old && desk.people.length >= PEOPLE_MAX) return null;
      const { do: _, ...said } = change;
      const p = readPerson({ ...said, id: old?.id ?? freeId('p', desk.people, now), added: old?.added ?? day, last: old?.last });
      return p && { ...desk, people: old ? desk.people.map((x) => (x === old ? p : x)) : [...desk.people, p] };
    }
    case 'sawPerson':
      return { ...desk, people: desk.people.map((p) => (p.id === change.id ? { ...p, last: day } : p)) };
    case 'leaveSwap':
      return desk.swapShelf.on || !FIND_IDS.includes(change.id as FindId) ? null : { ...desk, swapShelf: { ...desk.swapShelf, on: { id: change.id as FindId, day } } };
    case 'swapBack':
      return { ...desk, swapShelf: { ...desk.swapShelf, on: null } };
    case 'takeSwap': {
      const swapShelf = swapped(desk.swapShelf, day);
      return swapShelf && { ...desk, swapShelf };
    }
    case 'keepSurvey':
      return { ...desk, survey: readSurvey(change.survey) };
    case 'keepRoster': {
      const roster = readRoster(change.roster);
      return roster && { ...desk, roster };
    }
    case 'keepSeats': {
      const seats = readSeatPlan(change.seats);
      return seats && { ...desk, seats };
    }
    case 'fixLines': {
      const { [change.id]: _was, ...others } = desk.fixedLines;
      return { ...desk, fixedLines: readFixed({ ...others, [change.id]: cleanFixed(change.lines) }) };
    }
    case 'tellNear': {
      const nearTales = tellNear(desk.nearTales, change.who, day);
      return nearTales && { ...desk, nearTales };
    }
    // Those of today go into the plan once a day, and again when the list itself has changed; one taken out of today stays out otherwise.
    case 'setWeekly': {
      if (Array.isArray(change.list) && change.list.length > WEEKLY_MOST) return null;
      const list = readFixedTimes(change.list);
      const fresh = list.filter((f) => !desk.weekly.list.some((o) => o.at === f.at && o.text === f.text && o.days.join() === f.days.join()));
      return { ...desk, weekly: { list, on: day }, plan: readPlans({ ...desk.plan, [day]: withFixed(desk.plan[day] ?? [], fresh, day) }) };
    }
    case 'weekToday':
      return desk.weekly.on === day || !desk.weekly.list.length ? null : { ...desk, weekly: { ...desk.weekly, on: day }, plan: readPlans({ ...desk.plan, [day]: withFixed(desk.plan[day] ?? [], desk.weekly.list, day) }) };
    case 'addBuy': {
      if (!Array.isArray(change.texts)) return null;
      const buying = addToBuy(desk.buying, change.texts, now);
      // Nothing found room: the list is full.
      return desk.buying.list.length >= BUY_MOST && JSON.stringify(buying.list) === JSON.stringify(desk.buying.list) ? null : { ...desk, buying };
    }
    case 'gotBuy':
      return { ...desk, buying: gotIt(desk.buying, change.id, change.got) };
    case 'moveBuy':
      return AISLES.includes(change.aisle) ? { ...desk, buying: moveBuy(desk.buying, change.id, change.aisle) } : null;
    case 'dropBuy':
      return { ...desk, buying: { ...desk.buying, list: desk.buying.list.filter((t) => t.id !== change.id) } };
    case 'putAway':
      // What was bought and is kept in stock is there again (D2).
      return { ...desk, buying: putAway(desk.buying), stock: takeOff(desk.stock, desk.buying.list.filter((t) => t.got).flatMap((t) => goesWith(desk.stock, t.text)).map((m) => ({ ...m, by: -m.by })), day) };
    case 'catDay': {
      const one = catDayOf(desk.catDays, day, String(change.sky), String(change.season));
      return one && { ...desk, catDays: readCatDays([...desk.catDays, one]) };
    }
    case 'each':
      return Array.isArray(change.all) && change.all.length ? change.all.slice(0, 40).reduce<Desk | null>((d, c) => d && (IN_ONE_LINE.includes(c?.do) ? changeDesk(d, c, day, now) : null), desk) : null;
    case 'copyIn': {
      const said = Array.isArray(change.rows) ? change.rows : [];
      const rows = readCopied(JSON.stringify({ rows: said.map((r) => ({ ...r?.is, book: r?.book })) }))?.rows ?? [];
      said.forEach((r, i) => { if (rows[i] && typeof r?.at === 'string') rows[i].at = r.at; });
      return rows.length === said.length ? changesOf(rows, desk)?.reduce<Desk | null>((d, c) => d && changed(d, c, day, now), desk) ?? null : null;
    }
    case 'keepBooking': {
      const booking = readBooking(change.booking);
      const had = change.id ? desk.bookings.find((b) => b.id === change.id) : undefined;
      if (!booking || (change.id ? !had : stillOpen(desk.bookings).length >= BOOKINGS_MOST)) return null;
      const id = had?.id ?? freeId('b', desk.bookings, now);
      const more = (booking.paid ?? 0) - (had?.paid ?? 0);
      return { ...desk, bookings: readBookings(had ? desk.bookings.map((b) => (b === had ? { id, ...booking } : b)) : [...desk.bookings, { id, ...booking }]), purse: change.purse && more > 0 ? takenFor(desk.purse, booking, more, dayOf(change.on, day), now) : desk.purse };
    }
    case 'skipBooking': {
      const had = desk.bookings.find((b) => b.id === change.id && !b.came && b.weekly);
      return had ? { ...desk, bookings: desk.bookings.map((b) => (b === had ? { ...b, day: nextWeek(b.day, day) } : b)) } : null;
    }
    case 'cameBooking': {
      const had = desk.bookings.find((b) => b.id === change.id && !b.came);
      if (!had) return null;
      const left = owed(had);
      const on = dayOf(change.on, day);
      return { ...desk, bookings: readBookings([...desk.bookings.map((b) => (b === had ? { ...b, weekly: undefined, came: on, ...(b.sum ? { paid: Math.max(b.sum, b.paid ?? 0) } : {}) } : b)), ...(had.weekly ? [{ ...had, id: freeId('b', desk.bookings, now), paid: undefined, day: nextWeek(had.day, day) }] : [])]), purse: change.purse && left ? takenFor(desk.purse, had, left, on, now) : desk.purse, stock: change.stock ? takeOff(desk.stock, goesWith(desk.stock, had.what), day) : desk.stock };
    }
    case 'keepStock': {
      const one = readStock(change.stock);
      if (!one) return null;
      // Written again, or changed, it is a new count of the same thing, and what is known of it stays.
      const had = change.id ? desk.stock.find((s) => s.id === change.id) : desk.stock.find((s) => s.name.toLowerCase() === one.name.toLowerCase() && s.unit === (one.unit || s.unit));
      if (change.id ? !had : !had && desk.stock.length >= STOCK_MOST) return null;
      if (!had) return { ...desk, stock: [...desk.stock, { id: freeId('k', desk.stock, now), ...one }] };
      const { moves, n } = moved(had, one.n - had.n, day);
      const kept = change.id ? {} : { least: had.least, pack: had.pack };
      return { ...desk, stock: readStocks(desk.stock.map((s) => (s === had ? { ...kept, id: had.id, ...one, unit: one.unit || had.unit, n, moves } : s))) };
    }
    case 'moveStock': {
      const had = desk.stock.find((s) => s.id === change.id);
      const now2 = had && Number.isFinite(change.by) ? moved(had, change.by, day) : had;
      return now2 && now2 !== had ? { ...desk, stock: desk.stock.map((s) => (s === had ? now2 : s)) } : null;
    }
    case 'dropStock':
      return { ...desk, stock: desk.stock.filter((s) => s.id !== change.id) };
    case 'buyStock': {
      const there = new Set(desk.buying.list.filter((t) => !t.got).map((t) => nameOf(t.text).toLowerCase()));
      const texts = desk.stock.filter((s) => change.ids?.includes(s.id) && !there.has(s.name.toLowerCase())).map((s) => `${s.name} ${toGet(s)}${s.unit ? ` ${s.unit}` : ''}`);
      return texts.length ? { ...desk, buying: addToBuy(desk.buying, texts, now) } : null;
    }
    case 'keepMarks': {
      const book = readMarkBook(change.book);
      if (!book || (change.id ? !desk.marks.some((b) => b.id === change.id) : desk.marks.length >= MARK_BOOKS_MOST)) return null;
      return { ...desk, marks: change.id ? desk.marks.map((b) => (b.id === change.id ? { id: b.id, ...book } : b)) : [...desk.marks, { id: freeId('m', desk.marks, now), ...book }] };
    }
    // A class with no test left is no class.
    case 'dropTest':
      return { ...desk, marks: desk.marks.map((b) => (b.id === change.id ? { ...b, tests: b.tests.filter((t) => t.name !== change.test) } : b)).filter((b) => b.tests.length) };
    case 'dropMarks':
      return { ...desk, marks: desk.marks.filter((b) => b.id !== change.id) };
    case 'keepPill': {
      const pill = readPill(change.pill);
      const had = desk.pills.find((p) => p.id === change.id);
      if (!pill || (change.id ? !had : desk.pills.length >= PILLS_MOST)) return null;
      return { ...desk, pills: had ? desk.pills.map((p) => (p === had ? { id: p.id, ...pill, taken: p.taken } : p)) : [...desk.pills, { id: freeId('q', desk.pills, now), ...pill }] };
    }
    case 'takePill':
    case 'untakePill': {
      const had = desk.pills.find((p) => p.id === change.id);
      const pill = had && (change.do === 'takePill' ? take(had, day, change.at, change.when) : untake(had, day, change.at));
      return pill ? { ...desk, pills: desk.pills.map((p) => (p === had ? pill : p)) } : null;
    }
    case 'dropPill':
      return { ...desk, pills: desk.pills.filter((p) => p.id !== change.id) };
    case 'keepBag': {
      const one = readBagItem(change);
      return !one || desk.schoolBag.length >= BAG_MOST || desk.schoolBag.some((b) => b.text === one.text && b.who === one.who && String(b.days) === String(one.days)) ? null : { ...desk, schoolBag: [...desk.schoolBag, { id: freeId('w', desk.schoolBag, now), ...one }] };
    }
    case 'dropBag':
      return { ...desk, schoolBag: desk.schoolBag.filter((b) => b.id !== change.id) };
    case 'addHomework': {
      const had = tidied(desk.homework, day);
      const more = newOnes(had, (Array.isArray(change.items) ? change.items : []).flatMap((x) => readHomework(x) ?? []));
      if (!more.length || had.length + more.length > HOMEWORK_MOST) return null;
      return { ...desk, homework: more.reduce<Homework[]>((all, h) => [...all, { id: freeId('h', all, now), ...h, ...(change.done ? { done: day } : {}) }], had) };
    }
    case 'tickHomework': {
      if (!desk.homework.some((h) => h.id === change.id)) return null;
      return { ...desk, homework: desk.homework.map((h) => { if (h.id !== change.id) return h; const { done: _, ...rest } = h; return change.done ? { ...rest, done: day } : rest; }) };
    }
    case 'dropHomework':
      return { ...desk, homework: desk.homework.filter((h) => h.id !== change.id) };
    case 'keepManuscript': {
      // One that moved in without its place is found again by its name.
      const had = desk.manuscripts.find((m) => m.file.toLowerCase() === change.file.toLowerCase()) ?? desk.manuscripts.find((m) => !m.file && m.name === change.name);
      if (!had && desk.manuscripts.length >= MANUSCRIPTS_MOST) return null;
      const one = looked(had ?? { id: freeId('n', desk.manuscripts, now), name: change.name, file: change.file, days: [] }, day, change.n);
      one.file = change.file;
      return { ...desk, manuscripts: readManuscripts(had ? desk.manuscripts.map((m) => (m === had ? one : m)) : [...desk.manuscripts, one]) };
    }
    case 'manuscriptGoal':
      return desk.manuscripts.some((m) => m.id === change.id) ? { ...desk, manuscripts: readManuscripts(desk.manuscripts.map((m) => (m.id === change.id ? { ...m, goal: change.goal ?? undefined, ...(change.due === undefined ? {} : { due: change.due ?? undefined }) } : m))) } : null;
    case 'dropManuscript':
      return { ...desk, manuscripts: desk.manuscripts.filter((m) => m.id !== change.id) };
    case 'keepReceipt': {
      const { list } = desk.receipts;
      const receipt = readReceipt(change.receipt);
      if (!receipt || (change.id ? !list.some((r) => r.id === change.id) : list.length >= RECEIPTS_MOST)) return null;
      return { ...desk, receipts: { ...desk.receipts, list: change.id ? list.map((r) => (r.id === change.id ? { id: r.id, ...receipt } : r)) : [...list, { id: freeId('r', list, now), ...receipt }] } };
    }
    case 'settleReceipt': {
      const had = unpaid(desk.receipts.list).find((r) => r.id === change.id);
      return had ? { ...desk, receipts: { ...desk.receipts, list: desk.receipts.list.map((r) => (r === had ? { ...r, paid: sumOf(r) } : r)) }, purse: change.purse ? takenFor(desk.purse, { who: had.to, what: had.lines.map((l) => l.what).join(' ') }, toPay(had), dayOf(change.on, day), now) : desk.purse } : null;
    }
    case 'dropReceipt':
      return { ...desk, receipts: { ...desk.receipts, list: desk.receipts.list.filter((r) => r.id !== change.id) } };
    case 'keepGiver':
      return { ...desk, receipts: readReceipts({ ...desk.receipts, giver: change.giver }) };
    case 'beginWork': {
      const worktime = readWorktime({ ...desk.worktime, going: { who: change.who, what: change.what, from: now } });
      return desk.worktime.going || !worktime.going ? null : { ...desk, worktime };
    }
    case 'endWork': {
      const { going, ...rest } = desk.worktime;
      if (!going) return null;
      const work = stopped(going, now, (at) => localDay(new Date(at)));
      return { ...desk, worktime: { ...rest, list: change.keep ? [...rest.list, { id: freeId('w', rest.list, now), ...work }].slice(-WORK_MOST) : rest.list } };
    }
    case 'addWork': {
      const work = readWork(change.work);
      return work && work.day <= day && desk.worktime.list.length < WORK_MOST ? { ...desk, worktime: { ...desk.worktime, list: [...desk.worktime.list, { id: freeId('w', desk.worktime.list, now), ...work }] } } : null;
    }
    case 'dropWork':
      return { ...desk, worktime: { ...desk.worktime, list: desk.worktime.list.filter((w) => w.id !== change.id) } };
    case 'payHours': {
      const who = typeof change.who === 'string' ? change.who.replace(/\s+/g, ' ').trim() : '';
      const { [who]: had, ...others } = desk.worktime.paid ?? {};
      const paid = change.minutes === null ? others : { ...others, [who]: [...(had ?? []), { day, minutes: change.minutes }] };
      const next = readWorktime({ ...desk.worktime, paid });
      return change.minutes === null || (next.paid?.[who]?.length ?? 0) > (had?.length ?? 0) ? { ...desk, worktime: next } : null;
    }
    case 'workRate': {
      const { [change.who]: _, ...rates } = desk.worktime.rates;
      return { ...desk, worktime: readWorktime({ ...desk.worktime, rates: change.rate === null ? rates : { ...rates, [change.who]: change.rate } }) };
    }
    case 'keepApplied': {
      const one = readApplied(change.applied);
      const had = desk.applied.find((a) => a.id === change.id);
      if (!one || (change.id ? !had : desk.applied.length >= APPLIED_MOST)) return null;
      return { ...desk, applied: had ? desk.applied.map((a) => (a === had ? changedApplied(had, one, day) : a)) : [...desk.applied, { id: freeId('j', desk.applied, now), ...one }] };
    }
    case 'dropApplied':
      return { ...desk, applied: desk.applied.filter((a) => a.id !== change.id) };
    case 'keepVisit': {
      const visit = readVisit(change.visit);
      if (!visit || (change.id ? !desk.visits.some((v) => v.id === change.id) : desk.visits.length >= VISITS_MOST)) return null;
      return { ...desk, visits: change.id ? desk.visits.map((v) => (v.id === change.id ? { id: v.id, ...visit } : v)) : [...desk.visits, { id: freeId('v', desk.visits, now), ...visit }] };
    }
    case 'dropVisit':
      return { ...desk, visits: desk.visits.filter((v) => v.id !== change.id) };
    case 'dropBooking':
      return { ...desk, bookings: desk.bookings.filter((b) => b.id !== change.id) };
    case 'keepDue': {
      const due = readDue(change.due);
      if (!due || (!change.id && desk.bills.length >= DUES_MOST)) return null;
      return { ...desk, bills: change.id ? desk.bills.map((d) => (d.id === change.id ? { id: d.id, ...due } : d)) : [...desk.bills, { id: freeId('u', desk.bills, now), ...due }] };
    }
    case 'dropDue':
      return { ...desk, bills: desk.bills.filter((d) => d.id !== change.id) };
    case 'paidDue': {
      const due = desk.bills.find((d) => d.id === change.id);
      if (!due) return null;
      const purse = change.purse && due.sum ? readPurse([...desk.purse, { id: freeId('a', desk.purse, now), day: dayOf(change.on, day), sum: due.sum, kind: billKind(desk.purse, due.text), note: due.text }]) : desk.purse;
      // Paid only once, it is done with (plan-2.1.md K512).
      return { ...desk, bills: due.every ? paid(desk.bills, due.id) : desk.bills.filter((d) => d !== due), purse };
    }
    case 'addGauge': {
      const [one] = readGauges([{ id: freeId('g', desk.gauges, now), name: change.name, unit: change.unit, two: change.two, list: [] }]);
      // Begun with the first number already in hand (plan-2.1.md K514).
      const first = one && change.mark ? readMark({ part: partNow(one, new Date(now)), ...change.mark }, !!one.two) : null;
      return one && (!change.mark || first) && desk.gauges.length < GAUGES_MOST && !desk.gauges.some((g) => g.name === one.name) ? { ...desk, gauges: [...desk.gauges, first ? withMark(one, first) : one] } : null;
    }
    case 'markGauge': {
      const g = desk.gauges.find((x) => x.id === change.id);
      const part = change.mark.part ?? (g && change.byHour ? partNow(g, new Date(now)) : undefined);
      // Written again without a word about it, what stood beside it stays.
      const mark = g && readMark({ ...change.mark, part, note: change.mark.note ?? markAt(g, change.mark.day, g.two ? part : undefined)?.note }, !!g.two);
      return mark ? { ...desk, gauges: desk.gauges.map((x) => (x === g ? withMark(g, mark) : x)) } : null;
    }
    case 'unmarkGauge':
      return { ...desk, gauges: desk.gauges.map((g) => (g.id === change.id ? { ...g, list: g.list.filter((m) => m.day !== change.day || m.part !== change.part) } : g)) };
    case 'dropGauge':
      return { ...desk, gauges: desk.gauges.filter((g) => g.id !== change.id) };
    case 'sawFilm':
      return !FILM_IDS.includes(change.id) ? null : desk.films[change.id] ? desk : { ...desk, films: { ...desk.films, [change.id]: day } };
    case 'keepFilm': {
      const film = readOwnFilm(change.film);
      if (!film || (!change.id && desk.ownFilms.length >= OWN_FILMS_MOST)) return null;
      return { ...desk, ownFilms: change.id ? desk.ownFilms.map((f) => (f.id === change.id ? { id: f.id, ...film } : f)) : [...desk.ownFilms, { id: freeId('o', desk.ownFilms, now), ...film }] };
    }
    case 'dropFilm':
      return { ...desk, ownFilms: desk.ownFilms.filter((f) => f.id !== change.id) };
    case 'kindRules':
      return isKind(change.kind) ? { ...desk, kindRules: readKindRules({ ...desk.kindRules, [change.kind]: change.rules }) } : null;
    case 'keepClaim':
      return { ...desk, claim: readClaim(change.claim) };
    case 'bringBook': {
      const reading = withFile(desk.reading, freeId('r', desk.reading, now), change, day);
      return reading && { ...desk, reading };
    }
    case 'bookAt': {
      const old = desk.reading.find((b) => b.id === change.id);
      const next = old && placeIn(old, change, day);
      return next ? { ...desk, reading: desk.reading.map((b) => (b === old ? next : b)) } : null;
    }
    case 'skated':
      return !DRAWN.includes(change.what) ? null : desk.skated[change.what] ? desk : { ...desk, skated: { ...desk.skated, [change.what]: day } };
    case 'keepNames': {
      // One of that name is written over: it is the same list, a little later.
      const had = desk.nameLists.find((l) => l.name === String(change.name).trim());
      const [list] = readNameLists([{ id: had?.id ?? freeId('n', desk.nameLists, now), name: change.name, names: change.names }]);
      if (!list || (!had && desk.nameLists.length >= NAME_LISTS_MOST)) return null;
      return { ...desk, nameLists: had ? desk.nameLists.map((l) => (l === had ? list : l)) : [...desk.nameLists, list] };
    }
    case 'purseMost':
      return { ...desk, purseMost: readMost({ ...desk.purseMost, [change.key]: change.sum ?? undefined }) };
    case 'putRight':
      return putRight(desk, change, day);
    case 'dropNames':
      return { ...desk, nameLists: desk.nameLists.filter((l) => l.id !== change.id) };
    case 'readGazette':
      return /^\d{4}-\d{2}-\d{2}$/.test(change.monday) && change.monday > (desk.gazette ?? '') ? { ...desk, gazette: change.monday } : desk;
    case 'keepTune': {
      const tune = readTune(change.tune);
      const { list, band } = desk.myTunes;
      const had = list.findIndex((t) => t.id === tune?.id);
      if (!tune || (had < 0 && list.length >= TUNES_MOST)) return null;
      return { ...desk, myTunes: { list: had < 0 ? [...list, tune] : list.map((t, i) => (i === had ? tune : t)), ...(band ? { band } : {}) } };
    }
    case 'dropTune':
      return { ...desk, myTunes: readMyTunes({ ...desk.myTunes, list: desk.myTunes.list.filter((t) => t.id !== change.id) }) };
    case 'bandTune':
      return { ...desk, myTunes: readMyTunes({ list: desk.myTunes.list, band: change.id ?? undefined }) };
    case 'rowedOver':
      return Number.isFinite(change.seconds) ? { ...desk, rows: rowed(desk.rows, change.seconds) } : null;
    case 'useWorkTool':
      return change.name && change.name.length <= 40 ? { ...desk, workTools: readWorkTools({ ...desk.workTools, [change.name]: (desk.workTools[change.name] ?? 0) + 1 }) } : null;
    case 'walkFar':
      return /^[a-z]{2,20}$/.test(change.spot) ? { ...desk, farBank: { ...desk.farBank, [change.spot]: (desk.farBank[change.spot] ?? 0) + 1 } } : null;
    case 'getFarCard':
      return cardHere(desk.farCards, day) === change.id ? { ...desk, farCards: [...desk.farCards, { id: change.id, day }] } : null;
    case 'payFare':
      return text(change.what, FARE_CHARS) ? { ...desk, fares: readFares([...desk.fares, { day, what: change.what }]) } : null;
    case 'keepPlace': {
      const { [change.work]: _was, ...rest } = desk.places;
      return { ...desk, places: readPlaces(change.line > 0 ? { ...rest, [change.work]: change.line } : rest) };
    }
    case 'giveWork':
      if (!desk.people.some((p) => p.id === change.person)) return null;
      return { ...desk, people: desk.people.map((p) => (p.id === change.person ? { ...p, last: day } : p)),
        given: readGiven([...desk.given.filter((g) => g.work !== change.work || g.person !== change.person), { work: change.work, title: change.title, person: change.person, day }]) };
    case 'dropGiven':
      return { ...desk, given: desk.given.filter((g) => g.work !== change.work || g.person !== change.person) };
    case 'dropPerson':
      return { ...desk, given: desk.given.filter((g) => g.person !== change.id), people: desk.people.filter((p) => p.id !== change.id) };
    case 'nono': {
      const nono = keptNono(desk.nono, change.game);
      return nono && { ...desk, nono };
    }
    case 'addLater': {
      const words = text(change.text, LATER_CHARS);
      if (!words || !dayOk(change.open) || change.open <= day || desk.later.length >= LATER_MAX) return null;
      return { ...desk, later: [...desk.later, { id: freeId('f', desk.later, now), text: words, day, open: change.open }] };
    }
    case 'readLater':
      return { ...desk, later: desk.later.map((l) => (l.id === change.id && l.open <= day ? { ...l, read: true as const } : l)) };
    case 'dropLater':
      return { ...desk, later: desk.later.filter((l) => l.id !== change.id) };
    case 'dropZone':
      return { ...desk, zones: desk.zones.filter((z) => z.id !== change.id) };
    case 'watch': {
      const watch = pressWatch(desk.watch, change.press, now);
      return watch && { ...desk, watch };
    }
    case 'setMood': {
      if (!dayOk(change.day) || change.day > day) return null;
      const { [change.day]: _, ...rest } = desk.moods;
      return { ...desk, moods: readMoods({ ...rest, ...(change.mood ? { [change.day]: change.mood } : {}) }) };
    }
    case 'nameColor':
      return { ...desk, colors: readColors(desk.colors.map((c, i) => (i === change.color ? change.name : c))) };
    case 'projectDue': {
      const { [change.project]: _, ...rest } = desk.dues;
      return { ...desk, dues: readDues(change.day === null ? rest : { ...rest, [change.project]: change.day }) };
    }
    case 'saveLots': {
      const name = text(change.name, SLIP_NAME_CHARS);
      const old = desk.lots.find((s) => s.name === name);
      const [set] = readLots([{ id: old?.id ?? freeId('l', desk.lots, now), name, of: change.of }]);
      if (!set || (!old && desk.lots.length >= MAX_LOTS)) return null;
      return { ...desk, lots: old ? desk.lots.map((s) => (s === old ? set : s)) : [...desk.lots, set] };
    }
    case 'dropLots':
      return desk.lots.some((s) => s.id === change.id) ? { ...desk, lots: desk.lots.filter((s) => s.id !== change.id) } : null;
    case 'keepSum': {
      const q = text(change.q, SUM_CHARS);
      const a = reckon(q);
      return a === null ? null : { ...desk, tape: readTape([...desk.tape, { q, a }]) };
    }
    case 'tearTape':
      return { ...desk, tape: [] };
    case 'startTimer':
      if (!minutesOk(change.minutes) || desk.timers.length >= MAX_TIMERS) return null;
      return { ...desk, timers: [...desk.timers, { id: freeId('v', desk.timers, now), name: text(change.name, TIMER_CHARS), until: now + change.minutes * 60_000, minutes: change.minutes }] };
    case 'moreTimer':
      return desk.timers.some((t) => t.id === change.id) ? { ...desk, timers: desk.timers.map((t) => (t.id === change.id ? { ...t, until: t.until + 60_000, minutes: t.minutes + 1 } : t)) } : null;
    case 'dropTimer':
      return desk.timers.some((t) => t.id === change.id) ? { ...desk, timers: desk.timers.filter((t) => t.id !== change.id) } : null;
    case 'addHabit': {
      const name = text(change.name, HABIT_CHARS);
      if (!name || desk.habits.length >= MAX_HABITS || desk.habits.some((h) => h.name === name)) return null;
      return { ...desk, habits: readHabits([...desk.habits, { id: freeId('b', desk.habits, now), name, on: change.on, ...(change.at ? { at: change.at } : {}), done: [] }]) };
    }
    case 'timeHabit':
      return { ...desk, habits: readHabits(desk.habits.map((h) => (h.id === change.id ? { ...h, at: change.at ?? undefined } : h))) };
    case 'tickHabit':
      if (!dayOk(change.day) || change.day > day || !desk.habits.some((h) => h.id === change.id)) return null;
      return { ...desk, habits: desk.habits.map((h) => (h.id === change.id ? tickHabit(h, change.day, change.done) : h)) };
    case 'dropHabit':
      return desk.habits.some((h) => h.id === change.id) ? { ...desk, habits: desk.habits.filter((h) => h.id !== change.id) } : null;
    case 'keepDraft': {
      const { draft: _, ...rest } = desk;
      const slip = slipOf(change.slip);
      return slip ? { ...rest, draft: slip } : rest;
    }
    case 'saveSet': {
      const name = text(change.name, SLIP_NAME_CHARS);
      const old = desk.sets.find((s) => s.name === name);
      const slips = change.slips.filter((id) => desk.slips.some((s) => s.id === id));
      if (!name || slips.length < 2 || (!old && desk.sets.length >= MAX_SETS)) return null;
      const set: SlipSet = { id: old?.id ?? freeId('e', desk.sets, now), name, slips };
      return { ...desk, sets: readSets(old ? desk.sets.map((s) => (s === old ? set : s)) : [...desk.sets, set]) };
    }
    case 'closingDays': case 'closingWithout': case 'closingSay': case 'closingApart': case 'closeMonth': case 'openMonth': {
      const closing = closingChanged(desk, change, day);
      return closing && { ...desk, closing };
    }
    case 'saveRoute': {
      const old = desk.routes.find((r) => r.id === change.id);
      if (change.id ? !old : desk.routes.length >= ROUTES_MOST) return null;
      const route = readRoute({ id: old?.id ?? freeId('r', desk.routes, now), name: change.name, stops: change.stops, did: old?.did });
      return route && { ...desk, routes: old ? desk.routes.map((r) => (r === old ? route : r)) : [...desk.routes, route] };
    }
    case 'dropRoute':
      return desk.routes.some((r) => r.id === change.id) ? { ...desk, routes: desk.routes.filter((r) => r.id !== change.id) } : null;
    case 'routeAt':
      return desk.routes.some((r) => r.id === change.id) ? { ...desk, routes: desk.routes.map((r) => (r.id === change.id ? goneOn(r, change.at ?? 0, day) : r)) } : null;
    case 'dropSet':
      return desk.sets.some((s) => s.id === change.id) ? { ...desk, sets: desk.sets.filter((s) => s.id !== change.id) } : null;
    case 'usedFiles': {
      const fresh = change.paths.map((path) => ({ path, used: (desk.files.find((f) => f.path === path)?.used ?? 0) + 1, last: day }));
      return { ...desk, files: readFiles([...fresh, ...desk.files.filter((f) => !change.paths.includes(f.path))]) };
    }
    case 'forgetFiles':
      return { ...desk, files: [] };
    case 'writeThree':
    case 'tickThree': {
      const now3 = threeOn(desk.three, day);
      if (!now3.items[change.at]) return null;
      return { ...desk, three: readThree({ day, items: now3.items.map((x, i) => (i !== change.at ? x : change.do === 'writeThree' ? { text: change.text, done: x.done } : { ...x, done: change.done })) }) };
    }
    case 'carryThree':
      return { ...desk, three: readThree({ day, items: threeLeft(desk.three, day).map((words) => ({ text: words, done: false })) }) };
    case 'addDeck': {
      const name = text(change.name, DECK_NAME);
      const cards = Array.isArray(change.cards) ? change.cards.flatMap((c) => { const [q, a] = [text(c?.q, 200), text(c?.a, 400)]; return q && a ? [{ q, a }] : []; }) : cardsFrom(String(change.text)).cards;
      const old = desk.decks.find((d) => d.name === name);
      if (!name || !cards.length || (!old && desk.decks.length >= DECKS_MAX)) return null;
      const fresh = cards.filter((c) => !old?.cards.some((x) => x.q === c.q)).map((c) => ({ ...c, box: 0 }));
      const decks = old ? desk.decks.map((d) => (d === old ? { ...d, cards: [...d.cards, ...fresh] } : d)) : [...desk.decks, { id: freeId('k', desk.decks, now), name, cards: fresh }];
      return { ...desk, decks: readDecks(decks) };
    }
    case 'answerCard':
      if (!desk.decks.find((d) => d.id === change.id)?.cards[change.at]) return null;
      return { ...desk, decks: desk.decks.map((d) => (d.id === change.id ? { ...d, cards: d.cards.map((c, i) => (i === change.at ? answered(c, change.known === true, day) : c)) } : d)) };
    case 'dropDeck':
      return desk.decks.some((d) => d.id === change.id) ? { ...desk, decks: desk.decks.filter((d) => d.id !== change.id) } : null;
    case 'setKey': {
      const { [change.key]: _, ...rest } = desk.keys;
      return { ...desk, keys: readKeys(change.to === null ? rest : { ...rest, [change.key]: change.to }) };
    }
    case 'setGoal':
      return { ...desk, goal: cleanGoal(change.minutes) };
    case 'addClip': {
      const c = cleanClip(freeId('q', desk.clips, now), day, change);
      return c && desk.clips.length < MAX_CLIPS ? { ...desk, clips: [...desk.clips, c] } : null;
    }
    case 'dropClip':
      return desk.clips.some((c) => c.id === change.id) ? { ...desk, clips: desk.clips.filter((c) => c.id !== change.id) } : null;
    case 'addCount': {
      const c = cleanCount(freeId('d', desk.counts, now), change);
      return c && desk.counts.length < MAX_COUNTS ? { ...desk, counts: [...desk.counts, c] } : null;
    }
    case 'dropCount':
      return desk.counts.some((c) => c.id === change.id) ? { ...desk, counts: desk.counts.filter((c) => c.id !== change.id) } : null;
    case 'writeDay':
      return { ...desk, days: readDays({ ...desk.days, [change.day]: change.words }) };
    case 'keepAsk':
      return { ...desk, asks: readAsks([change.text, ...desk.asks]) };
    case 'dropAsk':
      return { ...desk, asks: desk.asks.filter((a) => a !== change.text) };
    case 'dropSounds':
      return { ...desk, sounds: { ...desk.sounds, saved: desk.sounds.saved.filter((s) => s.id !== change.id) } };
    case 'writeWeek':
      return { ...desk, weeks: readWeeks([...desk.weeks.filter((w) => w.week !== change.week), { week: change.week, words: String(change.words).slice(0, WEEK_CHARS) }]) };
    case 'dropFramed':
      return desk.framed.some((f) => f.id === change.id) ? { ...desk, framed: desk.framed.filter((f) => f.id !== change.id) } : null;
    case 'keepBook': {
      const book = readPortfolio(change.book);
      return book ? { ...desk, book } : null;
    }
    case 'startClock': {
      const clock = desk.clock ? null : startClock(now, change.minutes, change.what, change.note, change.count, change.rest);
      return clock && { ...desk, clock };
    }
    case 'endClock': {
      const { clock, ...rest } = desk;
      if (!clock) return null;
      const entry = change.keep ? stretchOf(clock, now) : null;
      const next = change.next ? nextClock(clock, now) : undefined;
      return { ...rest, ...(next ? { clock: next } : {}), ...(entry ? { focus: [...rest.focus, entry].slice(-FOCUS_KEPT) } : {}) };
    }
    case 'clearDone':
      return { ...desk, notes: desk.notes.filter((n) => !n.done), did: writtenDown(desk, desk.notes) };
    default:
      return null;
  }
}

/** A picture framed, its file named after the id it gets; null when there is no room for more. */
export const frame = (desk: Desk, title: string, day: string, now: number, work?: string): { desk: Desk; id: string } | null => {
  if (desk.framed.length >= FRAMED_MAX) return null;
  const id = freeId('h', desk.framed, now);
  return { id, desk: { ...desk, framed: [...desk.framed, { id, title, day, ...(work ? { work } : {}) }] } };
};

/** The slips as the form lists them: the ones used last come first, then the rest, newest first. */
export const slipsInOrder = (slips: SavedSlip[]) =>
  [...slips].sort((a, b) => (b.last ?? '').localeCompare(a.last ?? '') || Number(b.id.slice(1)) - Number(a.id.slice(1)));

/** The notes as they hang: those with a day first, the soonest first, then the newest; the ones ticked off come last. */
export const notesInOrder = (notes: DeskNote[]) =>
  [...notes].sort((a, b) => Number(Boolean(a.done)) - Number(Boolean(b.done)) || `${a.due ?? '9999'}${a.at ?? ''}`.localeCompare(`${b.due ?? '9999'}${b.at ?? ''}`) || Number(b.id.slice(1)) - Number(a.id.slice(1)));

/** The notes whose day has come and that are not ticked off, the oldest first. */
export const notesDue = (notes: DeskNote[], today: string) => notesInOrder(notes).filter((n) => !n.done && n.due !== undefined && n.due <= today);

/** The notes whose time came after `from` and by `to`, in milliseconds (plan-2.1.md K52). */
export const notesRinging = (notes: DeskNote[], from: number, to: number) =>
  notes.filter((n) => { const t = n.due && n.at && !n.done ? momentOf(n.due, n.at) : NaN; return t > from && t <= to; });

/** A blank left in a saved slip: \u3010who for\u3011 or [who for]. */
const BLANK = /\u3010([^\u3010\u3011\n]{1,24})\u3011|\[([^[\]\n]{1,24})\]/g;

/** The blanks in a slip's words, each once, in the order they come. */
export const blanksOf = (words: string): string[] => [...new Set([...words.matchAll(BLANK)].map((m) => (m[1] ?? m[2]).trim()).filter(Boolean))];

/** The words with what was typed for each blank; one still empty stays a blank. */
export const fillBlanks = (words: string, values: Record<string, string>): string =>
  words.replace(BLANK, (whole, a?: string, b?: string) => values[(a ?? b ?? '').trim()]?.trim() || whole);

/** What a new slip starts from when an old commission is done again: its words, without its files or folder. */
export const againFrom = (form: SlipStart | undefined, title: string): SlipStart => ({
  want: form?.want || title,
  ...(form?.details ? { details: form.details } : {}), ...(form?.audience ? { audience: form.audience } : {}),
  ...(form?.template ? { template: form.template } : {}), ...(form?.layout ? { layout: form.layout } : {}), ...(form?.model ? { model: form.model } : {}), ...(form?.writeIn ? { writeIn: form.writeIn } : {}), ...(form?.look ? { look: form.look } : {}), ...(form?.musts?.length ? { musts: form.musts } : {}), ...(form?.sketch ? { sketch: true } : {}), ...(form?.sample ? { sample: true } : {}), ...(form?.capUsd ? { capUsd: form.capUsd } : {}), ...(form?.after ? { after: form.after } : {}),
});

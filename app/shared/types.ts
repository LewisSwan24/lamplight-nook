import type { Help } from './urgent';
import type { Comfort } from './comfort';
import type { Furnishings } from './furnish';
import type { TownDays } from './town';
import type { Todo } from './board';
import type { RoomId, SceneId } from './scenes';
import type { Cat, Food } from './cat';
import type { Plant, Pots } from './pots';
import type { Puzzles, Size } from './puzzle';
import type { Bake, Handiwork } from './handiwork';
import type { StepSaid } from './undo';
import type { Skipping } from './stones';
import type { Asked } from './asked';
import type { Present } from './birthdays';
import type { Fed, Seed } from './birds';
import type { FavourId } from './favours';
import type { Lantern, LanternAnswer, LanternKind } from './lanterns';
import type { MiniState } from './mini';
// Types shared by the main and renderer processes.
import type { GrowthId, WorkIcon } from './growth';
import type { TemplateId, TemplateLayout } from './templates';
import type { Shop } from './dispatch';
import type { WorkMarks } from './shelfmarks';
import type { Desk, DeskChange } from './desk';
import type { DiffRow } from './diff';
import type { Photo } from './album';
import type { Drinker, Mix, Poured } from './drinks';
import type { Match, Table } from './gomoku';
import type { Answer } from './letters';
import type { Portfolio } from './portfolio';
import type { Bond, Staffer } from './crew';
import type { Recalled } from './memories';
import type { StaffTeller } from './staffstories';
import type { ModelTier } from './models';
import type { WriteIn } from './writein';
import type { DateIn } from './datesin';
import type { CopiedSheet } from './copied';
import type { Papers } from './closing';
import type { LookId } from './looks';
import type { LooseFolder, SameFound, SortBy } from './folders';
import type { Look } from './manuscript';
import type { PrivateKind } from './private';
import type { Provider } from './providers';

/** Scene anchors: characters only move between these points. */
/** `cabinet` and `mailslot`: the filing cabinet beside the bookcase and the letter holder by the front door (road-to-1.3.md C8). */
export type AnchorId = 'door' | 'counter' | 'table' | 'board' | 'window' | 'shelf' | 'corner' | 'cabinet' | 'mailslot';

export type ActorId = 'adeng' | 'xiaoju' | 'laoshi' | 'qingdai' | 'xiaodou' | 'aqian' | 'xiaozhe' | 'xiaoding' | 'guiyi' | 'axin' | 'fangjie' | 'jianbo' | 'clinician' | 'teacher' | 'accountant' | 'cat';
/**
 * Neighbours who drop in now and then: Auntie Olive from the bakery, Axin the postman, and those the work brings (game/guests.ts):
 * since plan-1.6.md F1 also Old Ma from the noodle bar (`cook`) and Lin who lives upstairs (`lodger`), and since F2 Fern
 * from the flower shop (`florist`) and Mrs Wu from the residents' committee (`organizer`); since plan-1.8.md H1 Lele, who
 * has exams coming (`pupil`), since H5 Auntie Qin, who keeps her household's accounts (`bookkeeper`), and since H2
 * Duoduo's dad, who wanted a small game for his daughter (`dad`), since H3 Xiaosu, who edits a newsletter account
 * and needs a comic a week (`editor`), and since H4 Xiaoman's mum, who reads to him at bedtime (`mum`); since plan-2.0.md
 * J3 Uncle Page from the bookshop (`bookseller`), who has a story to tell.
 */
export const GUESTS = ['baker', 'postman', 'mechanic', 'granny', 'student', 'cook', 'lodger', 'florist', 'organizer', 'pupil', 'bookkeeper', 'dad', 'editor', 'mum', 'bookseller'] as const;
export type GuestId = (typeof GUESTS)[number];
/** Anyone who can say something in the shop. */
export type Speaker = ActorId | GuestId;

/** A raw SDK message, hook call or permission callback, recorded as-is. */
export type RawAgentEvent = {
  t: number;
  source: 'message' | 'hook' | 'permission' | 'decision' | 'runner';
  name: string;
  payload: unknown;
};

/** Where the API key comes from: saved in the app, the ANTHROPIC_API_KEY variable, or a dev-only subscription. */
export type KeySource = 'stored' | 'env' | 'subscription' | null;

/**
 * `debug` is true in development or with LAMPLIGHT_DEBUG=1; the debug panel and debug tasks need it.
 * `keyHint` shows the saved key masked (sk-ant-...abcd); the key itself never leaves the main process.
 */
export type EnvStatus = {
  hasApiKey: boolean; hasClaude: boolean; debug: boolean; keySource: KeySource; keyHint?: string;
  /**
   * The installed Claude Code's version, and how it compares with the one the shop was tried with
   * (app/main/claude-version.ts): `old` is worth an update, anything else is fine to use.
   */
  claudeVersion?: string; claudeCompat?: 'ok' | 'old' | 'newer' | 'unknown'; claudeTested?: string;
  /** The Microsoft Store build: the app does not run the remote installer itself, it only shows the steps. */
  store?: boolean;
  /** The official install command for this OS, shown when Claude Code is missing. */
  installCommand: string; platform: string;
};

/** What a letter to us is about: a problem with the app, or something the staff (the AI) made. */
export type Letter = { about: 'problem' | 'content'; diagnostics?: boolean; title?: string };

/** "Write to us": whether the mail program opened, the diagnostics file exported for it, or that the user cancelled the save. */
export type WriteResult = { opened: boolean; file?: string; cancelled?: boolean };

/** A new version of the shop, for the postman's letter: its number and what is new in it, line by line ("· " starts a list item). */
export type UpdateOffer = { version: string; notes: string[] };

/** The Store build's first open, when the installer build on the same computer has a shop: how many works it holds and what its ledger adds up to (road-to-1.1.md A2). */
export type MoveOffer = { works: number; spentUsd: number };

/** Saving a pasted key:`verified` is false when Anthropic could not be reached to check it. */
export type ProviderSaveResult =
  | { ok: true; verified: boolean; provider: Provider; hint?: string }
  | { ok: false; reason: 'missing' | 'shape' | 'scheme' | 'secret' | 'address' | 'key' | 'model' | 'storage' | 'file' };
export type KeySaveResult = { ok: true; verified: boolean; hint: string } | { ok: false; reason: 'format' | 'invalid' | 'storage' };

/**
 * What the user set up: how to address them, where commissions are saved, sound, and whether
 * the scene also shows what is really happening underneath (detailed mode).
 */
/** volume is 0-100 and covers both effects and music. budgetUsd caps what one run may spend (0 = no cap). */
export type Settings = Comfort & { name: string; /** The player's look in the shop, 1..AVATAR_COUNT (shared/avatars.ts). */ avatar: number; workRoot: string; onboarded: boolean; muted: boolean; detailed: boolean; volume: number; /** Text size, how long bubbles stay, the music beside the rest, high contrast and one plain font (plan-2.1.md K10, shared/comfort.ts). */ captions: boolean; reducedMotion: boolean; /** Fewer frames a second, for a slow computer or a battery (road-to-1.4.md D8). */ powerSaving: boolean; /** The counter opens the hand-in card first, not the slip (plan-1.8.md H8, Q-F11). */ handInFirst: boolean; /** Paired phones and computers on the home network may connect (docs/plan-1.5.md E1). */ lan: boolean; /** Its port, picked the first time it is switched on (0 until then). */ lanPort: number; notify: boolean; closeToTray: boolean; /** Open in the tray when the computer starts (road-to-1.2.md B6); never in the Store build. */ openAtLogin: boolean; /** In Explorer's "Send to" (plan-2.1.md K317); never in the Store build. */ sendTo: boolean; /** Scheduled commissions are paused, from the tray's menu (B6). */ schedulesPaused: boolean; /** Every connection is paused, from settings (road-to-1.3.md C6). */ connectionsPaused: boolean; /** A small window in the corner of the desktop while the shop is out of sight. */ mini: boolean; /** Look for new versions (never in the Store build); downloading still waits for the user. */ updates: boolean; /** Where the shop is (shared/scenes.ts). */ scene: SceneId; /** How each scene is furnished (shared/furnish.ts). */ furnish: Furnishings; /** Which model the staff work on (plan-1.6.md F6). */ modelTier: ModelTier; /** Where the work is sent (plan-1.6.md F7); never a key. */ provider: Provider; budgetUsd: number; /** The most all rounds may spend in a calendar month (0 = no cap; road-to-1.2.md B8). */ monthCapUsd: number; language: LanguageChoice };

/** The app's language: one of the locales, or whatever the system uses. Takes effect on restart. */
export type LanguageChoice = 'system' | 'zh-CN' | 'en';

/** The per-run caps offered in settings, in US dollars; 0 means no cap. */
export const BUDGET_CHOICES = [1, 3, 5, 10, 0] as const;
/** A slip's own cap (plan-2.1.md K203): one of the choices with a limit. */
export const slipCap = (v: unknown): number | undefined => BUDGET_CHOICES.find((c) => c > 0 && c === v);
/** The monthly caps offered in settings, smallest first; 0 means no cap. */
export const MONTH_CAP_CHOICES = [10, 20, 50, 100, 0] as const;
/** The caps a project may have, in US dollars; 0 means no cap, which is where every project starts. */
export const PROJECT_CAP_CHOICES = [0, 5, 10, 20, 50] as const;
/** What the staff remember about a project (B3): this many preferences at most, of so many characters; and how long "where the last round left off" may be. */
export const BRIEF_PREFS_MAX = 12;
export const BRIEF_PREF_CHARS = 120;
export const BRIEF_LAST_ROUND_CHARS = 500;
/** The most one talk with Adeng before a commission may cost, in US dollars, and the most the user may say in it (Q-B1). */
export const CONSULT_CAP_USD = 0.1;
export const CONSULT_MESSAGES = 10;

/** Pages the renderer may open in the browser (install guides and credits). */
export type ExternalLink = 'claudeSetup' | 'apiKeys' | 'billing' | 'limezu' | 'music';

/** costUsd is Claude Code's estimate of what the session has cost so far; spentThisRun is this run's share of it. */
/** A round left unfinished, as the card at opening lists it (road-to-1.2.md B7). */
export type PendingRound = { run: string; state: 'running' | 'queued' | 'stopped' | 'failed' | 'interrupted'; form: CommissionForm; title: string };

export type RunResult = { /** The round's run id (B5), for trying it again. */ run?: string; ok: boolean; recordingPath: string; workDir: string; error?: string; costUsd?: number; spentThisRun?: number; /** The agent's last reply on success. */ summary?: string; /** The technical reason, for the log. */ detail?: string;
  /** Input tokens the last result reported, cache reads and writes included. */ contextTokens?: number;
  /** A month or project cap stopped it (error monthCap or projectCap). */ cap?: BudgetNote;
  /** carryOn: stopped with work under way, so trying again carries it on once the cap allows. */ carryOn?: boolean;
  /** Caps this round took past eight tenths, said once each. */ budget?: BudgetNote[];
  /** What the stretch since Claude Code last reported cost, estimated from its tokens: it stopped before saying (B7). */ estimatedUsd?: number;
  /** The model Claude Code said it ran on (plan-1.6.md F6). */ model?: string;
  /** The web addresses this round searched or fetched, for checking a write-up's sources (road-to-1.3.md C7). */ seenUrls?: string[] };

/** Where a month's or a project's cap stands (road-to-1.2.md B8), with the project's title for a project cap. */
export type BudgetNote = { cap: 'month' | 'project' | 'person'; capUsd: number; spentUsd: number; leftUsd: number; project?: string; /** A person's own cap (E5): the device's name. */ person?: string };

/** A look at a work (K17): its main file's name, a picture of it as a data: address, and the lines of words in it. */
/** A line of a work changed by the user (plan-2.1.md K208): which one, what it said and what it says now. */
export type WordChange = { i: number; was: string; now: string };
/** `told`: goes along with the next commission still. */
export type RememberedAnswer = { q: string; a: string; title: string; date: string; told: boolean };
/** One work's share of it: how many, one of the lines, and why it was left as it was. */
export type Swapped = { id: string; n: number; line?: string; why?: 'busy' | 'locked' | 'stale' | 'gone' };
export type HalfDone = { file: string; at: number; picture?: string; words?: string[] };
export type Sorted = { changes: { text: string; who?: string }[]; questions: string[] };
/** Why a short talk about a work came to nothing. */
export type SideEnd = { end: 'cap' | 'trouble' | 'noKey' | 'noWords' };
/** A slip and the line it is on, as `linesIn` counts them. */
export type Fix = { i: number; line: string; was: string; now: string; why: string };
/** The neighbours who read a work for you, each with an eye of their own. */
export const READERS = ['granny', 'student', 'mechanic', 'editor', 'dad'] as const;
export type Reader = (typeof READERS)[number];
export type Reading = { says: string; stuck: { where: string; change: string }[] };
export type QA = { q: string; a: string };
export type Drawn = { cards: QA[] } | { questions: QA[]; gaps: string[] } | { line: string; paragraph: string; points: string[] } | { next: NextStep[] } | { claims: Claim[] } | { todo: ToDo[] } | { terms: QA[] };
/** Something a work says is to be done (plan-2.1.md K320): by whom and by when, as far as it says so. */
export type ToDo = { what: string; who?: string; due?: string };
/** Something in a work to be checked: `clash`: it says two things; `old`: it may have changed since; `source`: nobody says where it is from. */
export type Claim = { says: string; kind: 'source' | 'clash' | 'old'; why: string };
/** A commission that could follow a work, and what it would be good for. */
export type NextStep = { want: string; why: string; kind?: TemplateId };
export type DrawnKind = 'cards' | 'questions' | 'short' | 'next' | 'check' | 'todo' | 'terms';
export type WorkTable = { name: string; rows: string[][] };
/** A book of the user's own, as plain lines (plan-2.1.md K386). */
export type OwnBookPages = { title: string; by: string; chapters: { title: string; lines: string[] }[] };
/** One of a row of commissions: what is wanted, and the kind when it is known. */
export type AfterStep = { want: string; template?: TemplateId };
/** How many can follow the first. */
export const THEN_MOST = 5;
export type WorkPicture = { key: string; name: string; width: number; height: number; /** Small, to choose by. */ look: string };
/** How a change by hand went. */
export type HandChange = 'done' | 'busy' | 'locked' | 'stale' | 'gone';
/** What was changed by hand, when it was not the words. */
export type OwnHow = 'cells' | 'picture' | 'look' | 'alts' | 'offline' | 'contents';
/** A picture on a page with nothing said about it (plan-2.1.md K304), by its place among those. */
export type BarePicture = { i: number; look?: string };
export type WorkLook = { colours: { colour: string; times: number }[]; /** In per cent; none for a drawing. */ zoom?: number };
export type KeptAnswer = { key: string; day: string; old: boolean; value: unknown };
/** `left`: how many more may begin today; `gone`: the folder is not there. */
export type InboxState = { dir: string; slip: string; on: boolean; most: number; left: number; gone: boolean; /** The folder just picked is where the works land. */ clash?: true; done: { name: string; day: string }[] };
/** Something with a time that has come: a note or a habit by its id, an hour of the plan by when it begins (plan-2.1.md K446). `told`: the system has said it already. */
export type Rang = { of: 'note' | 'habit' | 'plan' | 'pill'; id: string; text: string };
export type Ring = { due: Rang[]; late: boolean; told: boolean };
export type MovedLast = { day: string; n: number; /** The name of the folder they were in. */ folder: string };
export type ComingUp = { day: string; time: string; title: string };
export type LinkSeen = { url: string; how: 'ok' | 'gone' | 'unsure' | 'unreached'; status?: number };
/** `n`: how many places on the page look the same way. */
export type HardToRead = { why: 'faint' | 'small'; text: string; n: number; ratio: number; size: number };
import type { NamedFile } from './newnames';
/** What a work can be saved as, to go on with by hand (plan-2.1.md K310). */
export type OfficeKind = 'docx' | 'pptx';
/** A cell as it is typed; `v` what a formula comes to (plan-2.1.md K323). */
export type SheetCell = { t: string; v?: string };
/** `fixed`: it has a chart or the like, and its cells are not changed by hand. */
export type WorkSheet = { name: string; fixed?: true; rows: { n: number; cells: SheetCell[] }[] };
export type CellChange = { s: number; row: number; col: number; was: string; now: string };
export type LookedOver = { good: string; changes: string[] } | { end: 'cap' | 'trouble' | 'noKey' | 'noPicture' };
/** One of the files in a work, by its place in the folder (plan-2.1.md K201). */
export type WorkFile = { name: string; size: number };
export type WorkPeek = { file: string; picture?: string; words: string[]; more: boolean };
/** The room each part of the shop takes, in bytes (K26); `oldBackups` is what clearing the backups would free. */
export type Room = { works: number; versions: number; pictures: number; backups: number; oldBackups: number; recordings: number; previews: number; logs: number };
/** A shop packed as one file (K16): whose it is, the day it was packed, its finished works, and whether their files are in it. */
export type MovingFile = { file: string; day: string; name: string; works: number; files: boolean };

/** Whitelisted API exposed to the renderer by the preload script. */
export type DataDamage = { notebook: 'restored' | 'lost' | 'missing' | null; settings: boolean; ledger: boolean };

export interface LamplightApi {
  envStatus(): Promise<EnvStatus>;
  getSettings(): Promise<Settings>;
  saveSettings(patch: Partial<Settings>): Promise<Settings>;
  /** Let the user pick the folder commissions are saved in; resolves with the new settings, or null if cancelled. */
  chooseWorkRoot(): Promise<Settings | null>;
  openWorkRoot(): Promise<void>;
  openLink(link: ExternalLink): Promise<void>;
  appVersion(): Promise<string>;
  /** The third-party license list built with the app; null if it is missing. */
  legalNotices(): Promise<string | null>;
  /** Restart the app (to switch language); false while a commission is running. */
  relaunch(): Promise<boolean>;
  /** Check and save the user's API key (encrypted on this computer). */
  saveApiKey(key: string): Promise<KeySaveResult>;
  /** Forget the saved API key. */
  clearApiKey(): Promise<void>;
  /** Choose where the work goes, with the key typed for it (plan-1.6.md F7): checked, then kept. */
  saveProvider(provider: Provider, key: string): Promise<ProviderSaveResult>;
  /** The kept key of a provider, by its last four characters; null when it has none. */
  providerKey(provider: Provider): Promise<string | null>;
  /** Save a diagnostics zip where the user chooses; resolves with its path, or null if cancelled. */
  exportDiagnostics(): Promise<string | null>;
  /** How much room the shop takes on this computer, in bytes, and clearing one of the parts it can do without (plan-2.1.md K26). */
  roomTaken(): Promise<Room>;
  clearRoom(what: 'recordings' | 'previews' | 'logs' | 'backups'): Promise<Room>;
  /** The whole shop as one file (plan-2.1.md K16): how big it would be, in bytes; saved where the user picks. */
  movingSize(): Promise<{ shop: number; works: number; tooBig: boolean }>;
  saveMoving(works: boolean): Promise<'saved' | 'cancelled' | 'busy' | 'failed'>;
  /** Pick such a file and look into it; null if cancelled. */
  pickMoving(): Promise<MovingFile | { why: 'notShop' | 'newer' } | null>;
  /** The shop in the file picked takes this one's place, and the app starts afresh; answers only if it could not. */
  moveShopIn(): Promise<'busy' | 'failed'>;
  /**
   * Open the user's mail program with a letter to us. `diagnostics` exports the zip first; `about: 'content'`
   * reports something the staff (the AI) made, naming the commission.
   */
  writeToUs(letter: Letter): Promise<WriteResult>;
  /** Put the Claude Code install command on the clipboard. */
  copyInstallCommand(): Promise<void>;
  /** Run the official Claude Code installer; true once Claude Code can be found. */
  installClaude(): Promise<boolean>;
  /** Estimated spend on commissions this calendar month, in US dollars. */
  spendThisMonth(): Promise<number>;
  /** What one commission costs on each model tier: the ledger's average, or the price table's guess (plan-1.6.md F6). */
  modelCosts(): Promise<Record<ModelTier, { usd: number; from: 'ledger' | 'table' }>>;
  /** Every month that cost anything, newest first. */
  /** `people` only for a month someone other than the owner spent in: `who` is '' for the owner, null for a removed device. */
  spendMonths(): Promise<{ month: string; usd: number; estimated?: number; commissions: number; people?: { who: string | null; usd: number }[] }[]>;
  /** This month's cap (0: none) and what has been spent under it. */
  monthBudget(): Promise<{ capUsd: number; spentUsd: number }>;
  /** The monthly cap, when it was set above the default on upgrading from what was spent before. Asking takes it: it is said once. */
  monthCapNews(): Promise<number | null>;
  /**
   * One line in a talk with Adeng before a commission (B4): a new talk when `id` is null. `files` are the files handed over
   * so far; only their names go to Claude.
   */
  consult(id: string | null, text: string, files: string[]): Promise<ConsultReply>;
  /** "Write it up as a slip": the slip from the talk, for the user to look over. */
  consultFinish(id: string): Promise<ConsultBrief>;
  /** What the talks with Adeng this month cost, and how many there were. */
  consultsThisMonth(): Promise<{ count: number; usd: number }>;
  /** The connections (road-to-1.3.md C4) and the kinds that can be added. */
  connections(): Promise<ConnectionsView>;
  /** "Connect" on a kind's authorisation card: the connection made, or null when the system cannot keep its secret safe. */
  /** Make a connection of this kind after its card said yes; `input` is what the card asked for (C5). */
  addConnection(kind: ConnectionKind, input?: { address?: string }): Promise<Connection | { error: SetupError } | null>;
  pauseConnection(id: string, on: boolean): Promise<boolean>;
  /** Disconnect: its secret and its settings are gone. */
  removeConnection(id: string): Promise<boolean>;
  /** The record of outside actions (road-to-1.3.md C6), oldest first. */
  actions(): Promise<ActionRecord[]>;
  /** Undo an outside action from its record: false when it cannot be (already undone, or not the shop's to remove). */
  undoAction(id: string): Promise<boolean>;
  /** Set the most a project may cost (one of PROJECT_CAP_CHOICES; 0 for none); false for a project or amount there isn't. */
  setProjectCap(id: string, usd: number): Promise<boolean>;
  runDebugTask(kind: 'hello' | 'subagents'): Promise<RunResult>;
  /** Pick the file to edit or the folder to tidy; null if cancelled. */
  chooseSource(template: CommissionTemplate): Promise<SourcePick | null>;
  /** Pick a folder of the user's own for the shop to work in; null if cancelled, an error if it can't be lent. */
  chooseLent(): Promise<SourcePick | null>;
  /** Keep or drop a repair's branch, from its review sheet (plan-1.8.md H9); the state it ends in. */
  decideRepair(id: string, keep: boolean): Promise<RepairSheet['state'] | null>;
  /** Files dragged onto the counter or the form (paths from pathsOf), or picked in a dialog when none are given. */
  handOver(paths: string[] | null, already: Material[]): Promise<HandOver>;
  /** The paths of files dropped on the page (the preload reads them; the page can't). */
  pathsOf(files: File[]): string[];
  startCommission(form: CommissionForm): Promise<RunResult>;
  /** Run a failed round again by its run id, continuing its session; null if there is none. */
  retryCommission(run?: string): Promise<RunResult | null>;
  /** Stop a round under way, or call one off that waits in the queue (B5), by its run id. */
  cancelCommission(run: string): Promise<void>;
  /** The rounds under way and waiting in the queue, whenever that changes (B5). */
  onRuns(cb: (runs: RunInfo[]) => void): () => void;
  /** Rounds left unfinished when the app last closed: crashed, stopped, failed or interrupted by a shutdown (B7). */
  pendingRounds(): Promise<PendingRound[]>;
  resumePending(run: string): Promise<RunResult | null>;
  dropPending(run: string): Promise<void>;
  answerDecision(answer: DecisionAnswer): Promise<boolean>;
  /**
   * Open a file or folder produced by the current commission (refused outside it). ok is false when refused; why says
   * an Office file was shown in its folder instead of opened, and why (road-to-1.3.md C1).
   */
  openOutput(path: string, how: 'open' | 'reveal'): Promise<{ ok: boolean; why?: NotOpened }>;
  /** Open source n of a round's research write-up in the browser (road-to-1.3.md C7); false when there is no such web address. */
  openSource(run: string, n: number): Promise<boolean>;
  /** What Adeng may bring up as this commission starts (from earlier commissions). */
  recallForCommission(form: CommissionForm): Promise<Recall>;
  /** What Adeng may bring up as a round of changes starts (what was asked last time). */
  recallForRevision(id: string): Promise<Recall>;
  /** What Adeng may bring up as the shop opens; each past commission is brought up only once. */
  recallOnOpen(): Promise<Recall>;
  /**
   * Add a note from a meeting to a round under way (B9: the one the meeting was called for), or to the first under way;
   * false if none is running or it has wrapped up.
   */
  addNote(text: string, run?: string, files?: string[]): Promise<boolean>;
  /** Everything in Adeng's notebook, for the user to read. */
  getMemory(): Promise<Memory>;
  /** What could not be read when the shop opened. Asking takes it: it is said once. */
  dataDamage(): Promise<DataDamage>;
  /** The Store build's first open: the installer build's shop to bring over, or null. Asking takes it: it is offered once a start. */
  moveInOffer(): Promise<MoveOffer | null>;
  /** The answer to that. Yes copies it over (the original stays where it is); false when the copy failed. */
  moveIn(yes: boolean): Promise<boolean>;
  /** False, with nothing changed, while a commission runs. */
  /** `everything`: with the notes, the accounts and the rest the user wrote for themselves. */
  clearMemory(everything: boolean): Promise<boolean>;
  /** Forget how the rounds went (the ledger page), keeping every work. */
  clearStats(): Promise<void>;
  /** Open the folder of a commission in the notebook; false if it is gone. */
  openCommissionFolder(id: string): Promise<boolean>;
  /** The shop's days and the works shelf. */
  shopState(): Promise<ShopState>;
  /** Open the main thing a finished commission made (or its folder); false if it is gone. */
  openWork(id: string): Promise<boolean>;
  /** What the user keeps on the counter: saved slips (plan-2.1.md K2) and the notes by the board (K4). */
  desk(): Promise<Desk>;
  /** Change it; null when the change made no sense, and nothing was written. */
  changeDesk(change: DeskChange): Promise<Desk | null>;
  /** A long piece of writing chosen by the user and counted (D6); null when none was chosen. */
  pickManuscript(): Promise<{ desk: Desk; look: Look } | { problem: 'too-big' | 'empty' | 'old' | 'macros' } | null>;
  /** One chosen before, counted again; null when its file is not there or cannot be read. */
  lookManuscript(id: string): Promise<{ desk: Desk; look: Look } | null>;
  /** Put a star, tags or a note on a finished work (plan-2.1.md K1); only what is given changes. False if there is no such work. */
  markWork(id: string, marks: WorkMarks): Promise<boolean>;
  /** A one-off story has been told; it won't come up again. */
  markTold(id: string): Promise<void>;
  markMet(id: GuestId): Promise<void>;
  /** A neighbour on the street has told the chapter they had waiting (road-to-1.4.md D4): the chapter, or null if none was. */
  tellStory(who: GuestId): Promise<number | null>;
  /** A member of staff has told the chapter of their own story they had waiting (plan-1.9.md I1). */
  tellStaffStory(who: StaffTeller): Promise<number | null>;
  /** The year's story has moved on the chapter that was waiting (plan-2.0.md J7): the chapter, or null if none was. */
  tellYear(): Promise<number | null>;
  /** The same for the second year's story (plan-2.1.md K6). */
  tellBand(): Promise<number | null>;
  /** And the third year's (plan-2.1.md K243). */
  tellLamps(): Promise<number | null>;
  /** And the fourth year's (plan-2.1.md K284). */
  tellFerry(): Promise<number | null>;
  /** And the fifth year's (plan-2.1.md K376). */
  tellCinema(): Promise<number | null>;
  /** A book off this computer, put among those being read (plan-2.1.md K386); null when none was chosen. */
  bringBook(): Promise<{ id: string; desk: Desk } | { error: 'cannot' | 'full' } | null>;
  /** One of them, opened from where it was; null when it is not there any more. */
  openOwnBook(id: string): Promise<OwnBookPages | null>;
  /** You lit the river lamps this evening (K250). */
  litLamps(): Promise<number | null>;
  /** A concert by the river sat through; false when today's is written down already. */
  hearConcert(tune: string): Promise<boolean>;
  /** The focus clock is over (plan-2.1.md K11): a system notice if the user is not looking at the shop. */
  focusNotice(what: string, turn?: 'rest' | 'back'): Promise<void>;
  /** A thing picked up off the river bank (plan-2.1.md K8): the first of its kind, one more, or null if it was gone. */
  pickUp(id: string, spot: number): Promise<'first' | 'more' | null>;
  /** A find given back to whoever lost it; false if it was already. */
  giveFindBack(id: string): Promise<boolean>;
  /** A bird on the street told right or seen again (plan-2.1.md K9). */
  seeBird(id: string): Promise<'first' | 'more' | null>;
  /** Miss Willow's letter answered with one of its replies (plan-2.1.md K24); null when none waits. */
  answerLetter(reply: number): Promise<Answer[] | null>;
  /** A neighbour's small favour (plan-2.1.md K46): taken on, done, or dropped. False when it cannot be. */
  favour(what: 'take' | 'done' | 'drop', id?: FavourId): Promise<boolean>;
  /** Done by hand in one of the shops (plan-2.1.md K65): a loaf, a round of letters in so many seconds, a radio. */
  /** A stone thrown on the river (plan-2.1.md K75): what is kept after it. */
  throwStone(skips: number): Promise<Skipping | null>;
  /** The day's question put to a neighbour (plan-2.1.md K105); null when it was asked already. */
  askNeighbour(who: GuestId): Promise<Asked | null>;
  /** Something for a neighbour's birthday (plan-2.1.md K125); false when it is not the day or was given already. */
  giveBirthday(who: GuestId, gave: Present): Promise<boolean>;
  /** A handful for the birds (plan-2.1.md K126); null when today's is out already. */
  feedBirds(seed: Seed): Promise<Fed | null>;
  handiwork(...done: ['bake', Bake] | ['sort', number] | ['radio']): Promise<Handiwork | null>;
  /** A sliding picture put back together in so many moves (plan-2.1.md K55). */
  solvedPuzzle(size: Size, moves: number): Promise<Puzzles | null>;
  /** The pots on the windowsill (plan-2.1.md K51): how they stand after it, null when it cannot be done. */
  tendPot(what: 'sow' | 'water' | 'pick' | 'dig', at: number, plant?: Plant): Promise<Pots | null>;
  /** A pat for Chestnut, and the day's bowl (plan-2.1.md K39): how the two of you get on after it. */
  patCat(): Promise<Cat>;
  feedCat(food: Food): Promise<Cat | null>;
  /** A lantern on the river with a wish, one a night, and what became of one that is back (plan-2.1.md K36); all of them after it. */
  floatLantern(kind: LanternKind, wish: string): Promise<Lantern[] | null>;
  answerLantern(day: string, answer: LanternAnswer): Promise<Lantern[] | null>;
  /** The five in a row board after a move, or cleared with null (plan-2.1.md K23). */
  setGomoku(match: Match | null): Promise<Table | null>;
  /** A drink mixed at the counter, handed to one of the staff (plan-2.1.md K21); null if they had one today. */
  pourDrink(mix: Mix, who: Drinker): Promise<Poured | null>;
  /** A neighbour bought the flowers in this vase of the flower shop's stand (plan-2.0.md J12). */
  sellFlower(slot: number, who: GuestId): Promise<void>;
  /** A book from the bookshop's catalogue taken home (plan-2.0.md J13); none while another is out. */
  borrowBook(book: string): Promise<void>;
  /** Uncle Page has taken the borrowed book back. */
  returnBook(): Promise<void>;
  /** A bouquet of today's flowers taken home (plan-2.0.md J28): false if it cannot be made, or today's is made. */
  arrangeBouquet(flowers: string[], vase: string): Promise<boolean>;
  placeMapPiece(piece: number): Promise<boolean>;
  catchFish(fish: string): Promise<'first' | 'more' | null>;
  /** A constellation found through the belfry's telescope (plan-2.0.md J46): true the first time. */
  spotStars(id: string): Promise<boolean>;
  /** The wilted bunch at home pressed (plan-2.0.md J40): the kinds pressed, or null. */
  pressBouquet(): Promise<string[] | null>;
  /** Fern presses a wilting stem from her stand for you (J40): its kind, or null if not today. */
  fernPress(): Promise<string | null>;
  /** An evening at the book club on its empty stool (plan-2.0.md J42): false if not written. */
  sitClub(answer: string, book: string | null): Promise<boolean>;
  /** Auntie Olive's bag of crusts for the ducks (plan-2.0.md J35): today's, or null if given today already. */
  takeCrusts(): Promise<{ day: string; left: number } | null>;
  /** A handful scattered on the river (J35): how many are left, or null if there were none. */
  scatterCrust(): Promise<number | null>;
  /** One thing taken home from a stall at the night market (plan-2.0.md J19) on the shop clock's `day`: the list, or null if not this festival. */
  buyAtMarket(stall: string, holiday: string, day: string): Promise<{ day: string; holiday: string; stall: string }[] | null>;
  /** A picture of the street kept in the town's record's album (plan-2.0.md J23), as base64 PNG; the album, or null. */
  savePhoto(photo: Photo, png: string): Promise<Photo[] | null>;
  /** One of the user's own pictures torn out (plan-2.1.md K14). */
  dropPhoto(id: string): Promise<boolean>;
  /** A picture (its PNG) or a text pasted on the slip, made into a file to hand over (plan-2.1.md K41). */
  /** `name`: what to call the file, for words that have a name of their own (plan-2.1.md K417). */
  pasteMaterial(data: Uint8Array | string, already: Material[], name?: string): Promise<HandOver>;
  /** Words on the clipboard, or saved as a Markdown file where the user picks (plan-2.1.md K20); false if they cancel. */
  copyText(text: string): Promise<void>;
  /** A picture, as a data URL, onto the clipboard (plan-2.1.md K360). */
  copyPicture(png: string): Promise<boolean>;
  saveText(text: string, name: string, kind?: 'md' | 'json' | 'csv' | 'vcf'): Promise<boolean>;
  /** Copies of the shop made by itself (plan-2.1.md K64): how it is set up, how often (in days, 0 for never), where to, and one now. */
  /** A second copy of every finished work (plan-2.1.md K112): the folder, and whether it is on. */
  extraCopyView(): Promise<ExtraCopyView>;
  setExtraCopy(on: boolean): Promise<ExtraCopyView>;
  chooseExtraFolder(): Promise<ExtraCopyView | null>;
  backupView(): Promise<BackupView>;
  setBackupEvery(every: number): Promise<BackupView>;
  chooseBackupFolder(): Promise<BackupView | null>;
  backupNow(): Promise<{ how: 'saved' | 'busy' | 'failed'; view: BackupView }>;
  /** Notes, days counted down to and scheduled commissions as a calendar file (plan-2.1.md K58): how many, null if put off. */
  saveCalendar(): Promise<number | null>;
  /** A picture (a data: address) saved where the user picks; false if they cancel. */
  exportPicture(png: string, name: string): Promise<boolean>;
  /** A picture from the album as a data URL, or null. */
  readPhoto(file: string): Promise<string | null>;
  /** A neighbour writes their line in the guestbook on the counter (plan-2.0.md J47): the line, or null if not today. */
  signGuestbook(who: string): Promise<import('./guestbook').GuestbookEntry | null>;
  /** The year's review (plan-2.0.md J24), once the year's story is told; null before. */
  yearReview(): Promise<import('./review').YearReview | null>;
  /** The review saved as a web page where the user picks, named `name`; whether it was. */
  exportReview(html: string, name: string): Promise<boolean>;
  /** A festival order made up, and one collected, at the flower shop (plan-2.0.md J38). False if it cannot be. */
  makeOrder(who: string): Promise<boolean>;
  takeOrder(who: string): Promise<boolean>;
  sendBouquet(flowers: string[], vase: string, to: string): Promise<boolean>;
  thankGift(to: string): Promise<boolean>;
  sellBook(who: string, book: string | null): Promise<boolean>;
  /** Unpackaged builds only: move the shop's clock (main/clock.ts), for the simulations. */
  debugClock(at: string): Promise<void>;
  /** The home-network connection (docs/plan-1.5.md E1): where it listens and the paired devices. */
  lanState(): Promise<LanState>;
  /** A new device to pair: the address with its key, and a QR code of it (SVG). */
  lanPair(): Promise<{ url: string; svg: string } | null>;
  lanRemove(id: string): Promise<LanState>;
  /** What a device may do, and what its person may spend in a month (E5). */
  lanSetRole(id: string, role: LanRole): Promise<LanState>;
  lanSetSees(id: string, sees: LanSees): Promise<LanState>;
  lanSetCap(id: string, usd: number): Promise<LanState>;
  /** Whether a paired device may see and tick the notes (plan-2.1.md K312). */
  lanSetSchool(id: string, on: boolean): Promise<LanState>;
  /** Whether it may keep the works it sees, as files (D43). */
  lanSetTake(id: string, on: boolean): Promise<LanState>;
  lanSetBookings(id: string, on: boolean): Promise<LanState>;
  /** The numbers written down each day, blood pressure and weight among them (docs/clinic.md). */
  lanSetNumbers(id: string, on: boolean): Promise<LanState>;
  lanSetPills(id: string, who: string | null): Promise<LanState>;
  lanSetHome(id: string, on: boolean): Promise<LanState>;
  lanSetName(id: string, name: string): Promise<LanState>;
  lanSetNotes(id: string, on: boolean): Promise<LanState>;
  /** A postcard of the shop (docs/plan-1.5.md E3), saved where the user picks: true once saved, false if cancelled. */
  sendPostcard(): Promise<boolean>;
  /** A postcard to look at, picked by the user: 'open' once its window is up, why not otherwise, null if cancelled. */
  openPostcard(): Promise<'open' | 'big' | 'notPostcard' | 'broken' | null>;
  /** The postcards the post office keeps on its wall (plan-1.6.md F2), newest first: who sent each and where their shop is. */
  keptPostcards(): Promise<{ name: string; home: SceneId }[]>;
  /** Every postcard ever opened, oldest first, with the day it came (plan-2.0.md J8), for the town's record. */
  receivedPostcards(): Promise<{ name: string; home: SceneId; date: string | null }[]>;
  /** Look at a kept postcard again, by its place on the wall: false if there is none there. */
  openKeptPostcard(i: number): Promise<boolean>;
  /** A work's folder was moved: ask where it is now. 'wrong' means its main file isn't in the folder picked; 'taken' that another work is there. */
  relinkWork(id: string): Promise<'found' | 'wrong' | 'broad' | 'taken' | 'cancelled'>;
  /** Change finished work in its own folder, continuing where the staff left off. */
  reviseCommission(req: ReviseRequest): Promise<RunResult>;
  /** Put back the work as it was before the last round of changes; false if there is no such copy. */
  restorePrevious(id: string): Promise<boolean>;
  /**
   * Undo a commission done in the user's own folder: their files back as they were, the new ones gone. Resolves with
   * what could not be put back because a link leads out of the folder (empty when all went back); null if nothing to undo.
   */
  /** 'held': one of the files is open in another program, and nothing was done. */
  undoWork(id: string): Promise<string[] | 'held' | null>;
  /** Save a finished work as a file where the user picks: its files in a zip, or its page as a PDF. Nothing is sent anywhere. */
  /** How a work on the shelf can be shared (E2): its formats, the one that suits it first, and the cloud folders it can go into. */
  shareOptions(id: string): Promise<ShareOptions | null>;
  /** Made ready to be dragged or copied (D41): what the file is called and how large it is. */
  prepareWork(id: string, as: ShareFormat): Promise<OnItsWay>;
  /** Put on the clipboard as a file, to be pasted into a message. */
  copyWork(id: string, as: ShareFormat): Promise<OnItsWay>;
  /** Begins dragging it out of the window; only what was made ready. */
  dragWork(id: string, as: ShareFormat): void;
  /** Share a work as one file: saved where the user picks, or into a connected cloud folder (`cloud`, its id). */
  shareWork(id: string, as: ShareFormat, cloud?: string): Promise<ShareResult>;
  /** A page saved so that it opens only with this password (plan-2.1.md K239). */
  shareLocked(id: string, password: string): Promise<ShareResult>;
  /** Several works in one zip where the user picks (plan-2.1.md K42): how many, or null if they cancel. */
  packWorks(ids: string[]): Promise<number | null>;
  /** A small picture of a work (plan-2.1.md K29); null when it has none. */
  workThumb(id: string): Promise<string | null>;
  /** Where the main files of these works are, to hand over with the next commission (plan-2.1.md K19). */
  workFiles(ids: string[]): Promise<string[]>;
  /** The finished works with these words in their main file, and the line they are in (plan-2.1.md K18); null when a newer question came first. */
  searchInside(query: string): Promise<{ id: string; line: string }[] | null>;
  /** A look at a finished work without opening it (plan-2.1.md K17); null when its file is gone. */
  peekWork(id: string): Promise<WorkPeek | null>;
  /** A work or a picture from the album framed for the home wall (plan-2.1.md K15); `blank`: it has nothing to see. */
  frameWork(id: string): Promise<'hung' | 'full' | 'gone' | 'blank'>;
  framePhoto(file: string, title: string): Promise<'hung' | 'full' | 'gone'>;
  /** A framed picture as a data: address; null when it is gone. */
  framedPicture(id: string): Promise<string | null>;
  /** A small picture the user drew (plan-2.1.md K115), framed for the home wall. */
  frameDrawing(png: string, title: string): Promise<'hung' | 'full'>;
  /** Several works bound into one web page (plan-2.1.md K13), saved where the user picks. */
  savePortfolio(book: Portfolio): Promise<ExportResult>;
  /** The project board (B2): every project, latest touched first. */
  projectBoard(): Promise<ProjectRow[]>;
  /** A project's timeline, one row per round; null for a project there isn't. */
  projectTimeline(id: string): Promise<ProjectTimeline | null>;
  /** Open a round's version from a copy made for looking at; the project's folder is not touched. False if it is gone. */
  openVersion(id: string, round: number): Promise<boolean>;
  /** What changed between two rounds of a project (plan-2.1.md K12): its files, and inside one; null if a version is gone. */
  compareRounds(id: string, a: number, b: number): Promise<FileChange[] | null>;
  compareFile(id: string, a: number, b: number, rel: string, source: boolean): Promise<FileComparison | null>;
  /** Go back to a round's version, keeping what is there now first: one more round on the timeline. False if it can't. */
  revertProject(id: string, round: number): Promise<boolean>;
  /** A new project in a new folder from a round's version; its id, or null (a lent folder, or the version is gone). */
  forkProject(id: string, round: number): Promise<string | null>;
  /** Put a project away on the board, or take it out again. */
  archiveProject(id: string, on: boolean): Promise<boolean>;
  /** Keep what the user changed in "what the staff remember" (B3). False for a project there isn't, or not a brief. */
  saveBrief(id: string, brief: ProjectBrief): Promise<boolean>;
  /** "Forget this project": the staff remember nothing of it, and pick up no earlier session. */
  forgetProject(id: string): Promise<boolean>;
  /** "Do it regularly" on a project (B6): the schedule kept, or null when a one-off's time has gone by. */
  saveSchedule(project: string, want: string, every: ScheduleEvery): Promise<Schedule | null>;
  removeSchedule(id: string): Promise<boolean>;
  /** A schedule changed, rested or taken up again, its next time left out, or done now as well (plan-2.1.md K223). */
  changeSchedule(id: string, change: ScheduleChange): Promise<boolean>;
  /** A commission put down for later (plan-2.1.md K196), at a local time; false when that has passed. */
  laterCommission(form: CommissionForm, at: string): Promise<boolean>;
  laterList(): Promise<LaterWork[]>;
  /** Started now instead of at its time. */
  laterNow(id: string): Promise<void>;
  /** The files in a finished work, and one of them opened, or shown in its folder when it is not of a kind that is safe to open. */
  filesInWork(id: string): Promise<WorkFile[]>;
  openWorkFile(id: string, name: string, how: 'open' | 'reveal'): Promise<boolean>;
  /** The lines of a work's main file that can be changed by hand; null when it is of another kind. */
  workLines(id: string): Promise<string[] | null>;
  changeWords(id: string, changes: WordChange[]): Promise<'done' | 'busy' | 'locked' | 'stale' | 'gone'>;
  /** A question about a finished work, answered from what is in it (plan-2.1.md K209). */
  /** Several at once (plan-2.1.md K238) are answered for together. */
  /** Whom to call where this computer is, or null when that is not known (shared/urgent.ts). */
  helpNumbers(): Promise<Help | null>;
  askWork(id: string | string[], question: string): Promise<{ reply: string } | { end: 'cap' | 'trouble' | 'noKey' | 'noWords' }>;
  /** A work's page or picture sent to a printer (plan-2.1.md K211); null when it is of a kind that its own program prints. */
  printWork(id: string): Promise<boolean | null>;
  /** What the user has answered the staff before (plan-2.1.md K214), and one of those changed or, with null, forgotten. */
  remembered(): Promise<RememberedAnswer[]>;
  rememberAs(q: string, a: string | null): Promise<RememberedAnswer[]>;
  /** A page as it looks on a phone, from top to bottom (plan-2.1.md K221); null when the work is no page. `over`: how much wider than the phone it is. */
  phoneLook(id: string): Promise<{ picture: string; over: number } | null>;
  /** Numbers in files handed over that their owner may not mean to hand on (plan-2.1.md K222), and a copy of one with them starred. */
  privateBits(paths: string[]): Promise<PrivateBits[]>;
  maskMaterial(path: string): Promise<Material | null>;
  /** Every picture in a work, saved as one zip (plan-2.1.md K225): how many, 0 for none, null when the user put the dialog away. */
  takePictures(id: string): Promise<number | null>;
  /** What the staff would be sent for a slip as it stands (plan-2.1.md K226); nothing is started. */
  previewSlip(form: CommissionForm): Promise<string>;
  /** Iris on how a finished work looks, from its picture (plan-2.1.md K237): one thing that works and up to four changes. */
  lookOver(id: string): Promise<LookedOver>;
  /** The days to come and the things to do written in a work (plan-2.1.md K240); null when its words cannot be read. */
  datesInWork(id: string): Promise<DateIn[] | null>;
  /** What the staff copied off the photos handed over, and those photos to hold it against (docs/copied.md); null for any other work. */
  /** What was copied off photos for the accounts, work by work, and a month put in a folder of its own (closing.ts): null when no place was picked. */
  monthPapers(): Promise<Papers>;
  handOverMonth(month: string): Promise<{ name: string; /** Works whose photos are gone. */ missing: number } | 'trouble' | null>;
  copiedIn(id: string): Promise<(CopiedSheet & { pictures: { name: string; data: string }[] }) | null>;
  /** The works whose files are no longer where they were, and all of them looked for under one folder the user picks (plan-2.1.md K241). */
  lostWorks(): Promise<string[]>;
  findLostWorks(): Promise<{ found: number; left: number } | null>;
  /** How often some words are in each of these works, and with `to` changed for it everywhere (plan-2.1.md K246). */
  swapWords(ids: string[], find: string, to: string | null): Promise<Swapped[]>;
  /** Every finished work looked over by the shop (plan-2.1.md K247): those with something to say. */
  checkShelf(): Promise<{ id: string; checked: Checked[] }[]>;
  /** Files the user made before, picked and put on the shelf as works of their own (plan-2.1.md K249): how many, null when put away. */
  shelveFiles(): Promise<number | null>;
  /** What a round under way has made so far (plan-2.1.md K251): its picture or first lines, or null when there is nothing to see yet. */
  halfDone(run: string): Promise<HalfDone | null>;
  /** What other people wrote about a work, sorted into changes and questions (plan-2.1.md K253). */
  sortFeedback(id: string, said: string): Promise<Sorted | SideEnd>;
  /** Slips of the pen in a work (plan-2.1.md K254); `byHand`: they can be put right in the file without a round. */
  proofread(id: string): Promise<{ fixes: Fix[]; byHand: boolean } | SideEnd>;
  /** A neighbour reads a work and says where they got lost (plan-2.1.md K255). */
  neighbourReads(id: string, who: Reader): Promise<Reading | SideEnd>;
  /** Something drawn out of a work by reading it (plan-2.1.md K256 to K258). */
  drawFrom(id: string, what: DrawnKind): Promise<Drawn | SideEnd>;
  /** The tables in a work, and one of them saved as CSV (plan-2.1.md K259). */
  tablesOf(id: string): Promise<WorkTable[]>;
  saveTable(id: string, i: number): Promise<ExportResult>;
  /** What is set to be done by itself before the month is out (plan-2.1.md K260), and about what it comes to. */
  setAhead(): Promise<{ n: number; usd: number }>;
  /** A big commission taken apart into steps that follow each other (plan-2.1.md K263). */
  splitWant(want: string, details: string): Promise<{ steps: AfterStep[] } | SideEnd>;
  /** The pictures in a work, and one of them changed for a file of the user's own (plan-2.1.md K271); null when they put the dialog away. */
  swappablePictures(id: string): Promise<WorkPicture[]>;
  swapPicture(id: string, key: string): Promise<HandChange | null>;
  /** The colours a page is made with, changed by hand (plan-2.1.md K272); null when it is no page. */
  workLook(id: string): Promise<WorkLook | null>;
  changeLook(id: string, to: Record<string, string>, zoom?: number): Promise<HandChange>;
  /** What a work was made from: the files handed over with its slip, as the shop kept them (plan-2.1.md K273). */
  handedOver(id: string): Promise<string[]>;
  /** What was said about a work before (plan-2.1.md K276); `old`: it has changed since. */
  keptAnswers(id: string): Promise<KeptAnswer[]>;
  dropAnswer(id: string, key: string): Promise<void>;
  /** The folder whose new files are made into something by themselves (plan-2.1.md K278). */
  inbox(): Promise<InboxState>;
  setInbox(change: { slip?: string; on?: boolean; most?: number }): Promise<InboxState>;
  /** Asks which folder; as it was when the dialog is put away. */
  chooseInbox(): Promise<InboxState>;
  /** The regular and the booked jobs still to come before a day, YYYY-MM-DD (plan-2.1.md K281); at most a year ahead. */
  comingUp(before: string): Promise<ComingUp[]>;
  /** All the words of a work, a line each (plan-2.1.md K283); null when there are none to read. */
  readWork(id: string): Promise<string[] | null>;
  /** One work saved as many, a row each, into a new folder where the user says (plan-2.1.md K286): how many, or null when nothing was saved. */
  /** The user's own file to be made into many (D7), and the words in it. */
  pickOwnTemplate(): Promise<{ name: string; lines: string[] } | { problem: 'too-big' | 'empty' | 'old' | 'macros' } | null>;
  /** `id` null: the user's own file, the one chosen last. */
  manyOut(id: string | null, finds: string[], rows: string[][]): Promise<number | null>;
  /** Whether the web addresses in a work still open (plan-2.1.md K288): how many there are, and what each answered. */
  linksIn(id: string): Promise<number>;
  checkLinks(id: string): Promise<LinkSeen[] | null>;
  /** Words on a finished page that are too faint or too small (plan-2.1.md K289); null for one that could not be drawn. */
  hardToRead(id: string): Promise<HardToRead[] | null>;
  /** A work read into a sound file where the user says (plan-2.1.md K290); null when put away. */
  recordWork(id: string): Promise<'done' | 'noVoice' | 'trouble' | null>;
  /** Many pictures into one folder (plan-2.1.md K298): the folder picked, each written, and the folder shown. */
  picturesInto(): Promise<boolean>;
  pictureInto(data: string, name: string): Promise<boolean>;
  picturesDone(): Promise<void>;
  /** The tables in a file that is picked (plan-2.1.md K299); null when none was. */
  /** `old`: an office file nothing here can open. */
  tablesFrom(): Promise<{ name: string; tables: WorkTable[]; old?: true } | null>;
  /** Files to be given new names (plan-2.1.md K300), the new names in the same order, and the old ones back. */
  pickToRename(): Promise<NamedFile[] | null>;
  renameFiles(names: string[]): Promise<'done' | 'taken' | 'trouble'>;
  renameBack(): Promise<'done' | 'taken' | 'trouble'>;
  /** What was last renamed and what was last sorted, if it can still be put back (plan-2.1.md K451). */
  movedLast(): Promise<{ rename: MovedLast | null; sort: MovedLast | null }>;
  /** How much lighter a work could be with its pictures made smaller (plan-2.1.md K302), in bytes; and that done. */
  slimLook(id: string): Promise<{ n: number; was: number; now: number } | null>;
  slimWork(id: string): Promise<HandChange>;
  /** Pictures on a work's page with nothing said about them (plan-2.1.md K304), and words for them; none for one that is only there for its looks. */
  barePictures(id: string): Promise<BarePicture[]>;
  sayPictures(id: string, words: { i: number; text: string }[]): Promise<HandChange>;
  /** How many things a work's page fetches from the web (plan-2.1.md K305), and those brought into its folder. */
  fromTheWeb(id: string): Promise<number>;
  bringHome(id: string): Promise<{ how: HandChange; got: number; missed: string[] }>;
  /** How many headings a long page has that could be listed at its top (plan-2.1.md K306); none when it has such a list. */
  headings(id: string): Promise<number>;
  addContents(id: string): Promise<HandChange>;
  saveAsOffice(id: string, kind: OfficeKind): Promise<ExportResult>;
  /** The cells of a table that is a work, and some of them changed by hand (plan-2.1.md K323); 'formula' for one that may not go in. */
  workSheets(id: string): Promise<WorkSheet[]>;
  changeCells(id: string, changes: CellChange[]): Promise<HandChange | 'formula'>;
  /** What is written on a photograph (plan-2.1.md K324), and what was hard to read; `noWords` when there is nothing. */
  copyOut(picture: string): Promise<{ text: string; unsure: string[] } | SideEnd>;
  /** What is at an address, kept as a material (plan-2.1.md K326); 'empty' for a page that says nothing by itself. */
  pageMaterial(address: string, already: Material[]): Promise<HandOver | 'empty' | null>;
  /** A tune written in the shop, kept as a WAV file (plan-2.1.md K328). */
  saveSound(sound: Uint8Array, name: string): Promise<boolean>;
  /** The screen the shop is on, as it looks without the shop's window (plan-2.1.md K340); null if it cannot be taken. */
  shotOfScreen(): Promise<string | null>;
  /** A folder picked and looked through for files it has twice (plan-2.1.md K341), and those picked out put in the recycle bin: which went. */
  lookForSame(): Promise<SameFound | null>;
  dropSame(paths: string[]): Promise<string[]>;
  /** A folder whose loose files are to be sorted (plan-2.1.md K342), sorted, and put back; `broad` for one that is not a person's to sort. */
  folderToSort(): Promise<LooseFolder | 'broad' | null>;
  sortFolder(by: SortBy): Promise<{ went: number; stayed: number }>;
  sortFolderBack(): Promise<{ went: number; stayed: number }>;
  /** A waiting round put at the front of the line (plan-2.1.md K195). */
  firstInLine(run: string): Promise<boolean>;
  /** How a scheduled round ended (B6): the page shows its card as for a round the user started. */
  onScheduled(cb: (r: RunResult & { title: string }) => void): () => void;
  /** A notice about a finished round was clicked: its result card, again if it was put away. */
  onOpenResult(cb: (run: string) => void): () => void;
  onRawEvent(cb: (e: RawAgentEvent) => void): () => void;
  onAiEvent(cb: (e: AiEvent) => void): () => void;
  onDecision(cb: (r: DecisionRequest) => void): () => void;
  /** A request was answered on a paired phone first (docs/plan-1.5.md E4): its card is put away. */
  onDecisionSettled(cb: (s: { id: string }) => void): () => void;
  onResult(cb: (r: CommissionResult) => void): () => void;
  /** A finished round's thumbnail, which comes a moment after its result card (road-to-1.3.md C1). */
  onResultPreview(cb: (p: { run: string; png: string }) => void): () => void;
  /** The corner window (plan.md R3): its current state, updates to it, and bringing the shop back. */
  miniState(): Promise<MiniState>;
  onMiniState(cb: (s: MiniState) => void): () => void;
  /** Files let go over the corner window (plan-2.1.md K71), and the shop told of them. */
  dropOnMini(paths: string[]): Promise<void>;
  onDroppedOnMini(cb: (paths: string[]) => void): () => void;
  /** A page the shop wrote, saved as a PDF (plan-2.1.md K90); false when no place was picked. */
  printPage(html: string, name: string): Promise<boolean>;
  /** Timers that are over (plan-2.1.md K85), by name; null when the notice about them was clicked. */
  /** It is time to look up (plan-2.1.md K114), after so many minutes. */
  onEyeRest(cb: (minutes: number) => void): () => void;
  /** A notice was clicked that belongs to one of the finder's things. */
  onOpenThing(cb: (id: string) => void): () => void;
  onTimerRing(cb: (names: string | null) => void): () => void;
  /** A note's time has come (plan-2.1.md K52): its words, or null when the notice of it was clicked. */
  onNoteRing(cb: (ring: Ring) => void): () => void;
  /** The corner window is to take a note down (plan-2.1.md K48), and it has, or was told never mind. */
  onMiniWrite(cb: () => void): () => void;
  miniWrote(): Promise<void>;
  /** The desk as another of the app's windows left it (plan-2.1.md K27). */
  /** The user's own words blurred while someone looks on (plan-2.1.md K338), until it is lifted or the shop closes; whether they are. */
  cover(on?: boolean): Promise<boolean>;
  onCovered(cb: (on: boolean) => void): () => void;
  onDesk(cb: (desk: Desk) => void): () => void;
  /** Something was taken off the desk (plan-2.1.md K77), and putting the last such thing back. */
  onDeskGone(cb: (step: StepSaid) => void): () => void;
  steps(): Promise<StepSaid[]>;
  takeBack(id?: number): Promise<StepSaid | null>;
  showShop(): Promise<void>;
  /** Move the shop to another scene: saves it and reloads the page; false while a commission runs. */
  moveScene(scene: SceneId): Promise<boolean>;
  /** A new version is out (road-to-1.1.md A1): the postman brings the letter. */
  onUpdate(cb: (offer: UpdateOffer) => void): () => void;
  /** The user said "update": fetch it, to go in when the shop closes. False if it could not be fetched. */
  downloadUpdate(): Promise<boolean>;
}

/** Ready-made kinds of commission on the form; each shapes the prompt and what the shop prepares (shared/templates.ts). */
export type CommissionTemplate = TemplateId;

/**
 * The commission form: what the user wants, any particulars, who it's for.
 * source: the file to edit or the folder to tidy, as picked in the main process's dialog.
 * materials: files the user handed over (dropped or picked); copies go into the commission folder.
 * inPlace: a folder of the user's own to work in instead of a new one (road-to-1.1.md A6), picked in the main process's dialog.
 */
/**
 * `consult`: the talk with Adeng the slip came out of (B4), to go on the project once it is handed in.
 * `connections`: the connections ticked under "this one may use" (road-to-1.3.md C4); none unless the user ticks one.
 */
export type CommissionForm = { want: string; details?: string; audience?: string; demo?: boolean; template?: CommissionTemplate;
  /** One of the template's own layouts, picked on the slip (plan-1.8.md H6); absent: the plain one. */
  layout?: TemplateLayout; source?: string; materials?: string[]; inPlace?: string; consult?: string; connections?: string[];
  /** The model this one commission runs on, changed on the slip (plan-1.6.md F6); absent: the one in settings. */
  model?: ModelTier;
  /** The language its files are written in, picked on the slip (plan-2.1.md K187); absent: the shop's own. */
  writeIn?: WriteIn;
  /** How it should look, picked on the slip (plan-2.1.md K235). */
  look?: LookId;
  /** What must be in it, a line each (plan-2.1.md K190). */
  musts?: string[];
  /** Only a small piece of it, to see how it will turn out (plan-2.1.md K267). */
  sample?: boolean;
  /** Another to begin by itself once this one is done, with this one's main file as its material (plan-2.1.md K207). */
  /** Whose wish it was, when a neighbour asked for it (plan-2.1.md K265). */
  neighbour?: GuestId;
  after?: AfterStep & { /** And the ones after that, in order (plan-2.1.md K263). */ then?: AfterStep[] };
  /** The most this commission may spend a round, in place of the setting (plan-2.1.md K203). */
  capUsd?: number;
  /** Hear what they mean to do before they start (plan-2.1.md K194). */
  sketch?: boolean;
  /** What each of the materials is, by its place in the list (plan-2.1.md K192). */
  materialNotes?: string[];
  /** Handed in from a paired device on the home network (docs/plan-1.5.md E5): which one. Absent: the owner, at the desk. */
  by?: { id: string; name: string } };

/**
 * What a tool of the shop's own (an in-process `nook-*` MCP server, road-to-1.3.md C4) may do, which sets how it is asked:
 * read only reads; make only makes new files in the commission folder; outside changes something outside it that can be
 * undone; final cannot be undone (none in 1.3).
 */
export type ToolKind = 'read' | 'make' | 'outside' | 'final';
/** The kinds of connection. `test` exists only in a development build, for the simulated runs. */
export type ConnectionKind = 'folder' | 'calendar' | 'maildraft' | 'test';
/** A connection the user made, as kept in connections.json: never its secret, which is in connections.bin. */
export type Connection = {
  /** k<time>, and only that shape: it names an MCP server. */
  id: string;
  kind: ConnectionKind;
  label: string;
  /** YYYY-MM-DD */
  added: string;
  lastUsed?: string;
  config: Record<string, string | number | boolean>;
  hasSecret?: boolean;
  paused?: boolean;
};
/** The authorisation card of a kind of connection: what it can read, what it can do (and whether that can be undone), what it never does, and how to end it. */
export type Grant = {
  reads: string[];
  does: { what: string; undo: 'yes' | 'no' }[];
  never: string[];
  disconnect: string;
};
/** A kind of connection the shop can make now, with its card. */
/** `asks`: what its card asks for besides "Connect" (C5): a folder picked next, or an address typed on it. */
export type ConnectionOffer = { kind: ConnectionKind; label: string; grant: Grant; asks?: 'folder' | 'address' };
/** Why a connection was not made (C5): the folder dialog was closed, the folder holds too much, the address will not do, or the secret cannot be kept safe. */
export type SetupError = 'cancelled' | 'broad' | 'address' | 'storage';
/** The connections page: the ones made, each with its card, and the kinds that can be added. */
export type ConnectionsView = { list: (Connection & { grant: Grant })[]; offers: ConnectionOffer[]; /** Every connection paused in settings (C6). */ allPaused?: boolean };
/**
 * One line of actions.jsonl (road-to-1.3.md C6): one call of a connection's tool, what was done and never what was read or
 * written. `decision`: given is a read the tick on the slip agreed to; allowed and denied are the user's answer on the card.
 * `undo`: an outside action's way back, and when it was taken. `undid`: this line is the undo of that one.
 */
export type ActionRecord = {
  id: string;
  t: string;
  run: string; project?: string;
  connection: string;
  tool: string;
  kind: ToolKind;
  said: string;
  decision: 'given' | 'allowed' | 'denied';
  ok: boolean; error?: string;
  undo?: { how: string; path?: string; done?: string };
  undid?: string;
};

/** One line of a talk with Adeng before a commission (road-to-1.2.md B4). */
export type ConsultLine = { who: 'you' | 'adeng'; text: string };
/**
 * The slip a talk with Adeng wrote, with the talk's id. `fromChat`: no slip could be read, so the talk itself went into the
 * details. `end`: the talk could go no further, because its cap (or the month's) was reached or Claude Code did not answer.
 */
export type ConsultBrief = { want: string; details?: string; audience?: string; template?: CommissionTemplate; consult: string; fromChat?: boolean; end?: 'cap' | 'trouble' };
/** What Adeng says to a line in a talk: a reply, or the talk is over and here is the slip. */
export type ConsultReply = { id: string; reply: string } | { id: string; brief: ConsultBrief };

/** A file handed over with a commission. */
export type Material = { path: string; name: string; size: number };
/** What a file has in it that its owner may not mean to hand on (plan-2.1.md K222), a few of each with their middle starred. `canMask`: a copy can be made without. */
export type PrivateBits = { path: string; canMask: boolean; found: { kind: PrivateKind; n: number; some: string[] }[] };
/** What could be handed over, and what not and why. */
export type HandOver = { items: Material[]; refused: { name: string; why: 'folder' | 'empty' | 'old' | 'too-big' | 'too-many' | 'missing' | 'picture' }[] };

/** A file or folder the user picked for a commission; error when it can't be used. */
export type SourcePick = { path: string; name: string } | { error: 'too-big' | 'empty' | 'old' | 'broad' | 'macros' | 'noGit' | 'notRepo' };

/** Files produced by a finished commission. */
/** costUsd: what this commission cost in all, as estimated (absent when unknown). */
/**
 * A research write-up checked against its sources (road-to-1.3.md C7): each source with its site and whether this round
 * searched or fetched it; the conclusions the staff found no source for; the points with no number; numbers the sources
 * lack. `broken` when sources.json is missing or unreadable.
 */
export type Citations = {
  sources: { n: number; title: string; url: string; site: string; opened: boolean }[];
  unsourced: string[];
  unnumbered: string[];
  missing: number[];
  broken?: 'noSources' | 'unreadable';
};

/** One thing found in a finished work: how many (for `big`, megabytes) and a few of them. */
export type Checked = { kind: 'missing' | 'online' | 'dead' | 'noAlt' | 'blank' | 'cells' | 'big'; n: number; some: string[] };
export type CommissionResult = {
  /** The round (B5) and the project it was for, which the card names. */
  run?: string;
  project?: RunProject;
  /** Why it stopped, when it did. */
  error?: string;
  ok: boolean; workDir: string; files: string[]; main?: string; costUsd?: number;
  /** What the staff say they made, in their own words. */
  summary?: string;
  /** What the shop found looking the work over (plan-2.1.md K210). */
  checked?: Checked[];
  /** Words the user does not want, found in it all the same (plan-2.1.md K200). */
  shunned?: { word: string; n: number }[];
  /** Lines that were to stay as they are and no longer do (plan-2.1.md K356). */
  unfixed?: string[];
  /** Only a small piece was asked for (K267): the rest is a click away. */
  sample?: true;
  /** The neighbour it was made for (K265), who has a word to say. */
  neighbour?: GuestId;
  /** What was asked for in this round, point by point, to tick off (plan-2.1.md K307). */
  points?: string[];
  /** What the slip said must be in it, for the user to tick off (plan-2.1.md K190). */
  musts?: string[];
  /** The commission's entry in Adeng's notebook, for asking for changes afterwards. */
  id?: string;
  /** What the shop gathered with this commission (a new commission done together), if anything. */
  grew?: GrowthId[];
  /** Caps this round took past eight tenths, said once each (B8). */
  budget?: BudgetNote[];
  /** Rounds of changes so far (0 for the first go). */
  round?: number;
  /** An edit that came back as another kind of file (road-to-1.3.md C3): a PDF as Word, a workbook as a list of changes. */
  converted?: 'pdfToWord' | 'sheetAsList';
  /** A research write-up's sources, checked (C7). */
  citations?: Citations;
  /** An answer from the clinic: the card says what it is not (docs/clinic.md). */
  health?: true;
  /** How many lines were copied down for the user's own books (docs/copied.md). None of them is in a book yet. */
  copied?: number;
  /** The work as it was before this round is kept and can be put back. */
  canRestore?: boolean;
  /** Done in the user's own folder: which of their files it changed and which it made (paths inside the folder). */
  lent?: { changed: string[]; added: string[] };
  /** The whole commission in the user's own folder can be undone. */
  canUndo?: boolean;
  /** Scripts it made that delete files or skip the preview: worth reading before a double click. */
  scripts?: ScriptCheck[];
  /** The main file's thumbnail, a PNG data: address, once the main process has taken it (road-to-1.3.md C1). */
  preview?: string;
  /** A repair in the user's code repository (plan-1.8.md H9): the review sheet, to keep or drop its branch. */
  repair?: RepairSheet;
};

/**
 * The review sheet a repair comes back with (plan-1.8.md H9): the branch it was done on, each file changed with the
 * fixer's reason, and how the tests went. Kept, the branch stays for the user to merge; dropped, it is deleted (Q-F12).
 * `added` and `removed` are lines, -1 for a binary file. `testsSeen`: the shop saw a test command run this round.
 */
export type RepairSheet = {
  repo: string;
  branch: string;
  files: { path: string; added: number; removed: number; why?: string }[];
  tests: { ran: boolean; passed?: boolean; command?: string; note?: string };
  testsSeen: boolean;
  state: 'waiting' | 'kept' | 'dropped';
};

/** Where a repair works: a worktree of the user's repository, inside the commission folder, on its own branch from `base`. */
export type RepairBranch = { repo: string; branch: string; base: string; dir: string; gitDir: string };
export type RepairRecord = RepairSheet & RepairBranch;

/** Why a Word, Excel or PowerPoint file was shown in its folder rather than opened (office/safe.ts). */
export type NotOpened = 'macros' | 'embedded' | 'externalTemplate' | 'externalLink' | 'unreadable' | 'notPlain' | 'notOurs';

/** Why a script the shop made needs a look: it deletes files, or it changes them without a preview first. */
export type ScriptRisk = 'deletes' | 'noPreview';
export type ScriptCheck = { file: string; risks: ScriptRisk[] };

/** Asking for changes to finished work: the notebook entry (the last commission when absent) and what to change. */
/** `picture`: the work's picture with the user's marks on it (plan-2.1.md K188), a path from `pasteMaterial`. */
export type ReviseRequest = { id?: string; ask: string; picture?: string; /** Files handed over with it (plan-2.1.md K197). */ materials?: string[] };

export type DecisionOption = { id: string; label: string; hint?: string };

/**
 * Something only the user can decide. `question` comes from the AI asking; `permission` is an ordinary
 * permission check; `serious` is a risky step shown on the plain (non-watercolor) confirmation card.
 */
export type DecisionRequest = {
  id: string;
  kind: 'question' | 'permission' | 'serious';
  agent: AiEvent['agent'];
  tool: string;
  /** The question, or what is about to happen in plain words. */
  title: string;
  /** Why confirmation is needed. */
  reason?: string;
  /** Full command or path, shown collapsed. */
  detail?: string;
  /** How the step can be undone, or that it cannot (C6), on the serious card. */
  undo?: string;
  options: DecisionOption[];
  /** Option focused by default (and chosen by Esc on the serious card). */
  defaultId: string;
  /** The round asking (B5) and its project, whose name goes before the title. */
  run?: string;
  project?: RunProject;
};

export type DecisionAnswer = { id: string; choice: string };

export const IPC = {
  miniState: 'mini:get',
  miniPush: 'mini:state',
  dropOnMini: 'mini:drop',
  droppedOnMini: 'mini:dropped',
  eyeRest: 'shop:eye-rest',
  openThing: 'shop:open-thing',
  timerRing: 'desk:timer-ring',
  printPage: 'app:print-page',
  noteRing: 'desk:note-ring',
  miniWrite: 'mini:write',
  miniWrote: 'mini:wrote',
  deskPush: 'desk:changed',
  cover: 'app:cover',
  coveredPush: 'app:covered',
  deskGone: 'desk:gone',
  steps: 'desk:steps',
  takeBack: 'desk:take-back',
  showShop: 'mini:show-shop',
  envStatus: 'env:status',
  getSettings: 'settings:get',
  saveSettings: 'settings:save',
  chooseWorkRoot: 'settings:choose-work-root',
  openWorkRoot: 'settings:open-work-root',
  openLink: 'app:open-link',
  appVersion: 'app:version',
  locale: 'app:locale',
  scene: 'app:scene',
  moveScene: 'app:move-scene',
  relaunch: 'app:relaunch',
  legalNotices: 'app:legal-notices',
  saveApiKey: 'key:save',
  clearApiKey: 'key:clear',
  spendThisMonth: 'spend:month',
  spendMonths: 'spend:months',
  modelCosts: 'spend:model-costs',
  saveProvider: 'provider:save',
  providerKey: 'provider:key',
  monthBudget: 'budget:month',
  monthCapNews: 'budget:month-cap-news',
  setProjectCap: 'budget:project-cap',
  consult: 'consult:say',
  consultFinish: 'consult:finish',
  consultsThisMonth: 'consult:month',
  connections: 'connections:list',
  addConnection: 'connections:add',
  pauseConnection: 'connections:pause',
  removeConnection: 'connections:remove',
  actions: 'actions:list',
  undoAction: 'actions:undo',
  copyInstallCommand: 'setup:copy-install',
  installClaude: 'setup:install-claude',
  exportDiagnostics: 'app:export-diagnostics',
  movingSize: 'data:moving-size',
  roomTaken: 'data:room',
  clearRoom: 'data:clear-room',
  saveMoving: 'data:save-moving',
  pickMoving: 'data:pick-moving',
  moveShopIn: 'data:move-shop-in',
  writeToUs: 'app:write-to-us',
  runDebugTask: 'debug:run-task',
  runs: 'commission:runs',
  rawEvent: 'ai:raw-event',
  aiEvent: 'ai:event',
  chooseSource: 'commission:choose-source',
  chooseLent: 'commission:choose-lent',
  decideRepair: 'repair:decide',
  undoWork: 'commission:undo',
  shareOptions: 'shop:share-options',
  shareWork: 'shop:share-work',
  prepareWork: 'shop:prepare-work',
  copyWork: 'shop:copy-work',
  dragWork: 'shop:drag-work',
  handOver: 'commission:hand-over',
  startCommission: 'commission:start',
  retryCommission: 'commission:retry',
  cancelCommission: 'commission:cancel',
  pendingRounds: 'commission:pending',
  resumePending: 'commission:resume-pending',
  dropPending: 'commission:drop-pending',
  result: 'commission:result',
  resultPreview: 'commission:result-preview',
  openOutput: 'commission:open-output',
  openSource: 'commission:open-source',
  decision: 'decision:request',
  decisionSettled: 'decision:settled',
  answer: 'decision:answer',
  recallForCommission: 'memory:recall-commission',
  recallOnOpen: 'memory:recall-open',
  recallForRevision: 'memory:recall-revision',
  getMemory: 'memory:get',
  dataDamage: 'data:damage',
  addNote: 'commission:add-note',
  clearMemory: 'memory:clear',
  clearStats: 'memory:clear-stats',
  openCommissionFolder: 'memory:open-folder',
  reviseCommission: 'commission:revise',
  shopState: 'shop:state',
  openWork: 'shop:open-work',
  markWork: 'shop:mark-work',
  desk: 'shop:desk',
  changeDesk: 'shop:change-desk',
  pickManuscript: 'shop:pick-manuscript',
  lookManuscript: 'shop:look-manuscript',
  relinkWork: 'shop:relink-work',
  markTold: 'shop:mark-told',
  markMet: 'shop:mark-met',
  tellStory: 'shop:tell-story',
  tellStaffStory: 'shop:tell-staff-story',
  tellYear: 'shop:tell-year',
  tellBand: 'shop:tell-band',
  tellLamps: 'shop:tell-lamps',
  tellFerry: 'shop:tell-ferry',
  tellCinema: 'shop:tell-cinema',
  bringBook: 'app:bring-book',
  openOwnBook: 'app:open-own-book',
  litLamps: 'shop:lit-lamps',
  hearConcert: 'shop:hear-concert',
  focusNotice: 'shop:focus-notice',
  pickUp: 'shop:pick-up',
  giveFindBack: 'shop:give-find-back',
  seeBird: 'shop:see-bird',
  pourDrink: 'shop:pour-drink',
  setGomoku: 'shop:gomoku',
  answerLetter: 'shop:answer-letter',
  favour: 'shop:favour',
  throwStone: 'shop:throw-stone',
  askNeighbour: 'shop:ask-neighbour',
  giveBirthday: 'shop:give-birthday',
  feedBirds: 'shop:feed-birds',
  handiwork: 'shop:handiwork',
  solvedPuzzle: 'shop:solved-puzzle',
  tendPot: 'shop:tend-pot',
  patCat: 'shop:pat-cat',
  feedCat: 'shop:feed-cat',
  floatLantern: 'shop:float-lantern',
  answerLantern: 'shop:answer-lantern',
  sellFlower: 'shop:sell-flower',
  borrowBook: 'shop:borrow-book',
  returnBook: 'shop:return-book',
  arrangeBouquet: 'shop:arrange-bouquet',
  placeMapPiece: 'shop:place-map-piece',
  catchFish: 'shop:catch-fish',
  spotStars: 'shop:spot-stars',
  pressBouquet: 'shop:press-bouquet',
  fernPress: 'shop:fern-press',
  sitClub: 'shop:sit-club',
  takeCrusts: 'shop:take-crusts',
  scatterCrust: 'shop:scatter-crust',
  buyAtMarket: 'shop:buy-at-market',
  savePhoto: 'shop:save-photo',
  dropPhoto: 'shop:drop-photo',
  exportPicture: 'shop:export-picture',
  pasteMaterial: 'commission:paste',
  copyText: 'app:copy-text',
  copyPicture: 'app:copy-picture',
  saveText: 'app:save-text',
  backupView: 'app:backup',
  setBackupEvery: 'app:backup-every',
  extraCopyView: 'app:extra-copy',
  setExtraCopy: 'app:set-extra-copy',
  chooseExtraFolder: 'app:extra-copy-folder',
  chooseBackupFolder: 'app:backup-folder',
  backupNow: 'app:backup-now',
  saveCalendar: 'app:save-calendar',
  readPhoto: 'shop:read-photo',
  yearReview: 'shop:year-review',
  signGuestbook: 'shop:sign-guestbook',
  exportReview: 'shop:export-review',
  makeOrder: 'shop:make-order',
  takeOrder: 'shop:take-order',
  sendBouquet: 'shop:send-bouquet',
  thankGift: 'shop:thank-gift',
  sellBook: 'shop:sell-book',
  debugClock: 'debug:clock',
  lanState: 'lan:state',
  lanPair: 'lan:pair',
  lanRemove: 'lan:remove',
  lanSetRole: 'lan:set-role',
  lanSetCap: 'lan:set-cap',
  lanSetNotes: 'lan:set-notes',
  lanSetSchool: 'lan:set-school',
  lanSetPills: 'lan:set-pills',
  lanSetName: 'lan:set-name',
  lanSetHome: 'lan:set-home',
  lanSetTake: 'lan:set-take',
  lanSetBookings: 'lan:set-bookings',
  lanSetNumbers: 'lan:set-numbers',
  sendPostcard: 'postcard:send',
  openPostcard: 'postcard:open',
  keptPostcards: 'postcard:kept',
  receivedPostcards: 'postcard:received',
  openKeptPostcard: 'postcard:open-kept',
  /** The postcard being looked at, for its own window's preload (sync), and leaving it. */
  visitCard: 'visit:card',
  visitHome: 'visit:home',
  restorePrevious: 'commission:restore-previous',
  projectBoard: 'project:board',
  projectTimeline: 'project:timeline',
  openVersion: 'project:open-version',
  savePortfolio: 'work:save-portfolio',
  frameWork: 'work:frame',
  peekWork: 'work:peek',
  workFiles: 'work:files',
  workThumb: 'work:thumb',
  packWorks: 'work:pack',
  searchInside: 'work:search-inside',
  framePhoto: 'shop:frame-photo',
  frameDrawing: 'shop:frame-drawing',
  framedPicture: 'shop:framed-picture',
  compareRounds: 'project:compare-rounds',
  compareFile: 'project:compare-file',
  revertProject: 'project:revert',
  forkProject: 'project:fork',
  archiveProject: 'project:archive',
  saveBrief: 'project:save-brief',
  forgetProject: 'project:forget',
  saveSchedule: 'schedule:save',
  removeSchedule: 'schedule:remove',
  changeSchedule: 'schedule:change',
  firstInLine: 'commission:first',
  folderToSort: 'folders:to-sort',
  sortFolder: 'folders:sort',
  sortFolderBack: 'folders:sort-back',
  lookForSame: 'folders:same',
  dropSame: 'folders:drop-same',
  shotOfScreen: 'screen:shot',
  saveSound: 'app:save-sound',
  pageMaterial: 'commission:page-material',
  copyOut: 'desk:copy-out',
  workSheets: 'works:sheets',
  changeCells: 'works:change-cells',
  saveAsOffice: 'works:save-as-office',
  headings: 'works:headings',
  addContents: 'works:add-contents',
  fromTheWeb: 'works:from-the-web',
  bringHome: 'works:bring-home',
  barePictures: 'works:bare-pictures',
  sayPictures: 'works:say-pictures',
  slimLook: 'works:slim-look',
  slimWork: 'works:slim',
  pickToRename: 'files:to-rename',
  renameFiles: 'files:rename',
  renameBack: 'files:rename-back',
  movedLast: 'files:moved-last',
  tablesFrom: 'app:tables-from',
  picturesInto: 'pictures:into',
  pictureInto: 'pictures:one',
  picturesDone: 'pictures:done',
  recordWork: 'works:record',
  hardToRead: 'works:hard-to-read',
  linksIn: 'works:links-in',
  checkLinks: 'works:check-links',
  pickOwnTemplate: 'works:pick-own-template',
  manyOut: 'works:many-out',
  readWork: 'works:read',
  comingUp: 'schedule:coming-up',
  inbox: 'inbox:state',
  setInbox: 'inbox:set',
  chooseInbox: 'inbox:choose',
  keptAnswers: 'works:kept-answers',
  dropAnswer: 'works:drop-answer',
  handedOver: 'works:handed-over',
  workLook: 'works:look',
  changeLook: 'works:change-look',
  swappablePictures: 'works:swappable-pictures',
  swapPicture: 'works:swap-picture',
  splitWant: 'commission:split',
  setAhead: 'spend:set-ahead',
  tablesOf: 'works:tables',
  saveTable: 'works:save-table',
  drawFrom: 'works:draw-from',
  neighbourReads: 'works:neighbour-reads',
  proofread: 'works:proofread',
  sortFeedback: 'works:sort-feedback',
  halfDone: 'commission:half-done',
  shelveFiles: 'works:shelve-files',
  checkShelf: 'works:check-shelf',
  swapWords: 'works:swap-words',
  lostWorks: 'works:lost',
  findLostWorks: 'works:find-lost',
  datesInWork: 'works:dates',
  copiedIn: 'works:copied',
  monthPapers: 'closing:papers',
  handOverMonth: 'closing:hand-over',
  shareLocked: 'works:share-locked',
  lookOver: 'works:look-over',
  lanSetSees: 'lan:sees',
  previewSlip: 'commission:preview',
  takePictures: 'works:pictures',
  privateBits: 'materials:private',
  maskMaterial: 'materials:mask',
  phoneLook: 'works:phone',
  remembered: 'memory:remembered',
  rememberAs: 'memory:remember-as',
  printWork: 'works:print',
  askWork: 'works:ask',
  helpNumbers: 'app:help-numbers',
  workLines: 'works:lines',
  changeWords: 'works:change-words',
  filesInWork: 'works:files',
  openWorkFile: 'works:open-file',
  laterCommission: 'commission:later',
  laterList: 'commission:later-list',
  laterNow: 'commission:later-now',
  scheduled: 'schedule:result',
  openResult: 'commission:open-result',
  updateOffer: 'update:offer',
  downloadUpdate: 'update:download',
  moveInOffer: 'data:move-in-offer',
  moveIn: 'data:move-in',
} as const;

// -- Translation layer --

export type Risk = 'safe' | 'ask' | 'serious' | 'blocked';

export type AiEventKind =
  | 'session_start' | 'plan' | 'progress' | 'thinking'
  | 'tool_start' | 'tool_ok' | 'tool_fail'
  | 'long_wait'
  | 'subagent_start' | 'subagent_stop'
  | 'ask_user' | 'permission' | 'decision'
  | 'done' | 'failed' | 'net_error' | 'net_retry' | 'cancelled';

/** How the user answered a decision. */
export type Choice = 'picked' | 'delegated' | 'allowed' | 'denied';

export type AiEvent = {
  id: string;
  t: number;
  kind: AiEventKind;
  agent: 'main' | 'researcher' | 'designer' | 'reviewer' | 'unknown';
  tool?: string;
  /** Human-readable target: file name, search query, host. Never a full path. */
  target?: string;
  /** Short plain-language description shown on character cards. */
  plain: string;
  risk?: Risk;
  /** For `decision` events: how the user answered. */
  choice?: Choice;
  /** Consecutive failures for this agent so far. */
  failStreak?: number;
  /** A shell command that runs the project's tests (plan-1.8.md H9): the workshop counts these. */
  test?: boolean;
  /** For `plan` and `progress` events from Claude's own to-do list: the whole list as it stands. */
  todos?: Todo[];
  raw?: unknown;
  /** The round it comes from (r<time>, road-to-1.2.md B5), and that round's project; absent in replays. */
  run?: string;
  project?: RunProject;
};

/**
 * A round under way or in the queue (road-to-1.2.md B5): at work, waiting for the user's answer, or queued, and then why
 * (no free place, its project at work, not enough money) and behind which rounds. `color` is its project's card colour, the
 * same as on the project board (ProjectRow.color): the flags over its crew and its column on the blackboard (B9). `shop`:
 * where it is played (road-to-1.4.md D3), from its commission's kind; absent for the home shop.
 */
export type RunInfo = { run: string; project: RunProject; state: 'running' | 'waiting' | 'queued'; color: number; waits?: 'slot' | 'project' | 'money'; behind?: string[]; shop?: Shop; repair?: boolean; /** Its own cap, when the slip had one (K203). */ capUsd?: number };

/** The project a round works on, as the shop names it: its id once it has one (a new commission gets it as it ends), and its title. */
export type RunProject = { id?: string; title: string };

/** Mood bubbles shown above a character; `heart` is only for the cat. */
export type Bubble = 'idea' | 'sweat' | 'question' | 'note' | 'tea' | 'alert' | 'dots' | 'zzz' | 'heart';

export type CharacterCommand = {
  actor: ActorId;
  state: string;
  moveTo?: AnchorId;
  anim?: string;
  /** Something held in the hand during the animation (game/props.ts). */
  prop?: string;
  /** What the rule asked for before the sprite fallback (write, hammer, ...); sounds follow this, not the sprite. */
  action?: string;
  /**
   * flags: `when` conditions that currently hold (has_issues, has_memory, ...).
   * speaker: only pick lines spoken by this actor (for groups that mix speakers).
   */
  line?: { group: string; vars: Record<string, string>; flags?: string[]; speaker?: ActorId };
  bubble?: Bubble;
  priority: number;
  /** The round it is for (B9): whose crew the actor is working in, and whose project name a line carries. */
  run?: string;
  /**
   * The post (road-to-1.3.md C8): Axin comes in with a letter (`deliver`) or for a parcel (`collect`), or a finished draft
   * goes in the outbox on the counter for the user to send (`outbox`).
   */
  post?: Post;
  /**
   * Played in another room (road-to-1.4.md D3): the shop that does an errand for this one. Without it, the room whose
   * round it is.
   */
  room?: RoomId;
  /** Out of the door again once done here: Adeng after handing over an order, a shop's person after bringing work back (D3). */
  leave?: boolean;
};

export type Post = 'deliver' | 'collect' | 'outbox';

/** One commission in Adeng's notebook (summaries only, never the conversation). */
export type CommissionMemo = {
  id: string;
  title: string;
  /** YYYY-MM-DD */
  date: string;
  result: 'done' | 'failed';
  /** Question -> the option the user picked. */
  choices: Record<string, string>;
  folder: string;
  /** Estimated spend in US dollars, when known (all rounds of changes included). */
  costUsd?: number;
  /** What was asked for, so the work can be picked up again ("change it a bit"). Absent on old entries. */
  form?: CommissionForm;
  /** The SDK session of the last round, resumed when the user asks for changes. */
  sessionId?: string;
  /** Entries in the folder before the shop started (the user's own); never overwritten or rolled back. */
  preexisting?: string[];
  /** What the staff said they made, last round. */
  summary?: string;
  /** Each round of changes the user asked for afterwards, oldest first. */
  asks?: { ask: string; date: string }[];
  /** The main thing made, by name inside the folder (opened from the works shelf). */
  main?: string;
  /** How each round went, oldest first; kept on this computer only. Absent on works from before 1.1. */
  rounds?: RoundStat[];
  /**
   * In a folder the user lent (A6): the files this commission changed or made there, by path inside it with "/".
   * Only these go in its zip (A8); the rest of the folder is the user's.
   */
  touched?: string[];
  /** Made since its kind has a shop of its own (MOVED_FROM); absent on those made where it was done before. */
  moved?: true;
  /** A repair's branch and review sheet (plan-1.8.md H9). */
  repair?: RepairRecord;
  /** The project it belongs to (1.2). Every commission has one once the notebook is open (projects.ts). */
  project?: string;
  /** The user's own marks on the finished work (plan-2.1.md K1; shared/shelfmarks.ts). */
  star?: boolean;
  tags?: string[];
  note?: string;
  /** Put away, off the works shelf (plan-2.1.md K43). */
  away?: boolean;
  /** How well it turned out, 1 to 3, and what to mind next time (plan-2.1.md K147). */
  score?: number;
  lesson?: string;
};

/**
 * One piece of work the shop goes on doing for weeks (road-to-1.2.md B1): a folder with all its commissions, every round
 * and every version. Fields marked with a later work package are written by that package.
 */
export type Project = {
  /** p<time>, the number of its first commission's c<time> unless another project has it. */
  id: string;
  /** Its first commission's title to begin with; the user can change it. */
  title: string;
  folder: string;
  /** In a folder the user lent (A6). */
  lent?: boolean;
  /** YYYY-MM-DD */
  created: string;
  /** Commission ids, oldest first. */
  commissions: string[];
  /** The timeline, oldest first, never cut short. */
  rounds: ProjectRound[];
  /** What the staff remember about it (B3). */
  brief?: ProjectBrief;
  /** The most it may cost in all, in US dollars (B8). */
  capUsd?: number;
  /** Talks with Adeng before a commission went in (B4), by consult number. */
  consults?: string[];
  /** The project and round it was branched off from (B2). */
  from?: { project: string; round: number };
  archived?: boolean;
};

/** One round on a project's timeline: a new commission's first round, or a round of changes to one. */
export type ProjectRound = {
  /** 1, 2, 3... along the timeline. */
  n: number;
  commission: string;
  /** YYYY-MM-DD */
  date: string;
  /** The change asked for; absent on a commission's first round, which is the commission itself. */
  ask?: string;
  /** What the staff said they made. */
  summary?: string;
  /** What this round cost, by the ledger; absent on rounds from before 1.2. */
  usd?: number;
  seconds?: number;
  /** Why the round did not finish; absent when it did. */
  failure?: string;
  /** The version kept after this round (B2). */
  version?: string;
  /** This round went back to the version of round n (B2). */
  restoredFrom?: number;
  /** The user changed this many lines in it themselves (plan-2.1.md K208), or a picture or the colours (K271, K272). */
  own?: number;
  ownHow?: OwnHow;
};

/** What the staff remember about a project between rounds (B3). */
export type ProjectBrief = {
  purpose: string;
  prefs: string[];
  lastRound?: string;
  /** YYYY-MM-DD, the last time the user changed it. */
  edited?: string;
  /** The user had the project forgotten after this many rounds: the changes asked for until then stay out of the prompt. */
  forgotAt?: number;
};

/** One round of a commission, for the notebook's ledger page. Never leaves the computer. */
export type RoundStat = {
  /** YYYY-MM-DD */
  date: string;
  seconds: number;
  /** Why the round did not finish; absent when it did. */
  failure?: string;
  /** Errands sent out, by helper. */
  helpers: Partial<Record<AiEvent['agent'], number>>;
  /** Errands that waited for a busy helper, and how long they waited in all. */
  waits: number;
  waitedSeconds: number;
  /** Input tokens the round's result reported (B3): past 150k the next round starts a new session. */
  contextTokens?: number;
};

/** The shop's days with this user: commissions finished together, what the shop gathered and when, stories told. */
export type ShopDays = {
  done: number;
  grown: { id: GrowthId; date: string }[];
  told: string[];
  /** Who has been to the shop, and the day they first came. Absent in shops from before 1.0. */
  met?: { id: GuestId; date: string }[];
  /** The rest of the town (road-to-1.4.md D7). Absent only while the upgrade to data version 5 has not gone through. */
  town?: TownDays;
};

/** A finished piece of work on the works shelf. */
export type Work = {
  id: string; title: string; date: string; icon: WorkIcon; rounds: number; hasMain: boolean;
  /** Its main file is a web page, so it can also be taken away as a PDF. */
  page: boolean;
  want?: string;
  /** The project it belongs to, for going there from the shelf (B2). */
  project: string;
  /** The shop that made it, from its template; a free-form order is home's (plan-1.8 H7). */
  shop: Shop;
  /** The kind of work it was ordered as, if any: the flower shop pins its flower cards on its wall (plan-2.0.md J12). */
  template?: string;
  /** About somebody's health (shared/health.ts): on the shelf, and spoken of nowhere else. */
  hushed?: boolean;
  /** The neighbour who asked for it (plan-2.1.md K265). */
  neighbour?: GuestId;
  /** Put away by the user (plan-2.1.md K43). */
  away?: boolean;
  /** The user's own marks (plan-2.1.md K1). */
  star: boolean;
  tags: string[];
  note?: string;
  /** How well it turned out, 1 to 3, and what to mind next time (plan-2.1.md K147). */
  score?: number;
  lesson?: string;
  /** What it cost in all, when known. */
  costUsd?: number;
};

/** Where a project stands, on the project board (B2). Queued comes with B5. */
export type ProjectStatus = 'running' | 'queued' | 'waiting' | 'done' | 'stopped';

/** One project on the project board. */
export type ProjectRow = {
  id: string; title: string;
  /** YYYY-MM-DD of its latest round. */
  touched: string;
  rounds: number;
  /** What it cost in all, by the ledger, talks with Adeng included. */
  usd: number;
  status: ProjectStatus;
  /** Waiting in the queue (B5): the round, so it can be called off, why it waits and behind whom. */
  queue?: { run: string; waits: 'slot' | 'project' | 'money'; behind: string[] };
  /** A new commission under way or queued (B5): no project until its first round ends, so the row has no timeline yet. */
  fresh?: boolean;
  archived: boolean;
  lent: boolean;
  /** Its card colour, by its place among all the projects (shared/project-colors.ts). */
  color: number;
  /** Its scheduled commissions (B6). */
  schedules?: Schedule[];
};

/** How often a scheduled commission comes round (road-to-1.2.md B6). `time` is a local HH:MM, `at` a local YYYY-MM-DDTHH:MM. */
/** `monthly`: a day from 1 to 28, or 31 for the last one, whichever that is (plan-2.1.md K223). */
export type ScheduleEvery = { kind: 'weekly'; weekday: number; time: string } | { kind: 'workdays'; time: string } | { kind: 'monthly'; day: number; time: string } | { kind: 'daily'; time: string } | { kind: 'once'; at: string };

/**
 * A scheduled commission, kept in schedules.json (B6). `project`: carried on in that project each time, or a new project
 * each time without one. `next` is when it is due next; `last` how the latest time went; `missed` the latest due time it
 * skipped, said on the project board.
 */
export type Schedule = {
  id: string;
  project?: string;
  form: CommissionForm;
  every: ScheduleEvery;
  next: string;
  last?: { at: string; result: 'done' | 'failed' | 'skipped'; why?: string };
  missed?: string;
  enabled: boolean;
};

export type ScheduleChange = { want: string; every: ScheduleEvery } | { enabled: boolean } | { skip: true } | { now: true };
/** A commission waiting for its time (plan-2.1.md K196). `skipped`: a cap turned it away when the time came. */
export type LaterWork = { id: string; title: string; at: string; skipped?: true };

/** The copies the shop makes of itself (plan-2.1.md K64). */
export type ExtraCopyView = { dir: string; on: boolean; failed?: true };
export type BackupView = { dir: string; every: 0 | 1 | 7; last: string; made: string[]; failed?: boolean };

/** One round on a project's timeline, with whether its version can still be had. */
/** A file in one round or the other (plan-2.1.md K12), and how it is compared. */
export type FileChange = { rel: string; kind: 'page' | 'text' | 'office' | 'picture' | 'other'; change: 'added' | 'removed' | 'changed' | 'same' };
export type FileComparison =
  | { kind: 'rows'; rows: DiffRow[] }
  | { kind: 'pictures'; before: string | null; after: string | null }
  | { kind: 'sizes'; before: number | null; after: number | null };

export type TimelineRow = ProjectRound & {
  /** What the round was for: the change asked for, or the commission itself on its first round. */
  what: string;
  /** Its version is kept, so it can be opened, gone back to or branched off. */
  kept: boolean;
  /** It had a version once, and it went to keep the project under its cap. */
  gone: boolean;
};

export type ProjectTimeline = {
  project: ProjectRow;
  rounds: TimelineRow[];
  /** Branched off another project: its title then, and the round. */
  from?: { title: string; round: number };
  /** What the staff remember about it (B3). */
  brief: ProjectBrief;
};

/** How taking a work away went: saved where the user chose, they cancelled, its folder is gone, or nothing is left to take. */
export type ExportResult = 'saved' | 'cancelled' | 'gone' | 'empty';
/** How a work goes out (docs/plan-1.5.md E2): a page as a PDF or as one page file, a document or picture as it is, or a zip. */
/** `long`: a page as one tall picture (plan-2.1.md K220). */
/** The file a work goes out as (D41), or why there is none: nothing left of it, or it could not be made this time. */
export type OnItsWay = { name: string; size: number } | 'gone' | 'failed';
export type ShareFormat = 'pdf' | 'page' | 'long' | 'file' | 'zip';
export type ShareOptions = { formats: ShareFormat[]; clouds: { id: string; label: string }[]; /** How a work of this kind was sent the last time (D41). */ last?: ShareFormat };
/** `cloud`: it went into a connected cloud folder, for the user to share from there. */
export type ShareResult = ExportResult | 'cloud';

/** What the shop looks like for this user: its days, and the finished works (latest first). */
/** The home-network connection as the settings show it (docs/plan-1.5.md E1). */
/** What a paired device may do (docs/plan-1.5.md E5): watch only, answer requests too, or hand in commissions as well. */
export type LanRole = 'watch' | 'approve' | 'commission';
/** Which finished works a paired device may look at (plan-2.1.md K229): none until the owner says so, those it handed in itself, or all. */
export type LanSees = 'none' | 'own' | 'all';
export type LanState = { on: boolean; addresses: string[]; devices: { id: string; name: string; added: string; paired: boolean; lastSeen?: string; role: LanRole; sees: LanSees; capUsd: number; notes?: boolean; school?: boolean; bookings?: boolean; numbers?: boolean; pills?: string; home?: boolean; take?: boolean }[]; /** Everybody with medicines written down, '' for the owner (D39). */ pillsOf: string[] };
/** `today`: the day by the shop's clock (main/clock.ts), which the simulations can move on; the stories go by it (D4). */
/** `crew`: how many finished works each member of staff was on (plan-1.9.md I0), for their stories (I1); `bonds`: how close each two at home are (I4). */
export type ShopState = ShopDays & { works: Work[]; today: string; crew: Record<Staffer, number>; bonds: Record<string, Bond>; recall: Partial<Record<Staffer, Recalled[]>> };
/** A place where a commission got stuck ("pits we fell into together"). */
export type StuckNote = { commission: string; note: string; date: string };
export type Memory = {
  commissions: CommissionMemo[];
  stuckNotes: StuckNote[];
  projects: Project[];
  /** Absent until the first commission is finished. */
  shop?: ShopDays;
  /** Id of the last commission already brought up when the app opened. */
  greeted?: string;
  /** Months (YYYY-MM) and projects whose cap Adeng has said is nearly reached (B8): each is said once. */
  budgetSaid?: string[];
  /** Slips saved to use again, and what else the user keeps for themselves (plan-2.1.md K2; shared/desk.ts). */
  desk?: Desk;
};
/** What may be brought up in a line: `when` flags that hold, and values for the line's placeholders. */
export type Recall = { flags: string[]; vars: Record<string, string> };

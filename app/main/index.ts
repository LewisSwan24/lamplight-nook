import { readBookFile } from './ebook';
import { rightClicks } from './rightclick';
import { byAisle } from '../shared/buying';
import { numbersFor } from '../shared/urgent';
import { changedLines } from '../shared/fixedlines';
import { clockOf, plansRinging } from '../shared/dayplan';
import { habitsRinging } from '../shared/habits';
import { decoded } from '../shared/decoded';
import { lookAt, type Look } from '../shared/manuscript';
import { pillsRinging, pillWords } from '../shared/pills';
import { calendarFile } from '../shared/ics-out';
import { isQuiet } from '../shared/comfort';
import { leftMs } from '../shared/focus';
import { notesRinging } from '../shared/desk';
import type { Photo } from '../shared/album';
import { isStaffTeller } from '../shared/staffstories';
import { oldInstallerData } from './store-home';
import './locale-boot';
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { arch, homedir, release, tmpdir } from 'node:os';
import { basename, dirname, extname, isAbsolute, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { app, BrowserWindow, clipboard, crashReporter, desktopCapturer, dialog, globalShortcut, ipcMain, Menu, nativeImage, net, powerMonitor, powerSaveBlocker, safeStorage, screen as screens, session, shell } from 'electron';
import electronUpdater, { type BaseUpdater } from 'electron-updater';
import { fill, locale, shorten, strings } from '../shared/i18n';
import { FROM_AFAR, finishOf, workKind, movesOn, template, workShop } from '../shared/templates';
import { cleanMarks } from '../shared/shelfmarks';
import type { Desk, DeskChange } from '../shared/desk';
import { IPC, READERS, slipCap, type OnItsWay, type GuestId, type AiEvent, type CommissionForm, type CommissionMemo, type ExportResult, type ShareFormat, type ShareOptions, type ShareResult, type DataDamage, type HalfDone, type AfterStep, type Drawn, type DrawnKind, type Fix, type ComingUp, type HandChange, type HardToRead, type InboxState, type KeptAnswer, type LinkSeen, type LookedOver, type OwnHow, type WorkLook, type WorkPicture, type WorkTable, type Reading, type SideEnd, type Sorted, type Swapped, type PrivateBits, type Checked, type WordChange, type WorkFile, type LaterWork, type DecisionAnswer, type EnvStatus, type ExternalLink, type KeySaveResult, type Memory, type Project, type BudgetNote, type Recall, type ReviseRequest, type RunResult, type ShopState, type Settings, type SourcePick, type RepairSheet, type CommissionTemplate, type HandOver, type Material, type WriteResult, type Letter, type MoveOffer, type ConsultBrief, type ConsultLine, type ConsultReply, type ProjectRow, type ProjectStatus, type ProjectTimeline, type RunInfo, type RunProject, type Schedule, type ScheduleEvery, type PendingRound, type Connection, type NotOpened, type SetupError } from '../shared/types';
import { DEBUG_PROMPTS, commissionDir, runAgent } from './agent-runner';
import { KeyStore, agentEnv, keyHint, pickCredentials, saveKey } from './api-key';
import { CONSULT_CAP_USD, CONSULT_MESSAGES, FINISH_PROMPT, briefFrom, briefFromChat, consultFolder, consultOptions, consultTurn, ASK_MANY, LOOK_SCHEMA, lookFrom, lookPrompt, userMessage, withPicture, workPrompt, worksPrompt } from './consult';
import { installCommand, locateClaude, runInstaller } from './claude-locator';
import { citationsIn, sourceUrl } from './citations';
import { aboutHealth } from '../shared/health';
import { type Revision, collectOutputs, commissionPrompt, convertedNote, sourceProblem, commissionTitle, continuePrompt, demoPrompt, lentOutputs, meetingNote, prepareDemoFolder, prepareSource, revisePrompt, snapshot, folderName, withConnections } from './commission';
import { sessionExists } from './sessions';
import { VersionStore, entriesIn, ownerNote, tooBigToLend } from './versions';
import { backUp, migrate } from './migrate';
import { moveIn, moveInOffer } from './move-in';
import { BACKUP_DAYS, BackupStore } from './backups';
import { movingSize, openMoving, packShop, unpackShop } from './moving';
import { timersOver } from '../shared/timers';
import { Updates } from './updates';
import { claudeVersion } from './claude-version';
import { feedbackMail, mailtoUrl, osName } from './feedback';
import { MemoryStore, StuckTracker } from './memory';
import { type Job, PendingStore } from './pending';
import { borrowRepo, dropBranch, gitReady, handBack, keepBranch, repoOf } from './repair';
import { NO_TALLY, sheetMarkdown, tallyRepair } from '../shared/repair';
import { NETWORK_WAIT_MS, Sleep, resumeOnWake } from './resume';
import { DecisionBroker } from './decision-broker';
import { isInside } from './paths';
import { diagnosticsEntries } from './diagnostics';
import { Log } from './log';
import { SettingsStore, defaultWorkRoot, loginItem } from './settings';
import { ScheduleStore, due, nextTime, timesBefore, timesTo, wakeIn } from './schedule';
import { pruneRecordings } from './recorder';
import { SpendLedger } from './spend';
import { modelCosts } from './prices';
import { ProviderKeys, providerCredentials, providerHint, saveProvider, type ProviderSaveResult } from './providers';
import { missingForWork, secretSlot, type Provider } from '../shared/providers';
import { TIER_MODEL, consultTier, modelFor, withModel, type ModelTier } from '../shared/models';
import { type Caps, type CapKind, type Grant, type Refusal, type Spent, personCapUsd, Reservations, startingMonthCap, warnings } from './budget';
import { RunQueue, runId, type Ticket } from './runs';
import { now, setClock } from './clock';
import { localMonth } from '../shared/localday';
import { RoundTally } from './tally';
import { zip, zipTo } from './zip';
import { saveBytes } from './folder-link';
import { shareBytes, shareFormats } from './share';
import { FRAMED_WIDTH, imageThumb, pageThumb, pageOver, pageToLong, pageToPdf, pageToPrinter, pageToPng, pictureToPng } from './print';
import { oldOffice } from './office/old';
import { officeServer, prunePreviews, thumbSource } from './office/tools';
import { howToOpen } from './open-rule';
import { DraftRecord } from './drafts';
import { ShopTray } from './tray';
import { MiniWindow } from './mini';
import { VisitWindow } from './visit';
import { PostcardWall, readPostcardFile } from './postcard';
import { makePostcard, postcardText, wallCards } from '../shared/postcard';
import { OWN_CHARS, ownWords } from '../shared/decision';
import { cleanMusts, pointsIn } from '../shared/musts';
import { shunnedIn } from '../shared/wording';
import { checkWork } from './checkup';
import { maskedCopy, privateBits } from './private';
import { picturesIn } from './pictures-out';
import { workFiles } from './work-files';
import { SameFiles } from './folders';
import { SortFolder } from './sort-folder';
import type { LooseFolder, SameFound } from '../shared/folders';
import { webPage } from './page-in';
import { copiedFrom, copyOutPrompt, COPY_OUT_SCHEMA } from './readers';
import { badFormula, changeCells, sheetsOf } from './cells';
import type { CellChange, Rang, WorkSheet } from '../shared/types';
import { askedBy, sendTo, sendToNamed, taskbarTasks } from './from-windows';
import { dayLog } from '../shared/daylog';
import { morningWord } from '../shared/morning';
import { answerSaid, answersTo, FOR_PHONES, isAsked, unitSaid } from '../shared/answers';
import { meant, whenSaid, surely } from '../shared/oneline';
import type { StepSaid } from '../shared/undo';
import { withPart } from '../shared/gaugeparts';
import { markAt, partsOn, readMark } from '../shared/gauges';
import { forAfar, forLines, onDay } from '../shared/onday';
import { money as inMoney } from '../shared/echo';
import { fileToClipboard, Outgoing } from './outgoing';
import { pillOwners, pillsFor, pillTap } from '../shared/familypills';
import { pickupsFor } from '../shared/pickups';
import { schoolFor, schoolTick } from '../shared/schoolday';
import { mealsOn } from '../shared/meals';
import { doneWords } from '../shared/echo';
import type { LanNote, LanTick, LanToday } from './lan';
import { habitsOn } from '../shared/habits';
import { notesInOrder } from '../shared/desk';
import { canBeOffice, toSlides, toWord } from './to-office';
import { addContents, headings } from './contents';
import { bringHome, fromTheWeb } from './bring-home';
import { barePictures, isPage, writeAlts } from './alts';
import { allOrNothing, inUtf8 } from './own-write';
import { standUp } from './upright';
import { RenameFiles } from './rename-files';
import { PicturesOut } from './pictures-bulk';
import { recordAloud } from './record-aloud';
import { hardToRead } from './legible';
import { checkLinks, linksIn } from './links-out';
import { copies, manyOut } from './many-out';
import { MANY_MOST, MANY_WORDS } from '../shared/manyout';
import { Inbox } from './inbox';
import { KeptAnswers } from './kept-answers';
import { canRecolour, lookOf, recolour, ZOOMS } from './recolour';
import { canSwapPictures, slim, slimmer, swapPicture, swappable } from './swap-picture';
import { csvOf, tablesIn } from './tables';
import { DRAWN, FEEDBACK_CHARS, FEEDBACK_SCHEMA, feedbackPrompt, fixesFrom, PROOF_SCHEMA, proofPrompt, READING_SCHEMA, readingFrom, readingPrompt, sortedFrom, SPLIT_SCHEMA, splitPrompt, stepsFrom } from './readers';
import { halfDone } from './half-done';
import { findLost, lostWorks } from './lost-works';
import { datesIn, type DateIn } from '../shared/datesin';
import { copiedIn, copyDown, picturesOf } from './copied';
import { handOverMonth, papersIn } from './closing';
import { monthOk } from '../shared/closing';
import { lockedPage } from './locked-page';
import { canChangeWords, changeWords, linesIn } from './own-words';
import { addMaterials, copyMaterials, materialsDir, sortHandOver } from './materials';
import { stepCount } from '../shared/board';
import { boardRow, projectFolders, projectSettled, timelineRows } from './projects';
import { newSession, projectBackground } from './project-brief';
import { localDay } from '../shared/localday';
import { ExtraCopies } from './extra-copy';
import { ProjectVersions, type Scope } from './project-versions';
import { cleanScene } from '../shared/scenes';
import { CONNECTION_ID, ConnectionStore } from './connections';
import { ActionLog, ConnectionReads, RoundActions } from './action-log';
import { calendarKind, type FetchText, folderKind, type KindDef, maildraftKind, offerOf, testKind } from './connection-kinds';
import { type NookServer, connectionServers } from './nook-tools';
import { randomUUID } from 'node:crypto';
import { networkInterfaces } from 'node:os';
import { changesBetween, compareFile, kindOf as fileKind, MAX_PICTURE, PICTURE, wordsOfFile } from './compare';
import { CLEARED, clearRoom, roomTaken, type Cleared } from './storage';
import { canSaveAt, heldElsewhere } from './held';
import { mainFile, WordsInside, type FoundInside } from './look';
import { previewOfText } from './office/preview';
import { readDocument } from './office/read';
import { portfolioPage } from './portfolio';
import { readPortfolio } from '../shared/portfolio';
import type { FileChange, FileComparison, MovingFile, WorkPeek } from '../shared/types';
import qrcode from 'qrcode-generator';
import { homeAddresses, LAN_ROLES, LAN_SEES, type LanSees, type LanWork, LanServer, type LanRole, toLanAsk } from './lan';
import { lanPage } from './lan-page';

const here = dirname(fileURLToPath(import.meta.url));

// Crash dumps stay on this computer (userData/Crashpad); nothing is ever uploaded.
crashReporter.start({ uploadToServer: false });
let log: Log | undefined;
process.on('uncaughtException', (err) => log?.error('uncaught exception', err));
process.on('unhandledRejection', (reason) => log?.error('unhandled rejection', reason));
let win: BrowserWindow | null = null;

const send = (channel: string, payload: unknown) => win?.webContents.send(channel, payload);
/** After any answer: the tray and the small window calm down once nothing waits, and the rounds list is current. */
function afterAnswer() {
  if (!broker.waiting) {
    tray.calm();
    mini.feed({ type: 'answered' });
  }
  sendRuns();
}
const broker = new DecisionBroker((req) => {
  send(IPC.decision, req);
  lan?.asksChanged();
  mini.feed({ type: 'ask', serious: req.kind === 'serious', run: req.run, project: many() ? req.project?.title : undefined });
  if (tray.attention(req, settings.get().notify)) log?.info('notice', { kind: 'ask', run: req.run });
  sendRuns();
}, (req, _choice, by) => {
  lan?.asksChanged();
  // Answered on the phone first: the card on the desk is put away (E4).
  if (by === 'phone') {
    send(IPC.decisionSettled, { id: req.id });
    afterAnswer();
  }
});
const iconDir = () => join(app.getAppPath(), 'assets', 'ui');
/** The lamp in the tray. Quitting from its menu closes for real, even with "close to tray" on. */
const tray = new ShopTray(iconDir(), () => win, () => { leaving = true; win?.close(); });
/**
 * The rounds under way (road-to-1.2.md B5), by run id, two at most: each with its own way to stop it, its clock, where it got
 * stuck and what the user answered, and the meeting note it takes.
 */
type Run = { id: string; job: Job; project: RunProject; abort: AbortController; started: number; stuck: StuckTracker; choices: Record<string, string>; note?: (text: string, added?: readonly string[]) => boolean;
  /** What the stretch since Claude Code last reported would cost (B7), and whether that is in the ledger already. */
  unreported?: () => number; counted?: boolean;
  /** Carried on to the shop that finishes this kind of work (plan-1.8.md H4): a picture book, once it is laid out. */
  moved?: boolean };
const runs = new Map<string, Run>();
/** Rounds waiting their turn: what starts one once it may, with what it may spend held, and how its caller hears it was called off. */
type Waiting = Ticket & { title: string; grant?: Grant; go: (grant: Grant) => void; drop: () => void };
const queue = new RunQueue<Waiting>();
/** The folders of rounds finished since the shop opened, whose files their result cards may open. */
const finishedIn = new Set<string>();
/** The first round under way: the tray's step count follows it, and a meeting's note goes to it. */
const lead = (): Run | undefined => runs.values().next().value;
/** Two rounds at once: lines from each then say which project they are about. */
const many = () => runs.size > 1;
/** A round is working in this folder. */
const busyIn = (folder: string) => [...runs.values()].some((r) => r.job.workDir === folder);
/** The corner window shown while the shop is out of sight (plan.md R3). */
const mini = new MiniWindow(join(here, '../preload/index.cjs'), (w) => {
  if (process.env.ELECTRON_RENDERER_URL) w.loadURL(`${process.env.ELECTRON_RENDERER_URL}/mini.html`);
  else w.loadFile(join(here, '../renderer/mini.html'));
}, () => ({ corner: settings.get().miniCorner, size: settings.get().miniSize }));
/**
 * The notes with a time (plan-2.1.md K52): told by the system when the shop is out of sight, by the shop itself when it is
 * not. After the computer has slept, what came due meanwhile is told at the first look.
 */
const RING_LOOK_MS = 15_000;
/** What came due where it was not to be told (plan-2.1.md K443): in the quiet hours out of sight, or in a stretch of focus that is not to be broken into. Told together afterwards. */
let held: Rang[] = [];
function holding(): boolean {
  const s = settings.get();
  const { clock } = memory.desk();
  return (tray.away() && isQuiet(new Date().getHours(), s)) || (s.focusHold && !!clock && !clock.resting && leftMs(clock, Date.now()) > 0);
}
/** By the system when the shop is out of sight, and in the shop either way, where it waits to be seen to. */
function tellRing(title: string, due: Rang[], late: boolean) {
  const told = settings.get().notify && tray.notice(title, due.map((d) => d.text).join(strings.app.listSeparator).slice(0, 200), () => {});
  send(IPC.noteRing, { due, late, told });
}
let rungTo = Date.now();
function ringNotes() {
  const from = rungTo;
  rungTo = Date.now();
  // A new day finds what comes every week in its plan (plan-2.1.md K363).
  const planned = memory.changeDesk({ do: 'weekToday' }, new Date());
  if (planned) win?.webContents.send(IPC.deskPush, planned);
  const desk = memory.desk();
  const today = localDay(new Date());
  // The habits with a time of their own (plan-2.1.md K131) are told in the same breath, and what the day's plan has begin now (K143).
  const notes = notesRinging(desk.notes, from, rungTo).map((n): Rang => ({ of: 'note', id: n.id, text: n.text.replace(/\s+/g, ' ') }));
  const habits = habitsRinging(desk.habits, from, rungTo, today).map((h): Rang => ({ of: 'habit', id: h.id, text: h.name }));
  const plans = plansRinging(desk.plan, from, rungTo, today).map((b): Rang => ({ of: 'plan', id: b.at, text: b.text }));
  const pills = pillsRinging(desk.pills, from, rungTo, today).map((x): Rang => ({ of: 'pill', id: `${x.pill.id} ${x.at}`, text: `${x.at} ${pillWords(x.pill)}` }));
  const due = [...pills, ...notes, ...habits, ...plans];
  if (holding()) return void held.push(...due);
  const late = held;
  held = [];
  if (late.length) tellRing(strings.ui.notes.heldTitle, late, true);
  if (due.length) tellRing(pills.length ? strings.ui.pills.ringTitle : notes.length ? strings.ui.notes.ringTitle : habits.length ? strings.ui.habits.ringTitle : strings.ui.dayPlan.ringTitle, due, false);
}
/** One word about the day (plan-2.1.md K414), at the hour chosen or the first time the computer is on after it, once a day and not past two. */
function tellMorning() {
  const { morning, morningTold, notify } = settings.get();
  const day = localDay(new Date());
  const hour = new Date().getHours();
  if (!morning || !notify || morningTold === day || hour < morning || hour >= 14 || powerMonitor.getSystemIdleTime() >= 300) return;
  settings.update({ morningTold: day });
  const M = strings.ui.morning;
  const said = morningWord(memory.desk(), day, new Map(memory.get().projects.map((p) => [p.id, p.title])), { on: strings.ui.month.on, soon: M.soon, notes: M.notes, chores: M.chores, join: M.join, comma: strings.app.listSeparator });
  if (said) tray.notice(M.title, said.slice(0, 240), () => send(IPC.openThing, 'today'));
}
/** The timers (plan-2.1.md K85): looked at each second while one is going; what came due while the computer slept is told on waking. */
function ringTimers() {
  const over = timersOver(memory.desk().timers, Date.now());
  if (!over.length) return;
  const T = strings.ui.timers;
  let desk: Desk | null = null;
  for (const t of over) desk = memory.changeDesk({ do: 'dropTimer', id: t.id }, now());
  if (desk) for (const w of BrowserWindow.getAllWindows()) if (w === win || mini.is(w)) w.webContents.send(IPC.deskPush, desk);
  const text = over.map((t) => t.name || T.plain).join(strings.app.listSeparator);
  if (settings.get().notify) tray.notice(T.over, text, () => win?.webContents.send(IPC.timerRing, null));
  win?.webContents.send(IPC.timerRing, text);
}
/**
 * Time to look up (plan-2.1.md K114): minutes at the computer, in any program, counted by when a key or the mouse was last
 * touched. Five minutes away is a rest already. Nothing is said in the quiet hours or while a stretch of focus runs; it
 * waits for the end of it. Only how long ago the last touch was is read, never what it was.
 */
let atWork = 0;
function watchEyes() {
  const every = settings.get().eyeRest;
  const idle = powerMonitor.getSystemIdleTime();
  if (!every || idle >= 300) { atWork = 0; return; }
  if (idle < 60) atWork++;
  const clock = memory.desk().clock;
  if (atWork < every || (clock && !clock.resting) || isQuiet(new Date().getHours(), settings.get())) return;
  atWork = 0;
  if (win?.isFocused()) return send(IPC.eyeRest, every);
  const E = strings.ui.eyes;
  if (settings.get().notify) tray.notice(E.title, fill(E.words, { n: String(every) }), () => send(IPC.eyeRest, every));
}
/** A note from anywhere (plan-2.1.md K48): the same keys whatever program is in front, only if switched on. */
const NOTE_KEYS = 'CommandOrControl+Alt+N';
function watchNoteKeys() {
  globalShortcut.unregister(NOTE_KEYS);
  if (settings.get().quickNote && !globalShortcut.register(NOTE_KEYS, () => mini.write())) log?.warn('the keys for a note are taken by another program');
}
/** Someone else's shop, from a postcard (docs/plan-1.5.md E3), in a window of its own over this one. */
const visit = new VisitWindow(join(here, '../preload/visit.cjs'), (w) => {
  if (process.env.ELECTRON_RENDERER_URL) w.loadURL(`${process.env.ELECTRON_RENDERER_URL}/visit.html`);
  else w.loadFile(join(here, '../renderer/visit.html'));
});
/** Show the corner window exactly when the shop is out of sight and the user wants it. */
function updateMini() {
  const away = Boolean(win && !win.isDestroyed() && (!win.isVisible() || win.isMinimized()));
  mini.setVisible(away && !leaving && !quitting && settings.get().mini);
  if (!away) mini.feed({ type: 'seen' });
}
let settings: SettingsStore;
let pending: PendingStore;
/** The scheduled commissions (road-to-1.2.md B6). */
let schedules: ScheduleStore;
let memory: MemoryStore;
let postcards: PostcardWall;
let versions: VersionStore;
/** Every round's version of every project (B2), in the same folder as the lent folders' originals. */
let projectVersions: ProjectVersions;
let keys: KeyStore;
/** Every provider's key, each on its own (plan-1.6.md F7); the Anthropic one is the same file as `keys`. */
let providerKeys: ProviderKeys;
/** The user's connections (road-to-1.3.md C4). */
let connections: ConnectionStore;
/** The record of outside actions (road-to-1.3.md C6), actions.jsonl in the data folder. */
let actionLog: ActionLog;
let connectionReads: ConnectionReads;
let drafts: DraftRecord;
let spend: SpendLedger;
/** What the rounds under way may still spend (road-to-1.2.md B8). */
const reservations = new Reservations();
/** Set once the user chose to stop and close, so the close prompt doesn't come back. */
let quitting = false;
/** Windows is shutting down or signing out (road-to-1.2.md B7): the rounds under way are interrupted, nothing new starts. */
let ending = false;
/** When the computer last slept and woke (B7). */
const sleep = new Sleep();
/** Rounds that failed for the network around a sleep: carried on by themselves once the network is back (B7). */
const toWake = new Set<string>();
/** Keeps the computer from sleeping by itself while a round runs (B7); closing the lid still puts it to sleep. */
let awake: number | undefined;
/** Set when the user quits from the tray, so closing doesn't just hide the window. */
let leaving = false;

/** The only pages the renderer can open in a browser. */
const LINKS: Record<ExternalLink, string> = {
  claudeSetup: 'https://code.claude.com/docs/en/setup',
  apiKeys: 'https://console.anthropic.com/settings/keys',
  billing: 'https://console.anthropic.com/settings/billing',
  limezu: 'https://limezu.itch.io/',
  music: 'https://freemusicarchive.org/music/alex-morgan',
};

/** Opened at login (road-to-1.2.md B6): the shop starts in the tray, its window out of sight until the lamp is clicked. */
const startInTray = process.argv.includes('--tray');

function createWindow() {
  win = new BrowserWindow({
    show: !startInTray,
    width: 1280,
    height: 720,
    minWidth: 640,
    minHeight: 360,
    title: strings.app.title,
    backgroundColor: '#1b1712',
    useContentSize: true,
    icon: join(iconDir(), 'icon.png'),
    webPreferences: {
      preload: join(here, '../preload/index.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      // The shop's sounds and music start without waiting for a click.
      autoplayPolicy: 'no-user-gesture-required',
    },
  });
  // Closing mid-commission asks first; stopping is the second, deliberate choice.
  win.on('close', (e) => {
    // With "close to tray" on, the shop keeps running out of sight (a commission carries on too).
    if (!leaving && !quitting && settings.get().closeToTray && tray.available) {
      e.preventDefault();
      win?.hide();
      return;
    }
    if (!runs.size || quitting || !win) return;
    const R = strings.ui.run;
    // With a tray, the work can also go on out of sight this once, without changing the setting (B6, Q-B3).
    const choice = dialog.showMessageBoxSync(win, {
      type: 'question', title: R.closeTitle, message: R.closeTitle, detail: R.closeText,
      buttons: tray.available ? [R.keepGoing, R.stopAndClose, R.toTray] : [R.keepGoing, R.stopAndClose], defaultId: 0, cancelId: 0, noLink: true,
    });
    if (choice !== 1) {
      // The quit is off, and this is what would have ended it.
      leaving = false;
      e.preventDefault();
      if (choice === 2) {
        win.hide();
        log?.info('tucked into the tray');
      }
      return;
    }
    // Kept, because the question promised it: the shop offers to carry on when it next opens.
    quitting = true;
  });
  rightClicks(win);
  win.on('hide', updateMini);
  win.on('show', updateMini);
  win.on('minimize', updateMini);
  win.on('restore', updateMini);
  win.on('closed', () => mini.destroy());
  // Windows asks before shutting down or signing out, then says it is happening: either way no question card (B7).
  win.on('query-session-end', () => endSession('query'));
  win.on('session-end', () => endSession('end'));
  win.webContents.on('render-process-gone', (_e, details) => log?.error('renderer gone', details));
  win.webContents.on('console-message', (e) => {
    // Electron passes the details on the event; only errors are worth keeping.
    const { level, message } = e as unknown as { level?: string; message?: string };
    if (level === 'error') log?.warn('renderer error', message);
  });
  if (process.env.ELECTRON_RENDERER_URL) win.loadURL(process.env.ELECTRON_RENDERER_URL);
  else win.loadFile(join(here, '../renderer/index.html'));
}

const recordingFor = (kind: string) => join(app.getPath('userData'), 'recordings', `${Date.now()}-${kind}.jsonl`);
const emitters = {
  emit: (event: unknown) => send(IPC.rawEvent, event),
  emitAi: (event: AiEvent) => {
    send(IPC.aiEvent, { ...event, raw: undefined });
    mini.feed({ type: 'ai', event: { kind: event.kind, agent: event.agent, plain: event.plain, todos: event.todos } });
    if (event.agent === 'main' && event.todos) tray.setStep(stepCount(event.todos));
    if (event.kind === 'done' || event.kind === 'failed' || event.kind === 'cancelled' || event.kind === 'session_start') tray.setStep(undefined);
  },
};
/** One round's events: each carries its run id and project (B5). The tray's step count follows the first round only. */
function emittersFor(run: string, project: RunProject) {
  return {
    emit: emitters.emit,
    emitAi: (event: AiEvent) => {
      // A picture book is drawn in the studio and laid out in the print shop (plan-1.8.md H4): the round goes there as it
      // is laid out, so the laying out itself is played there.
      const me = runs.get(run);
      if (me && !me.moved && event.kind === 'tool_start' && event.tool && movesOn(me.job.form.template, event.tool)) {
        me.moved = true;
        sendRuns();
      }
      send(IPC.aiEvent, { ...event, raw: undefined, run, project });
      const step = event.agent === 'main' && event.todos ? stepCount(event.todos) : undefined;
      if (!hushed(run)) lan?.push({ t: event.t, kind: event.kind, agent: event.agent, plain: event.plain, run, title: project.title, ...(event.tool ? { tool: event.tool } : {}), ...(step ? { step: { ...step, text: event.todos![step.n - 1].text } } : {}) });
      mini.feed({ type: 'ai', run, project: many() ? project.title : undefined, event: { kind: event.kind, agent: event.agent, plain: event.plain, todos: event.todos } });
      if (lead()?.id !== run) return;
      if (event.agent === 'main' && event.todos) tray.setStep(stepCount(event.todos));
      if (event.kind === 'done' || event.kind === 'failed' || event.kind === 'cancelled' || event.kind === 'session_start') tray.setStep(undefined);
    },
  };
}

// The key is only read in the main process; the renderer just gets a boolean.
// Debug tools are for development; a packaged build hides them unless LAMPLIGHT_DEBUG=1.
/**
 * The Microsoft Store build (an MSIX package). Store policy 10.2.2/10.2.3 rules out running a downloaded
 * installer script from the app, so there the app only shows the official steps. LAMPLIGHT_STORE=1 plays
 * the Store build in development.
 */
const storeBuild = () => process.windowsStore === true || (!app.isPackaged && process.env.LAMPLIGHT_STORE === '1');
/** The last Claude Code version written to the log as unusual, so it is noted once rather than on every check. */
let lastNotedVersion: string | undefined;
const debugEnabled = () => !app.isPackaged || process.env.LAMPLIGHT_DEBUG === '1';
// The simulations move the shop to another day (clock.ts); a packaged build always keeps the computer's.
if (!app.isPackaged && process.env.LAMPLIGHT_CLOCK) setClock(process.env.LAMPLIGHT_CLOCK);
/** The key saved in the app wins over ANTHROPIC_API_KEY; a dev subscription only counts unpackaged. */
const credentials = () => {
  const p = settings.get().provider;
  // Another provider than Anthropic: its own key, and nothing from the environment (F7).
  return p.kind === 'anthropic' ? pickCredentials(keys.get(), process.env, app.isPackaged) : providerCredentials(p, (slot) => providerKeys.get(slot));
};
/** The model a commission runs on: a compatible service's own, else the tier (F6, F7). */
const runModel = (form: CommissionForm) => {
  const p = settings.get().provider;
  return p.kind === 'compatible' ? p.model : modelFor(form, settings.get().modelTier);
};
/** A talk with Adeng: a compatible service's faster model when it has one, else the tier's (F6, F7). */
const talkModel = () => {
  const p = settings.get().provider;
  return p.kind === 'compatible' ? p.fastModel ?? p.model : TIER_MODEL[consultTier(settings.get().modelTier)];
};
/** The prices to count a run's cost with: only a compatible service's, which Claude Code cannot price (F7). */
const runPrices = () => {
  const p = settings.get().provider;
  return p.kind === 'compatible' ? p.prices : undefined;
};
ipcMain.handle(IPC.envStatus, async (): Promise<EnvStatus> => {
  const creds = credentials();
  const claude = locateClaude();
  const found = claude === null ? null : await claudeVersion(claude);
  if (found && found.compat !== 'ok' && found.version !== lastNotedVersion) {
    lastNotedVersion = found.version;
    log?.info('claude code version', found);
  }
  return {
    hasApiKey: creds !== null,
    hasClaude: claude !== null,
    claudeVersion: found?.version,
    claudeCompat: found?.compat,
    claudeTested: found?.tested,
    store: storeBuild(),
    debug: debugEnabled(),
    keySource: creds?.source ?? null,
    keyHint: creds?.apiKey ? (creds.provider ? providerHint(creds.apiKey) : keyHint(creds.apiKey)) : undefined,
    installCommand: installCommand(process.platform),
    platform: process.platform,
  };
});
/** Write the diagnostics zip where the user picks (the desktop by default) and show it; null if they cancel. */
async function exportDiagnostics(): Promise<string | null> {
  if (!win || !log) return null;
  const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
  const to = await saveAs(`lamplight-diagnostics-${stamp}.zip`, 'Zip', 'zip');
  if (!to) return null;
  const creds = credentials();
  const claude = locateClaude();
  writeFileSync(to, zip(diagnosticsEntries({
    app: { version: app.getVersion(), packaged: app.isPackaged, electron: process.versions.electron, chrome: process.versions.chrome, node: process.versions.node, locale: app.getLocale() },
    os: { platform: process.platform, release: release(), arch: arch() },
    hasClaude: claude !== null,
    claude: claude === null ? null : await claudeVersion(claude).catch(() => null),
    keySource: creds?.source ?? null,
    settings: settings.get(),
    defaultWorkRoot: defaultWorkRoot(app.getPath('documents')),
    logDir: log.dir,
    crashDir: app.getPath('crashDumps'),
    home: homedir(),
  })));
  log.info('diagnostics exported');
  shell.showItemInFolder(to);
  return to;
}
ipcMain.handle(IPC.exportDiagnostics, (): Promise<string | null> => exportDiagnostics());
/**
 * "Write to us": opens the user's own mail program with our address, a subject and a short footer filled in.
 * Nothing is sent from here. With `diagnostics`, the zip is exported first (they attach it themselves);
 * cancelling that save cancels the letter too.
 */
ipcMain.handle(IPC.writeToUs, async (_e, letter: Partial<Letter> | undefined): Promise<WriteResult> => {
  const about = letter?.about === 'content' ? 'content' : 'problem';
  const title = typeof letter?.title === 'string' ? letter.title.slice(0, 80) : undefined;
  let file: string | null = null;
  if (letter?.diagnostics === true) {
    file = await exportDiagnostics();
    if (!file) return { opened: false, cancelled: true };
  }
  const mail = feedbackMail({ version: app.getVersion(), os: osName(process.platform, release()), diagnostics: file ?? undefined, about, title });
  try {
    await shell.openExternal(mailtoUrl(mail));
    log?.info('feedback mail opened', { about, diagnostics: Boolean(file) });
    return { opened: true, file: file ?? undefined };
  } catch (err) {
    log?.warn('feedback mail not opened', { error: String(err) });
    return { opened: false, file: file ?? undefined };
  }
});
ipcMain.handle(IPC.copyInstallCommand, () => clipboard.writeText(installCommand(process.platform)));
// "Install it for me": the official installer, run once at a time; the setup card notices when Claude Code lands.
let installing: Promise<boolean> | null = null;
ipcMain.handle(IPC.installClaude, (): Promise<boolean> => {
  if (storeBuild()) return Promise.resolve(false);
  installing ??= runInstaller().then(({ ok, output }) => {
    log?.info('claude install', { ok, found: locateClaude() !== null, output });
    installing = null;
    return ok && locateClaude() !== null;
  });
  return installing;
});
ipcMain.handle(IPC.saveApiKey, (_e, key: unknown): Promise<KeySaveResult> =>
  saveKey(typeof key === 'string' ? key : '', keys, (url, init) => net.fetch(url, init)));
ipcMain.handle(IPC.clearApiKey, () => keys.clear());
// Another provider (F7): checked and kept with its key; settings then hold it, never the key.
ipcMain.handle(IPC.saveProvider, async (_e, provider: unknown, key: unknown): Promise<ProviderSaveResult> => {
  const r = await saveProvider(provider as Provider, typeof key === 'string' ? key : '', providerKeys, (url, init) => net.fetch(url, init));
  if (r.ok) settings.update({ provider: r.provider });
  log?.info('provider saved', { kind: (provider as Provider)?.kind, ok: r.ok, ...(r.ok ? { verified: r.verified } : { reason: r.reason }) });
  return r;
});
// Whether a provider has a key kept, by its last four characters.
ipcMain.handle(IPC.providerKey, (_e, provider: unknown): string | null => {
  const key = providerKeys.get(secretSlot(provider as Provider));
  return key ? providerHint(key) : null;
});
ipcMain.handle(IPC.spendThisMonth, (): number => spend.thisMonth(now()));
// What one commission costs on each model tier, for settings (plan-1.6.md F6).
ipcMain.handle(IPC.modelCosts, () => modelCosts(spend.averageByTier()));
// Who spent it, by name: the owner at the computer, a paired device, or one since removed (E5).
ipcMain.handle(IPC.spendMonths, () => spend.months().map(({ people, ...m }) => people
  ? { ...m, people: Object.entries(people).map(([who, usd]) => ({ who: who ? (personOf(who)?.name ?? null) : '', usd })) }
  : m));
ipcMain.handle(IPC.monthBudget, () => ({ capUsd: settings.get().monthCapUsd, spentUsd: spend.thisMonth(now()) }));
ipcMain.handle(IPC.monthCapNews, (): number | null => {
  const raised = settings.raisedMonthCap ? settings.get().monthCapUsd : null;
  settings.raisedMonthCap = false;
  return raised;
});
/**
 * The kinds of connection this build can make (road-to-1.3.md C4). C5 brings the real ones; until then only a development
 * build has one, the test connection, whose secret a simulated run may name (LAMPLIGHT_TEST_SECRET) to look for it later.
 */
const connectionKinds = (): KindDef[] => [
  folderKind(pickLinkFolder, (path) => holdsTooMuch(path) || [settings.get().workRoot, app.getPath('userData')].some((own) => insideForReal(own, path))),
  calendarKind(fetchCalendar, !app.isPackaged),
  maildraftKind(drafts),
  ...(app.isPackaged ? [] : [testKind(() => process.env.LAMPLIGHT_TEST_SECRET || `test-${randomUUID()}`, join(app.getPath('userData'), 'test-outside'))]),
];
/** The folder a synced-folder connection links (C5), picked in the main process's own dialog. */
async function pickLinkFolder(): Promise<string | null> {
  if (!win) return null;
  const r = await dialog.showOpenDialog(win, { properties: ['openDirectory'] });
  return r.canceled ? null : r.filePaths[0] ?? null;
}
/**
 * A calendar's address fetched (C5): no cookies, no redirects followed (one could lead anywhere), and given up after 20
 * seconds. The address never goes into a message.
 */
const fetchCalendar: FetchText = (url) => net.fetch(url, { redirect: 'error', credentials: 'omit', signal: AbortSignal.timeout(20_000) });
const kindOf = (kind: unknown) => connectionKinds().find((k) => k.kind === kind);
/** A connection's server for a round: its tools, each call noted as its last use; null for a kind this build cannot run. */
function connectionServer(c: Connection): NookServer | null {
  const def = kindOf(c.kind);
  return def ? { name: c.id, tools: def.tools(c, () => connections.secret(c.id)), used: () => connections.used(c.id), connection: { id: c.id, label: c.label, kind: c.kind } } : null;
}
/** Each round's preview pages for the result card's thumbnail (C1), in the data folder, the newest runs' only. */
const previewsDir = () => join(app.getPath('userData'), 'previews');
/** The shop's own tools, on every round: Word, Excel, PowerPoint and PDF (C1). */
const shopServers = (): NookServer[] => [officeServer({ previews: previewsDir(), toPdf: pageToPdf, toPng: pageToPng })];
/** The screens a thumbnail is taken from: a page as on a small laptop, a preview page at its own width. */
const PAGE_SCREEN = { width: 1024, height: 640 };
const PREVIEW_SCREEN = { width: 560, height: 420 };
/**
 * The result card's thumbnail (road-to-1.3.md C1), or nothing when its main file has no picture (thumbSource). A page
 * opens in the same walled-off window as a PDF does, a made Office file through its preview page.
 */
async function cardThumb(main: string, workDir: string, run: string, wide?: number): Promise<string | undefined> {
  const src = thumbSource(main, workDir, previewsDir(), run);
  if (!src) return undefined;
  if ('image' in src) return imageThumb(src.image, wide);
  return 'preview' in src ? pageThumb(src.folder, src.page, PREVIEW_SCREEN, true, wide) : pageThumb(src.folder, src.page, PAGE_SCREEN, false, wide);
}
/** The most lines a look at a work shows (K17). */
const PEEK_LINES = 400;
/** A work read through in the shop: more than this and the page would drag. */
const READ_LINES = 8000;
/**
 * A finished work as a picture as wide as asked (plan-2.1.md K15, K17): a page or a picture as the result card has it, and
 * a Word, Excel or PowerPoint file drawn again from what is in it now. Undefined for anything with no picture.
 */
async function workPicture(main: string, folder: string, wide: number): Promise<string | undefined> {
  if (fileKind(main) !== 'office') return cardThumb(main, folder, '', wide);
  const page = join(previewsDir(), 'look', 'page.html');
  mkdirSync(dirname(page), { recursive: true });
  writeFileSync(page, previewOfText(extname(main).slice(1).toLowerCase() as 'docx' | 'xlsx' | 'pptx', readDocument(main)));
  return pageThumb(dirname(page), page, PREVIEW_SCREEN, true, wide);
}
/** Small pictures of works for the wall of them (plan-2.1.md K29), one at a time, kept beside the previews until the work changes. */
const THUMB_WIDE = 360;
let thumbs: Promise<unknown> = Promise.resolve();
ipcMain.handle(IPC.workThumb, (_e, id: unknown): Promise<string | null> => {
  const next = thumbs.then(async () => {
    const memo = memory.find(String(id));
    const main = mainFile(memo);
    if (!main) return null;
    const st = statSync(main);
    const kept = join(previewsDir(), 'look', `${memo!.id}-${Math.round(st.mtimeMs)}-${st.size}.png`);
    if (existsSync(kept)) return `data:image/png;base64,${readFileSync(kept).toString('base64')}`;
    const png = await workPicture(main, memo!.folder, THUMB_WIDE);
    if (!png) return null;
    mkdirSync(dirname(kept), { recursive: true });
    writeFileSync(kept, Buffer.from(png.slice(png.indexOf(',') + 1), 'base64'));
    return png;
  }).catch(() => null);
  thumbs = next;
  return next;
});
const wordsInside = new WordsInside();
/** The main files of works to go on from (plan-2.1.md K19), in the order asked; a work whose file is gone is left out. */
ipcMain.handle(IPC.workFiles, (_e, ids: unknown): string[] => (Array.isArray(ids) ? ids : []).flatMap((id) => mainFile(memory.find(String(id))) ?? []));
ipcMain.handle(IPC.handedOver, (_e, id: unknown): string[] => {
  const memo = memory.find(String(id));
  const dir = memo?.folder && !memo.form?.inPlace && memo.form?.materials?.length ? join(memo.folder, materialsDir()) : '';
  return dir && existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).filter((e) => e.isFile()).map((e) => join(dir, e.name)) : [];
});
/** Several works in one zip (plan-2.1.md K42), each in a folder with its own name; how many went in, or null if called off. */
ipcMain.handle(IPC.packWorks, async (_e, ids: unknown): Promise<number | null> => {
  const works = (Array.isArray(ids) ? ids : []).flatMap((id) => memory.find(String(id)) ?? []).filter((c) => c.folder && existsSync(c.folder));
  const to = works.length ? await saveAs(`${folderName(strings.ui.shelf.packName)}.zip`, 'ZIP', 'zip') : null;
  if (!to) return null;
  const used = new Set<string>();
  const entries = works.flatMap((c) => {
    let name = folderName(c.title);
    for (let i = 2; used.has(name.toLowerCase()); i++) name = `${folderName(c.title)} ${i}`;
    used.add(name.toLowerCase());
    // In a folder the user lent only the work itself: the rest there was theirs before.
    const main = mainFile(c);
    const files = c.form?.inPlace ? (main ? [main] : []) : entriesIn(c.folder).filter((p) => !p.endsWith('/') && !ownerNote(c.folder, p)).map((p) => join(c.folder, p));
    return files.map((f) => ({ name: `${name}/${c.form?.inPlace ? basename(f) : relative(c.folder, f).replaceAll('\\', '/')}`, read: () => readFileSync(f) }));
  });
  await zipTo(to, entries, now());
  saved(to);
  return works.length;
});
ipcMain.handle(IPC.searchInside, (_e, query: unknown): Promise<FoundInside[] | null> => wordsInside.find(String(query).slice(0, 100), memory.finishedWorks()));
ipcMain.handle(IPC.peekWork, async (_e, id: unknown): Promise<WorkPeek | null> => {
  const memo = memory.find(String(id));
  const main = mainFile(memo);
  if (!main) return null;
  const type = PICTURE[extname(main).toLowerCase()];
  const picture = type ? (statSync(main).size <= MAX_PICTURE ? `data:${type};base64,${readFileSync(main).toString('base64')}` : undefined)
    : await workPicture(main, memo!.folder, FRAMED_WIDTH).catch(() => undefined);
  let words: string[] = [];
  try { words = wordsOfFile(main); } catch (err) { log?.warn('no words out of a work', err); }
  return { file: basename(main), ...(picture ? { picture } : {}), words: words.slice(0, PEEK_LINES), more: words.length > PEEK_LINES };
});
ipcMain.handle(IPC.readWork, (_e, id: unknown): string[] | null => {
  const main = mainFile(memory.find(String(id)));
  if (!main) return null;
  try { return wordsOfFile(main).slice(0, READ_LINES); } catch (err) { log?.warn('no words out of a work', String(err)); return null; }
});
ipcMain.handle(IPC.copiedIn, (_e, id: unknown) => {
  const memo = memory.find(String(id));
  return memo?.form?.template === 'copyin' ? { ...(copiedIn(memo.folder) ?? { rows: [], left: [] }), pictures: picturesOf(memo.folder) } : null;
});
/** A month closed at the counting house (docs/closing.md): put in a folder where the user says, and nowhere else. */
ipcMain.handle(IPC.monthPapers, () => papersIn(memory.get().commissions));
ipcMain.handle(IPC.handOverMonth, async (_e, month: unknown): Promise<{ name: string; missing: number } | 'trouble' | null> => {
  if (!monthOk(month)) return null;
  const r = await dialog.showOpenDialog(win!, { defaultPath: app.getPath('documents'), properties: ['openDirectory', 'createDirectory'] });
  if (r.canceled || !r.filePaths[0]) return null;
  try {
    const made = await handOverMonth({ desk: memory.desk(), month, today: localDay(now()), works: memory.get().commissions, into: r.filePaths[0], pdf: htmlToPdf });
    log?.info('a month handed over', { missing: made.missing });
    shell.openPath(made.folder);
    return { name: basename(made.folder), missing: made.missing };
  } catch (err) {
    log?.warn('a month not handed over', String(err).slice(0, 300));
    return 'trouble';
  }
});
ipcMain.handle(IPC.datesInWork, (_e, id: unknown): DateIn[] | null => {
  const main = mainFile(memory.find(String(id)));
  if (!main) return null;
  try { return datesIn(wordsOfFile(main), localDay(now())); } catch (err) { log?.warn('no words out of a work', String(err)); return null; }
});
ipcMain.handle(IPC.filesInWork, (_e, id: unknown): WorkFile[] => {
  const memo = memory.find(String(id));
  return memo?.folder && existsSync(memo.folder) ? workFiles(memo) : [];
});
ipcMain.handle(IPC.openWorkFile, async (_e, id: unknown, name: unknown, how: unknown): Promise<boolean> => {
  const memo = memory.find(String(id));
  // Only one that is on the list, and really inside the folder.
  if (!memo?.folder || !existsSync(memo.folder) || !workFiles(memo).some((f) => f.name === name)) return false;
  const file = join(memo.folder, String(name));
  if (!insideForReal(memo.folder, file)) return false;
  if (how === 'open' && howToOpen(file, drafts).open) return (await shell.openPath(file)) === '';
  shell.showItemInFolder(file);
  return true;
});
/** Changing words in a work oneself (plan-2.1.md K208). What it was before is kept as a version, and what it is now as the next. */
ipcMain.handle(IPC.workLines, (_e, id: unknown): string[] | null => {
  const main = mainFile(memory.find(String(id)));
  if (!main || !canChangeWords(main)) return null;
  try { return linesIn(main); } catch (err) { log?.warn('no lines out of a work', String(err)); return null; }
});
/** The user's own file to be made into many (D7), chosen by the user; the window never names it. */
let ownTemplate: string | null = null;
ipcMain.handle(IPC.pickOwnTemplate, async () => {
  const r = await dialog.showOpenDialog(win!, { properties: ['openFile'], filters: [{ name: strings.ui.manyOwn.title, extensions: ['docx', 'pptx', 'txt', 'md'] }] });
  const file = r.canceled ? undefined : r.filePaths[0];
  if (!file) return null;
  try {
    const problem = sourceProblem(file, 40 * 1024 * 1024);
    if (problem) return { problem };
    const lines = canChangeWords(file) ? linesIn(file, Infinity) : [];
    if (!lines.length) return { problem: 'old' as const };
    ownTemplate = file;
    return { name: basename(file), lines };
  } catch (err) {
    log?.warn('a file to be made into many could not be read', String(err));
    return { problem: 'old' as const };
  }
});
ipcMain.handle(IPC.manyOut, async (_e, id: unknown, finds: unknown, rows: unknown): Promise<number | null> => {
  // No id: the user's own file, the one chosen last.
  const memo = id === null ? undefined : memory.find(String(id));
  const main = id === null ? ownTemplate : mainFile(memo);
  const strs = (v: unknown, most: number) => (Array.isArray(v) ? v : []).filter((s): s is string => typeof s === 'string' && s.length <= 500).slice(0, most);
  const words = strs(finds, MANY_WORDS).filter((w) => w.trim());
  const list = (Array.isArray(rows) ? rows : []).slice(0, MANY_MOST).map((r) => strs(r, MANY_WORDS));
  if ((id !== null && !memo) || !main || !existsSync(main) || !canChangeWords(main) || !words.length || !list.length) return null;
  const r = await dialog.showOpenDialog(win!, { properties: ['openDirectory', 'createDirectory'] });
  if (r.canceled || !r.filePaths[0]) return null;
  // A folder of its own, never one that is there: nothing of the user's is written over.
  const name = (memo ? memo.title : basename(main, extname(main))).replace(/[\\/:*?"<>|]/g, ' ').trim().slice(0, 60) || 'works';
  let to = join(r.filePaths[0], name);
  for (let k = 2; existsSync(to); k++) to = join(r.filePaths[0], `${name} (${k})`);
  try {
    if (!memo) mkdirSync(to, { recursive: true });
    const n = memo ? manyOut(memo, main, to, words, list) : copies(main, to, words, list);
    shell.openPath(to);
    return n;
  } catch (err) {
    log?.warn('not saved as many', String(err));
    return null;
  }
});
/** Some words changed for others in several works (plan-2.1.md K246); `to` null only counts them. */
ipcMain.handle(IPC.swapWords, (_e, ids: unknown, find: unknown, to: unknown): Swapped[] => {
  if (typeof find !== 'string' || !find.trim() || find.length > 200 || (to !== null && (typeof to !== 'string' || to.length > 200))) return [];
  return (Array.isArray(ids) ? ids : []).slice(0, 50).map(String).map((id): Swapped => {
    const main = mainFile(memory.find(id));
    if (!main || !canChangeWords(main)) return { id, n: 0 };
    try {
      const changes = linesIn(main, Infinity).flatMap((was, i) => (was.includes(find) ? [{ i, was, now: was.split(find).join(to ?? '') }] : []));
      const n = changes.reduce((sum, c) => sum + c.was.split(find).length - 1, 0);
      const line = changes[0]?.was.slice(Math.max(0, changes[0].was.indexOf(find) - 20)).slice(0, 60);
      if (to === null || !n) return { id, n, ...(line ? { line } : {}) };
      const r = changeIn(id, changes, (title) => title.split(find).join(to));
      return { id, n, ...(r === 'done' ? {} : { why: r }) };
    } catch (err) {
      log?.warn('words not looked through', String(err));
      return { id, n: 0 };
    }
  });
});
ipcMain.handle(IPC.swappablePictures, (_e, id: unknown): WorkPicture[] => {
  const memo = memory.find(String(id));
  const main = mainFile(memo);
  if (!main || !canSwapPictures(main)) return [];
  try { return swappable(memo!.folder, main); } catch (err) { log?.warn('no pictures out of a work', String(err)); return []; }
});
ipcMain.handle(IPC.swapPicture, async (_e, id: unknown, key: unknown): Promise<HandChange | null> => {
  const memo = memory.find(String(id));
  const main = mainFile(memo);
  if (!memo || !main || typeof key !== 'string') return 'gone';
  const r = await dialog.showOpenDialog(win!, { title: strings.ui.swapPicture.dialog, properties: ['openFile'], filters: [{ name: strings.ui.swapPicture.kinds, extensions: ['png', 'jpg', 'jpeg'] }] });
  if (r.canceled || !r.filePaths[0]) return null;
  return byHand(memo, 1, () => swapPicture(memo.folder, main, key, r.filePaths[0], theirsIn(memo)), 'picture');
});
ipcMain.handle(IPC.workLook, (_e, id: unknown): WorkLook | null => {
  const memo = memory.find(String(id));
  const main = mainFile(memo);
  if (!main || !canRecolour(main)) return null;
  try { return lookOf(memo!.folder, main, workFiles(memo!).map((f) => f.name)); } catch (err) { log?.warn('no colours out of a work', String(err)); return null; }
});
ipcMain.handle(IPC.changeLook, (_e, id: unknown, to: unknown, zoom: unknown): HandChange => {
  const memo = memory.find(String(id));
  const main = mainFile(memo);
  if (!memo || !main || !canRecolour(main)) return 'gone';
  const map = Object.fromEntries(Object.entries((to && typeof to === 'object' ? to : {}) as Record<string, unknown>).filter((e): e is [string, string] => e.every((c) => /^#[0-9a-f]{6}$/.test(String(c)))));
  return byHand(memo, 1, () => recolour(memo.folder, main, workFiles(memo).map((f) => f.name), map, ZOOMS.find((z) => z === zoom)), 'look');
});
ipcMain.handle(IPC.changeWords, (_e, id: unknown, changes: unknown) => changeIn(String(id), changes));
function changeIn(id: string, changes: unknown, titled?: (title: string) => string): 'done' | 'busy' | 'locked' | 'stale' | 'gone' {
  const memo = memory.find(id);
  const main = mainFile(memo);
  const list = (Array.isArray(changes) ? changes : []).filter((c): c is WordChange => Number.isInteger(c?.i) && typeof c.was === 'string' && typeof c.now === 'string' && c.now.length < 20_000);
  if (!memo || !main || !canChangeWords(main) || !list.length) return 'gone';
  return byHand(memo, list.length, () => changeWords(main, list, titled));
}
/** The user's own files beside a work: what they handed over, or all they had in a folder they lent. */
function theirsIn(memo: CommissionMemo): (path: string) => boolean {
  const own = new Set(memo.form?.inPlace ? versions.usersFiles(memo.folder) : memo.preexisting ?? []);
  return (path) => own.has(path) || own.has(join(memo.folder, relative(memo.folder, path).split(sep)[0]));
}
/** A change the user makes in a work themselves: the version before it kept, and a round of its own on the timeline. `write` says whether it still fitted. */
function byHand(memo: CommissionMemo, n: number, write: () => boolean, how?: OwnHow): HandChange {
  if (busyIn(memo.folder)) return 'busy';
  const p = projectFor(memo);
  try {
    if (!p.lent) keepLatest(memo);
    const theirs = p.lent ? theirsIn(memo) : null;
    const { ok, made } = allOrNothing(() => { const main = mainFile(memo); if (main) inUtf8(main); return write(); }, theirs ? (path) => { if (theirs(path)) versions.keepOriginal(memo.folder, path); } : undefined);
    if (!ok) return 'stale';
    if (theirs) versions.noteAdded(memo.folder, [], made.map((path) => relative(memo.folder, path).split(sep).join('/')));
  } catch (err) {
    log?.warn('not changed by hand', String(err));
    return 'locked';
  }
  outgoing().changed(memo.id);
  const round = memory.ownWords(p.id, memo.id, n, now(), how);
  projectVersions.save(p.id, round, memo.folder, scopeOf(memo));
  memory.versionKept(p.id, [round]);
  return 'done';
}
ipcMain.handle(IPC.printWork, async (_e, id: unknown): Promise<boolean | null> => {
  const memo = memory.find(String(id));
  const main = mainFile(memo);
  if (!main) return false;
  const ext = extname(main).toLowerCase();
  if (ext === '.html' || ext === '.htm') return pageToPrinter(memo!.folder, main);
  if (!(ext in PICTURE) && !['.txt', '.md', '.csv'].includes(ext)) return null;
  // A picture fills its sheet, and a text is set as plain lines, on a page made for the purpose.
  const dir = mkdtempSync(join(app.getPath('temp'), 'lamplight-page-'));
  try {
    const escaped = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const body = ext in PICTURE ? `<img src="data:${PICTURE[ext]};base64,${readFileSync(main).toString('base64')}" style="max-width:100%;max-height:96vh;display:block;margin:auto">` : `<pre style="white-space:pre-wrap;font:12pt/1.6 sans-serif">${escaped(readFileSync(main, 'utf8'))}</pre>`;
    writeFileSync(join(dir, 'page.html'), `<!DOCTYPE html><meta charset="utf-8"><style>@page{margin:15mm}body{margin:0}</style>${body}`);
    return await pageToPrinter(dir, join(dir, 'page.html'));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
ipcMain.handle(IPC.remembered, () => memory.remembered());
ipcMain.handle(IPC.rememberAs, (_e, q: unknown, a: unknown) => {
  if (typeof q === 'string' && (a === null || typeof a === 'string')) memory.rememberAs(q, a === null ? null : a.trim().slice(0, OWN_CHARS) || null);
  return memory.remembered();
});
/** As wide as most phones are, in the pixels a page is laid out in. */
const PHONE_WIDTH = 390;
ipcMain.handle(IPC.phoneLook, async (_e, id: unknown) => {
  const memo = memory.find(String(id));
  const main = mainFile(memo);
  if (!main || !/\.html?$/i.test(main)) return null;
  const png = await pageToLong(memo!.folder, main, PHONE_WIDTH);
  return { picture: `data:image/png;base64,${png.toString('base64')}`, over: await pageOver(memo!.folder, main, PHONE_WIDTH) };
});
ipcMain.handle(IPC.privateBits, (_e, paths: unknown): PrivateBits[] => (Array.isArray(paths) ? paths : []).flatMap((p) => {
  if (typeof p !== 'string' || !picked.has(p)) return [];
  try { return privateBits(p) ?? []; } catch (err) { log?.warn('a material could not be looked through', String(err)); return []; }
}));
ipcMain.handle(IPC.maskMaterial, (_e, path: unknown): Material | null => {
  if (typeof path !== 'string' || !picked.has(path)) return null;
  const to = maskedCopy(path, join(app.getPath('userData'), 'pasted'));
  // Only when nothing of it is left does the copy go in its place.
  if (privateBits(to)) return null;
  picked.add(to);
  return { path: to, name: basename(to), size: statSync(to).size };
});
ipcMain.handle(IPC.takePictures, async (_e, id: unknown): Promise<number | null> => {
  const memo = memory.find(String(id));
  if (!memo?.folder || !existsSync(memo.folder)) return 0;
  const found = picturesIn(memo);
  if (!found.length) return 0;
  const to = await saveAs(`${folderName(fill(strings.ui.shelf.picturesName, { title: memo.title }))}.zip`, 'ZIP', 'zip');
  if (!to) return null;
  writeFileSync(to, zip(found));
  saved(to);
  return found.length;
});
ipcMain.handle(IPC.previewSlip, (_e, form: CommissionForm): string => {
  const notes = memory.promptNotes(commissionTitle(form));
  return form.demo ? demoPrompt(form, notes) : commissionPrompt(form, notes);
});
ipcMain.handle(IPC.lanSetSees, (_e, id: unknown, sees: unknown) => {
  if (typeof id === 'string' && LAN_SEES.includes(sees as LanSees)) lan?.setSees(id, sees as LanSees);
  return lanState();
});
/** The latest works a paired device may look at (plan-2.1.md K229): never one from a folder the user lent, nor one put away. */
const LAN_WORKS = 40;
/** A round about somebody's health tells the phones nothing (docs/clinic.md): not what it does, asks or is called. */
const hushed = (run: string | undefined): boolean => { const r = run === undefined ? undefined : runs.get(run); return !!r && aboutHealth({ title: r.project.title, form: r.job.form }); };
const lanWorks = (device: string, sees: LanSees): LanWork[] => [...memory.get().commissions].reverse()
  .filter((c) => c.result === 'done' && c.main && !c.away && !c.form?.inPlace && !aboutHealth(c) && (sees === 'all' || c.form?.by?.id === device)).slice(0, LAN_WORKS)
  .map((c) => ({ id: c.id, title: c.title, date: c.date }));
/** One of them as a picture a phone's width wide: a page whole, anything else as the shop itself shows it. */
async function lanLook(id: string): Promise<string | null> {
  const memo = memory.find(id);
  const main = mainFile(memo);
  if (!main) return null;
  try {
    if (!/\.html?$/i.test(main)) return (await workPicture(main, memo!.folder, FRAMED_WIDTH)) ?? null;
    const png = nativeImage.createFromBuffer(await pageToLong(memo!.folder, main, PHONE_WIDTH));
    return `data:image/jpeg;base64,${png.toJPEG(82).toString('base64')}`;
  } catch (err) {
    log?.warn('no picture for a phone', String(err));
    return null;
  }
}
/** What a work can be kept as on a phone (D43): a zip only when there is nothing a phone would rather open. */
function lanForms(id: string): ShareFormat[] {
  const memo = memory.find(id);
  const all = memo?.folder ? shareFormats(memo.main, memo.form?.template) : [];
  return all.length > 1 ? all.filter((as) => as !== 'zip') : all;
}
async function lanTake(id: string, as: ShareFormat): Promise<{ name: string; data: Buffer } | null> {
  try {
    const out = await packed(id, as);
    log?.info('work kept on a phone', { as, ok: out !== 'gone' });
    return out === 'gone' ? null : out;
  } catch (err) {
    log?.warn('nothing for a phone to keep', String(err));
    return null;
  }
}
ipcMain.handle(IPC.connections, () => ({
  list: connections.list().flatMap((c) => { const def = kindOf(c.kind); return def ? [{ ...c, grant: def.grant }] : []; }),
  offers: connectionKinds().map(offerOf),
  allPaused: settings.get().connectionsPaused,
}));
ipcMain.handle(IPC.actions, () => actionLog.list());
/** Undo an outside action: only through its own kind, which removes only what that action made, in its own place. */
ipcMain.handle(IPC.undoAction, (_e, id: unknown): boolean => {
  const r = typeof id === 'string' ? actionLog.get(id) : undefined;
  if (!r?.undo?.path || r.undo.done || !r.ok || r.kind !== 'outside') return false;
  const c = connections.get(r.connection);
  const def = c && kindOf(c.kind);
  if (!def?.undo?.(r.tool, r.undo.path, c)) return false;
  const done = actionLog.undone(r.id, fill(strings.ui.actions.undoSaid, { said: r.said }));
  log?.info('outside action undone', { tool: r.tool, ok: Boolean(done) });
  return Boolean(done);
});
/** A connection made after its card said yes: the kind sets it up from what the user gave (C5), then it is kept. */
ipcMain.handle(IPC.addConnection, async (_e, kind: unknown, input: unknown): Promise<Connection | { error: SetupError } | null> => {
  const def = kindOf(kind);
  if (!def) return null;
  const address = (input as { address?: unknown } | null)?.address;
  const set = await def.setup({ address: typeof address === 'string' ? address.slice(0, 2000) : undefined });
  if ('error' in set) {
    log?.info('connection not made', { kind: def.kind, why: set.error });
    return set;
  }
  const made = connections.add(def.kind, set.label, set.config, set.secret);
  log?.info('connection added', { kind: def.kind, ok: Boolean(made) });
  return made ?? { error: 'storage' };
});
const connectionId = (id: unknown): id is string => typeof id === 'string' && CONNECTION_ID.test(id);
ipcMain.handle(IPC.pauseConnection, (_e, id: unknown, on: unknown) => connectionId(id) && typeof on === 'boolean' && connections.pause(id, on));
ipcMain.handle(IPC.removeConnection, (_e, id: unknown) => {
  const gone = connectionId(id) && connections.remove(id);
  if (gone) log?.info('connection removed');
  return gone;
});
ipcMain.handle(IPC.setProjectCap, (_e, id: unknown, usd: unknown): boolean => {
  const ok = typeof id === 'string' && typeof usd === 'number' && memory.setProjectCap(id, usd);
  pump();
  return ok;
});

/**
 * The talk with Adeng before a commission (road-to-1.2.md B4), one at a time: a slip opened afresh starts a new one. `said`
 * counts what the user said, `told` the files Adeng has heard the names of.
 */
type Talk = { id: string; sessionId?: string; said: number; lines: ConsultLine[]; told: string[] };
let talk: Talk | null = null;
/** The talk itself as the slip, when no slip came of it. */
const chatBrief = (t: Talk, end?: 'cap' | 'trouble'): ConsultBrief =>
  ({ ...briefFromChat(t.lines, { you: strings.ui.consult.you, adeng: strings.actors.adeng }, strings.ui.consult.colon), consult: t.id, fromChat: true, ...(end ? { end } : {}) });
/**
 * The most the talk's next turn may spend: what is left of its own cap and of the month's, held like a round's (budget.ts).
 * Null when that is under a cent, or the month has too little left for a commission to start anyway.
 */
function talkGrant(t: Talk): number | null {
  const left = CONSULT_CAP_USD - spend.forCommission(consultFolder(t.id));
  if (left < 0.01) return null;
  const grant = reservations.reserve('consult', undefined, { roundUsd: left, monthUsd: settings.get().monthCapUsd }, { month: spend.thisMonth(now()), project: 0 });
  if ('refused' in grant) return null;
  return grant.usd!;
}
/**
 * One paid turn of the talk; what it cost goes in the ledger under the talk, which counts toward the month. The slip only
 * opens once there is a key (renderer main.ts, notReady), so there are credentials.
 */
async function talkTurn(t: Talk, prompt: string, usd: number, finish: boolean) {
  const cwd = join(app.getPath('userData'), 'consult');
  mkdirSync(cwd, { recursive: true });
  const turn = await consultTurn(prompt, consultOptions({ cwd, maxBudgetUsd: usd, env: agentEnv(credentials()!, process.env), finish, resume: t.sessionId, claude: locateClaude() ?? undefined, model: talkModel(), recent: memory.recentWorks() }));
  reservations.settle('consult');
  t.sessionId = turn.sessionId ?? t.sessionId;
  spend.record(consultFolder(t.id), t.sessionId, turn.costUsd, now(), undefined, talkModel());
  log?.info('consult turn', { ok: turn.ok, budget: turn.budget, costUsd: turn.costUsd, finish });
  return turn;
}
ipcMain.handle(IPC.consult, async (_e, id: unknown, text: unknown, files: unknown): Promise<ConsultReply> => {
  if (!talk || talk.id !== id) talk = { id: `t${Date.now()}`, said: 0, lines: [], told: [] };
  const t = talk;
  t.lines.push({ who: 'you', text: String(text).trim().slice(0, 2000) });
  // Past the most the user may say, or what the talk may cost: no more paid turns, the slip comes from what was said.
  const usd = t.said < CONSULT_MESSAGES ? talkGrant(t) : null;
  if (usd === null) return { id: t.id, brief: chatBrief(t, 'cap') };
  t.said++;
  const fresh = (Array.isArray(files) ? files.filter((f): f is string => typeof f === 'string') : []).filter((f) => !t.told.includes(f));
  t.told.push(...fresh);
  const turn = await talkTurn(t, userMessage(t.lines.at(-1)!.text, fresh), usd, false);
  if (!turn.text) return { id: t.id, brief: chatBrief(t, turn.budget ? 'cap' : 'trouble') };
  t.lines.push({ who: 'adeng', text: turn.text });
  return { id: t.id, reply: turn.text };
});
ipcMain.handle(IPC.consultFinish, async (): Promise<ConsultBrief> => {
  const t = talk!;
  const usd = talkGrant(t);
  if (usd === null) return chatBrief(t, 'cap');
  const turn = await talkTurn(t, FINISH_PROMPT, usd, true);
  const brief = briefFrom(turn.output, turn.text);
  return brief ? { ...brief, consult: t.id } : chatBrief(t, turn.budget ? 'cap' : undefined);
});
/** A question about a finished work (plan-2.1.md K209): one talk to a work until the shop closes, under the same small cap as a talk before a slip. */
const askedOf = new Map<string, { talk: string; sessionId?: string; stamp: string }>();
ipcMain.handle(IPC.askWork, async (_e, id: unknown, question: unknown): Promise<{ reply: string } | { end: 'cap' | 'trouble' | 'noKey' | 'noWords' }> => {
  const works = [...new Set((Array.isArray(id) ? id : [id]).map(String))].slice(0, ASK_MANY).flatMap((x) => { const memo = memory.find(x); const main = mainFile(memo); return memo && main ? [{ memo, main }] : []; });
  const text = typeof question === 'string' ? question.trim().slice(0, 1000) : '';
  if (!works.length || !text) return { end: 'trouble' };
  const keys = credentials();
  if (!keys) return { end: 'noKey' };
  const said = works.flatMap(({ memo, main }) => {
    let words = '';
    try { words = wordsOfFile(main).join('\n'); } catch (err) { log?.warn('no words out of a work', String(err)); }
    return words.trim() ? [{ memo, main, words }] : [];
  });
  if (!said.length) return { end: 'noWords' };
  // Changed since it was last asked about: the talk begins again with what it says now.
  const stamp = said.map(({ main }) => `${main}|${statSync(main).mtimeMs}`).join('\n');
  const key = said.map(({ memo }) => memo.id).join('+');
  const had = askedOf.get(key);
  const t: { talk: string; sessionId?: string; stamp: string } = had?.stamp === stamp ? had : { talk: `w${Date.now()}`, stamp };
  askedOf.set(key, t);
  const [{ memo, main, words }] = said;
  const left = CONSULT_CAP_USD - spend.forCommission(consultFolder(t.talk));
  const grant = left < 0.01 ? null : reservations.reserve('ask', undefined, { roundUsd: left, monthUsd: settings.get().monthCapUsd }, { month: spend.thisMonth(now()), project: 0 });
  if (!grant || 'refused' in grant) return { end: 'cap' };
  const cwd = join(app.getPath('userData'), 'consult');
  mkdirSync(cwd, { recursive: true });
  const turn = await consultTurn(text, consultOptions({ cwd, maxBudgetUsd: grant.usd!, env: agentEnv(keys, process.env), finish: false, resume: t.sessionId, claude: locateClaude() ?? undefined, model: talkModel(), system: said.length > 1 ? worksPrompt(said.map((w) => ({ title: w.memo.title, date: w.memo.date, file: basename(w.main), words: w.words }))) : workPrompt({ title: memo.title, file: basename(main), want: memo.form?.want, summary: memo.summary, words }) }));
  reservations.settle('ask');
  t.sessionId = turn.sessionId ?? t.sessionId;
  spend.record(consultFolder(t.talk), t.sessionId, turn.costUsd, now(), undefined, talkModel());
  log?.info('asked about a work', { ok: turn.ok, budget: turn.budget, costUsd: turn.costUsd });
  // One work's talk goes on from where it was; one about several is over with the card.
  if (turn.text && said.length === 1) {
    const had = keptAnswers().of(memo.id).ask?.value;
    keepAnswer(memo.id, 'ask', [...(Array.isArray(had) ? had : []), { q: text, a: turn.text }].slice(-20));
  }
  return turn.text ? { reply: turn.text } : { end: turn.budget ? 'cap' : 'trouble' };
});
ipcMain.handle(IPC.lookOver, async (_e, id: unknown): Promise<LookedOver> => {
  const memo = memory.find(String(id));
  const main = mainFile(memo);
  if (!memo || !main) return { end: 'trouble' };
  const keys = credentials();
  if (!keys) return { end: 'noKey' };
  const picture = await workPicture(main, memo.folder, FRAMED_WIDTH).catch(() => undefined);
  if (!picture || !/^data:image\/(png|jpeg|gif|webp);base64,/.test(picture)) return { end: 'noPicture' };
  const grant = reservations.reserve('look', undefined, { roundUsd: CONSULT_CAP_USD, monthUsd: settings.get().monthCapUsd }, { month: spend.thisMonth(now()), project: 0 });
  if ('refused' in grant) return { end: 'cap' };
  const cwd = join(app.getPath('userData'), 'consult');
  mkdirSync(cwd, { recursive: true });
  const turn = await consultTurn(withPicture(picture, 'How does it look?'), consultOptions({ cwd, maxBudgetUsd: grant.usd!, env: agentEnv(keys, process.env), finish: false, schema: LOOK_SCHEMA, claude: locateClaude() ?? undefined, model: talkModel(), system: lookPrompt({ title: memo.title, want: memo.form?.want }) }));
  reservations.settle('look');
  spend.record(consultFolder(`v${Date.now()}`), turn.sessionId, turn.costUsd, now(), undefined, talkModel());
  log?.info('a work looked over', { ok: turn.ok, budget: turn.budget, costUsd: turn.costUsd });
  return keepAnswer(id, 'look', lookFrom(turn.output) ?? { end: turn.budget ? 'cap' : 'trouble' });
});
ipcMain.handle(IPC.checkShelf, async () => {
  const found: { id: string; checked: Checked[] }[] = [];
  for (const memo of memory.finishedWorks()) {
    // One at a time, with a breath between, so that the shop goes on meanwhile.
    await new Promise((next) => setImmediate(next));
    const main = mainFile(memo);
    if (!main) continue;
    try {
      const checked = checkWork(main);
      if (checked.length) found.push({ id: memo.id, checked });
    } catch (err) { log?.warn('a work could not be looked over', String(err)); }
  }
  return found;
});
ipcMain.handle(IPC.halfDone, async (_e, run: unknown): Promise<HalfDone | null> => {
  const r = runs.get(String(run));
  if (!r) return null;
  // Read while it is being written: a file caught half way is one to try again in a moment.
  try {
    const file = halfDone(r.job.workDir, r.started);
    if (!file) return null;
    const at = statSync(file).mtimeMs;
    if (['.md', '.txt', '.csv'].includes(extname(file).toLowerCase())) return { file: basename(file), at, words: wordsOfFile(file).slice(0, 12) };
    const picture = await workPicture(file, r.job.workDir, FRAMED_WIDTH);
    return { file: basename(file), at, ...(picture ? { picture } : {}) };
  } catch (err) {
    log?.info('nothing to show half way', { why: String(err).slice(0, 120) });
    return null;
  }
});
/** What was said about works, kept (plan-2.1.md K276); opened when it is first needed. */
let answers: KeptAnswers | undefined;
const keptAnswers = () => (answers ??= new KeptAnswers(join(app.getPath('userData'), 'answers.json')));
const fileTime = (id: string) => { const main = mainFile(memory.find(id)); return main ? Math.round(statSync(main).mtimeMs) : 0; };
function keepAnswer<T>(id: unknown, key: string, value: T): T {
  if (value && !(typeof value === 'object' && 'end' in value)) keptAnswers().put(String(id), key, { day: localDay(now()), at: fileTime(String(id)), value });
  return value;
}
ipcMain.handle(IPC.keptAnswers, (_e, id: unknown): KeptAnswer[] => {
  const at = fileTime(String(id));
  return Object.entries(keptAnswers().of(String(id))).map(([key, e]) => ({ key, day: e.day, old: e.at !== at, value: e.value }));
});
ipcMain.handle(IPC.dropAnswer, (_e, id: unknown, key: unknown) => keptAnswers().drop(String(id), String(key)));
/** One turn of talk about a work, answered in a shape (K253 to K255): its words read, the caps asked, what it cost written down. */
async function sideTurn(id: unknown, tag: string, ask: string, system: (w: { title: string; want?: string; words: string }) => string, schema: Record<string, unknown>): Promise<{ output: unknown } | SideEnd> {
  const memo = memory.find(String(id));
  const main = mainFile(memo);
  if (!memo || !main) return { end: 'trouble' };
  let words = '';
  try { words = (canChangeWords(main) ? linesIn(main, Infinity) : wordsOfFile(main)).join('\n'); } catch (err) { log?.warn('no words out of a work', String(err)); }
  if (!words.trim()) return { end: 'noWords' };
  return askOnce(tag, ask, system({ title: memo.title, want: memo.form?.want, words }), schema);
}
/** The turn itself, for whatever is asked. */
async function askOnce(tag: string, ask: string, system: string, schema: Record<string, unknown>): Promise<{ output: unknown } | SideEnd> {
  const keys = credentials();
  if (!keys) return { end: 'noKey' };
  const grant = reservations.reserve(tag, undefined, { roundUsd: CONSULT_CAP_USD, monthUsd: settings.get().monthCapUsd }, { month: spend.thisMonth(now()), project: 0 });
  if ('refused' in grant) return { end: 'cap' };
  const cwd = join(app.getPath('userData'), 'consult');
  mkdirSync(cwd, { recursive: true });
  const turn = await consultTurn(ask, consultOptions({ cwd, maxBudgetUsd: grant.usd!, env: agentEnv(keys, process.env), finish: false, schema, claude: locateClaude() ?? undefined, model: talkModel(), system }));
  reservations.settle(tag);
  spend.record(consultFolder(`${tag}${Date.now()}`), turn.sessionId, turn.costUsd, now(), undefined, talkModel());
  log?.info('a talk about a work', { tag, ok: turn.ok, budget: turn.budget, costUsd: turn.costUsd });
  return turn.output ? { output: turn.output } : { end: turn.budget ? 'cap' : 'trouble' };
}
ipcMain.handle(IPC.sortFeedback, async (_e, id: unknown, said: unknown): Promise<Sorted | SideEnd> => {
  const text = typeof said === 'string' ? said.trim().slice(0, FEEDBACK_CHARS) : '';
  if (!text) return { end: 'trouble' };
  const r = await sideTurn(id, 'feedback', text, feedbackPrompt, FEEDBACK_SCHEMA);
  return 'end' in r ? r : keepAnswer(id, 'feedback', sortedFrom(r.output) ?? { end: 'trouble' });
});
ipcMain.handle(IPC.proofread, async (_e, id: unknown): Promise<{ fixes: Fix[]; byHand: boolean } | SideEnd> => {
  const r = await sideTurn(id, 'proof', 'Please look it over.', proofPrompt, PROOF_SCHEMA);
  if ('end' in r) return r;
  const main = mainFile(memory.find(String(id)));
  if (!main) return { end: 'trouble' };
  const byHand = canChangeWords(main);
  const fixes = fixesFrom(r.output, byHand ? linesIn(main, Infinity) : wordsOfFile(main));
  return fixes ? { fixes, byHand } : { end: 'trouble' };
});
ipcMain.handle(IPC.neighbourReads, async (_e, id: unknown, who: unknown): Promise<Reading | SideEnd> => {
  const reader = READERS.find((r) => r === who);
  if (!reader) return { end: 'trouble' };
  const r = await sideTurn(id, 'reading', 'Please read it.', readingPrompt(reader), READING_SCHEMA);
  return 'end' in r ? r : keepAnswer(id, `reading ${reader}`, readingFrom(r.output) ?? { end: 'trouble' });
});
ipcMain.handle(IPC.drawFrom, async (_e, id: unknown, what: unknown): Promise<Drawn | SideEnd> => {
  const kind = typeof what === 'string' && Object.hasOwn(DRAWN, what) ? DRAWN[what as DrawnKind] : undefined;
  if (!kind) return { end: 'trouble' };
  const r = await sideTurn(id, 'drawn', 'Please.', kind.prompt, kind.schema);
  return 'end' in r ? r : keepAnswer(id, `drawn ${String(what)}`, kind.read(r.output as Record<string, unknown>) ?? { end: 'trouble' });
});
const tablesOf = (id: unknown): WorkTable[] => {
  const main = mainFile(memory.find(String(id)));
  try { return main ? tablesIn(main) : []; } catch (err) { log?.warn('no tables out of a work', String(err)); return []; }
};
ipcMain.handle(IPC.tablesOf, (_e, id: unknown) => tablesOf(id));
ipcMain.handle(IPC.saveTable, async (_e, id: unknown, i: unknown): Promise<ExportResult> => {
  const table = tablesOf(id)[Number(i)];
  if (!table) return 'empty';
  const to = await saveAs(`${folderName(table.name)}.csv`, 'CSV', 'csv');
  if (!to) return 'cancelled';
  writeFileSync(to, csvOf(table.rows));
  return saved(to);
});
ipcMain.handle(IPC.setAhead, (): { n: number; usd: number } => {
  const day = now();
  const end = new Date(day.getFullYear(), day.getMonth() + 1, 1);
  const paid = memory.finishedWorks().filter((c) => c.costUsd);
  const mean = (list: CommissionMemo[]) => list.reduce((sum, c) => sum + c.costUsd!, 0) / list.length;
  let [n, usd] = [0, 0];
  for (const s of schedules.list()) {
    const times = timesBefore(s, end);
    if (!times) continue;
    // By what works of its kind have cost here, or any work while there is none of the kind.
    const same = paid.filter((c) => c.form?.template === s.form.template);
    n += times;
    usd += times * (same.length ? mean(same) : paid.length ? mean(paid) : 0);
  }
  return { n, usd };
});
ipcMain.handle(IPC.splitWant, async (_e, want: unknown, details: unknown): Promise<{ steps: AfterStep[] } | SideEnd> => {
  const slip = [want, details].map((t) => (typeof t === 'string' ? t.trim().slice(0, 6000) : '')).filter(Boolean).join('\n\n');
  if (!slip) return { end: 'trouble' };
  const r = await askOnce('split', slip, splitPrompt(), SPLIT_SCHEMA);
  if ('end' in r) return r;
  const steps = stepsFrom(r.output);
  return steps.length ? { steps } : { end: 'trouble' };
});
ipcMain.handle(IPC.comingUp, (_e, before: unknown): ComingUp[] => {
  const asked = Date.parse(`${String(before)}T00:00:00`);
  if (!Number.isFinite(asked)) return [];
  const end = new Date(Math.min(asked, now().getTime() + 366 * 86_400_000));
  return schedules.list().flatMap((s) => {
    const title = memory.get().projects.find((p) => p.id === s.project)?.title ?? commissionTitle(s.form);
    return timesTo(s, end).map((t) => ({ day: localDay(t), time: `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`, title }));
  }).sort((a, b) => `${a.day} ${a.time}`.localeCompare(`${b.day} ${b.time}`));
});
ipcMain.handle(IPC.linksIn, (_e, id: unknown): number => {
  const main = mainFile(memory.find(String(id)));
  try { return main ? linksIn(main).length : 0; } catch (err) { log?.warn('no links out of a work', String(err)); return 0; }
});
ipcMain.handle(IPC.checkLinks, async (_e, id: unknown): Promise<LinkSeen[] | null> => {
  const main = mainFile(memory.find(String(id)));
  if (!main) return null;
  const seen = await checkLinks(main).catch((err: unknown) => { log?.warn('links not looked at', String(err)); return null; });
  if (seen) log?.info('links looked at', { n: seen.length, ok: seen.filter((s) => s.how === 'ok').length });
  return seen;
});
ipcMain.handle(IPC.hardToRead, async (_e, id: unknown): Promise<HardToRead[] | null> => {
  const memo = memory.find(String(id));
  const main = mainFile(memo);
  if (!memo || !main || !/\.html?$/i.test(main)) return null;
  return hardToRead(memo.folder, main).catch((err: unknown) => { log?.warn('a page not looked over for its letters', String(err)); return null; });
});
ipcMain.handle(IPC.recordWork, async (_e, id: unknown): Promise<'done' | 'noVoice' | 'trouble' | null> => {
  const memo = memory.find(String(id));
  const main = mainFile(memo);
  if (!memo || !main) return 'trouble';
  const to = await saveAs(`${memo.title.replace(/[\\/:*?"<>|]/g, ' ').trim().slice(0, 60) || 'work'}.wav`, 'WAV', 'wav', 'music');
  if (!to) return null;
  try {
    const words = wordsOfFile(main).join('\n');
    // The language of the work, not of the shop.
    const lang = (words.match(/\p{Script=Han}/gu)?.length ?? 0) > words.length / 10 ? 'zh' : 'en';
    const how = await recordAloud(words, to, lang, settings.get().voiceRate);
    if (how === 'done') shell.showItemInFolder(to);
    return how;
  } catch (err) {
    log?.warn('a work not read into a file', String(err).slice(0, 300));
    return 'trouble';
  }
});
const picturesOut = new PicturesOut();
ipcMain.handle(IPC.picturesInto, async (): Promise<boolean> => {
  const r = await dialog.showOpenDialog(win!, { title: strings.ui.manyPictures.dialog, defaultPath: app.getPath('pictures'), properties: ['openDirectory', 'createDirectory'] });
  if (r.canceled || !r.filePaths[0]) return false;
  picturesOut.dir = r.filePaths[0];
  return true;
});
ipcMain.handle(IPC.pictureInto, (_e, data: unknown, name: unknown): boolean => !!picturesOut.keep(String(data), folderName(String(name))));
ipcMain.handle(IPC.picturesDone, () => { if (picturesOut.dir) void shell.openPath(picturesOut.dir); });
ipcMain.handle(IPC.tablesFrom, async (): Promise<{ name: string; tables: WorkTable[]; old?: true } | null> => {
  const r = await dialog.showOpenDialog(win!, { properties: ['openFile'], filters: [{ name: strings.ui.twoTables.kinds, extensions: ['xlsx', 'xls', 'csv', 'tsv', 'txt', 'docx', 'md', 'html', 'htm'] }] });
  const file = r.canceled ? null : r.filePaths[0];
  if (!file) return null;
  if (oldOffice(file)) return { name: basename(file), tables: [], old: true };
  try { return { name: basename(file), tables: tablesIn(file) }; } catch (err) { log?.warn('no tables out of a file', String(err)); return { name: basename(file), tables: [] }; }
});
ipcMain.handle(IPC.bringBook, async () => {
  const r = await dialog.showOpenDialog(win!, { title: strings.ui.reading.bring, properties: ['openFile'], filters: [{ name: strings.ui.reading.kinds, extensions: ['epub', 'txt'] }] });
  const file = r.canceled ? null : r.filePaths[0];
  if (!file) return null;
  let book = null;
  try { book = readBookFile(file); } catch (err) { log?.warn('no book out of a file', String(err)); }
  if (!book) return { error: 'cannot' };
  const desk = memory.changeDesk({ do: 'bringBook', path: file, title: book.title, by: book.by }, now());
  const mine = desk?.reading.find((b) => b.file?.path === file);
  return desk && mine ? { id: mine.id, desk } : { error: 'full' };
});
ipcMain.handle(IPC.openOwnBook, (_e, id: unknown) => {
  const path = memory.desk().reading.find((b) => b.id === id)?.file?.path;
  if (!path) return null;
  try { return readBookFile(path); } catch (err) { log?.warn('a book is not there any more', String(err)); return null; }
});
/** Kept beside the save (plan-2.1.md K451), and made when first asked for: the data folder may be another one until then. */
let renamer: RenameFiles | undefined;
const renaming = () => (renamer ??= new RenameFiles(join(app.getPath('userData'), 'last-rename.json')));
ipcMain.handle(IPC.pickToRename, async () => {
  const r = await dialog.showOpenDialog(win!, { title: strings.ui.renameFiles.pick, properties: ['openFile', 'multiSelections'] });
  return r.canceled || !r.filePaths.length ? null : renaming().pick(r.filePaths);
});
ipcMain.handle(IPC.renameFiles, (_e, names: unknown) => renaming().rename(Array.isArray(names) ? names.map(String) : []));
ipcMain.handle(IPC.renameBack, () => renaming().back());
ipcMain.handle(IPC.movedLast, () => ({ rename: renaming().said(), sort: sorting().said() }));
ipcMain.handle(IPC.slimLook, (_e, id: unknown) => {
  const memo = memory.find(String(id));
  const main = mainFile(memo);
  if (!memo || !main || !canSwapPictures(main)) return null;
  try { return slimmer(memo.folder, main); } catch (err) { log?.warn('pictures not weighed', String(err)); return null; }
});
ipcMain.handle(IPC.slimWork, (_e, id: unknown): HandChange => {
  const memo = memory.find(String(id));
  const main = mainFile(memo);
  if (!memo || !main || !canSwapPictures(main)) return 'gone';
  return byHand(memo, 1, () => slim(memo.folder, main, theirsIn(memo)) > 0, 'picture');
});
/** The work's page, or null when it is of another kind. */
const pageIn = (id: unknown) => { const memo = memory.find(String(id)); const main = mainFile(memo); return memo && main && isPage(main) ? { memo, main } : null; };
ipcMain.handle(IPC.barePictures, (_e, id: unknown) => {
  const at = pageIn(id);
  try { return at ? barePictures(at.memo.folder, at.main) : []; } catch (err) { log?.warn('pictures not looked through', String(err)); return []; }
});
ipcMain.handle(IPC.sayPictures, (_e, id: unknown, words: unknown): HandChange => {
  const at = pageIn(id);
  if (!at) return 'gone';
  const said = new Map((Array.isArray(words) ? words : []).flatMap((x) => (Number.isInteger(x?.i) && typeof x.text === 'string' ? [[x.i as number, (x.text as string).slice(0, 200)] as const] : [])));
  return byHand(at.memo, 1, () => writeAlts(at.main, said), 'alts');
});
ipcMain.handle(IPC.fromTheWeb, (_e, id: unknown): number => {
  const at = pageIn(id);
  try { return at ? fromTheWeb(at.main).length : 0; } catch { return 0; }
});
ipcMain.handle(IPC.bringHome, async (_e, id: unknown): Promise<{ how: HandChange; got: number; missed: string[] }> => {
  const at = pageIn(id);
  if (!at) return { how: 'gone', got: 0, missed: [] };
  const { got, missed, write } = await bringHome(at.main);
  return { how: got ? byHand(at.memo, 1, write, 'offline') : 'stale', got, missed };
});
ipcMain.handle(IPC.headings, (_e, id: unknown): number => {
  const at = pageIn(id);
  try { return at ? headings(at.main) : 0; } catch { return 0; }
});
ipcMain.handle(IPC.addContents, (_e, id: unknown): HandChange => { const at = pageIn(id); return at ? byHand(at.memo, 1, () => addContents(at.main), 'contents') : 'gone'; });
ipcMain.handle(IPC.saveAsOffice, async (_e, id: unknown, kind: unknown): Promise<ExportResult> => {
  const memo = memory.find(String(id));
  const main = mainFile(memo);
  if (!memo || !main || !canBeOffice(main) || (kind !== 'docx' && kind !== 'pptx')) return 'empty';
  const data = await (kind === 'docx' ? toWord : toSlides)(memo.folder, main, memo.title);
  if (!data) return 'empty';
  const to = await saveAs(`${folderName(memo.title)}.${kind}`, kind === 'docx' ? 'Word' : 'PowerPoint', kind);
  if (!to) return 'cancelled';
  writeFileSync(to, data);
  return saved(to);
});
// A table's cells changed by hand (plan-2.1.md K323).
ipcMain.handle(IPC.workSheets, (_e, id: unknown): WorkSheet[] => {
  const main = mainFile(memory.find(String(id)));
  try { return main ? sheetsOf(main).filter((s) => s.rows.length) : []; } catch (err) { log?.warn('no cells read', String(err)); return []; }
});
ipcMain.handle(IPC.changeCells, (_e, id: unknown, changes: unknown): HandChange | 'formula' => {
  const memo = memory.find(String(id));
  const main = mainFile(memo);
  const whole = (v: unknown, from: number, most: number) => Number.isInteger(v) && (v as number) >= from && (v as number) <= most;
  const list = (Array.isArray(changes) ? changes : []).filter((c): c is CellChange => whole(c?.s, 0, 200) && whole(c.row, 1, 1_000_000) && whole(c.col, 0, 16_000) && typeof c.was === 'string' && typeof c.now === 'string' && c.now.length <= 5000);
  if (!memo || !main || !list.length) return 'gone';
  return badFormula(list) ? 'formula' : byHand(memo, list.length, () => changeCells(main, list), 'cells');
});
// What is written on a photograph (plan-2.1.md K324): one turn of talk, the picture and nothing else.
ipcMain.handle(IPC.copyOut, async (_e, picture: unknown): Promise<{ text: string; unsure: string[] } | SideEnd> => {
  if (typeof picture !== 'string' || picture.length > 6_000_000 || !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(picture)) return { end: 'trouble' };
  const keys = credentials();
  if (!keys) return { end: 'noKey' };
  const grant = reservations.reserve('copyOut', undefined, { roundUsd: CONSULT_CAP_USD, monthUsd: settings.get().monthCapUsd }, { month: spend.thisMonth(now()), project: 0 });
  if ('refused' in grant) return { end: 'cap' };
  const cwd = join(app.getPath('userData'), 'consult');
  mkdirSync(cwd, { recursive: true });
  const turn = await consultTurn(withPicture(picture, 'Please copy out what is written here.'), consultOptions({ cwd, maxBudgetUsd: grant.usd!, env: agentEnv(keys, process.env), finish: false, schema: COPY_OUT_SCHEMA, claude: locateClaude() ?? undefined, model: talkModel(), system: copyOutPrompt() }));
  reservations.settle('copyOut');
  spend.record(consultFolder(`c${Date.now()}`), turn.sessionId, turn.costUsd, now(), undefined, talkModel());
  log?.info('a photograph copied out', { ok: turn.ok, budget: turn.budget, costUsd: turn.costUsd });
  const copied = copiedFrom(turn.output);
  return !copied ? { end: turn.budget ? 'cap' : 'trouble' } : copied.text ? copied : { end: 'noWords' };
});
ipcMain.handle(IPC.saveSound, async (_e, sound: unknown, name: unknown): Promise<boolean> => {
  const to = sound instanceof Uint8Array && await saveAs(`${folderName(String(name))}.wav`, 'WAV', 'wav');
  if (!to) return false;
  writeFileSync(to, sound);
  saved(to);
  return true;
});
/** The cover over the user's words (plan-2.1.md K338): not kept, so the shop never opens with everything blurred. */
let covered = false;
ipcMain.handle(IPC.cover, (_e, on: unknown): boolean => {
  if (typeof on === 'boolean' && on !== covered) {
    covered = on;
    tray.setCovered(on);
    for (const w of BrowserWindow.getAllWindows()) if (w === win || mini.is(w)) w.webContents.send(IPC.coveredPush, on);
  }
  return covered;
});
// What is behind the shop (plan-2.1.md K340): only when asked for with a click, and the shop's window made clear for that moment.
ipcMain.handle(IPC.shotOfScreen, async (): Promise<string | null> => {
  if (!win) return null;
  const at = screens.getDisplayMatching(win.getBounds());
  win.setOpacity(0);
  try {
    await new Promise((r) => setTimeout(r, 350));
    const all = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: Math.round(at.size.width * at.scaleFactor), height: Math.round(at.size.height * at.scaleFactor) } });
    const shot = (all.find((s) => s.display_id === String(at.id)) ?? all[0])?.thumbnail;
    return shot && !shot.isEmpty() ? shot.toDataURL() : null;
  } finally {
    win?.setOpacity(1);
  }
});
const same = new SameFiles();
ipcMain.handle(IPC.lookForSame, async (): Promise<SameFound | null> => {
  const r = await dialog.showOpenDialog(win!, { title: strings.ui.sameFiles.pick, defaultPath: app.getPath('downloads'), properties: ['openDirectory'] });
  return r.canceled || !r.filePaths[0] ? null : same.look(r.filePaths[0]);
});
ipcMain.handle(IPC.dropSame, (_e, paths: unknown) => same.drop(Array.isArray(paths) ? paths.map(String) : [], (p) => shell.trashItem(p)));
let sorter: SortFolder | undefined;
const sorting = () => (sorter ??= new SortFolder(join(app.getPath('userData'), 'last-sort.json')));
ipcMain.handle(IPC.folderToSort, async (): Promise<LooseFolder | 'broad' | null> => {
  const r = await dialog.showOpenDialog(win!, { title: strings.ui.sortFolder.pick, defaultPath: app.getPath('downloads'), properties: ['openDirectory'] });
  const root = r.filePaths[0];
  if (r.canceled || !root) return null;
  // Not a whole drive, the user's own top folder, where programs live, nor where the shop keeps its things or its works.
  const programs = [process.env.SystemRoot, process.env.ProgramFiles, process.env['ProgramFiles(x86)'], app.getPath('appData'), process.env.LOCALAPPDATA].filter((p): p is string => !!p);
  if (dirname(root) === root || insideForReal(root, app.getPath('home')) || [app.getPath('userData'), settings.get().workRoot].some((p) => insideForReal(root, p) || insideForReal(p, root)) || programs.some((p) => insideForReal(p, root))) return 'broad';
  return sorting().open(root);
});
ipcMain.handle(IPC.sortFolder, (_e, by: unknown) => sorting().sort(by === 'month' || by === 'year' ? by : 'sort', strings.ui.sortFolder.sorts));
ipcMain.handle(IPC.sortFolderBack, () => sorting().back());
ipcMain.handle(IPC.consultsThisMonth, () => spend.consultsThisMonth(now()));

ipcMain.handle(IPC.getSettings, (): Settings => settings.get());
ipcMain.handle(IPC.saveSettings, (_e, patch: Partial<Settings>): Settings => {
  // Where commissions are written is chosen in the folder dialog (chooseWorkRoot), never sent from the page.
  const { workRoot: _ignored, ...rest } = patch && typeof patch === 'object' ? patch : ({} as Partial<Settings>);
  const before = settings.get();
  // The Store build can't register itself to open at login this way (an MSIX package needs a startup task), so it has no switch.
  if (storeBuild()) { delete rest.openAtLogin; delete rest.sendTo; }
  const saved = settings.update(rest);
  // Switched back on: look now rather than in up to six hours.
  if (saved.updates && !before.updates) void updates?.check();
  if (saved.lan !== before.lan) void applyLan(saved);
  if (saved.quickNote !== before.quickNote) watchNoteKeys();
  if (saved.miniCorner !== before.miniCorner || saved.miniSize !== before.miniSize) mini.moved();
  if (saved.openAtLogin !== before.openAtLogin) {
    app.setLoginItemSettings(loginItem(saved.openAtLogin));
    log?.info('open at login', { on: saved.openAtLogin });
  }
  if (saved.sendTo !== before.sendTo && !sendTo(saved.sendTo) && app.isPackaged) log?.warn('no place in Send to');
  if (saved.schedulesPaused !== before.schedulesPaused) lookAtSchedules();
  // A higher monthly cap may let a round waiting for money start.
  pump();
  // Another program has the keys: the switch goes back, and the page says why (plan-2.1.md K460).
  if (saved.quickNote && !before.quickNote && !globalShortcut.isRegistered(NOTE_KEYS)) return settings.update({ quickNote: false });
  return saved;
});
ipcMain.handle(IPC.chooseWorkRoot, async (): Promise<Settings | null> => {
  if (!win) return null;
  const r = await dialog.showOpenDialog(win, { defaultPath: settings.get().workRoot, properties: ['openDirectory', 'createDirectory'] });
  return r.canceled || !r.filePaths[0] ? null : settings.update({ workRoot: r.filePaths[0] });
});
ipcMain.handle(IPC.openWorkRoot, async () => {
  const root = settings.get().workRoot;
  mkdirSync(root, { recursive: true });
  await shell.openPath(root);
});
ipcMain.handle(IPC.openLink, (_e, link: ExternalLink) => (LINKS[link] ? shell.openExternal(LINKS[link]) : undefined));
ipcMain.handle(IPC.appVersion, () => app.getVersion());
ipcMain.on(IPC.locale, (e) => { e.returnValue = locale(); });
/** The region Windows is set to and its clock: only when the two agree is a number named (shared/urgent.ts). */
const helpHere = () => numbersFor(app.getLocaleCountryCode(), Intl.DateTimeFormat().resolvedOptions().timeZone);
ipcMain.handle(IPC.helpNumbers, helpHere);
ipcMain.on(IPC.scene, (e) => { e.returnValue = settings.get().scene; });
// Moving waits while a commission runs: reloading the page would lose the stage that acts it out.
ipcMain.handle(IPC.moveScene, (_e, scene: unknown): boolean => {
  const next = cleanScene(scene);
  if (!next || runs.size || queue.queued.length || !win) return false;
  settings.update({ scene: next });
  mini.destroy();
  win.webContents.reload();
  return true;
});
// Built by scripts/notices.mjs next to the compiled app.
ipcMain.handle(IPC.legalNotices, (): string | null => {
  try {
    return readFileSync(join(app.getAppPath(), 'out', 'THIRD-PARTY-NOTICES.txt'), 'utf8');
  } catch {
    return null;
  }
});
ipcMain.handle(IPC.relaunch, () => {
  if (runs.size || queue.queued.length) return false;
  log?.info('relaunch for language', { language: settings.get().language });
  app.relaunch();
  app.exit(0);
  return true;
});

ipcMain.handle(IPC.runDebugTask, async (_e, kind: keyof typeof DEBUG_PROMPTS) => {
  if (!debugEnabled()) throw new Error('debug tasks are disabled');
  const workDir = commissionDir(settings.get().workRoot, fill(strings.app.debugCommission, { kind }));
  return runAgent({ prompt: DEBUG_PROMPTS[kind], workDir, recordingPath: recordingFor(kind), credentials: credentials(), ...emitters });
});

/**
 * The project a round counts against: the one of the work being changed, or of a commission carried on after it stopped.
 * A new commission starts a project of its own, which has no cap yet.
 */
function projectOf(job: Job, again: boolean): Project | undefined {
  const notebook = memory.get();
  const id = job.revise ? notebook.commissions.find((c) => c.id === job.revise!.id)?.project
    : again ? notebook.commissions.find((c) => c.folder === job.workDir && c.result === 'failed')?.project : undefined;
  return notebook.projects.find((p) => p.id === id);
}
/** A paired device's person, for their own cap (docs/plan-1.5.md E5); a removed device has none. */
const personOf = (id?: string) => (id ? lan?.devices().find((d) => d.id === id) : undefined);
// A device removed since it handed something in: that is not spent on (E5, E7).
const capsFor = (project?: Project, person?: string, own?: number): Caps => ({ roundUsd: slipCap(own) ?? settings.get().budgetUsd, monthUsd: settings.get().monthCapUsd, projectUsd: project?.capUsd, personUsd: person ? personCapUsd(personOf(person)) : undefined });
/** What the ledger has this month, on the project (every folder its commissions worked in, all sessions) and by the person. */
function spentOn(project?: Project, person?: string, commissions?: CommissionMemo[]): Spent {
  const folders = project ? projectFolders(project, commissions ?? memory.get().commissions) : [];
  return { month: spend.thisMonth(now()), project: folders.reduce((sum, f) => sum + spend.forCommission(f), 0), ...(person ? { person: spend.thisMonthBy(person, now()) } : {}) };
}
/** Where a cap stands once a round is settled. */
function noteOn(cap: CapKind, caps: Caps, spent: Spent): Refusal {
  const capUsd = cap === 'month' ? caps.monthUsd : cap === 'project' ? caps.projectUsd! : caps.personUsd!;
  const spentUsd = cap === 'month' ? spent.month : cap === 'project' ? spent.project : spent.person ?? 0;
  return { cap, capUsd, spentUsd, leftUsd: Math.max(0, capUsd - spentUsd) };
}
/** A round a month or project cap stopped, or would not let start: the card says which and where it stands. */
const capStop = (r: Refusal, project?: Project, person?: string): { error: string; cap: BudgetNote } =>
  ({ error: `${r.cap}Cap`, cap: { ...r, ...(r.cap === 'project' ? { project: project!.title } : {}), ...(r.cap === 'person' ? { person: personOf(person)?.name ?? '' } : {}) } });
/**
 * Whether a new round may start at all, asked before anything is made or kept for it (a new folder, the previous version).
 * Only the ledger counts here: what the rounds under way hold is theirs only until they end, so a round short of money
 * because of them waits in the queue instead (B5 rule 5).
 */
function refused(project: Project | undefined, workDir: string, person?: string): RunResult | null {
  // A compatible service with no prices filled in cannot be kept under a cap, so no work starts on it (Q-F9).
  const missing = missingForWork(settings.get().provider);
  if (missing) return { ok: false, recordingPath: '', workDir, error: 'provider', detail: missing };
  const grant = new Reservations().reserve('asking', project?.id, capsFor(project, person), spentOn(project, person), person);
  return 'refused' in grant ? { ok: false, recordingPath: '', workDir, ...capStop(grant.refused, project, person) } : null;
}

/**
 * Put a round in the queue (road-to-1.2.md B5) and start whatever may start. `start` runs it when its turn comes, with what
 * it may spend already held; once it ends that is let go and the queue moves on. Called off while it waits, its caller
 * hears so and nothing was spent.
 */
function queued(folder: string | undefined, project: Project | undefined, title: string, start: (run: string, grant: Grant) => Promise<RunResult>, by: Ticket['by'] = 'user', id = runId(Date.now()), person?: string, capUsd?: number): Promise<RunResult> {
  return new Promise((resolve) => {
    queue.add({
      id, folder, project: project?.id, by, title, ...(person ? { person } : {}), ...(slipCap(capUsd) ? { capUsd } : {}),
      // What stops it before it is under way still ends it: a works folder on a drive that is not there, a full disk.
      go: (grant) => void start(id, grant).catch((err): RunResult => {
        log?.error('round never started', err);
        const place = /^(?:ENOENT|ENOSPC|EPERM|EACCES|EROFS|ENOTDIR|UNKNOWN)$/.test((err as NodeJS.ErrnoException)?.code ?? '');
        return { run: id, ok: false, recordingPath: '', workDir: '', error: place ? 'place' : 'failed', detail: String(err) };
      }).then((r) => {
        reservations.settle(id);
        // One that failed for the network around a sleep holds no place while it waits to be carried on (B5 rule 4).
        void afterWake(r).then(resolve);
        pump();
      }),
      drop: () => {
        pending.clear(id);
        resolve({ run: id, ok: false, recordingPath: '', workDir: folder ?? '', error: 'cancelled' });
      },
    });
    pump();
    if (queue.queued.some((t) => t.id === id)) log?.info('run queued', { waits: queue.queued.find((t) => t.id === id)!.waits });
  });
}
/** Start what may start: two at most, one per project, first come first served, and only with the money for it held. */
function pump() {
  if (ending) return;
  const active = [...runs.values()].map((r) => ({ id: r.id, folder: r.job.workDir, project: r.project.id }));
  const projects = memory.get().projects;
  const starting = queue.take(active, overlaps, (t) => {
    const p = projects.find((x) => x.id === t.project);
    const grant = reservations.reserve(t.id, p?.id, capsFor(p, t.person, t.capUsd), spentOn(p, t.person), t.person);
    if ('refused' in grant) return false;
    t.grant = grant;
    return true;
  });
  for (const t of starting) t.go(t.grant!);
  sendRuns();
}
/** The rounds under way and in the queue, as the page shows them: who is waiting for the user, and what each queued one waits for. */
function runInfos(): RunInfo[] {
  const under = [...runs.values()];
  // Each in its project's card colour (B9): a new commission takes the colour its project will get, as on the board.
  const projects = memory.get().projects;
  const fresh = [...under.filter((r) => !r.project.id).map((r) => r.id), ...queue.queued.filter((t) => !t.project).map((t) => t.id)];
  const color = (run: string, project?: string) => (project ? projects.findIndex((p) => p.id === project) : projects.length + fresh.indexOf(run));
  return [
    ...under.map((r): RunInfo => {
      // Where it is played (D3): the shop its kind of work belongs to, or the one it has moved on to (H4); the home
      // shop's rounds say nothing.
      const shop = workShop(r.job.form.template, Boolean(r.moved));
      return { run: r.id, project: r.project, state: broker.waitingOn(r.id) ? 'waiting' : 'running', color: color(r.id, r.project.id), ...(shop === 'home' ? {} : { shop }), ...(r.job.repair ? { repair: true } : {}), ...(slipCap(r.job.form.capUsd) ? { capUsd: r.job.form.capUsd } : {}) };
    }),
    ...queue.queued.map((t): RunInfo => {
      const waits = t.waits ?? 'slot';
      const behind = waits === 'money' ? [] : under.filter((r) => waits === 'slot' || (t.folder && overlaps(r.job.workDir, t.folder))).map((r) => r.project.title);
      return { run: t.id, project: { id: t.project, title: t.title }, state: 'queued', color: color(t.id, t.project), waits, behind };
    }),
  ];
}
function sendRuns() {
  const list = runInfos();
  send(IPC.runs, list);
  tray.setRuns(list, settings.get().schedulesPaused);
  // A phone that may speak to the staff has them listed (plan-2.1.md K234).
  lan?.asksChanged();
}
/**
 * Carry on a round that stopped (try again, left over from a crash, interrupted, or after waking): asked of the caps first,
 * then queued, under a run id of its own. It always continues the same session when there is one (B7), and its record
 * goes with it: written down as waiting, so closing the shop before its turn does not lose it.
 */
function carryOn(job: Job): Promise<RunResult> {
  const project = projectOf(job, true);
  const id = runId(Date.now());
  const stop = refused(project, job.workDir, job.form.by?.id);
  if (stop) {
    // It stays the one to carry on, once the cap allows.
    pending.save({ ...job, run: id, state: 'failed', why: stop.error, at: Date.now() });
    return Promise.resolve({ ...stop, run: id, carryOn: true });
  }
  pending.save({ ...job, run: id, state: 'queued', at: Date.now() });
  const done = queued(job.workDir, project, project?.title ?? commissionTitle(job.form), (run, grant) => runJob(run, grant, job, true, project), 'user', id, job.form.by?.id, job.form.capUsd);
  // A scheduled round carried on is that schedule's round, not a missed one (B7).
  return job.schedule ? done.then((r) => { scheduleRan(job.schedule!, r); return r; }) : done;
}

/**
 * A round that failed for the network around a sleep (B7): once the computer is awake and the network is back, it is
 * carried on, once. The user's "try again" may have got there first, and then this does nothing. With no network ten
 * minutes after waking, the failure stands and its card comes up as usual.
 */
async function afterWake(r: RunResult): Promise<RunResult> {
  if (!r.run || !toWake.delete(r.run)) return r;
  for (;;) {
    if (sleep.wokeAt !== undefined && net.isOnline()) break;
    if (sleep.wokeAt !== undefined && Date.now() - sleep.wokeAt > NETWORK_WAIT_MS) return r;
    await new Promise((go) => setTimeout(go, 2000));
  }
  const job = pending.take(r.run);
  if (!job || ending) return r;
  log?.info('auto resume', { run: r.run });
  return carryOn({ ...job, autoResumed: true });
}

/**
 * The stretch of a round since Claude Code last reported a total goes in the ledger as an estimate, once (B7): when the
 * round ends without a result, or before the shop goes down under it, as it may not live to hear the end.
 */
function countUnreported(r: Run, usd = r.unreported?.() ?? 0): number {
  if (r.counted) return 0;
  r.counted = true;
  return spend.estimate(r.job.workDir, r.job.sessionId, usd, now(), r.job.form.by?.id);
}

/** Keep the computer awake exactly while a round runs (B7). */
function keepAwake() {
  if (runs.size && awake === undefined) awake = powerSaveBlocker.start('prevent-app-suspension');
  else if (!runs.size && awake !== undefined) {
    powerSaveBlocker.stop(awake);
    awake = undefined;
  } else return;
  log?.info('keep awake', { on: awake !== undefined });
}

/**
 * Windows is shutting down or signing out (B7): every round under way or waiting is written down as interrupted before
 * anything else, as the system may end the shop any moment; then they are stopped and the shop closes, without the
 * question card. Next time it opens, one card lists them.
 */
function endSession(why: string) {
  if (ending) return;
  ending = true;
  quitting = true;
  leaving = true;
  const cut = pending.interrupt(Date.now());
  for (const r of runs.values()) countUnreported(r);
  log?.info('session end', { why, interrupted: cut.length });
  broker.cancelAll();
  for (const r of runs.values()) r.abort.abort();
  app.quit();
}

/**
 * Run a commission, fresh or continued. While it runs it is remembered on disk so it can be resumed after
 * a crash; once it ends (any outcome) that record goes away, and a failed run stays available for "try again".
 */
async function runJob(run: string, grant: Grant, job: Job, again: boolean, project?: Project): Promise<RunResult> {
  // What this round may spend was held as it left the queue, until it is settled once it ends (budget.ts, queued()).
  const abort = new AbortController();
  const started = Date.now();
  const title = commissionTitle(job.form);
  // A new commission has no project until it is written down; it goes by its own title until then.
  const who: RunProject = { id: project?.id, title: project?.title ?? title };
  // What goes in Adeng's notebook: the user's answers to questions, and where the work got stuck. Each round its own (B5).
  const me: Run = { id: run, job, project: who, abort, started, stuck: new StuckTracker(), choices: {} };
  const { stuck, choices } = me;
  job.run = run;
  job.state = 'running';
  job.at = started;
  delete job.why;
  runs.set(run, me);
  keepAwake();
  mini.feed({ type: 'run', running: true });
  pending.save(job);
  sendRuns();
  const tally = new RoundTally(started);
  // A repair counts what the fixer read and changed and how the tests went, for its review sheet (H9).
  let seen = NO_TALLY;
  log?.info('run start', { run, demo: Boolean(job.form.demo), again, resumed: Boolean(again && job.sessionId), together: runs.size, connections: job.form.connections?.length ?? 0 });
  const r = job.revise;
  // A round of changes is a round inside a project: it starts with what the staff remember of it (B3), and carries the
  // project's preferences there instead of the questions answered on the rest of the shop's work.
  const notes = memory.promptNotes(title, Boolean(r));
  broker.listen(run, (req, choice) => {
    const picked = req.kind === 'question' ? req.options.find((o) => o.id === choice && o.id !== 'delegate') : undefined;
    const words = picked?.label ?? (req.kind === 'question' ? ownWords(choice) : null);
    if (words) choices[req.title] = words;
  });
  const out = emittersFor(run, who);
  const background = r && project ? projectBackground(memory.projectBrief(project.id)!, project.rounds) : undefined;
  const fixed = r ? memory.desk().fixedLines[r.id] ?? [] : [];
  const revision: Revision | undefined = r && { ask: r.ask, fixed, form: job.form, summary: r.summary, restored: r.restored, background, marked: r.marked, added: r.added, ownWords: r.ownWords };
  // A round of changes picks up the earlier session when Claude Code still has it; otherwise it starts afresh from the folder.
  const pickUp = !again && r?.fromSession && sessionExists(r.fromSession) ? r.fromSession : undefined;
  let finished = false;
  let outcome: string | undefined;
  // In a folder the user lent (A6): what is there as the round starts, so what it made can be told apart afterwards.
  const lent = Boolean(job.form.inPlace);
  const atStart = lent ? entriesIn(job.workDir) : [];
  // The connections ticked on its slip (C4), kept with the slip for its later rounds and a schedule's.
  // None while the user has paused them all (C6); one paused mid-round is refused at its next call.
  const ticked = settings.get().connectionsPaused ? [] : connectionServers(job.form.connections, connections.list(), connectionServer);
  // Every round is watched, ticked connections or not: a session that read through one keeps the web tools asking (C6).
  const actions = new RoundActions({
    run, project: project?.id, log: actionLog, paused: () => settings.get().connectionsPaused,
    readFrom: connectionReads.get(again ? job.sessionId : pickUp),
    onRead: (label) => { if (job.sessionId) connectionReads.set(job.sessionId, label); },
  });
  const told = ticked.map((s) => {
    const c = connections.get(s.name)!;
    return { server: `nook-${c.id}`, label: c.label, brief: kindOf(c.kind)!.brief };
  });
  try {
    const before = new Set(job.preexisting);
    const result = await runAgent({
      prompt: withConnections(again ? continuePrompt(job.form, Boolean(job.sessionId), notes, revision)
        : revision ? revisePrompt(revision, Boolean(pickUp), notes)
        : job.form.demo ? demoPrompt(job.form, notes) : commissionPrompt(job.form, notes), told),
      nook: { servers: [...shopServers(), ...ticked], run, project: project?.id, actions },
      resume: again ? job.sessionId : pickUp,
      onSession: (id) => { job.sessionId = id; pending.save(job); if (actions.readFrom) connectionReads.set(id, actions.readFrom); },
      onInit: (info) => log?.info('run session', info),
      onInput: (add) => { me.note = (text, added) => add(meetingNote(text, added)); lan?.asksChanged(); },
      onUnreported: (estimate) => { me.unreported = estimate; },
      workDir: job.workDir,
      recordingPath: recordingFor(job.form.demo ? 'demo' : 'commission'),
      broker: broker.forRun(run, who),
      credentials: credentials(),
      // The slip's tier for this one commission, else the one in settings (F6).
      model: runModel(job.form),
      pricing: runPrices(),
      maxBudgetUsd: grant.usd,
      preexisting: before,
      keepOriginal: lent ? (file) => versions.keepOriginal(job.workDir, file) : undefined,
      abort,
      ...out,
      repair: Boolean(job.repair),
      emitAi: (e) => { stuck.see(e); tally.see(e); if (job.repair) seen = tallyRepair(seen, e); out.emitAi(e); },
    });
    // What was copied down for the user's books is written out to be read, before the folder is looked over for what is new in it (docs/copied.md).
    const copied = job.form.template === 'copyin' && result.ok ? copyDown(job.workDir, title, lent ? (file) => versions.keepOriginal(job.workDir, file) : undefined) : undefined;
    // Whatever the outcome, even called off: what it made so far must go too if the user undoes it.
    if (lent) versions.noteAdded(job.workDir, atStart, entriesIn(job.workDir));
    finished = result.ok;
    outcome = result.error;
    log?.info('run end', { run, ok: result.ok, error: result.error, detail: result.detail, costUsd: result.costUsd, seconds: Math.round((Date.now() - started) / 1000) });
    // Money spent counts whatever the outcome. A run called off reports nothing (real Claude Code, W11), so it adds nothing.
    // What it spent since Claude Code last said is estimated from its tokens, on a line of its own (B7).
    const person = job.form.by?.id;
    const spentThisRun = (runPrices() ? spend.addPriced(job.workDir, job.sessionId, result.costUsd ?? 0, now(), person, result.model) : spend.record(job.workDir, job.sessionId, result.costUsd, now(), person, result.model)) + countUnreported(me, result.estimatedUsd ?? 0);
    const costUsd = spend.forCommission(job.workDir) || undefined;
    // Settled: the ledger has what the round cost. A month or project cap that set this round's limit and stopped it is
    // that cap's stop, not the per-round one. Caps it took past eight tenths are said once; a cap stop says it already.
    const spent = spentOn(project, person);
    const stoppedBy = result.error === 'budget' && (grant.by === 'month' || grant.by === 'project' || grant.by === 'person') ? grant.by : null;
    const stop = stoppedBy ? capStop(noteOn(stoppedBy, capsFor(project, person), spent), project, person) : undefined;
    const error = stop?.error ?? result.error;
    const near = warnings(capsFor(project), spent, memory.get().budgetSaid ?? [], localMonth(now()), project?.id);
    if (near.length) memory.budgetSaid(near.map((w) => w.key));
    const budget = stop || !near.length ? undefined : near.map(({ key: _, ...w }) => ({ ...w, ...(w.cap === 'project' ? { project: project!.title } : {}) }));
    // Failed for the network around a sleep, it is carried on by itself (afterWake): no card, nothing in the notebook yet.
    const waking = resumeOnWake(job, result.error, sleep, Date.now());
    if (waking) toWake.add(run);
    if (result.error !== 'cancelled' && !waking) {
      const stuckHere = result.ok ? stuck.stuck : [...stuck.stuck, ...stuck.unresolved];
      const outcome = { result: result.ok ? 'done' as const : 'failed' as const, choices, costUsd, sessionId: job.sessionId, summary: result.summary };
      const changes = lent ? versions.lentChanges(job.workDir) : undefined;
      // A repair done hands its branch back with the review sheet (H9): the work committed on it, the sheet written out,
      // and the branch waiting for the user's word. The repository's files are never the commission's outputs.
      const repair = job.repair && result.ok ? handBack(job.repair, { notes: join(job.workDir, strings.ui.files.repairNotes), title, seen }) : undefined;
      if (repair) writeFileSync(join(job.workDir, strings.ui.files.repairSheet), sheetMarkdown(repair, title, strings.ui.repair), 'utf8');
      const kept = job.repair && existsSync(job.repair.dir) ? new Set([...before, ...snapshot(job.repair.dir)]) : before;
      const outputs = changes ? lentOutputs(job.workDir, changes) : collectOutputs(job.workDir, kept, job.form.template);
      // The main file may sit in a subfolder of a lent one.
      const main = outputs.main ? relative(job.workDir, outputs.main) : undefined;
      const round = { ...tally.result(Date.now(), result.ok, result.error), ...(result.contextTokens ? { contextTokens: result.contextTokens } : {}) };
      // A lent folder's own files are counted afresh each round (versions.usersFiles), so they are not written down;
      // what this commission changed or made there is, because only that goes in its zip.
      const touched = changes && [...changes.changed, ...changes.added].sort();
      const entry = r
        ? memory.revise(r.id, r.ask, { ...outcome, main, round, touched, usd: spentThisRun }, stuckHere, undefined, Boolean(r.scheduled) && !again)
        : memory.remember({ title, ...outcome, folder: job.workDir, form: job.form, preexisting: lent ? undefined : job.preexisting, main, rounds: [round], touched, usd: spentThisRun, ...(repair ? { repair } : {}) }, stuckHere);
      if (entry) keepRound(entry);
      if (entry && result.ok) lan?.shelved(run, entry.id);
      // A second copy where the user wants one (plan-2.1.md K112). A lent folder is the user's own already, and so is a repository.
      if (entry && result.ok && !lent && !job.repair) {
        try {
          extraCopies().keep(entry.title, job.workDir, outputs.files.filter((f) => existsSync(f)));
        } catch (err) {
          log?.warn('the second copy could not be made', String(err));
        }
      }
      // A new commission done together is one more for the shop; a round of changes is part of the same one.
      const grew = result.ok && !r ? memory.finished(new Date(), finishOf(job.form.template)) : [];
      // The neighbour this kind of work brings writes a line in the guestbook that day (plan-2.0.md J47).
      const by = result.ok && !r ? workKind(job.form.template)?.guest : undefined;
      if (by) memory.signGuestbook(by, now());
      // A research write-up is checked against its sources and against what this round searched or fetched (C7).
      const F = strings.ui.files;
      const citations = job.form.template === 'research' ? citationsIn(job.workDir, { summary: F.summary, sources: F.sources }, result.seenUrls ?? [])
        : job.form.template === 'health' ? citationsIn(job.workDir, { summary: F.healthAnswer, sources: F.sources, asks: F.healthAsk }, result.seenUrls ?? []) : undefined;
      if (citations) cited.set(run, job.workDir);
      let shunned: { word: string; n: number }[] = [];
      const { shun } = memory.desk().wording;
      if (result.ok && outputs.main && shun.length) {
        try { shunned = shunnedIn(wordsOfFile(outputs.main).join('\n'), shun); } catch (err) { log?.warn('no words out of a work', String(err)); }
      }
      // The lines that were to stay as they are, looked for in what came back (plan-2.1.md K356).
      let unfixed: string[] = [];
      if (result.ok && outputs.main && fixed.length) {
        try { unfixed = changedLines(fixed, canChangeWords(outputs.main) ? linesIn(outputs.main, Infinity) : wordsOfFile(outputs.main)); } catch (err) { log?.warn('no lines out of a work', String(err)); }
      }
      let checked: Checked[] = [];
      if (result.ok && outputs.main && !lent) {
        try { checked = checkWork(outputs.main); } catch (err) { log?.warn('a work could not be looked over', String(err)); }
      }
      send(IPC.result, {
        ...(copied ? { copied: copied.rows.length } : {}), ...(result.ok && job.form.template === 'health' ? { health: true as const } : {}), ...(checked.length ? { checked } : {}), ...(unfixed.length ? { unfixed } : {}), ...(shunned.length ? { shunned } : {}), ...(result.ok && !r && job.form.sample ? { sample: true as const } : {}), ...(result.ok && !r && job.form.neighbour ? { neighbour: job.form.neighbour } : {}), citations, run, project: { ...who, id: entry?.project ?? who.id }, ok: result.ok, error, workDir: job.workDir, costUsd, summary: result.summary, ...outputs,
        ...(result.ok && r && pointsIn(r.ask).length ? { points: pointsIn(r.ask) } : {}), ...(!r && cleanMusts(job.form.musts).length ? { musts: cleanMusts(job.form.musts) } : {}), converted: convertedNote(job.form, outputs.main), id: entry?.id, round: entry?.asks?.length ?? 0, canRestore: Boolean(r && !lent && entry && previousRound(entry)), canUndo: lent && versions.canUndo(job.workDir), grew, budget,
        ...(repair ? { repair } : {}),
      });
      // The one to go on with (plan-2.1.md K207): a commission of its own, shown like one nobody pressed a button for.
      const next = result.ok && !r && outputs.main ? nextOf(job.form, outputs.main) : null;
      if (next) void startNew(next).then((done) => { if (done.error !== 'cancelled') send(IPC.scheduled, { ...done, title: commissionTitle(next) }); });
      // The card first, its thumbnail when it is ready (C1): loading a page takes a moment, which the card need not wait for.
      if (outputs.main) {
        const shown = Date.now();
        void cardThumb(outputs.main, job.workDir, run).then((png) => {
          log?.info('result thumbnail', { ms: Date.now() - shown, kb: png ? Math.round(png.length / 1024) : 0 });
          if (png) send(IPC.resultPreview, { run, png });
        }, (err) => log?.warn('result thumbnail failed', String(err)));
      }
      const named = memory.get().projects.find((p) => p.id === entry?.project)?.title ?? who.title;
      notice(result.ok ? 'done' : error === 'budget' || stop ? 'budget' : 'failed', named, () => send(IPC.openResult, run));
    }
    return { ...result, run, ...stop, ...(stop ? { carryOn: true } : {}), error, spentThisRun, budget };
  } finally {
    broker.forget(run);
    // What is left to carry on (B7): interrupted by a shutdown it was written down already; stopping on the way out
    // promised it could be carried on, unless it got to the end first; a failed round is offered again, even after closing.
    if (ending) { /* written down as interrupted */ }
    else if (finished || (outcome === 'cancelled' && !quitting)) pending.clear(run);
    else if (quitting) pending.save({ ...job, state: 'stopped', at: Date.now() });
    else pending.save({ ...job, state: 'failed', why: outcome ?? 'failed', at: Date.now() });
    runs.delete(run);
    keepAwake();
    finishedIn.add(job.workDir);
    mini.feed({ type: 'run', running: runs.size > 0 });
    sendRuns();
    // A repair called off leaves the user's repository as it was: its branch goes (H9). One stopped by closing the shop
    // is carried on later, on the same branch.
    if (job.repair && outcome === 'cancelled' && !quitting && !ending) dropBranch(job.repair);
  }
}

/** The user's word on a repair's review sheet (plan-1.8.md H9): kept, its branch stays for them to merge; dropped, it goes. */
ipcMain.handle(IPC.decideRepair, (_e, id: unknown, keep: unknown): RepairSheet['state'] | null => {
  const memo = typeof id === 'string' ? memory.find(id) : undefined;
  if (!memo?.repair || memo.repair.state !== 'waiting') return memo?.repair?.state ?? null;
  if (keep === true) keepBranch(memo.repair);
  else dropBranch(memo.repair);
  const state = keep === true ? 'kept' : 'dropped';
  memory.repairDecided(memo.id, state);
  return state;
});

/**
 * Rounds whose card lists sources (C7), by run, with their commission folder: openSource opens only a web address that
 * the folder's own sources.json gives, read again at the click.
 */
const cited = new Map<string, string>();
ipcMain.handle(IPC.openSource, async (_e, run: unknown, n: unknown): Promise<boolean> => {
  const dir = typeof run === 'string' ? cited.get(run) : undefined;
  const file = dir && join(dir, strings.ui.files.sources);
  if (!file || !Number.isInteger(n) || !existsSync(file)) return false;
  const url = sourceUrl(readFileSync(file, 'utf8'), n as number);
  if (!url) return false;
  await shell.openExternal(url);
  return true;
});

// Files and folders the user picked in a dialog this session: the only sources a commission may use.
const picked = new Set<string>();
/** Folders the user chose to lend, after the checks for too broad and too big: only these can be worked in place. */
const lendable = new Set<string>();
ipcMain.handle(IPC.chooseSource, async (_e, id: CommissionTemplate): Promise<SourcePick | null> => {
  if (!win) return null;
  const source = template(id).source!;
  if (source.kind === 'repo') return chooseRepo(win);
  const r = await dialog.showOpenDialog(win, source.kind === 'folder'
    ? { properties: ['openDirectory'] }
    : { properties: ['openFile'], filters: [{ name: strings.ui.templates[id], extensions: [...source.extensions] }] });
  const path = r.canceled ? undefined : r.filePaths[0];
  if (!path) return null;
  // Too big, or (C3) an Office file with macros that would run once its changed copy is opened.
  const problem = source.kind === 'file' ? sourceProblem(path, source.maxBytes) : undefined;
  if (problem) return { error: problem };
  picked.add(path);
  return { path, name: basename(path) };
});

/**
 * A code repository to lend the workshop (plan-1.8.md H9): git has to be on this computer, and the folder inside a
 * repository with a commit to start from. The repository's top is what is lent, wherever inside it the user picked.
 */
async function chooseRepo(at: BrowserWindow): Promise<SourcePick | null> {
  if (!gitReady()) return { error: 'noGit' };
  const r = await dialog.showOpenDialog(at, { properties: ['openDirectory'] });
  const path = r.canceled ? undefined : r.filePaths[0];
  if (!path) return null;
  const repo = repoOf(path);
  if (!repo) return { error: 'notRepo' };
  picked.add(repo);
  return { path: repo, name: basename(repo) };
}

/**
 * "Work in a folder I already have" (road-to-1.1.md A6): one the user picked here, not one that holds too much, and
 * small enough that the original of every file in it can be kept. Refused when picked, so nothing starts that
 * could not be undone.
 */
ipcMain.handle(IPC.chooseLent, async (): Promise<SourcePick | null> => {
  if (!win) return null;
  const r = await dialog.showOpenDialog(win, { properties: ['openDirectory'] });
  const path = r.canceled ? undefined : r.filePaths[0];
  if (!path) return null;
  if (holdsTooMuch(path)) return { error: 'broad' };
  if (tooBigToLend(path)) return { error: 'too-big' };
  lendable.add(path);
  return { path, name: basename(path) };
});

/**
 * Something pasted on the slip that is not a file yet (plan-2.1.md K41): a screenshot, or a long piece of text. Kept in the
 * app's own folder until it is copied in with the slip; what is a month old is gone.
 */
const PASTED_DAYS = 30;
ipcMain.handle(IPC.pageMaterial, async (_e, address: unknown, already: Material[]): Promise<HandOver | 'empty' | null> => {
  const got = await webPage(String(address));
  return !got || got === 'empty' ? got : keepPasted(got.data, already, `${folderName(got.name).slice(0, 60)}.${got.ext}`);
});
ipcMain.handle(IPC.pasteMaterial, (_e, data: unknown, already: Material[], name?: unknown): HandOver => (typeof data === 'string' || data instanceof Uint8Array ? keepPasted(data, already, typeof data === 'string' && typeof name === 'string' && name.trim() ? `${folderName(name).slice(0, 60)}.md` : undefined) : { items: [], refused: [] }));
function keepPasted(data: string | Uint8Array, already: Material[], name?: string): HandOver {
  const text = typeof data === 'string';
  const dir = join(app.getPath('userData'), 'pasted');
  mkdirSync(dir, { recursive: true });
  for (const f of readdirSync(dir)) if (Date.now() - statSync(join(dir, f)).mtimeMs > PASTED_DAYS * 86_400_000) rmSync(join(dir, f), { force: true, recursive: true });
  // Each in a folder of its own, so the name the staff see is a plain one.
  const at = mkdtempSync(join(dir, 'p-'));
  const n = Array.isArray(already) ? already.length + 1 : 1;
  const file = join(at, name ?? `${fill(text ? strings.ui.materials.pastedText : strings.ui.materials.pastedPicture, { n: String(n) })}.${text ? 'txt' : 'png'}`);
  writeFileSync(file, data);
  const sorted = sortHandOver([file], Array.isArray(already) ? already.filter((m) => picked.has(m.path)) : []);
  for (const m of sorted.items) picked.add(m.path);
  return sorted;
}

// Files handed over (dropped on the shop or picked): checked here, and only these may be copied in.
ipcMain.handle(IPC.handOver, async (_e, paths: string[] | null, already: Material[]): Promise<HandOver> => {
  let list = Array.isArray(paths) ? paths.filter((p) => typeof p === 'string' && isAbsolute(p)) : null;
  if (!list) {
    if (!win) return { items: [], refused: [] };
    const r = await dialog.showOpenDialog(win, { properties: ['openFile', 'multiSelections'] });
    list = r.canceled ? [] : r.filePaths;
  }
  const sorted = sortHandOver(list, Array.isArray(already) ? already.filter((m) => picked.has(m.path)) : []);
  for (const m of sorted.items) picked.add(m.path);
  return sorted;
});

ipcMain.handle(IPC.startCommission, async (_e, form: CommissionForm): Promise<RunResult> => {
  if (form.source && !picked.has(form.source)) return { ok: false, recordingPath: '', workDir: '', error: 'source' };
  if (form.materials?.some((m) => !picked.has(m))) return { ok: false, recordingPath: '', workDir: '', error: 'source' };
  // Kept to be handed in again with a click (plan-2.1.md K81); what was pasted has no place of its own.
  const own = (form.materials ?? []).filter((m) => !m.startsWith(join(app.getPath('userData'), 'pasted')));
  if (own.length) memory.changeDesk({ do: 'usedFiles', paths: own }, now());
  if (form.inPlace) return refused(undefined, '') ?? startLent(form, form.inPlace);
  return startNew(form);
});

/** The slip a finished commission goes on with (plan-2.1.md K207), its main file handed over; null when it has none. */
function nextOf(form: CommissionForm, main: string): CommissionForm | null {
  const want = typeof form.after?.want === 'string' ? form.after.want.trim().slice(0, 2000) : '';
  if (!want) return null;
  const kind = form.after!.template && template(form.after!.template) ? form.after!.template : undefined;
  // The ones after that go on with it (plan-2.1.md K263).
  const [following, ...rest] = Array.isArray(form.after!.then) ? form.after!.then : [];
  return { want, materials: [main], ...(following ? { after: { ...following, ...(rest.length ? { then: rest } : {}) } } : {}), ...(kind ? { template: kind } : {}), ...(form.audience ? { audience: form.audience } : {}), ...(form.model ? { model: form.model } : {}), ...(form.writeIn ? { writeIn: form.writeIn } : {}), ...(form.look ? { look: form.look } : {}), ...(form.capUsd ? { capUsd: form.capUsd } : {}) };
}
/** A new commission in a new folder, asked of the caps first, then queued; `by` a schedule goes after the user's own (B5 rule 2). */
function startNew(form: CommissionForm, by: Ticket['by'] = 'user', schedule?: string): Promise<RunResult> {
  const stop = refused(undefined, '', form.by?.id);
  if (stop) return Promise.resolve(stop);
  const f = form.demo ? { ...form, materials: undefined } : form;
  // Its folder is made when its turn comes, so one called off in the queue leaves nothing behind.
  return queued(undefined, undefined, commissionTitle(f), async (run, grant) => {
    const workDir = commissionDir(settings.get().workRoot, folderName(commissionTitle(f)));
    mkdirSync(workDir, { recursive: true });
    if (f.demo) prepareDemoFolder(workDir, join(app.getAppPath(), 'demo', 'check.js'));
    prepareSource(workDir, f);
    try { await copyMaterials(workDir, f.materials ?? [], pictureToPng, standUp); } catch (e) { return { run, ok: false, recordingPath: '', workDir, error: 'source', detail: String(e) }; }
    const preexisting = [...snapshot(workDir)];
    // A repair works in a worktree on a branch of its own (H9), checked out after the folder's own files are counted: the
    // fixer changes the code there without a card each time, since the branch is what keeps it apart from the user's.
    let repair: Job['repair'];
    if (f.template === 'repair' && f.source) {
      try { repair = borrowRepo(f.source, workDir); } catch (e) { return { run, ok: false, recordingPath: '', workDir, error: 'source', detail: String(e) }; }
    }
    return runJob(run, grant, { form: f, workDir, preexisting, startedAt: Date.now(), ...(schedule ? { schedule } : {}), ...(repair ? { repair } : {}) }, false);
  }, by, runId(Date.now()), f.by?.id, f.capUsd);
}

/**
 * A commission in a folder the user lent. Nothing is copied in: what they hand over would land among their own files.
 * A folder grown too big since it was picked is refused here, before anything in it changes.
 */
function startLent(form: CommissionForm, folder: string): Promise<RunResult> {
  if (!lendable.has(folder)) return Promise.resolve({ ok: false, recordingPath: '', workDir: '', error: 'source' });
  if (tooBigToLend(folder)) return Promise.resolve({ ok: false, recordingPath: '', workDir: '', error: 'tooBig' });
  return queued(folder, undefined, commissionTitle(form), (run, grant) => {
    // An earlier work here can't be undone any more: putting its originals back would undo this one as well.
    for (const c of memory.get().commissions) if (c.form?.inPlace && c.result === 'done' && overlaps(c.folder!, folder)) versions.dropLent(c.folder!);
    return runJob(run, grant, { form: { ...form, materials: undefined, source: undefined, demo: false }, workDir: folder, preexisting: versions.usersFiles(folder), startedAt: Date.now() }, false);
  }, 'user', runId(Date.now()), undefined, form.capUsd);
}

/**
 * Another round on finished work, in the same folder: what the shop made so far is kept aside first
 * (the "previous version"), then the staff pick up where they left off.
 */
ipcMain.handle(IPC.reviseCommission, async (_e, req: ReviseRequest): Promise<RunResult> => {
  const ask = typeof req?.ask === 'string' ? req.ask.trim().slice(0, 2000) : '';
  const memo = typeof req?.id === 'string' ? memory.find(req.id) : memory.latest();
  if (!memo || !ask) return { ok: false, recordingPath: '', workDir: '', error: 'gone' };
  const picture = typeof req.picture === 'string' && picked.has(req.picture) ? req.picture : undefined;
  const more = Array.isArray(req.materials) ? req.materials.filter((m) => picked.has(m)) : [];
  return reviseRound(memo, ask, 'user', undefined, undefined, picture, more);
});
/** The picture with the user's marks, put with the materials under a name not used yet (plan-2.1.md K188). */
function putMarked(folder: string, picture: string): string {
  mkdirSync(join(folder, materialsDir()), { recursive: true });
  for (let n = 1; ; n++) {
    const name = join(materialsDir(), `${fill(strings.ui.markUp.file, { n: String(n) })}.png`);
    if (existsSync(join(folder, name))) continue;
    copyFileSync(picture, join(folder, name));
    return name.replaceAll('\\', '/');
  }
}
/** Another round on a commission's project, from the result card or a schedule (B6), queued behind its project's other rounds. */
async function reviseRound(memo: CommissionMemo, ask: string, by: Ticket['by'] = 'user', schedule?: string, model?: ModelTier, picture?: string, more: string[] = [], who?: CommissionForm['by']): Promise<RunResult> {
  if (!memo.folder || !existsSync(memo.folder)) return { ok: false, recordingPath: '', workDir: memo.folder ?? '', error: 'gone' };
  // In a folder the user lent, their files are counted again (they may have added some), and a round that could not
  // be undone does not start. The originals kept so far are what undoing goes back to, so no previous version is kept.
  const lent = Boolean(memo.form?.inPlace);
  if (lent && tooBigToLend(memo.folder)) return { ok: false, recordingPath: '', workDir: '', error: 'tooBig' };
  const project = memory.get().projects.find((p) => p.id === memo.project);
  const stop = refused(project, memo.folder, who?.id);
  if (stop) return stop;
  // Still open in Word: the round would be paid for and could not be written. A schedule's goes on, with nobody there to close it.
  if (by === 'user' && heldElsewhere([mainFile(memo)])) return { ok: false, recordingPath: '', workDir: '', error: 'held' };
  const folder = memo.folder;
  // What the round starts from is kept when its turn comes: a round of the same project before it may still change it.
  return queued(folder, project, project?.title ?? memo.title, async (run, grant) => {
    const latest = memory.find(memo.id)!;
    const preexisting = lent ? versions.usersFiles(folder) : latest.preexisting ?? [];
    const restored = restoredSince.has(memo.id);
    restoredSince.delete(memo.id);
    keepLatest(latest);
    // Not into a folder the user lent: there the words say where, by the ring's number and place.
    const marked = picture && !lent ? putMarked(folder, picture) : undefined;
    let added: string[] = [];
    try { if (more.length && !lent) added = await addMaterials(folder, more, pictureToPng, standUp); } catch (e) { return { run, ok: false, recordingPath: '', workDir: folder, error: 'source', detail: String(e) }; }
    // Changes asked for at the desk are the owner's, whoever handed the work in (E5).
    // A tier changed on the first slip was for that round alone; a schedule's round runs on the tier the schedule keeps (F6).
    const form = { ...(latest.form ?? { want: latest.title }), by: who, model };
    // A session grown long, or left for over a week, is not picked up: the project background and the folder carry the work
    // over (B3), and a fresh session reads far less each round.
    const fromSession = newSession(latest.rounds?.at(-1) ?? { date: latest.date }, localDay(now())) ? undefined : latest.sessionId;
    return runJob(run, grant, {
      form, workDir: folder, preexisting, startedAt: Date.now(), ...(schedule ? { schedule } : {}),
      revise: { id: memo.id, ask, fromSession, summary: latest.summary, restored, ...(marked ? { marked } : {}), ...(added.length ? { added } : {}), ...(project?.rounds.at(-1)?.own ? { ownWords: true } : {}), ...(by === 'schedule' ? { scheduled: true } : {}) },
    }, false, project);
  }, by, runId(Date.now()), who?.id, memo.form?.capUsd);
}

/**
 * A system notification about a project (road-to-1.2.md B6), only while the user is away from the shop and has them on:
 * its name and how it went, never what is in its files. The log has the kind only, as it goes into the diagnostics.
 */
function notice(kind: 'done' | 'failed' | 'budget' | 'skipped', project: string, open: () => void = () => {}) {
  if (!settings.get().notify) return;
  const T = strings.ui.tray;
  if (tray.notice(fill(T[`${kind}Title`], { project }), T[`${kind}Body`], open)) log?.info('notice', { kind });
}

let scheduleTimer: ReturnType<typeof setTimeout> | undefined;
/**
 * Look at the scheduled commissions (road-to-1.2.md B6). A due one's slip goes in the queue, behind what the user started.
 * One missed while the shop was closed or the computer asleep runs once if it is recent; what was skipped is written on it
 * for the project board. Then sleep until the next due time, an hour at most. Paused from the tray, none is looked at.
 */
function lookAtSchedules() {
  clearTimeout(scheduleTimer);
  if (!settings.get().schedulesPaused) {
    // A schedule whose round is still to be carried on (interrupted, failed) does not run again meanwhile (B7).
    const held = new Set(pending.list().map((j) => j.schedule));
    for (const s of schedules.list()) {
      const d = due(s, now(), held.has(s.id));
      // Held (B7), its due time only moves on.
      if (!d.run && !d.missed.length && d.next === s.next) continue;
      const missed = d.missed.at(-1);
      schedules.update(s.id, { next: d.next ?? s.next, enabled: d.next !== null, ...(missed ? { missed } : {}) });
      log?.info('schedule due', { run: d.run, missed: d.missed.length });
      if (d.run) runScheduled(s);
    }
  }
  scheduleTimer = setTimeout(lookAtSchedules, wakeIn(schedules.list(), now()));
}
/**
 * A scheduled round: another round in its project, or a new commission. It waits for answers like any other and holds its
 * place while it does (B5 rule 4). Turned away by a cap before it starts, it is skipped, with a note and a notice (B8).
 */
function runScheduled(s: Schedule) {
  const project = memory.get().projects.find((p) => p.id === s.project);
  const title = project?.title ?? commissionTitle(s.form);
  const start = project ? reviseRound(memory.find(project.commissions.at(-1)!)!, s.form.want, 'schedule', s.id, s.form.model) : startNew(s.form, 'schedule', s.id);
  void start.then((r) => {
    if (r.error === 'cancelled') return;
    if (r.cap && !r.run) {
      schedules.update(s.id, { last: { at: now().toISOString(), result: 'skipped', why: r.error } });
      notice('skipped', title);
      return;
    }
    // A commission for one time only has had it (plan-2.1.md K196).
    if (!project && s.every.kind === 'once') schedules.remove(s.id);
    else scheduleRan(s.id, r);
    // The page shows its card as for a round the user started.
    send(IPC.scheduled, { ...r, title });
  });
}
/**
 * A commission handed in from a paired device that may do so (plan-1.5.md E5). Turned away at once when its person's
 * limit (or the shop's) is spent; otherwise it queues like one started at the desk, and its card shows here as a scheduled
 * one's does, since nobody pressed anything on this computer.
 */
function fromAfar(who: { id: string; name: string }, form: { want: string; template: CommissionTemplate; photos: Buffer[] }): Promise<{ ok: true; quiet?: true } | { ok: false; why: 'cap' }> {
  if (refused(undefined, '', who.id)) return Promise.resolve({ ok: false, why: 'cap' });
  // Photos taken with the phone (plan-2.1.md K244) wait where pasted pictures do, and go the same way.
  const materials = form.photos.map((data, i) => {
    const dir = join(app.getPath('userData'), 'pasted');
    mkdirSync(dir, { recursive: true });
    const file = join(mkdtempSync(join(dir, 'p-')), `${fill(strings.ui.lan.photoName, { n: String(i + 1) })}.jpg`);
    writeFileSync(file, data);
    return file;
  });
  const f: CommissionForm = { want: form.want, template: form.template, by: who, ...(materials.length ? { materials } : {}) };
  void startNew(f).then((r) => { if (r.error !== 'cancelled') send(IPC.scheduled, { ...r, title: commissionTitle(f) }); });
  return Promise.resolve({ ok: true, ...(aboutHealth({ title: '', form: f }) ? { quiet: true } : {}) });
}

/** Something to change, asked for from a phone (plan-2.1.md K277): a round like any other, on that person's own cap. */
function changeFromAfar(who: { id: string; name: string }, work: string, ask: string): { ok: true; next?: boolean } | { ok: false; why: 'cap' | 'gone' } {
  const memo = memory.find(work);
  if (!memo?.folder || !existsSync(memo.folder)) return { ok: false, why: 'gone' };
  // One at work on it does not turn this one away: it waits its turn, as on the computer (D48).
  const next = busyIn(memo.folder);
  const project = memory.get().projects.find((p) => p.id === memo.project);
  if (refused(project, memo.folder, who.id)) return { ok: false, why: 'cap' };
  void reviseRound(memo, ask, 'user', undefined, memo.form?.model, undefined, [], who).then((r) => { if (r.error !== 'cancelled') send(IPC.scheduled, { ...r, title: project?.title ?? memo.title }); });
  return { ok: true, ...(next ? { next } : {}) };
}

/** The folder kept an eye on (plan-2.1.md K278). */
let inbox: Inbox;
/** A folder the finished works, or their second copies, land in: every one of them would begin another (plan-2.1.md K453). Either may be moved after the in-tray was set. */
const worksLandIn = (dir: string) => overlaps(dir, settings.get().workRoot) || (!!extraCopies().get().dir && overlaps(dir, extraCopies().get().dir));
const inboxNow = (): InboxState => { const s = inbox.state(localDay(now())); return { ...s, ...(s.dir && worksLandIn(s.dir) ? { clash: true as const } : {}) }; };
/** The new files in it, each handed in with the slip that was picked; a pause of the regular work holds them too. */
function lookInInbox() {
  if (settings.get().schedulesPaused || !credentials() || inboxNow().clash) return;
  const slip = memory.desk().slips.find((s) => s.id === inbox.slip);
  if (!slip) return;
  let files: string[] = [];
  // A drive pulled out, a folder that may not be read: looked at again in a minute.
  try { files = inbox.fresh(localDay(now())); } catch (err) { log?.warn('inbox not read', String(err)); }
  const { id: _id, name: _name, ...form } = slip;
  for (const file of files) {
    // A kind that starts from a file of the user's own starts from this one; for the rest it is the material.
    const asSource = form.template && template(form.template).source?.kind === 'file';
    if (asSource ? sourceProblem(file, (template(form.template!).source as { maxBytes?: number }).maxBytes!) : !sortHandOver([file]).items.length) { log?.info('inbox file refused'); continue; }
    const f: CommissionForm = { ...form, want: fill(strings.ui.inbox.want, { want: form.want, file: basename(file) }), ...(asSource ? { source: file } : { materials: [file] }) };
    void startNew(f, 'schedule').then((r) => { if (r.error !== 'cancelled') send(IPC.scheduled, { ...r, title: commissionTitle(f) }); });
  }
  if (files.length) log?.info('inbox', { n: files.length });
}
ipcMain.handle(IPC.inbox, inboxNow);
ipcMain.handle(IPC.setInbox, (_e, change: unknown): InboxState => {
  const c = (change && typeof change === 'object' ? change : {}) as { slip?: unknown; on?: unknown; most?: unknown };
  inbox.set({ ...(typeof c.slip === 'string' ? { slip: c.slip } : {}), ...(typeof c.on === 'boolean' ? { on: c.on } : {}), ...(typeof c.most === 'number' ? { most: c.most } : {}) });
  return inboxNow();
});
ipcMain.handle(IPC.chooseInbox, async (): Promise<InboxState> => {
  const r = await dialog.showOpenDialog(win!, { properties: ['openDirectory', 'createDirectory'] });
  const dir = r.canceled ? undefined : r.filePaths[0];
  // Not where the works themselves land, or every one of them would begin another.
  const clash = Boolean(dir && worksLandIn(dir));
  if (dir && !clash) inbox.set({ dir });
  return { ...inboxNow(), ...(clash ? { clash: true as const } : {}) };
});

/** How a schedule's round went, for the project board; called off (the shop closing, the computer shutting down) is no outcome. */
function scheduleRan(id: string, r: RunResult) {
  if (r.error === 'cancelled' || !schedules.list().some((s) => s.id === id)) return;
  schedules.update(id, { last: { at: now().toISOString(), result: r.ok ? 'done' : 'failed', ...(r.error ? { why: r.error } : {}) } });
}
/** When a schedule comes round, as set on the "do it regularly" card: checked here, as the page could send anything. */
function cleanEvery(every: unknown): ScheduleEvery | null {
  const e = every as ScheduleEvery;
  const clock = (t: unknown): t is string => typeof t === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
  if (e?.kind === 'daily' && clock(e.time)) return { kind: 'daily', time: e.time };
  if (e?.kind === 'workdays' && clock(e.time)) return { kind: 'workdays', time: e.time };
  if (e?.kind === 'monthly' && Number.isInteger(e.day) && ((e.day >= 1 && e.day <= 28) || e.day === 31) && clock(e.time)) return { kind: 'monthly', day: e.day, time: e.time };
  if (e?.kind === 'weekly' && Number.isInteger(e.weekday) && e.weekday >= 0 && e.weekday <= 6 && clock(e.time)) return { kind: 'weekly', weekday: e.weekday, time: e.time };
  if (e?.kind === 'once' && typeof e.at === 'string' && /^\d{4}-\d\d-\d\dT([01]\d|2[0-3]):[0-5]\d$/.test(e.at)) return { kind: 'once', at: e.at };
  return null;
}
ipcMain.handle(IPC.saveSchedule, (_e, project: unknown, want: unknown, every: unknown): Schedule | null => {
  const p = memory.get().projects.find((x) => x.id === project);
  const ask = typeof want === 'string' ? want.trim().slice(0, 2000) : '';
  const when = cleanEvery(every);
  const next = when && nextTime(when, now());
  if (!p || !ask || !when || !next) return null;
  const s: Schedule = { id: `s${Date.now()}`, project: p.id, form: withModel({ want: ask }, settings.get().modelTier), every: when, next: next.toISOString(), enabled: true };
  schedules.add(s);
  log?.info('schedule saved', { every: when.kind });
  lookAtSchedules();
  return s;
});
ipcMain.handle(IPC.changeSchedule, (_e, id: unknown, change: Partial<Record<string, unknown>> | null): boolean => {
  const s = schedules.list().find((x) => x.id === id);
  if (!s || !change) return false;
  if (change.now === true) { runScheduled(s); return true; }
  const patch = ((): Partial<Schedule> | null => {
    if (change.enabled === false) return { enabled: false };
    // Taken up again from its next time on: what went by while it rested is not made up for.
    if (change.enabled === true) { const next = nextTime(s.every, now()); return next && { enabled: true, next: next.toISOString(), missed: undefined }; }
    if (change.skip === true) { const next = nextTime(s.every, new Date(s.next)); return next && { next: next.toISOString() }; }
    const every = cleanEvery(change.every);
    const next = every && nextTime(every, now());
    const want = typeof change.want === 'string' ? change.want.trim().slice(0, 2000) : '';
    return every && next && want ? { every, form: { ...s.form, want }, next: next.toISOString(), enabled: true } : null;
  })();
  if (!patch) return false;
  schedules.update(s.id, patch);
  lookAtSchedules();
  return true;
});
// A commission for later (plan-2.1.md K196): a schedule of its own, once, with no project yet.
ipcMain.handle(IPC.laterCommission, (_e, form: CommissionForm, at: unknown): boolean => {
  const when = cleanEvery({ kind: 'once', at });
  const next = when && nextTime(when, now());
  if (!next || form?.demo || form?.inPlace || typeof form?.want !== 'string' || !form.want.trim()) return false;
  if ((form.source && !picked.has(form.source)) || form.materials?.some((m) => !picked.has(m))) return false;
  schedules.add({ id: `s${Date.now()}-${schedules.list().length}`, form: withModel({ ...form, consult: undefined }, settings.get().modelTier), every: when, next: next.toISOString(), enabled: true });
  log?.info('commission for later');
  lookAtSchedules();
  return true;
});
const laters = () => schedules.list().filter((s) => !s.project && s.every.kind === 'once' && (s.enabled || s.last?.result === 'skipped' || s.missed));
ipcMain.handle(IPC.laterList, (): LaterWork[] => laters().map((s) => ({ id: s.id, title: commissionTitle(s.form), at: s.next, ...(s.enabled ? {} : { skipped: true as const }) })));
ipcMain.handle(IPC.laterNow, (_e, id: unknown) => {
  const s = laters().find((x) => x.id === id);
  if (!s) return;
  schedules.update(s.id, { enabled: false, last: undefined, missed: undefined });
  runScheduled(s);
});
ipcMain.handle(IPC.removeSchedule, (_e, id: unknown): boolean => {
  if (typeof id !== 'string' || !schedules.list().some((s) => s.id === id)) return false;
  schedules.remove(id);
  lookAtSchedules();
  return true;
});
// Open on a festival: its first day goes into the town's record (plan-2.0.md J8).
ipcMain.handle(IPC.shopState, (): ShopState => (memory.noteHoliday(now()), memory.shopState(now())));
// The stories go by the shop's clock, which the simulations can move on (D4); memory.ts refuses a chapter not waiting.
/**
 * The shop on the home network (docs/plan-1.5.md E1): listening only while the switch is on, on a port picked the first
 * time from 47800 up and kept after that.
 */
let lan: LanServer | null = null;
async function applyLan(s: Settings) {
  if (!lan) return;
  if (!s.lan) return void (await lan.stop());
  for (let port = s.lanPort || 47800; port < (s.lanPort || 47800) + 100; port++) {
    try {
      await lan.start(port);
      if (s.lanPort !== port) settings.update({ lanPort: port });
      log?.info('lan on', { port, addresses: lan.listeningOn().length });
      return;
    } catch (err) {
      await lan.stop();
      if (s.lanPort) return void log?.warn('lan could not listen', { port, error: String(err) });
    }
  }
}
const lanState = () => ({ on: !!lan?.listening, addresses: lan?.listeningOn() ?? [], devices: lan?.devices() ?? [], pillsOf: pillOwners(memory.desk().pills) });
ipcMain.handle(IPC.lanState, () => lanState());
ipcMain.handle(IPC.lanPair, () => {
  if (!lan?.listening) return null;
  const { url } = lan.pair(fill(strings.ui.lan.deviceName, { n: lan.devices().length + 1 }));
  const qr = qrcode(0, 'M');
  qr.addData(url);
  qr.make();
  return { url, svg: qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true }) };
});
ipcMain.handle(IPC.lanSetRole, (_e, id: unknown, role: unknown) => {
  if (typeof id === 'string' && LAN_ROLES.includes(role as LanRole)) lan?.setRole(id, role as LanRole);
  return lanState();
});
ipcMain.handle(IPC.lanSetSchool, (_e, id: unknown, on: unknown) => {
  if (typeof id === 'string') lan?.setSchool(id, on === true);
  return lanState();
});
ipcMain.handle(IPC.lanSetTake, (_e, id: unknown, on: unknown) => {
  if (typeof id === 'string') lan?.setTake(id, on === true);
  return lanState();
});
ipcMain.handle(IPC.lanSetNumbers, (_e, id: unknown, on: unknown) => {
  if (typeof id === 'string') lan?.setNumbers(id, on === true);
  return lanState();
});
ipcMain.handle(IPC.lanSetBookings, (_e, id: unknown, on: unknown) => {
  if (typeof id === 'string') lan?.setBookings(id, on === true);
  return lanState();
});
ipcMain.handle(IPC.lanSetPills, (_e, id: unknown, who: unknown) => {
  if (typeof id === 'string' && (who === null || (typeof who === 'string' && pillOwners(memory.desk().pills).includes(who)))) lan?.setPills(id, who);
  return lanState();
});
ipcMain.handle(IPC.lanSetHome, (_e, id: unknown, on: unknown) => {
  if (typeof id === 'string') lan?.setHome(id, on === true);
  return lanState();
});
ipcMain.handle(IPC.lanSetName, (_e, id: unknown, name: unknown) => {
  if (typeof id === 'string' && typeof name === 'string') lan?.setName(id, name);
  return lanState();
});
ipcMain.handle(IPC.lanSetNotes, (_e, id: unknown, on: unknown) => {
  if (typeof id === 'string') lan?.setNotes(id, on === true);
  return lanState();
});
/** A file sent over from a phone (plan-2.1.md K313): into a folder of its own among the downloads, and on the slip among the latest materials. */
function fileFromAfar(who: { name: string }, name: string, data: Buffer): boolean {
  const ext = extname(name);
  const dir = join(app.getPath('downloads'), strings.ui.lan.filesFolder);
  try {
    mkdirSync(dir, { recursive: true });
    const base = folderName(basename(name, ext));
    let file = join(dir, `${base}${ext}`);
    for (let n = 2; existsSync(file); n++) file = join(dir, `${base} (${n})${ext}`);
    writeFileSync(file, data);
    const desk = memory.changeDesk({ do: 'usedFiles', paths: [file] }, now());
    if (desk) send(IPC.deskPush, desk);
    if (settings.get().notify) tray.notice(fill(strings.ui.lan.fileCame, { who: who.name }), basename(file), () => shell.showItemInFolder(file));
    return true;
  } catch (err) {
    log?.warn('a file from a phone was not kept', String(err));
    return false;
  }
}
/** What is told the phone about the line it just sent to where it belongs (plan-2.1.md K433). */
let toldAfar: string | null = null;
/** The board as a phone sees it (plan-2.1.md K312): what is still open, the earliest due first. */
function notesFromAfar(change: { tick: string } | { add: string; there?: boolean } | null, school: boolean): LanNote[] {
  const there = change && 'add' in change && change.there ? surely(meant(change.add, forLines(memory.desk(), school), localDay(now()))) : undefined;
  const desk = change && memory.changeDesk('tick' in change ? { do: 'editNote', id: change.tick, done: true } : there?.change ?? { do: 'addNote', text: change.add, ...whenSaid(change.add, now(), strings.ui.mini.dayWords) }, now());
  if (desk) for (const w of BrowserWindow.getAllWindows()) if (w === win || mini.is(w)) w.webContents.send(IPC.deskPush, desk);
  toldAfar = desk && there ? doneWords(desk, there, localDay(now())) : null;
  return notesInOrder(memory.desk().notes).filter((n) => !n.done).map(({ id, text, due, at }) => ({ id, text, ...(due ? { due } : {}), ...(at ? { at } : {}) }));
}
/** Where a line from the phone would rather go (plan-2.1.md K413). */
const belongsFromAfar = (line: string, school: boolean): string | null => { const m = surely(meant(line, forLines(memory.desk(), school), localDay(now()))); return m ? fill(strings.ui.oneLine[m.to], { what: m.what }) : null; };
/** What a question from the phone comes to (plan-2.1.md K498), of what it may see. */
const answerAfar = (line: string, school: boolean, numbers: boolean): string | null => { if (!isAsked(line)) return null; const a = answersTo(line, forAfar(memory.desk(), school, numbers), now(), localDay(now()), unitSaid)[0]; return a && FOR_PHONES.includes(a.of) ? answerSaid(a) : null; };
/** Today as a phone sees it (plan-2.1.md K335): the day's plan and habits, both of which it may tick. */
function todayFromAfar(tick: LanTick | null, pillsOf?: string): LanToday {
  const day = localDay(now());
  const plan = memory.desk().plan[day] ?? [];
  if (tick) {
    const gauge = 'gauge' in tick && memory.desk().gauges.find((g) => g.id === tick.gauge);
    const mark = gauge && 'gauge' in tick && readMark({ day, v: tick.v, w: tick.w, part: tick.part }, !!gauge.two);
    const school = 'school' in tick ? schoolTick(memory.desk(), tick.school, tick.done, day) : null;
    const pill = 'pill' in tick && pillsOf !== undefined ? pillTap(memory.desk().pills, pillsOf, tick, day, clockOf(now().getHours() * 60 + now().getMinutes())) : null;
    const desk = 'pill' in tick ? pill && memory.changeDesk(pill, now()) : 'pickup' in tick ? memory.changeDesk({ do: 'cameBooking', id: tick.pickup, purse: true, stock: true }, now()) : 'school' in tick ? school && memory.changeDesk(school, now()) : 'gauge' in tick ? mark && memory.changeDesk({ do: 'markGauge', id: tick.gauge, mark, byHour: true }, now()) : 'chore' in tick ? memory.changeDesk({ do: 'didChore', id: tick.chore, done: tick.done }, now()) : 'glasses' in tick ? memory.changeDesk({ do: 'water', n: tick.glasses }, now()) : memory.changeDesk('habit' in tick
      ? { do: 'tickHabit', id: tick.habit, day, done: tick.done }
      : 'buy' in tick ? { do: 'gotBuy', id: tick.buy, got: tick.done }
      : { do: 'planDay', day, blocks: plan.map((b, i) => (i === tick.plan ? { ...b, done: tick.done || undefined } : b)) as typeof plan }, now());
    if (desk) for (const w of BrowserWindow.getAllWindows()) if (w === win || mini.is(w)) w.webContents.send(IPC.deskPush, desk);
  }
  const desk = memory.desk();
  const sheet = dayLog(desk, day);
  const titles = new Map(memory.get().projects.map((p) => [p.id, p.title]));
  return { pills: pillsOf === undefined ? null : pillsFor(desk.pills, pillsOf, day), pickups: pickupsFor(desk.bookings, day, inMoney), meals: mealsOn(desk.meals, day, strings.ui.meals.meals), dated: onDay(forAfar(desk), day, day, titles).flatMap((x) => (x.kind === 'plan' || x.kind === 'chore' ? [] : [fill(strings.ui.month.on[x.kind], { name: x.text })])), chores: sheet.chores.map((c) => ({ id: c.id, name: c.name, done: c.done.includes(day) })), water: sheet.water ? { n: desk.water.days[day] ?? 0, goal: desk.water.goal } : null,
    gauges: desk.gauges.flatMap((g) => partsOn(g, day).filter((p) => p || !g.two).map((part) => { const m = markAt(g, day, part); return { id: g.id, ...(part ? { part } : {}), name: withPart(g.name, part), unit: g.unit, two: !!g.two, v: m?.v, w: m?.w }; })),
    plan: (desk.plan[day] ?? []).map((b, n) => ({ n, at: b.at, to: b.to, text: b.text, done: !!b.done })), habits: habitsOn(desk.habits, day).map((h) => ({ id: h.id, name: h.name, done: h.done.includes(day) })), buy: byAisle(desk.buying).flatMap((a) => a.list.map((t) => ({ id: t.id, text: t.text, done: !!t.got }))), school: schoolFor(desk, day) };
}
ipcMain.handle(IPC.lanSetCap, (_e, id: unknown, usd: unknown) => {
  if (typeof id === 'string' && typeof usd === 'number') lan?.setCap(id, usd);
  return lanState();
});
ipcMain.handle(IPC.lanRemove, (_e, id: unknown) => {
  if (typeof id !== 'string') return lanState();
  lan?.remove(id);
  // What it handed in and still waits in the queue is called off too (E7); a round already under way carries on.
  const gone = queue.cancelFrom(id);
  if (gone.length) log?.info('runs called off with their device', { runs: gone.length });
  for (const t of gone) t.drop();
  pump();
  return lanState();
});
// A postcard of the shop (docs/plan-1.5.md E3): only what makes it look the way it does, to a file the user picks.
const POSTCARD_FILTER = () => [{ name: strings.ui.notebook.postcardKind, extensions: ['nook'] }];
ipcMain.handle(IPC.sendPostcard, async (): Promise<boolean> => {
  if (!win) return false;
  const s = settings.get();
  const card = makePostcard(s.name.trim() || strings.ui.visit.someone, s, memory.shopState(now()));
  const name = fill(strings.ui.notebook.postcardFile, { name: card.name }).replace(/[\\/:*?"<>|\p{Cc}]/gu, '_').replace(/[. ]+$/, '');
  const to = await saveAs(`${name}.nook`, POSTCARD_FILTER()[0].name, 'nook', 'documents');
  if (!to) return false;
  writeFileSync(to, postcardText(card));
  return true;
});
// Someone else's postcard: read as data only, and looked at in a window that can change nothing here.
ipcMain.handle(IPC.openPostcard, async (): Promise<'open' | 'big' | 'notPostcard' | 'broken' | null> => {
  if (!win) return null;
  const r = await dialog.showOpenDialog(win, { defaultPath: app.getPath('documents'), properties: ['openFile'], filters: POSTCARD_FILTER() });
  if (r.canceled || !r.filePaths[0]) return null;
  const read = readPostcardFile(r.filePaths[0]);
  if (!read.ok) {
    log?.info('postcard not opened', { reason: read.reason });
    return read.reason;
  }
  postcards.keep(read.card, localDay(now()));
  visit.show(read.card, win);
  return 'open';
});
// The post office's wall (plan-1.6.md F2): the postcards opened before, and one of them looked at again.
ipcMain.handle(IPC.keptPostcards, () => wallCards(postcards.cards()));
ipcMain.handle(IPC.receivedPostcards, () => postcards.received());
ipcMain.handle(IPC.openKeptPostcard, (_e, i: number): boolean => {
  const card = postcards.card(i);
  if (!win || !card) return false;
  visit.show(card, win);
  return true;
});
ipcMain.handle(IPC.tellStory, (_e, who: GuestId) => memory.tellStory(who, now()));
ipcMain.handle(IPC.tellStaffStory, (_e, who: string) => (isStaffTeller(who) ? memory.tellStaffStory(who, now()) : null));
ipcMain.handle(IPC.tellYear, () => memory.tellYear(now()));
ipcMain.handle(IPC.tellBand, () => memory.tellBand(now()));
ipcMain.handle(IPC.tellLamps, () => memory.tellLamps(now()));
ipcMain.handle(IPC.tellFerry, () => memory.tellFerry(now()));
ipcMain.handle(IPC.tellCinema, () => memory.tellCinema(now()));
ipcMain.handle(IPC.litLamps, () => memory.litLamps(now()));
ipcMain.handle(IPC.pickUp, (_e, id: unknown, spot: unknown) => memory.pickUp(String(id), Number(spot), now()));
ipcMain.handle(IPC.giveFindBack, (_e, id: unknown) => memory.giveFindBack(String(id), now()));
ipcMain.handle(IPC.favour, (_e, what: unknown, id: unknown) => memory.favour(what, id, now()));
ipcMain.handle(IPC.throwStone, (_e, skips: unknown) => memory.throwStone(skips));
ipcMain.handle(IPC.giveBirthday, (_e, who: unknown, gave: unknown) => memory.giveBirthday(String(who), gave, localDay(now())));
ipcMain.handle(IPC.feedBirds, (_e, seed: unknown) => memory.feedBirds(seed, localDay(now())));
ipcMain.handle(IPC.askNeighbour, (_e, who: unknown) => memory.askNeighbour(String(who), localDay(now())));
ipcMain.handle(IPC.handiwork, (_e, what: unknown, value: unknown) => memory.handiwork(what, value, now()));
ipcMain.handle(IPC.solvedPuzzle, (_e, size: unknown, moves: unknown) => memory.solvedPuzzle(size, moves));
ipcMain.handle(IPC.tendPot, (_e, what: unknown, at: unknown, plant: unknown) => memory.tendPot(what, at, plant, now()));
ipcMain.handle(IPC.patCat, () => memory.patCat(now()));
ipcMain.handle(IPC.feedCat, (_e, food: unknown) => memory.feedCat(food, now()));
ipcMain.handle(IPC.floatLantern, (_e, kind: unknown, wish: unknown) => memory.floatLantern(kind, wish, now()));
ipcMain.handle(IPC.answerLantern, (_e, day: unknown, answer: unknown) => memory.answerLantern(String(day), answer, now()));
ipcMain.handle(IPC.answerLetter, (_e, reply: unknown) => memory.answerLetter(Number(reply), now()));
ipcMain.handle(IPC.setGomoku, (_e, match: unknown) => memory.setGomoku(match, now()));
ipcMain.handle(IPC.pourDrink, (_e, mix: unknown, who: unknown) => memory.pourDrink(mix, String(who), now()));
ipcMain.handle(IPC.seeBird, (_e, id: unknown) => memory.seeBird(String(id), now()));
ipcMain.handle(IPC.focusNotice, (_e, what: unknown, turn: unknown): void => {
  const F = strings.ui.focus;
  if (turn === 'rest' || turn === 'back') { if (settings.get().notify) tray.notice(turn === 'rest' ? F.over : F.backNow, turn === 'rest' ? F.rest : String(what).slice(0, 60), () => {}); return; }
  if (settings.get().notify) tray.notice(F.over, typeof what === 'string' && what ? fill(F.noticeFor, { what: what.slice(0, 60) }) : F.rest, () => {});
});
ipcMain.handle(IPC.hearConcert, (_e, tune: unknown): boolean => typeof tune === 'string' && memory.hearConcert(tune, now()));
ipcMain.handle(IPC.sellFlower, (_e, slot: number, who: GuestId) => memory.sellFlower(slot, who, now()));
ipcMain.handle(IPC.borrowBook, (_e, book: string) => memory.borrowBook(book, now()));
ipcMain.handle(IPC.returnBook, () => memory.returnBook(now()));
ipcMain.handle(IPC.arrangeBouquet, (_e, flowers: string[], vase: string) => memory.arrangeBouquet(Array.isArray(flowers) ? flowers.map(String) : [], String(vase), now()));
ipcMain.handle(IPC.placeMapPiece, (_e, piece: number) => memory.placeMapPiece(Number(piece), now()));
ipcMain.handle(IPC.catchFish, (_e, fish: string) => memory.catchFish(String(fish), now()));
ipcMain.handle(IPC.spotStars, (_e, id: string) => memory.spotStars(String(id), now()));
ipcMain.handle(IPC.pressBouquet, () => memory.pressBouquet(now()));
ipcMain.handle(IPC.fernPress, () => memory.fernPress(now()));
ipcMain.handle(IPC.sitClub, (_e, answer: string, book: string | null) => memory.sitClub(String(answer), typeof book === 'string' ? book : null, now()));
ipcMain.handle(IPC.takeCrusts, () => memory.takeCrusts(now()));
ipcMain.handle(IPC.scatterCrust, () => memory.scatterCrust(now()));
ipcMain.handle(IPC.buyAtMarket, (_e, stall: string, holiday: string, day: string) => memory.buyAtMarket(String(stall), String(holiday), String(day)));
ipcMain.handle(IPC.savePhoto, (_e, photo: Photo, png: string) => memory.savePhoto(photo, String(png)));
ipcMain.handle(IPC.dropPhoto, (_e, id: unknown): boolean => memory.dropPhoto(String(id)));
// Words the user asked for, on the clipboard or in a Markdown file (plan-2.1.md K20).
ipcMain.handle(IPC.copyText, (_e, text: unknown) => clipboard.writeText(String(text)));
ipcMain.handle(IPC.copyPicture, (_e, png: unknown): boolean => {
  const picture = typeof png === 'string' && png.startsWith('data:image/') ? nativeImage.createFromDataURL(png) : null;
  if (!picture || picture.isEmpty()) return false;
  clipboard.writeImage(picture);
  return true;
});
ipcMain.handle(IPC.saveText, async (_e, text: unknown, name: unknown, kind: unknown): Promise<boolean> => {
  const to = kind === 'vcf' ? await saveAs(`${folderName(String(name))}.vcf`, 'vCard', 'vcf') : kind === 'csv' ? await saveAs(`${folderName(String(name))}.csv`, 'CSV', 'csv') : kind === 'json' ? await saveAs(`${folderName(String(name))}.json`, 'JSON', 'json') : await saveAs(`${folderName(String(name))}.md`, 'Markdown', 'md');
  if (!to) return false;
  writeFileSync(to, String(text), 'utf8');
  saved(to);
  return true;
});
// The days the shop knows of, as a calendar file for a phone (plan-2.1.md K58): how many went in, or null if nothing was saved.
ipcMain.handle(IPC.saveCalendar, async (): Promise<number | null> => {
  const C = strings.ui.calendarFile;
  const desk = memory.desk();
  const made = calendarFile({ notes: desk.notes, counts: desk.counts, schedules: schedules.list() }, strings.app.title, new Date(), { people: desk.people, bills: desk.bills, bookings: desk.bookings, applied: desk.applied, visits: desk.visits, weekly: desk.weekly.list, plan: desk.plan, born: strings.ui.monthPrint.born, projects: memory.get().projects.flatMap((p) => (desk.dues[p.id] ? [{ id: p.id, title: p.title, day: desk.dues[p.id] }] : [])) });
  if (!made.events) return 0;
  const to = await saveAs(`${folderName(C.file)}.ics`, C.kind, 'ics');
  if (!to) return null;
  writeFileSync(to, made.text, 'utf8');
  saved(to);
  return made.events;
});
// A picture the user took, as a print to keep outside the shop (plan-2.1.md K14).
ipcMain.handle(IPC.exportPicture, async (_e, png: unknown, name: unknown): Promise<boolean> => {
  // A PNG, or for a picture made smaller (plan-2.1.md K150) a JPEG or a WebP, or one that moves (K347).
  const [, kind, data] = /^data:image\/(png|jpeg|webp|gif);base64,([A-Za-z0-9+/=]+)$/.exec(String(png)) ?? [];
  const ext = kind === 'jpeg' ? 'jpg' : kind;
  const to = data && await saveAs(`${folderName(String(name))}.${ext}`, ext.toUpperCase(), ext);
  if (!to) return false;
  writeFileSync(to, Buffer.from(data, 'base64'));
  saved(to);
  return true;
});
// A page the shop itself has written, as a PDF where the user picks (plan-2.1.md K90): by way of a folder of its own, gone at once.
/** A page the shop has written, as a PDF. */
async function htmlToPdf(html: string): Promise<Buffer> {
  const dir = mkdtempSync(join(app.getPath('temp'), 'lamplight-page-'));
  try {
    writeFileSync(join(dir, 'page.html'), html);
    return await pageToPdf(dir, join(dir, 'page.html'));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
ipcMain.handle(IPC.printPage, async (_e, html: unknown, name: unknown): Promise<boolean> => {
  const to = typeof html === 'string' && await saveAs(`${folderName(String(name))}.pdf`, 'PDF', 'pdf');
  if (!to) return false;
  writeFileSync(to, await htmlToPdf(html as string));
  saved(to);
  return true;
});
ipcMain.handle(IPC.readPhoto, (_e, file: string) => memory.readPhoto(String(file)));
ipcMain.handle(IPC.yearReview, () => memory.yearReview());
ipcMain.handle(IPC.signGuestbook, (_e, who: string) => memory.signGuestbook(String(who), now()));
// The year's review as one web page (plan-2.0.md J24), to a file the user picks.
ipcMain.handle(IPC.exportReview, async (_e, html: string, name: string): Promise<boolean> => {
  if (!win) return false;
  const safe = String(name).replace(/[\\/:*?"<>|\p{Cc}]/gu, '_').replace(/[. ]+$/, '');
  const to = await saveAs(`${safe}.html`, 'HTML', 'html', 'documents');
  if (!to) return false;
  writeFileSync(to, String(html));
  return true;
});
ipcMain.handle(IPC.makeOrder, (_e, who: string) => memory.makeOrder(String(who), now()));
ipcMain.handle(IPC.takeOrder, (_e, who: string) => memory.takeOrder(String(who), now()));
ipcMain.handle(IPC.sendBouquet, (_e, flowers: string[], vase: string, to: string) => memory.sendBouquet(Array.isArray(flowers) ? flowers.map(String) : [], String(vase), String(to), now()));
ipcMain.handle(IPC.thankGift, (_e, to: string) => memory.thankGift(String(to)));
ipcMain.handle(IPC.sellBook, (_e, who: string, book: string | null) => memory.sellBook(String(who), book === null ? null : String(book), now()));
// The simulations step the shop through the year's months (plan-2.0.md J7); a packaged build keeps the computer's clock.
ipcMain.handle(IPC.debugClock, (_e, at: string) => { if (!app.isPackaged) setClock(at); });
ipcMain.handle(IPC.markMet, (_e, id: GuestId) => memory.markMet(id));
ipcMain.handle(IPC.markTold, (_e, id: string) => { if (typeof id === 'string' && /^[\w-]{1,64}$/.test(id)) memory.markTold(id); });
// From the works shelf: the main thing a commission made, or its folder; only what the notebook recorded.
ipcMain.handle(IPC.desk, (): Desk => memory.desk());
/** A long piece of writing (D6), only ever read. Its file is named here by the user's own choosing, and by nothing the window says. */
const MANUSCRIPT = ['docx', 'txt', 'md'];
const MANUSCRIPT_BYTES = 40 * 1024 * 1024;
function countManuscript(file: string, name: string): { desk: Desk; look: Look } | null {
  try {
    if (!MANUSCRIPT.includes(extname(file).slice(1).toLowerCase()) || !existsSync(file) || !statSync(file).isFile() || sourceProblem(file, MANUSCRIPT_BYTES)) return null;
    const text = /\.docx$/i.test(file) ? readDocument(file) : decoded(readFileSync(file)).replace(/^\uFEFF/, '');
    const look = lookAt('', text);
    const desk = memory.changeDesk({ do: 'keepManuscript', file, name, n: look.n }, now());
    const id = desk?.manuscripts.find((m) => m.file.toLowerCase() === file.toLowerCase())?.id;
    return desk && id ? { desk, look: { ...look, id } } : null;
  } catch (err) {
    log?.warn('a manuscript could not be read', String(err));
    return null;
  }
}
ipcMain.handle(IPC.pickManuscript, async () => {
  const r = win && await dialog.showOpenDialog(win, { properties: ['openFile'], filters: [{ name: strings.ui.manuscript.title, extensions: MANUSCRIPT }] });
  const file = !r || r.canceled ? undefined : r.filePaths[0];
  if (!file) return null;
  const problem = sourceProblem(file, MANUSCRIPT_BYTES);
  return problem ? { problem } : countManuscript(file, basename(file, extname(file))) ?? { problem: 'old' as const };
});
ipcMain.handle(IPC.lookManuscript, (_e, id: unknown) => {
  const m = memory.desk().manuscripts.find((x) => x.id === id);
  return m?.file ? countManuscript(m.file, m.name) : null;
});
ipcMain.handle(IPC.changeDesk, (e, change: DeskChange): Desk | null => {
  if (change?.do === 'keepManuscript') return null;
  const desk = memory.changeDesk(change, now());
  // Taken away: a word at the foot of the window, with the way back.
  const last = desk && /^(?:drop|clear)/.test(change.do) ? memory.steps()[0] : undefined;
  if (last?.how === 'gone' && last.can) e.sender.send(IPC.deskGone, last);
  // The shop and its corner window (plan-2.1.md K27) each hear what the other changed.
  if (desk) for (const w of BrowserWindow.getAllWindows()) if (w.webContents !== e.sender && (w === win || mini.is(w))) w.webContents.send(IPC.deskPush, desk);
  return desk;
});
ipcMain.handle(IPC.steps, (): StepSaid[] => memory.steps());
ipcMain.handle(IPC.takeBack, (_e, id?: number): StepSaid | null => {
  const back = memory.takeBack(id);
  const desk = back && memory.desk();
  if (desk) for (const w of BrowserWindow.getAllWindows()) if (w === win || mini.is(w)) w.webContents.send(IPC.deskPush, desk);
  return back;
});
ipcMain.handle(IPC.markWork, (_e, id: unknown, marks: unknown): boolean => typeof id === 'string' && memory.mark(id, cleanMarks(marks)));
ipcMain.handle(IPC.openWork, async (_e, id: string): Promise<boolean> => {
  const memo = typeof id === 'string' ? memory.find(id) : undefined;
  if (!memo?.folder || !existsSync(memo.folder)) return false;
  const main = memo.main ? join(memo.folder, memo.main) : null;
  if (main && existsSync(main) && insideForReal(memo.folder, main)) {
    if (howToOpen(main, drafts).open) return (await shell.openPath(main)) === '';
    shell.showItemInFolder(main);
    return true;
  }
  return (await shell.openPath(memo.folder)) === '';
});
/** A work's folder is where the staff will be let loose: not a whole drive, the user's own folders, or the shop's. */
function holdsTooMuch(folder: string): boolean {
  const theirs = (['home', 'documents', 'desktop', 'downloads', 'userData'] as const).map((name) => app.getPath(name));
  return dirname(folder) === folder || [...theirs, settings.get().workRoot].some((place) => insideForReal(folder, place));
}
/** Commissions put back to their previous version since their last round (the next round is told). */
const restoredSince = new Set<string>();
ipcMain.handle(IPC.relinkWork, async (_e, id: string) => {
  const memo = typeof id === 'string' ? memory.find(id) : undefined;
  // Not the one being worked on, and one with no main file gives nothing to recognise it by (the shelf offers neither).
  if (!memo?.main || (memo.folder && busyIn(memo.folder))) return 'cancelled';
  const r = await dialog.showOpenDialog(win!, { title: fill(strings.ui.shelf.relinkDialog, { main: memo.main }), properties: ['openDirectory'] });
  if (r.canceled) return 'cancelled';
  return relinkTo(memo, r.filePaths[0]);
});
/** A work known by its new folder from now on. */
function relinkTo(memo: CommissionMemo, folder: string): 'found' | 'wrong' | 'broad' | 'taken' {
  if (holdsTooMuch(folder)) return 'broad';
  const main = join(folder, memo.main!);
  if (!existsSync(main) || !statSync(main).isFile() || !insideForReal(folder, main)) return 'wrong';
  // A same-named main file is common, and the next round would change the other work's without asking.
  const others = memory.get().commissions.filter((c) => c.id !== memo.id && c.folder);
  if (others.some((c) => overlaps(c.folder!, folder))) return 'taken';
  spend.moved(memo.folder, folder);
  // What was kept of it came from the old folder; nothing may be put back over the new one.
  versions.drop(memo.id);
  if (memo.form?.inPlace) versions.dropLent(memo.folder!);
  memory.relink(memo.id, folder);
  restoredSince.delete(memo.id);
  return 'found';
}
const lostNow = async () => (await lostWorks(memory.finishedWorks())).filter((w) => !busyIn(w.folder));
ipcMain.handle(IPC.lostWorks, async () => (await lostNow()).map((w) => w.id));
ipcMain.handle(IPC.findLostWorks, async (): Promise<{ found: number; left: number } | null> => {
  const r = await dialog.showOpenDialog(win!, { title: strings.ui.shelf.lostDialog, properties: ['openDirectory'] });
  if (r.canceled) return null;
  const lost = await lostNow();
  const at = await findLost(lost, r.filePaths[0]);
  const found = lost.filter((w) => at.has(w.id) && relinkTo(w, at.get(w.id)!) === 'found').length;
  log?.info('lost works looked for', { found, left: lost.length - found });
  return { found, left: lost.length - found };
});
// The result card's "back to the last version": back to the round before the latest, so pressing it again comes forward.
ipcMain.handle(IPC.restorePrevious, (_e, id: string): boolean => {
  const memo = typeof id === 'string' ? memory.find(id) : undefined;
  const to = memo && previousRound(memo);
  const ok = Boolean(to && revert(memo.project!, to));
  if (ok) outgoing().changed(id);
  log?.info('restore previous', { ok });
  return ok;
});

/** What goes in a version of a commission's work, and what going back may clear away (project-versions.ts). */
const scopeOf = (memo: CommissionMemo): Scope => (memo.form?.inPlace
  ? { touched: memo.touched ?? [], original: (rel) => versions.originalOf(memo.folder, rel) }
  : { keep: new Set(memo.preexisting ?? []) });
const projectFor = (memo: CommissionMemo) => memory.get().projects.find((p) => p.id === memo.project)!;

/**
 * Before a round of changes, the round it starts from must have its version: work from before projects has none, and
 * its previous version kept the old way (versions/<commission>/) becomes the version of the round before that.
 */
function keepLatest(memo: CommissionMemo) {
  const p = projectFor(memo);
  const bare = p.rounds.filter((r) => !r.version);
  for (const c of p.commissions) {
    const older = bare.filter((r) => r.commission === c).at(-2);
    if (older && projectVersions.takeOld(c, p.id, older.n)) memory.versionKept(p.id, [older.n]);
  }
  const last = p.rounds.at(-1)!;
  if (projectVersions.has(p.id, last.n)) return;
  projectVersions.save(p.id, last.n, memo.folder, scopeOf(memo));
  memory.versionKept(p.id, [last.n]);
}

/** Every round ends with a version of the work, the round just written down for this commission (B2). */
function keepRound(entry: CommissionMemo) {
  const p = projectFor(entry);
  const n = p.rounds.filter((r) => r.commission === entry.id).at(-1)!.n;
  projectVersions.save(p.id, n, entry.folder, scopeOf(entry));
  memory.versionKept(p.id, [n]);
}

/** The round before a commission's project's latest, when its version is kept: the result card's way back. */
function previousRound(memo: CommissionMemo): number | undefined {
  const p = projectFor(memo);
  const before = p.rounds.at(-2)?.n;
  return !p.lent && before && projectVersions.has(p.id, before) ? before : undefined;
}

/**
 * Go back to round `to`'s version: what is in the folder now is kept first, as the latest round's version, so nothing is
 * lost; then the round's files come back and the timeline gets one more round. Not while a round is under way.
 */
function revert(id: string, to: number): boolean {
  const p = memory.get().projects.find((x) => x.id === id);
  if (!p || busyIn(p.folder) || !projectVersions.has(p.id, to) || !existsSync(p.folder)) return false;
  const memo = memory.find(p.commissions.at(-1)!)!;
  const last = p.rounds.at(-1)!.n;
  projectVersions.save(p.id, last, p.folder, scopeOf(memo));
  try {
    projectVersions.putBack(p.id, to, p.folder, scopeOf(memo));
  } catch (err) {
    // A file open in another program stops it half-way: what there was a moment ago comes back, as far as it can (plan-2.1.md K458).
    log?.warn('not put back', String(err));
    projectVersions.extract(p.id, last, p.folder, true);
    return false;
  }
  const n = memory.reverted(p.id, to);
  projectVersions.save(p.id, n, p.folder, scopeOf(memo));
  memory.versionKept(p.id, [last, n]);
  restoredSince.add(memo.id);
  return true;
}

/**
 * Where a project stands: at work, waiting for the user's answer, in the queue (B5), or how its latest commission came out.
 * `m`: the notebook, read once for the whole board. memory.get() copies all of it, and a copy or three for each row held a
 * shop with a thousand works up for ten seconds and more every time the board was drawn.
 */
function statusOf(id: string, m = memory.get()): ProjectStatus {
  const p = m.projects.find((x) => x.id === id)!;
  const at = [...runs.values()].find((r) => r.project.id === p.id || r.job.workDir === p.folder);
  if (at) return broker.waitingOn(at.id) ? 'waiting' : 'running';
  if (queue.queued.some((t) => t.project === p.id)) return 'queued';
  return projectSettled(p, m.commissions);
}
/** A queued round as the board shows it: called off from there, with why it waits and behind whom. */
function queueNote(t: Waiting): ProjectRow['queue'] {
  const info = runInfos().find((i) => i.run === t.id)!;
  return { run: t.id, waits: info.waits!, behind: info.behind ?? [] };
}
const rowOf = (id: string, m = memory.get()): ProjectRow => {
  const all = m.projects;
  const p = all.find((x) => x.id === id)!;
  const waiting = queue.queued.find((t) => t.project === p.id);
  return {
    ...boardRow(p, spentOn(p, undefined, m.commissions).project, statusOf(id, m), all.indexOf(p)), ...(waiting && statusOf(id, m) === 'queued' ? { queue: queueNote(waiting) } : {}),
    schedules: schedules.list().filter((s) => s.project === p.id),
  };
};
/** New commissions under way or in the queue have no project yet: each is a row of its own, in the colour its project will get. */
function freshRows(): ProjectRow[] {
  const count = memory.get().projects.length;
  const row = (id: string, title: string, status: ProjectStatus, i: number): ProjectRow =>
    ({ id, title, touched: localDay(now()), rounds: 0, usd: 0, status, archived: false, lent: false, color: count + i, fresh: true });
  const under = [...runs.values()].filter((r) => !r.project.id).map((r, i) => row(r.id, r.project.title, broker.waitingOn(r.id) ? 'waiting' : 'running', i));
  const waiting = queue.queued.filter((t) => !t.project).map((t, i) => ({ ...row(t.id, t.title, 'queued', under.length + i), queue: queueNote(t) }));
  return [...under, ...waiting];
}
ipcMain.handle(IPC.projectBoard, (): ProjectRow[] => {
  const m = memory.get();
  return [...freshRows(), ...m.projects.map((p) => rowOf(p.id, m)).sort((a, b) => b.touched.localeCompare(a.touched))];
});
ipcMain.handle(IPC.projectTimeline, (_e, id: string): ProjectTimeline | null => {
  const p = memory.get().projects.find((x) => x.id === id);
  if (!p) return null;
  const from = p.from && memory.get().projects.find((x) => x.id === p.from!.project);
  return {
    project: rowOf(p.id), rounds: timelineRows(p, memory.get().commissions, (n) => projectVersions.has(p.id, n)),
    ...(from ? { from: { title: from.title, round: p.from!.round } } : {}), brief: memory.projectBrief(p.id)!,
  };
});
ipcMain.handle(IPC.saveBrief, (_e, id: string, brief: unknown): boolean => typeof id === 'string' && memory.editBrief(id, brief, now()));
ipcMain.handle(IPC.forgetProject, (_e, id: string): boolean => {
  const ok = typeof id === 'string' && memory.forgetProject(id, now());
  log?.info('forget project', { ok });
  return ok;
});
/** The copy last made of a version to look at; it goes when the next one is opened, and when the app closes. */
let lookingAt: string | null = null;
const putAwayLook = () => { if (lookingAt) rmSync(lookingAt, { recursive: true, force: true }); lookingAt = null; };
ipcMain.handle(IPC.openVersion, async (_e, id: string, round: number): Promise<boolean> => {
  const p = memory.get().projects.find((x) => x.id === id);
  if (!p || !Number.isInteger(round) || !projectVersions.has(p.id, round)) return false;
  putAwayLook();
  lookingAt = mkdtempSync(join(tmpdir(), `lamplight-${p.id}-${round}-`));
  projectVersions.extract(p.id, round, lookingAt);
  const main = memory.find(p.rounds.find((r) => r.n === round)!.commission)?.main;
  const file = main && existsSync(join(lookingAt, main)) && isInside(lookingAt, join(lookingAt, main)) ? join(lookingAt, main) : lookingAt;
  log?.info('open version', { round });
  // Same rule as opening a work: only kinds that are safe to open; anything else is shown in its folder.
  if (file !== lookingAt && !howToOpen(file, drafts).open) { shell.showItemInFolder(file); return true; }
  return (await shell.openPath(file)) === '';
});
/** Two rounds of a project side by side (plan-2.1.md K12), from the versions kept. */
const bothKept = (id: unknown, a: unknown, b: unknown): id is string =>
  typeof id === 'string' && memory.get().projects.some((x) => x.id === id) && [a, b].every((n) => Number.isInteger(n) && projectVersions.has(id, n as number));
ipcMain.handle(IPC.compareRounds, (_e, id: unknown, a: number, b: number): FileChange[] | null =>
  (bothKept(id, a, b) ? changesBetween(projectVersions.files(id, a), projectVersions.files(id, b)) : null));
ipcMain.handle(IPC.compareFile, (_e, id: unknown, a: number, b: number, rel: unknown, source: unknown): FileComparison | null => {
  if (!bothKept(id, a, b) || typeof rel !== 'string') return null;
  try {
    return compareFile(rel, projectVersions.kept(id, a, rel), projectVersions.kept(id, b, rel), source === true);
  } catch (err) {
    // A document that cannot be read (a password on it, say) is no reason to stop.
    log?.info('compare failed', { error: (err as Error).name });
    return null;
  }
});
ipcMain.handle(IPC.revertProject, (_e, id: string, round: number): boolean => {
  const ok = typeof id === 'string' && Number.isInteger(round) && revert(id, round);
  log?.info('revert project', { ok, round });
  return ok;
});
/**
 * Branch a new project off a round: its files in a new folder, with the user's own files the work started from (what
 * they handed over, the document to edit). Not from a lent folder, which would copy all of the user's folder.
 */
ipcMain.handle(IPC.forkProject, (_e, id: string, round: number): string | null => {
  const p = memory.get().projects.find((x) => x.id === id);
  if (!p || p.lent || !Number.isInteger(round) || !projectVersions.has(p.id, round)) return null;
  const r = p.rounds.find((x) => x.n === round)!;
  const source = memory.find(r.commission)!;
  const title = fill(strings.ui.projects.forkTitle, { title: p.title, n: String(round) });
  const folder = commissionDir(settings.get().workRoot, folderName(title));
  mkdirSync(folder, { recursive: true });
  projectVersions.extract(p.id, round, folder);
  const theirs = (source.preexisting ?? []).filter((path) => existsSync(path));
  for (const path of theirs) cpSync(path, join(folder, basename(path)), { recursive: true });
  const entry = memory.forked(source, { project: p.id, round }, title, folder, theirs.map((path) => join(folder, basename(path))), r.summary);
  keepRound(entry);
  log?.info('fork project', { round });
  return entry.project!;
});
/** Files made before the shop, or outside it, put on the shelf (plan-2.1.md K249): copied, each into a folder of its own; the user's own stay where they are. */
const SHELVE_MOST = 30;
ipcMain.handle(IPC.shelveFiles, async (): Promise<number | null> => {
  const r = await dialog.showOpenDialog(win!, { title: strings.ui.shelf.shelveDialog, properties: ['openFile', 'multiSelections'], filters: [{ name: strings.ui.shelf.shelveKinds, extensions: ['html', 'htm', 'docx', 'xlsx', 'pptx', 'pdf', 'md', 'txt', 'csv', 'png', 'jpg', 'jpeg', 'webp', 'gif'] }] });
  if (r.canceled) return null;
  let n = 0;
  for (const file of r.filePaths.slice(0, SHELVE_MOST)) {
    const name = basename(file);
    const title = name.slice(0, name.length - extname(name).length);
    try {
      const folder = commissionDir(settings.get().workRoot, folderName(title));
      mkdirSync(folder, { recursive: true });
      copyFileSync(file, join(folder, name));
      keepRound(memory.shelved(title, folder, name, now()));
      n++;
    } catch (err) { log?.warn('a file did not go on the shelf', String(err)); }
  }
  log?.info('files shelved', { n });
  return n;
});
ipcMain.handle(IPC.archiveProject, (_e, id: string, on: boolean): boolean => typeof id === 'string' && memory.archive(id, Boolean(on)));
// Undo a commission done in a folder the user lent: their files back as they were, what the shop made gone.
ipcMain.handle(IPC.undoWork, (_e, id: string): string[] | 'held' | null => {
  if (typeof id !== 'string') return null;
  const memo = memory.find(id);
  if (!memo?.form?.inPlace || !memo.folder || [...runs.values()].some((r) => overlaps(r.job.workDir, memo.folder!))) return null;
  const skipped = versions.undo(memo.folder);
  if (skipped === 'held') return skipped;
  if (skipped) memory.undone(id, skipped);
  log?.info('undo lent work', { done: skipped !== null, skipped: skipped?.length });
  return skipped;
});
// Sharing from the works shelf (road-to-1.1.md A8, docs/plan-1.5.md E2): the work becomes one file, saved where the
// user picks or into a connected cloud folder, for them to pass on however they like. Nothing is uploaded or sent from here.
const cloudFolders = () => connections.list().filter((c) => c.kind === 'folder' && !c.paused);
ipcMain.handle(IPC.shareOptions, (_e, id: string): ShareOptions | null => {
  const memo = typeof id === 'string' ? memory.find(id) : undefined;
  if (!memo?.folder) return null;
  const formats = shareFormats(memo.main, memo.form?.template);
  const last = outgoing().last(formats);
  return { formats, clouds: cloudFolders().map((c) => ({ id: c.id, label: c.label })), ...(last ? { last } : {}) };
});
/** How wide a page is laid out for a tall picture: a phone held up reads it without zooming. */
const LONG_WIDTH = 540;
/** A work made into the one file it is shared as; 'gone' when there is no such work any more. */
async function packed(id: unknown, as: ShareFormat): Promise<{ name: string; data: Buffer } | 'gone'> {
  const memo = typeof id === 'string' ? memory.find(id) : undefined;
  const folder = memo?.folder;
  if (!memo || !folder || !existsSync(folder) || !shareFormats(memo.main, memo.form?.template).includes(as)) return 'gone';
  const main = memo.main && join(folder, memo.main);
  if (as !== 'zip' && (!main || !existsSync(main) || !insideForReal(folder, main))) return 'gone';
  // In a folder the user lent, only what this commission touched: the rest is theirs and stays where it is.
  const out = await shareBytes({ folder, main: memo.main, title: memo.title, as, touched: memo.form?.inPlace ? memo.touched ?? [] : undefined, pdf: (at, file) => pageToPdf(at, join(at, file)), long: (at, file) => pageToLong(at, join(at, file), LONG_WIDTH, true) });
  return out;
}
/** Copied or dragged straight into a message (D41). */
let outStore: Outgoing | undefined;
const outgoing = () => (outStore ??= new Outgoing(join(app.getPath('userData'), 'outgoing'), async (id, as) => { const out = await packed(id, as); return out === 'gone' ? null : out; }));
const sentAs = (id: string, as: ShareFormat) => { const memo = memory.find(id); outgoing().went(shareFormats(memo?.main, memo?.form?.template), as); };
let dragIcon: Electron.NativeImage | undefined;
ipcMain.handle(IPC.prepareWork, async (_e, id: unknown, as: ShareFormat): Promise<OnItsWay> => typeof id !== 'string' ? 'gone'
  : outgoing().send(id, as, async (file) => { dragIcon = await app.getFileIcon(file, { size: 'normal' }); return true; }));
ipcMain.handle(IPC.copyWork, async (_e, id: unknown, as: ShareFormat): Promise<OnItsWay> => {
  const out = typeof id === 'string' ? await outgoing().send(id, as, fileToClipboard) : 'gone';
  if (typeof out === 'object') sentAs(id as string, as);
  log?.info('work copied', { as, ok: typeof out === 'object' });
  return out;
});
ipcMain.on(IPC.dragWork, (e, id: unknown, as: ShareFormat) => {
  const file = typeof id === 'string' && outgoing().at(id, as);
  if (!file || !dragIcon) return;
  e.sender.startDrag({ file, icon: dragIcon });
  sentAs(id as string, as);
});
ipcMain.handle(IPC.shareWork, async (_e, id: string, as: ShareFormat, cloud?: string): Promise<ShareResult> => {
  const out = await packed(id, as);
  if (out === 'gone') return out;
  if (!out.data.length) return 'empty';
  if (typeof cloud === 'string') {
    const c = cloudFolders().find((x) => x.id === cloud);
    if (!c) return 'gone';
    saveBytes(String(c.config.path), String(c.config.saveTo), out.name, out.data);
    log?.info('work shared', { as, into: 'cloud' });
    return 'cloud';
  }
  const ext = extname(out.name).slice(1);
  const to = await saveAs(out.name, ext.toUpperCase(), ext);
  if (!to) return 'cancelled';
  writeFileSync(to, out.data);
  return saved(to);
});
ipcMain.handle(IPC.shareLocked, async (_e, id: unknown, password: unknown): Promise<ShareResult> => {
  const memo = memory.find(String(id));
  const main = mainFile(memo);
  if (!memo || !main || !shareFormats(memo.main, memo.form?.template).includes('page') || typeof password !== 'string' || !password) return 'gone';
  const out = await shareBytes({ folder: memo.folder, main: memo.main, title: memo.title, as: 'page', touched: memo.form?.inPlace ? memo.touched ?? [] : undefined });
  const { page } = strings.ui.locked;
  const data = await lockedPage(out.data, password, { ...page, lang: locale() });
  const to = await saveAs(out.name, 'HTML', 'html');
  if (!to) return 'cancelled';
  writeFileSync(to, data);
  log?.info('work shared', { as: 'locked' });
  return saved(to);
});
/**
 * A work, or a picture the user took, framed for the home shop's wall (plan-2.1.md K15): a copy as a picture, so it stays
 * up when the work moves.
 */
ipcMain.handle(IPC.frameWork, async (_e, id: unknown): Promise<'hung' | 'full' | 'gone' | 'blank'> => {
  const memo = typeof id === 'string' ? memory.find(id) : undefined;
  const main = memo?.folder && memo.main ? join(memo.folder, memo.main) : null;
  if (!memo?.folder || !main || !existsSync(main) || !insideForReal(memo.folder, main)) return 'gone';
  const png = await workPicture(main, memo.folder, FRAMED_WIDTH).catch(() => undefined);
  if (!png) return 'blank';
  return memory.framePicture(memo.title, Buffer.from(png.slice(png.indexOf(',') + 1), 'base64'), memo.id, now()) ? 'hung' : 'full';
});
ipcMain.handle(IPC.framePhoto, (_e, file: unknown, title: unknown): 'hung' | 'full' | 'gone' => {
  const png = memory.readPhoto(String(file));
  if (!png) return 'gone';
  return memory.framePicture(String(title), Buffer.from(png.slice(png.indexOf(',') + 1), 'base64'), undefined, now()) ? 'hung' : 'full';
});
/** A small picture of the user's own (plan-2.1.md K115). */
ipcMain.handle(IPC.frameDrawing, (_e, png: unknown, title: unknown): 'hung' | 'full' => {
  const data = /^data:image\/png;base64,([A-Za-z0-9+/=]+)$/.exec(String(png))?.[1];
  return data && memory.framePicture(String(title).slice(0, 60), Buffer.from(data, 'base64'), undefined, now()) ? 'hung' : 'full';
});
ipcMain.handle(IPC.framedPicture, (_e, id: unknown) => memory.framedPicture(String(id)));
/** Several works bound into one web page (plan-2.1.md K13), saved where the user picks. */
ipcMain.handle(IPC.savePortfolio, async (_e, raw: unknown): Promise<ExportResult> => {
  const book = readPortfolio(raw);
  const memos = (book?.works ?? []).flatMap((w) => { const memo = memory.find(w.id); return memo ? [{ memo, words: w.words }] : []; });
  if (!book || !memos.length) return 'empty';
  const to = await saveAs(`${folderName(book.title || strings.ui.portfolio.page.untitled)}.html`, 'HTML', 'html');
  if (!to) return 'cancelled';
  writeFileSync(to, portfolioPage(book, memos.map(({ memo, words }) => ({ title: memo.title, date: memo.date, words, folder: memo.folder, main: memo.main, touched: memo.form?.inPlace ? memo.touched ?? [] : undefined })), localDay(now())));
  return saved(to);
});
/** Where the user wants the file (the desktop is offered first, as for the diagnostics); null if they cancel. */
async function saveAs(name: string, kind: string, ext: string, place: 'desktop' | 'documents' | 'music' = 'desktop'): Promise<string | null> {
  for (let at = join(app.getPath(place), name); ;) {
    const { canceled, filePath } = await dialog.showSaveDialog(win!, { defaultPath: at, filters: [{ name: kind, extensions: [ext] }] });
    if (canceled || !filePath) return null;
    if (canSaveAt(filePath)) return filePath;
    // The last one is still open in a reader, or nothing may be written there: said, and asked again.
    await dialog.showMessageBox(win!, { type: 'info', message: strings.ui.saveAs.no, detail: strings.ui.saveAs.why });
    at = filePath;
  }
}
function saved(file: string): ExportResult {
  log?.info('work exported', { as: extname(file) });
  shell.showItemInFolder(file);
  return 'saved';
}
/**
 * New versions from GitHub Releases (road-to-1.1.md A1, updates.ts). A development build has nothing to update unless a
 * simulated run points it at a local feed: LAMPLIGHT_UPDATE_CONFIG names an app-update.yml (a generic provider and the
 * feed's address), honoured only unpackaged. There the installer is never started; the log says when it would have been.
 */
let updates: Updates | undefined;
function startUpdates() {
  const simFeed = app.isPackaged ? undefined : process.env.LAMPLIGHT_UPDATE_CONFIG;
  if (!app.isPackaged && !simFeed) return;
  const { autoUpdater } = electronUpdater;
  // Its own logging goes to the console; the shop writes the one line that matters (updates.ts).
  autoUpdater.logger = null;
  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = false;
  if (simFeed) {
    autoUpdater.updateConfigPath = simFeed;
    autoUpdater.forceDevUpdateConfig = true;
  }
  updates = new Updates({
    store: storeBuild(),
    wanted: () => settings.get().updates,
    updater: {
      check: async () => {
        const r = await autoUpdater.checkForUpdates();
        return r?.isUpdateAvailable ? { version: r.updateInfo.version, notes: r.updateInfo.releaseNotes } : null;
      },
      download: async () => { await autoUpdater.downloadUpdate(); },
      // Quietly, and the shop does not open again afterwards: the user has just closed it.
      install: () => (simFeed ? log?.info('update installer not run (simulated)') : (autoUpdater as BaseUpdater).install(true, false)),
    },
    backUp: (version) => backUp(app.getPath('userData'), `before-${version}`),
    tell: (offer) => send(IPC.updateOffer, offer),
    log: log!,
    lang: locale(),
  });
  // The first letter needs a page to arrive at.
  win?.webContents.once('did-finish-load', () => updates?.start());
}
ipcMain.handle(IPC.downloadUpdate, (): Promise<boolean> => updates?.download() ?? Promise.resolve(false));
// Try again: once per round, so a second click, or the wake getting there first, does nothing (B7).
ipcMain.handle(IPC.retryCommission, async (_e, run: unknown): Promise<RunResult | null> => {
  const job = typeof run === 'string' ? pending.take(run) : undefined;
  return job ? carryOn(job) : null;
});
// Stop a round under way, or call off one still in the queue: nothing was held or spent for that one yet (B5 rule 3).
ipcMain.handle(IPC.cancelCommission, (_e, run: unknown) => {
  if (typeof run !== 'string') return;
  const waiting = queue.cancel(run);
  if (!waiting) return runs.get(run)?.abort.abort();
  log?.info('run called off in the queue');
  waiting.drop();
  pump();
});
ipcMain.handle(IPC.firstInLine, (_e, run: unknown): boolean => {
  if (typeof run !== 'string' || !queue.first(run)) return false;
  pump();
  return true;
});
// Rounds left over from before (a crash, "stop and close", a failure, a shutdown): offered when the shop opens (B7).
ipcMain.handle(IPC.pendingRounds, (): PendingRound[] => pending.left().map((j) => ({ run: j.run!, state: j.state ?? 'running', form: j.form, title: commissionTitle(j.form) })));
// Each carries on as a new round with a run id of its own, once.
ipcMain.handle(IPC.resumePending, async (_e, run: unknown): Promise<RunResult | null> => {
  const job = typeof run === 'string' ? pending.take(run) : undefined;
  return job ? carryOn(job) : null;
});
ipcMain.handle(IPC.dropPending, (_e, run: unknown) => {
  if (typeof run === 'string') pending.take(run);
});

ipcMain.handle(IPC.answer, (_e, answer: DecisionAnswer) => {
  const ok = broker.answer(answer);
  afterAnswer();
  return ok;
});
ipcMain.handle(IPC.recallForCommission, (_e, form: CommissionForm): Recall => memory.recallForCommission(commissionTitle(form)));
ipcMain.handle(IPC.recallOnOpen, (): Recall => memory.recallOnOpen());
ipcMain.handle(IPC.recallForRevision, (_e, id: string): Recall => memory.recallForRevision(id, shorten));
ipcMain.handle(IPC.getMemory, (): Memory => memory.get());
ipcMain.handle(IPC.dataDamage, (): DataDamage => {
  const damage = { notebook: memory.damage, settings: settings.damaged, ledger: spend.damaged };
  memory.damage = null;
  settings.damaged = false;
  spend.damaged = false;
  return damage;
});
/** The settings, the notebook, the ledger and the rest, read from the data folder (at the start, and again after moving in). */
function openData() {
  const dir = app.getPath('userData');
  // Older versions' data is brought up to date (with a copy kept aside) before anything reads it.
  const migrated = migrate(dir);
  // Only how many: a change can quote a commission's title, and the log goes into the diagnostics file.
  if (migrated.to !== migrated.from || migrated.changes.length) log?.info('data migrated', { from: migrated.from, to: migrated.to, changes: migrated.changes.length });
  // The ledger first: settings from before the monthly cap take theirs from what was spent (budget.ts).
  spend = new SpendLedger(join(dir, 'spend.json'));
  actionLog = new ActionLog(join(dir, 'actions.jsonl'));
  connectionReads = new ConnectionReads(join(dir, 'connection-reads.json'));
  drafts = new DraftRecord(join(dir, 'drafts.json'));
  settings = new SettingsStore(join(dir, 'settings.json'), app.getPath('documents'), () => startingMonthCap(spend.months(), now()));
  pending = new PendingStore(join(dir, 'pending'), join(dir, 'pending.json'));
  schedules = new ScheduleStore(join(dir, 'schedules.json'));
  inbox = new Inbox(join(dir, 'inbox.json'));
  memory = new MemoryStore(join(dir, 'memory.json'));
  if (memory.deskFound) log?.info('the desk was taken from its own file');
  postcards = new PostcardWall(dir);
  versions = new VersionStore(join(dir, 'versions'));
  projectVersions = new ProjectVersions(join(dir, 'versions'));
  if (memory.damage || settings.damaged || spend.damaged) log?.warn('data files could not be read', { notebook: memory.damage, settings: settings.damaged, ledger: spend.damaged });
  pending.load();
}
/** How much room the shop takes, and clearing what it can do without (plan-2.1.md K26, storage.ts). */
const roomNow = () => roomTaken(app.getPath('userData'), [...new Set(memory.finishedWorks().filter((c) => c.folder && !c.form?.inPlace).map((c) => c.folder))]);
ipcMain.handle(IPC.roomTaken, () => roomNow());
ipcMain.handle(IPC.clearRoom, async (_e, what: unknown) => {
  if (CLEARED.includes(what as Cleared) && !runs.size) clearRoom(app.getPath('userData'), what as Cleared);
  return roomNow();
});
/** The whole shop as one file, and a shop out of such a file (plan-2.1.md K16, moving.ts). */
const placeHere = () => ({ dir: app.getPath('userData'), workRoot: settings.get().workRoot });
const MOVING_FILE = [{ name: 'ZIP', extensions: ['zip'] }];
ipcMain.handle(IPC.movingSize, () => movingSize(placeHere()));
ipcMain.handle(IPC.saveMoving, async (_e, works: unknown): Promise<'saved' | 'cancelled' | 'busy' | 'failed'> => {
  if (runs.size || queue.queued.length) return 'busy';
  const to = await saveAs(`${folderName(strings.ui.moving.file)} ${localDay(now())}.zip`, 'ZIP', 'zip');
  if (!to) return 'cancelled';
  try {
    await packShop(placeHere(), to, works === true, now());
  } catch (err) {
    log?.error('could not pack the shop', err);
    return 'failed';
  }
  saved(to);
  return 'saved';
});
/**
 * Copies made by itself (plan-2.1.md K64, backups.ts): looked at a minute after the start and every half hour, and made
 * while nothing is being worked on. Without the works: they are in their own folder already, and a copy a day of them all
 * would fill a disk.
 */
let extraStore: ExtraCopies | null = null;
const extraCopies = () => (extraStore ??= new ExtraCopies(join(app.getPath('userData'), 'extra-copies.json')));
ipcMain.handle(IPC.extraCopyView, () => extraCopies().get());
ipcMain.handle(IPC.setExtraCopy, (_e, on: unknown) => extraCopies().set({ on: on === true && !!extraCopies().get().dir }));
ipcMain.handle(IPC.chooseExtraFolder, async () => {
  if (!win) return null;
  const r = await dialog.showOpenDialog(win, { defaultPath: extraCopies().get().dir || app.getPath('documents'), properties: ['openDirectory', 'createDirectory'] });
  return r.canceled || !r.filePaths[0] ? null : extraCopies().set({ dir: r.filePaths[0], on: true });
});
let backupStore: BackupStore | null = null;
const backups = () => (backupStore ??= new BackupStore(join(app.getPath('userData'), 'backups.json')));
let backingUp = false;
async function copyShop(): Promise<'saved' | 'busy' | 'failed'> {
  if (backingUp || runs.size) return 'busy';
  backingUp = true;
  try {
    const day = localDay(now());
    await backups().make(`${folderName(strings.ui.backup.file)} ${day}.zip`, day, (to) => packShop(placeHere(), to, false, now()));
    log?.info('a copy of the shop was made');
    return 'saved';
  } catch (err) {
    log?.error('could not make a copy of the shop', err);
    return 'failed';
  } finally {
    backingUp = false;
  }
}
const backUpIfDue = () => { if (backups().due(localDay(now()))) void copyShop(); };
ipcMain.handle(IPC.backupView, () => backups().get());
ipcMain.handle(IPC.setBackupEvery, (_e, every: unknown) => { const n = BACKUP_DAYS.find((d) => d === every); return n === undefined ? backups().get() : backups().set({ every: n }); });
ipcMain.handle(IPC.chooseBackupFolder, async () => {
  if (!win) return null;
  const r = await dialog.showOpenDialog(win, { defaultPath: backups().get().dir || app.getPath('documents'), properties: ['openDirectory', 'createDirectory'] });
  // A folder chosen for the first time means the user wants it done: once a week, until told otherwise.
  return r.canceled || !r.filePaths[0] ? null : backups().set({ dir: r.filePaths[0], ...(backups().get().dir ? {} : { every: 7 as const }) });
});
ipcMain.handle(IPC.backupNow, async () => { const how = await copyShop(); return { how, view: backups().get() }; });
/** The file picked and looked into, waiting for the user's yes. */
let movingFile: Extract<Awaited<ReturnType<typeof openMoving>>, { ok: true }>['opened'] | null = null;
ipcMain.handle(IPC.pickMoving, async (): Promise<MovingFile | { why: 'notShop' | 'newer' } | null> => {
  movingFile = null;
  const r = await dialog.showOpenDialog(win!, { properties: ['openFile'], filters: MOVING_FILE });
  if (r.canceled || !r.filePaths[0]) return null;
  const opened = await openMoving(r.filePaths[0]);
  if (!opened.ok) return { why: opened.why };
  movingFile = opened.opened;
  return opened.file;
});
ipcMain.handle(IPC.moveShopIn, async (): Promise<'busy' | 'failed'> => {
  if (!movingFile) return 'failed';
  if (runs.size || queue.queued.length) return 'busy';
  try {
    const aside = await unpackShop(movingFile, placeHere(), now());
    log?.info('a shop moved in from a file', { aside: basename(aside) });
  } catch (err) {
    log?.error('could not move the shop in', err);
    return 'failed';
  }
  // Nothing of the shop before it may be written over the new one: straight out, and open afresh.
  app.relaunch();
  app.exit(0);
  return 'failed';
});
/**
 * The Store build's first open beside an installer build's shop (move-in.ts): asked once, before the shop opens.
 * Yes copies it over and reads the data afresh; the original is never changed.
 */
let moveOffer: MoveOffer | null = null;
ipcMain.handle(IPC.moveInOffer, (): MoveOffer | null => moveOffer);
ipcMain.handle(IPC.moveIn, (_e, yes: boolean): boolean => {
  moveOffer = null;
  if (!yes || !oldInstallerData) return true;
  try {
    const brought = moveIn(oldInstallerData, app.getPath('userData'));
    log?.info('moved in from the installer build', { brought });
  } catch (err) {
    log?.error('could not move in', err);
    return false;
  }
  openData();
  return true;
});
// A meeting: the user's note goes to the round it was called for (B9), or the first under way when none is named; false
// if that round has wrapped up.
ipcMain.handle(IPC.addNote, async (_e, text: string, run?: string, files?: string[]): Promise<boolean> => {
  const clean = typeof text === 'string' ? text.trim().slice(0, 500) : '';
  const to = typeof run === 'string' ? runs.get(run) : lead();
  if (!clean || !to?.note) return false;
  // Files with it (plan-2.1.md K230) are copied in beside the first ones; never into a folder the user lent.
  const more = (Array.isArray(files) ? files : []).filter((f) => picked.has(f));
  try {
    return to.note(clean, more.length && !to.job.form.inPlace ? await addMaterials(to.job.workDir, more, pictureToPng, standUp) : []);
  } catch (err) {
    // Gone or held since it was picked: the note is heard all the same, and the staff say what is missing.
    log?.warn('a file did not come with a note', String(err));
    return to.note(`${clean}\n(The user wanted to hand over ${more.map((f) => basename(f)).join(', ')} with this, but it could not be read. Say so in your reply.)`, []);
  }
});
ipcMain.handle(IPC.clearMemory, (_e, everything: unknown): boolean => {
  // What it is doing would go straight back in the notebook, and the ledger would count the round twice.
  if (runs.size || queue.queued.length) return false;
  memory.clear(everything === true);
  held = [];
  for (const w of BrowserWindow.getAllWindows()) if (w === win || mini.is(w)) w.webContents.send(IPC.deskPush, memory.desk());
  versions.clear();
  renaming().forget();
  sorting().forget();
  spend.forget();
  actionLog.clear();
  // connection-reads.json stays: a session it marks may still be carried on, and must keep asking (C6). It holds only
  // session ids and connection names, nothing that was read. drafts.json stays too: it holds only fingerprints, and
  // clearing it would only keep the drafts already written from opening with a click.
  pruneRecordings(join(app.getPath('userData'), 'recordings'), 0);
  prunePreviews(previewsDir(), 0);
  return true;
});
ipcMain.handle(IPC.clearStats, () => memory.clearStats());
// Only folders the notebook itself recorded, looked up by id.
ipcMain.handle(IPC.openCommissionFolder, async (_e, id: string): Promise<boolean> => {
  const folder = memory.get().commissions.find((c) => c.id === id)?.folder;
  if (!folder || !existsSync(folder)) return false;
  return (await shell.openPath(folder)) === '';
});

// Only files from the folders of rounds under way or finished since the shop opened can be opened from the renderer.
ipcMain.handle(IPC.openOutput, async (_e, path: string, how: 'open' | 'reveal'): Promise<{ ok: boolean; why?: NotOpened }> => {
  if (typeof path !== 'string') return { ok: false };
  const allowed = [...[...runs.values()].map((r) => r.job.workDir), ...finishedIn];
  if (!allowed.some((dir) => insideForReal(dir, path))) return { ok: false };
  if (how === 'reveal') { shell.showItemInFolder(path); return { ok: true }; }
  // Only kinds that are safe to open (open-rule.ts); an Office file that failed its look inside says why on the card.
  const rule = howToOpen(path, drafts);
  if (rule.open) await shell.openPath(path);
  else shell.showItemInFolder(path);
  return rule.open || !rule.why ? { ok: true } : { ok: true, why: rule.why };
});

/** Two folders where one is inside the other (or they are the same), links followed. */
const overlaps = (a: string, b: string) => insideForReal(a, b) || insideForReal(b, a);
/** Inside the folder once links are followed, so a link inside cannot point the click somewhere else. */
function insideForReal(dir: string, path: string): boolean {
  try {
    return isInside(dir, path) && isInside(realpathSync(dir), realpathSync(path));
  } catch {
    return false;
  }
}

// The shop's windows only ever show its own pages. A link or a script that tried to load something else
// would get the shop's API with it, so navigation, new windows and embedded views are refused.
app.on('web-contents-created', (_e, contents) => {
  contents.setWindowOpenHandler(() => ({ action: 'deny' }));
  contents.on('will-navigate', (e, url) => {
    const dev = process.env.ELECTRON_RENDERER_URL;
    if (!(dev && !app.isPackaged && url.startsWith(dev))) e.preventDefault();
  });
  contents.on('will-attach-webview', (e) => e.preventDefault());
});

// One shop at a time: two would write over each other's notebook, and each would spend its own budget.
if (!app.requestSingleInstanceLock()) app.exit(0);
// Electron's own File, Edit and View menus, developer tools among them, are not for the people the shop serves.
Menu.setApplicationMenu(null);
/** What the shop was started, or started again, to do (plan-2.1.md K317). */
function doAsked(argv: readonly string[]) {
  const asked = askedBy(argv);
  if (asked?.do === 'note') return void mini.write();
  tray.show();
  if (asked) win?.webContents.send(IPC.droppedOnMini, asked.files);
}
app.on('second-instance', (_e, argv) => doAsked(argv));

app.whenReady().then(() => {
  // Nothing in the shop needs the camera, the microphone, notifications from the page or anything like them.
  session.defaultSession.setPermissionRequestHandler((_wc, _permission, done) => done(false));
  session.defaultSession.setPermissionCheckHandler(() => false);
  log = new Log(join(app.getPath('userData'), 'logs'));
  log.prune();
  log.info('app start', { version: app.getVersion(), packaged: app.isPackaged, platform: process.platform, release: release() });
  app.on('child-process-gone', (_e, details) => log?.warn('child process gone', details));
  // Looked at before anything is written: the Store build's own folder is still as it was.
  moveOffer = moveInOffer(oldInstallerData, app.getPath('userData'));
  openData();
  keys = new KeyStore(join(app.getPath('userData'), 'api-key.bin'), safeStorage);
  providerKeys = new ProviderKeys(app.getPath('userData'), join(app.getPath('userData'), 'api-key.bin'), safeStorage);
  connections = new ConnectionStore(app.getPath('userData'), safeStorage);
  lan = new LanServer({ file: join(app.getPath('userData'), 'devices.json'), addresses: () => homeAddresses(networkInterfaces()), help: helpHere, page: () => lanPage({ ...strings.ui.lan.page, urgent: strings.ui.urgent, kinds: Object.fromEntries(FROM_AFAR.map((id) => [id, strings.ui.templates[id]])) }), asks: () => broker.open().filter((r) => !hushed(r.run)).map(toLanAsk), answer: (id, choice) => broker.answer({ id, choice }, 'phone'), commission: fromAfar, takeFile: fileFromAfar, notes: notesFromAfar, told: () => toldAfar, belongs: belongsFromAfar, question: answerAfar, today: todayFromAfar, works: lanWorks, look: lanLook, forms: lanForms, take: lanTake, change: changeFromAfar,
    underWay: () => [...runs.values()].filter((r) => !hushed(r.id)).map((r) => ({ run: r.id, title: r.project.title })), running: () => [...runs.values()].filter((r) => r.note && !hushed(r.id)).map((r) => ({ run: r.id, title: r.project.title })), word: (run, text) => runs.get(run)?.note?.(text) ?? false });
  void applyLan(settings.get());
  pruneRecordings(join(app.getPath('userData'), 'recordings'));
  prunePreviews(previewsDir());
  outgoing().tidy();
  createWindow();
  startUpdates();
  tray.create();
  setTimeout(backUpIfDue, 60_000);
  setInterval(backUpIfDue, 30 * 60_000);
  setInterval(ringNotes, RING_LOOK_MS);
  setInterval(tellMorning, 60_000);
  setInterval(lookInInbox, 30_000);
  setInterval(ringTimers, 1000);
  setInterval(watchEyes, 60_000);
  tray.quiet = () => isQuiet(new Date().getHours(), settings.get());
  tray.onNote = () => mini.write();
  watchNoteKeys();
  tray.onPause = (on) => {
    settings.update({ schedulesPaused: on });
    log?.info('schedules paused', { on });
    sendRuns();
    lookAtSchedules();
  };
  sendRuns();
  win?.on('focus', () => tray.calm());
  // Scheduled commissions once the page can show their rounds, and again on waking from sleep (B6).
  win?.webContents.once('did-finish-load', lookAtSchedules);
  win?.webContents.once('did-finish-load', () => { if (askedBy(process.argv)) doAsked(process.argv); });
  taskbarTasks();
  if (!storeBuild()) sendToNamed(settings.get().sendTo);
  // Sleep (B7): when it went down, and on waking the time it came back; rounds that failed for the network around it carry on.
  powerMonitor.on('suspend', () => {
    sleep.suspend(Date.now());
    log?.info('suspend', { running: runs.size });
  });
  powerMonitor.on('resume', () => {
    sleep.resume(Date.now());
    log?.info('resume');
    lookAtSchedules();
  });
  // Sleep, waking and a shutdown played from a test, never in a packaged build.
  if (!app.isPackaged) {
    const asEmitter = (o: unknown) => o as { emit: (event: string, ...args: unknown[]) => boolean };
    (globalThis as { __lamplightPower?: unknown }).__lamplightPower = {
      suspend: () => asEmitter(powerMonitor).emit('suspend'),
      resume: () => asEmitter(powerMonitor).emit('resume'),
      shutdown: () => win && asEmitter(win).emit('session-end', { preventDefault: () => {}, reasons: ['shutdown'] }),
    };
  }
}).catch((err: unknown) => {
  // Before the window there is nothing else to tell the user with, and a process with no window would stay until killed.
  log?.error('could not open', err);
  dialog.showErrorBox(strings.ui.startFail.title, fill(strings.ui.startFail.text, { reason: err instanceof Error ? err.message : String(err) }));
  app.quit();
});
// The corner window: what to show now, and a click on it brings the shop back.
ipcMain.handle(IPC.miniState, () => mini.state);
ipcMain.handle(IPC.miniWrote, () => mini.wrote());
ipcMain.handle(IPC.showShop, () => tray.show());
// Files let go over the corner window (plan-2.1.md K71): only their paths go on; the slip hands them over as it does any.
ipcMain.handle(IPC.dropOnMini, (_e, paths: unknown) => {
  const list = (Array.isArray(paths) ? paths : []).filter((p): p is string => typeof p === 'string');
  if (!list.length) return;
  tray.show();
  win?.webContents.send(IPC.droppedOnMini, list);
});
app.on('before-quit', () => {
  leaving = true;
});
// After the windows have gone: the question on closing can still be answered with "keep going", which cancels the quit.
app.on('will-quit', () => {
  memory?.keepDesk();
  putAwayLook();
  globalShortcut.unregisterAll();
  mini.destroy();
  broker.cancelAll();
  // Stopped on the way out, written down as such now: the shop may be gone before the rounds end (B7). What they spent
  // since they last said is estimated now for the same reason.
  for (const r of runs.values()) {
    if (!ending) pending.save({ ...r.job, state: 'stopped', at: Date.now() });
    countUnreported(r);
  }
  for (const r of runs.values()) r.abort.abort();
  // Closing for real, with any commission let finish or stopped just above: a new version fetched earlier goes in now.
  updates?.quitting();
});
app.on('window-all-closed', () => app.quit());

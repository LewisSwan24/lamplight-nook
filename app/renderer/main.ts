import { isQuiet } from '../shared/comfort';
import type { TemplateId } from '../shared/templates';
import { avatarKey, DEFAULT_AVATAR } from '../shared/avatars';
import { livesIn, placeOf as livesAt, thingAt, toolsAt } from '../shared/places';
import { homeScene, isKeptRoom, isScene, ROOMS, type RoomId } from '../shared/scenes';
import { isShownIn, shownKey } from '../shared/showround';
import Phaser from 'phaser';
import replayText from '../../demo/subagents.jsonl?raw';
import zhTrial from '../../demo/trial.zh-CN.jsonl?raw';
import enTrial from '../../demo/trial.en.jsonl?raw';
import { normalizeAll } from '../main/event-normalizer';
import { fill, locale, LOCALES, sentences, shorten, strings, withScene } from '../shared/i18n';
import { NO_TALLY, tallyLine, tallyRepair, type RepairTally } from '../shared/repair';
import type { ActorId, AnchorId, HandOver, CharacterCommand, CommissionForm, CommissionResult, EnvStatus, LamplightApi, Material, PendingRound, RawAgentEvent, RunInfo, RunResult, Settings, GuestId, ShopState, UpdateOffer, Work } from '../shared/types';
import { chime, heard, setAmbience, setMix, setMono, setPeriod, sfx } from './audio/sound';
import { ambience, RIVER_ROOMS } from './audio/ambience';
import { CafeScene, type Target } from './game/CafeScene';
import { StreetScene } from './game/StreetScene';
import { GardenPlanner, GardenTalk, gardenOpen, outdoorsFor } from './game/garden';
import { outsideFlags } from './game/weather';
import { hourOf } from './game/crowd';
import { VisitPlanner, pickVisit, welcomeGuests } from './game/guests';
import { beside } from './game/beside';
import { ACTORS, ANCHORS, BOARD_SLATE, CANVAS, ZONES, integerScale, tightBar, toolIconPx, uiScale } from './game/layout';
import { Chatter, type ShopMood } from './stage/chatter';
import { progressDue } from './stage/progress';
import { onRuleBookChange, ruleBook, setApprenticeStage } from './stage/rulebook';
import { openingTurns, parseChats, pickLine, type Chat } from './translator/lines';
import { inSeason, newlyInSeason } from '../shared/furnish';
import { birthdayOn, termOn } from '../shared/calendar';
import { Stage, replay } from './stage/stage';
import { recordLine, setCaptionBar, showCaptionLog } from './ui/captions';
import { askerOf, dismissDecision, showDecision } from './ui/decision';
import { showMeeting } from './ui/meeting';
import { updateHotspots } from './ui/hotspots';
import { formatUsd } from '../shared/money';
import { answerFirst, boardSteps, closePanel, budgetLine, clearWorkSigns, commissionFormOpen, freshThumb, renderBoard, setReplayBadge, setSlipFills, showPlan, showActorCard, showCommissionForm, showResult, showResultPreview } from './ui/panels';
import { ACTIVE_FPS, applyFps, framesPerSecond, type Loop } from './game/pacer';
import { closeRunning, hasFailureCard, onCapGo, refreshRunning, showFailure, showInterrupted, showPending, showRunning } from './ui/run';
import { type ObjectId, objectReaction } from './game/objects';
import { shopThing, shopThingLine, THING_MOVES, type ShopThingId, type ShopThingStrings, type ThingShop } from './game/shopthings';
import { showChronicle } from './ui/chronicle';
import { showGuestbook } from './ui/guestbook';
import { readGuestbook } from '../shared/guestbook';
import { showTodayFlowers } from './ui/flowers';
import { showBouquetCard } from './ui/bouquet';
import { showPressCard } from './ui/pressed';
import { markOn } from '../shared/libcard';
import { giftDue, giftFlower, pressable } from '../shared/pressed';
import { giftIn, GIFT_ROOM, KEEPER, readGifts, RECIPIENTS, recipientIn, sentToday, type Gift, type Recipient } from '../shared/gift';
import { arrivesAt, arrived, deliveryWalk } from './game/delivery';
import { showOldMapPuzzle, showOldTown } from './ui/oldmap';
import { rideStrip, showRideOffer } from './ui/ride';
import { showMooncakeOffer, showRaceOffer, showRiddle } from './ui/festivals';
import { showSnowmanOffer } from './ui/snowman';
import { canStart, SNOWMAN_STEPS, snowmanSpot } from './game/snowman';
import { racePlan, riddleOrder, type Boat } from './game/festivals';
import { FIREWORKS, fireworksOn, scheduled } from './game/fireworks';
import { kiteStrip, kiteWords, showKiteOffer } from './ui/kites';
import { kiteTold } from './game/kites';
import { showFishing, type FishingState } from './ui/fishing';
import { RiverRide } from './game/RiverRide';
import { rideLine, rideOpening, type RideStop } from './game/ride';
import { TowerInside } from './game/TowerInside';
import { canEnter, floorLine, insideLine, type BelfryStrings, type BelfryThing, type Floor } from './game/belfry';
import { belfryStrip, showBelfryOffer } from './ui/belfry';
import { lookFor } from '../shared/stars';
import { showStars, type StarsState } from './ui/stars';
import { hoursLine, keepsHours, shopState, type HoursShop, type HoursStrings } from '../shared/hours';
import { buyAt, canBuy, latestBuy, readMarket, STALL_KEEPER, type MarketBuy, type StallId } from '../shared/market';
import { showMarketOffer } from './ui/market';
import { mapDone, mapMoment, piecesEarned, readOldMap, type OldMap } from '../shared/oldmap';
import { arrangedToday, bouquetLook, onTable, pickable, readBouquet, type Bouquet } from '../shared/bouquet';
import { bookName, pageOf, showCatalogue } from './ui/catalogue';
import zhBookLoans from '../../lines/book-loans.yaml?raw';
import enBookLoans from '../../lines/en/book-loans.yaml?raw';
import { isDue, onLoan, shelfOf, type Cubby, type Loan } from '../shared/books';
import { nextFlowerDay } from '../shared/holidays';
import { FROM_AFAR, shopOf, slipFills, TEMPLATES } from '../shared/templates';
import zhFlowerBuyers from '../../lines/flower-buyers.yaml?raw';
import enFlowerBuyers from '../../lines/en/flower-buyers.yaml?raw';
import zhBookBuyers from '../../lines/book-buyers.yaml?raw';
import enBookBuyers from '../../lines/en/book-buyers.yaml?raw';
import zhRiverVisits from '../../lines/river-visits.yaml?raw';
import enRiverVisits from '../../lines/en/river-visits.yaml?raw';
import { nextBookVisit, nextDropIn, offShelf, readBookSales, type BookSale } from '../shared/rivervisits';
import { nextBuyer, shelfOn, soldOn, type FlowerSale } from '../shared/flowers';
import { showLegal, showNotReady, showSettings, type SettingsTab, showTrialEnd, showWelcome } from './ui/setup';
import { SETTING_WORDS } from './ui/settingwords';
import { onNotebookForget, showDataTrouble, onNotebookRevise, showMonthCapNews, showNotebook } from './ui/notebook';
import { showGrant } from './ui/connections';
import { onAnotherWay, onChangeAll, onSameLook, showShelf } from './ui/shelf';
import { onFollow } from './ui/readings';
import { showFerry } from './ui/ferry';
import { onMerge } from './ui/mergeworks';
import { showRegular } from './ui/regular';
import { showDayLog, toNote } from './ui/daylog';
import { showInbox } from './ui/inbox';
import { showKnows } from './ui/knows';
import { nameBar } from './ui/namelists';
import { showSignSheet } from './ui/signsheet';
import { showSkate } from './ui/skate';
import { showClaim } from './ui/claim';
import { showPaperGames } from './ui/papergames';
import { showSums } from './ui/sums';
import { showOwnFilm } from './ui/ownfilm';
import { showCinema } from './ui/cinema';
import { onTonight } from '../shared/films';
import { showGauges } from './ui/gauges';
import { bookingWords, showBookings } from './ui/bookings';
import { showStock, stockWords } from './ui/stock';
import { showMarks } from './ui/marks';
import { showCopied } from './ui/copied';
import { closingWaits, showClosing } from './ui/closing';
import { closingWords } from '../shared/closing';
import { pillsWait, showPills } from './ui/pills';
import { homeworkWords, showHomework } from './ui/homework';
import { manuscriptWords, showManuscript } from './ui/manuscript';
import { showManyOwn } from './ui/manyout';
import { owedWords, showReceipts } from './ui/receipts';
import { showWorktime, workGoing, workPaidLow } from './ui/worktime';
import { appliedWords, showApplied } from './ui/applied';
import { showVisits, visitWords } from './ui/visits';
import { billWords, showDues } from './ui/dues';
import { showChartOf } from './ui/chartof';
import { showDictation } from './ui/dictation';
import { showLinesDrawn } from './ui/linesdrawn';
import { knowTools, openTool, setBench, watchPicked, toolTitled } from './ui/bench';
import { cardName, hostOf } from '../shared/pages';
import { hasKept } from '../shared/kept';
import { showKept, zoneWords } from './ui/putaway';
import { intoTool, watchPaste } from './ui/intotool';
import { showBackward } from './ui/backward';
import { showBuying } from './ui/buying';
import { showWeekly } from './ui/weekly';
import { wordsIn } from '../shared/decoded';
import { showRuled } from './ui/ruled';
import { showCutOut } from './ui/cutout';
import { nearWaiting } from './ui/neartales';
import { showFoldBook } from './ui/foldbook';
import { showSeats } from './ui/seats';
import { showRoster } from './ui/roster';
import { showSurvey } from './ui/survey';
import { showSwapShelf } from './ui/swapshelf';
import { swapReady } from '../shared/swapshelf';
import { showGroupPhoto } from './ui/groupphoto';
import { showFromVideo } from './ui/fromvideo';
import { showMovingPic } from './ui/movingpic';
import { showPhotoSheet } from './ui/photosheet';
import { showWallCalendar } from './ui/wallcalendar';
import { showPoster } from './ui/poster';
import { showIdPhoto } from './ui/idphoto';
import { showSortFolder } from './ui/sortfolder';
import { showSameFiles } from './ui/samefiles';
import { showScreenshot } from './ui/screenshot';
import { latestIssue, showGazette } from './ui/gazette';
import { showTableFix } from './ui/tablefix';
import { showCutPic } from './ui/cutpic';
import { showDrawOn } from './ui/drawon';
import { showTuneMaker } from './ui/tunemaker';
import { score } from './audio/tunes';
import { asTune, type MyTune } from '../shared/mytunes';
import { showLabels } from './ui/labels';
import { showCopyOut } from './ui/copyout';
import { NEWS, showNews } from './ui/news';
import { showFarCards } from './ui/farcards';
import { cardHere } from '../shared/farcards';
import { showRenameFiles } from './ui/renamefiles';
import { showPacks } from './ui/packs';
import { showFlatten } from './ui/flatten';
import { openSpan } from './ui/sums3';
import { onNeighbourOrder } from './ui/folk';
import { NEIGHBOUR_ORDERS } from '../shared/neighbour-orders';
import { againFrom, notesDue, slipsInOrder, type Desk, type SlipStart } from '../shared/desk';
import { noteCounts, showNotes } from './ui/notes';
import { showFinder, type FinderThing } from './ui/finder';
import { dueWords, onProjectItem, onProjectMeet, renderPins, showProjects, showTimeline } from './ui/projects';
import { projectColor } from '../shared/project-colors';
import { birthdayToday } from '../shared/days';
import { localDay } from '../shared/localday';
import { ALL_STAFF, ROOM_CREW, STAFF, apprenticeHere, apprenticeNews, apprenticeStage, foundIn, stageNews } from '../shared/staff';
import { type GrowthId, type Made, bedNews, madeOf, shortWork } from '../shared/growth';
import { showRevise } from './ui/revise';
import { cameBack, handedIn } from '../shared/unsent';
import { showUpdateLetter } from './ui/letter';
import { askMoveIn } from './ui/move-in';
import { type BubbleBox, type Rect, placeBubbles, placeTag } from './ui/bubble-layout';
import { emoteEl } from './ui/emotes';
import { setNotes, mountToolbar, noteEvent, setCalling, setOutsideButton, setWorking, syncToolbar, view } from './ui/toolbar';
import { el, layer } from './ui/dom';
import { MOVERS, OPEN, RIVER, doorOf, entering, followsOrder, roomFor, streetAt, type ShopId } from './game/town';
import { anglerOut, dayLine, DOCK_AT, openedAgain, riversideLine, SKY_LINE, type RiversideId, type RiversideStrings } from './game/riverside';
import { duckCount, waterOf } from './game/riverlife';
import { backOn, boardLine, freshOn, type BoardStrings } from './game/boards';
import { collectedOn, lastRound, ROUND_STOPS, roundAt, withCollected } from './game/bookround';
import { ASKER, askNow, clubBeat, clubBook, clubReaders, clubStart, remarkOf } from './game/bookclub';
import { showClubAsk } from './ui/clubask';
import type { ClubAnswer } from '../shared/clubnights';
import { dueOn, onWall, orderOf, ordersOn, readOrders, withMade, withTaken, type OrderRecord, type Stem } from '../shared/orders';
import { showOrdersCard } from './ui/orders';
import { crustsLeft, givenToday, HANDFULS, readCrusts, type Crusts } from '../shared/ducks';
import { townMap, type MapInput } from './game/townmap';
import { waitAt } from './game/TownStories';
import { showTownMap } from './ui/townmap';
import type { StreetShop } from '../shared/dispatch';
import { TOWN_MOVE } from '../shared/town';
import { chimeKey, chimeLevel, QUIET_HOURS, strokesAt, towerNews, towerStage, type TowerStage } from '../shared/tower';
import { showFor, showTold, type Show } from './game/staging';
import { photosDue, readAlbum, type AlbumPart } from '../shared/album';
import { chronicle } from '../shared/chronicle';
import { isStreetShop, roomGrown, townCounts, townNews, type TownCounts } from '../shared/towngrow';
import { leftBehind, nextChapter, waiting, type Stories, type Teller } from '../shared/stories';
import { showStaffStory, showStory, showYearChapter, yearOpening } from './ui/story';
import { CINEMA_TELLERS, FERRY_TELLERS, LAMP_TELLERS, STORY_TELLERS, isVisitingTeller, nextBandChapter, nextCinemaChapter, nextFerryChapter, nextLampChapter, nextYearChapter, yearTower, type YearDays, type YearStory, type YearTeller } from '../shared/mainstory';
import { bandLook, bandNews, concertOn, playingAt, program, readConcerts, TUNE_IDS, type BandLook, type ConcertHeard, type TuneId } from '../shared/bandstand';
import { hearBand, leaveBand, tuneMs } from './audio/band';
import { BANDSTAND } from './game/BandstandView';
import { PATH_LAMPS } from './game/PathLamps';
import { showConcert } from './ui/concert';
import { showPortfolio } from './ui/portfolio';
import { showPhoto } from './ui/camera';
import { showWeek } from './ui/week';
import { showCards } from './ui/cards';
import { showCarry } from './ui/carry';
import { showCat } from './ui/cat';
import { readCat } from '../shared/cat';
import { showPots } from './ui/pots';
import { showSpending } from './ui/spend';
import { showPuzzles } from './ui/puzzle';
import { showClips } from './ui/clips';
import { onPicks } from './ui/picks';
import { showBake } from './ui/bake';
import { onNotebookAgain } from './ui/notebook';
import type { WriteIn } from '../shared/writein';
import { showBeside } from './ui/beside';
import { showDrawer } from './ui/drawer';
import { showLookback } from './ui/lookback';
import { hunchCard } from './ui/hunch';
import { hunchesFor, hunchOf } from '../shared/hunches';
import { showCompare } from './ui/compare';
import { replaceOpen } from './ui/panels';
import { showLightUp } from './ui/lightup';
import { refreshQueue, showQueue } from './ui/queue';
import { inFront } from '../shared/tools';
import { showMonthPrint } from './ui/monthprint';
import { showPractice } from './ui/practice';
import { showSplit } from './ui/split';
import { showScores } from './ui/scores';
import { showTwoTexts } from './ui/twotexts';
import { showTidy } from './ui/tidy';
import { showJoinPics } from './ui/joinpics';
import { showCrewBook } from './ui/crewbook';
import { showBoats, showTheirBoat } from './ui/boats';
import { showSights, showWish } from './ui/sights';
import { phaseOf } from '../shared/moon';
import { showFrontBoard } from './ui/front';
import { readFront, type Front } from '../shared/front';
import { showThings } from './ui/things';
import { LENT_LONG, lentFor } from '../shared/things';
import { showChores } from './ui/chores';
import { Rounds, showRounds } from './ui/round';
import { ShowRound } from './ui/showround';
import { showPalette } from './ui/palette';
import { showPicture } from './ui/picture';
import { showClouds } from './ui/clouds';
import { clipOf } from '../shared/clips';
import { showRecipes } from './ui/recipes';
import { showQr } from './ui/qr';
import { blockWords, showDayPlan } from './ui/dayplan';
import { onDay } from '../shared/onday';
import { showWeekAhead } from './ui/weekahead';
import { BLOCK_CHARS, later, nowOn } from '../shared/dayplan';
import { showGreeting } from './ui/greeting';
import { showAims } from './ui/aims';
import { showIcsIn } from './ui/icsin';
import { birthdayWords, showPeople } from './ui/people';
import { birthdayIn, overdue, peopleNow } from '../shared/people';
import { showMonthSum } from './ui/monthsum';
import { monthsFrom } from '../shared/month';
import { emptyMonth, monthSum } from '../shared/monthsum';
import { showNono } from './ui/nono';
import { showLater } from './ui/later';
import { arrived as lettersHere } from '../shared/later';
import { showSeeds } from './ui/seeds';
import { showBirthday } from './ui/birthday';
import { neighbourBirthday, readBirthdays } from '../shared/birthdays';
import { showMeals } from './ui/meals';
import { showReading } from './ui/reading';
import { leftOf } from '../shared/purse';
import { doneWords } from '../shared/echo';
import { leftWords as purseLeft, showPurse } from './ui/purse';
import { showDrawings } from './ui/drawings';
import { showEyes } from './ui/eyes';
import { showConvert } from './ui/convert';
import { showSudoku } from './ui/sudoku';
import { showPeek } from './ui/peek';
import { backThen, wroteThen } from '../shared/backthen';
import { daysTo } from '../shared/desk';
import { showTank } from './ui/tank';
import { ownLines } from '../shared/asks';
import { kindLike } from '../shared/kindlike';
import { answerSaid, answersTo, PAGE_OF, unitSaid } from '../shared/answers';
import { meant, whenSaid } from '../shared/oneline';
import { KEPT_BY, minesFound, minesOf, type Mine } from '../shared/mine';
import { showAll } from './ui/allthings';
import { printDay } from './ui/dayprint';
import { openLuck } from './ui/luck';
import { readPairs } from '../shared/pairs';
import { showReckon } from './ui/reckon';
import { showTimers, timerPill } from './ui/timers';
import type { Timer } from '../shared/timers';
import { showHabits } from './ui/habits';
import { showSets } from './ui/sets';
import type { SavedSlip } from '../shared/desk';
import { ringBox } from './ui/ringing';
import { offerBack, showSteps, stepWords, watchGone } from './ui/undo';
import { showStones } from './ui/stones';
import { readSkipping } from '../shared/stones';
import { showDecks } from './ui/decks';
import { dueCards } from '../shared/decks';
import { showSorting } from './ui/sorting';
import { showWires } from './ui/wires';
import { readHandiwork } from '../shared/handiwork';
import { leftWords, showCounts } from './ui/counts';
import { counted } from '../shared/counts';
import { inBloom, readPots, thirsty } from '../shared/pots';
import { showFavour } from './ui/favours';
import { showFolk } from './ui/folk';
import { showRecords } from './ui/records';
import { favourDone, favourToday, readFavours } from '../shared/favours';
import { showMonth } from './ui/month';
import { showStamps } from './ui/stamps';
import { setVoice } from './ui/speak';
import { showFloat, showLanterns } from './ui/lanterns';
import { floatedOn, lanternBack, readLanterns, type Lantern } from '../shared/lanterns';
import { showLetters } from './ui/letters';
import { letterWaiting, readAnswers } from '../shared/letters';
import { showTable } from './ui/gomoku';
import { readTable } from '../shared/gomoku';
import { showBar } from './ui/drinks';
import { showSounds } from './ui/sounds';
import { playShelf } from './audio/shelf';
import { fading, playsNow, soundsOver, type Sounds } from '../shared/sounds';
import { DRINKERS, readBar } from '../shared/drinks';
import { showFramed } from './ui/framed';
import { hangingOn } from '../shared/framed';
import { readFor, setComfort, withText } from './comfort';
import { LETTERS, onShortcuts, showShortcuts, type Letter } from './ui/shortcuts';
import { focusPill, showFocus, showFocusOver } from './ui/focus';
import { leftMs, stretchOf, type FocusClock } from '../shared/focus';
import { bankOn, isOwned, readFound, takenOn, type BankDay, type Found } from '../shared/finds';
import { showFind } from './ui/finds';
import { readBirds, readFed, type Fed, type Seen } from '../shared/birds';
import { showBird } from './ui/birds';
import { sing } from './audio/birdsong';
import { askSky, seasonOf, skyOn } from './game/weather';
import { askLamps, askPeriod } from './game/daytime';
import { eventsOn, placeOf, weekAfter, type Waiting } from './game/today';
import { showToday } from './ui/today';
import { threeBox } from './ui/three';
import zhMemories from '../../lines/memories.yaml?raw';
import enMemories from '../../lines/en/memories.yaml?raw';
import { memoryLines, type Recalled } from '../shared/memories';
import { parseMemories } from './translator/lines';
import { isStaffTeller, nextStaffChapter, staffWaiting, type StaffStories, type StaffTeller } from '../shared/staffstories';
import type { Staffer } from '../shared/crew';
import { ShopTalk, type Moment } from './stage/shoptalk';
import type { Line } from './translator/lines';

declare global {
  interface Window { lamplight: LamplightApi }
}

document.title = strings.app.title;
document.documentElement.lang = locale();

/**
 * The home shop's room is always there; another room gone into from the street is built in place beside it, and
 * `scene` and `stage` are whichever room is on screen (road-to-1.4.md D2). The garden, the neighbours, what the shop
 * gathered and the works shelf stay the home shop's.
 */
const home = new CafeScene(homeScene());
let scene: CafeScene = home;
/** What the page hangs on a room (clicks, sounds, lines said): set on the home shop below, copied to a room gone into. */
const ROOM_HOOKS = ['onGuestIn', 'onView', 'onBellClick', 'onActorClick', 'onSound', 'onSay', 'onStreet', 'onObjectClick', 'onYouClick',
  'boardInUse', 'onBoardClick', 'onWorksClick', 'onCounterClick', 'onWallCard', 'onFlowers', 'onFlowerCard', 'onOrderSlip', 'onClubReader', 'onClubStool', 'onLentBook', 'onBouquet', 'onOldMap'] as const satisfies readonly (keyof CafeScene)[];
const street = new StreetScene();
/** The boat ride up the river, over the street while it lasts (plan-2.0.md J30). */
const ride = new RiverRide();
/** The ride's controls, set once the street is wired, for the acceptance scenarios. */
const rideDebug = { start: () => {}, end: () => {}, state: (): unknown => null };
/** Inside the clock tower, over the street while you are in it (plan-2.0.md J17). */
const towerInside = new TowerInside();
/** Its controls, set once the street is wired, for the acceptance scenarios. */
const belfryDebug = { enter: () => {}, leave: () => {}, state: (): unknown => null };
const starsDebug: { look: () => void; state: (() => StarsState) | null } = { look: () => {}, state: null };
/** The fishing card's state while one is open, and the rolls it is to use next, for the acceptance scenarios (J31). */
const fishingDebug: { state: (() => FishingState) | null; rolls: number[] } = { state: null, rolls: [] };
/** The festivals' small things (plan-2.0.md J25): the rolls for the next race, for the scenarios; the riddles solved tonight. */
const festivalDebug: { rolls: number[] } = { rolls: [] };
const riddleNight = { day: '', solved: new Set<number>() };
/** The fireworks heard on New Year's night (plan-2.0.md J45), for the scenarios; which line a round says next. */
const fireworksHeard = { whistles: 0, booms: 0, level: 0 };
let fireworksTurn = 0;
const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: CANVAS.width,
  height: CANVAS.height,
  pixelArt: true,
  backgroundColor: '#1b1712',
  scene: [home, street, ride, towerInside],
  scale: { mode: Phaser.Scale.NONE },
  // Only clicks on the canvas itself reach the shop; a click on a card must not go through to whoever stands behind it.
  input: { windowEvents: false },
  // Starts the frame limiter; the pacer below moves it between 30 and 15.
  fps: { limit: ACTIVE_FPS },
});

// Integer zoom keeps pixels crisp; leftover space stays dark.
function fit() {
  game.scale.setZoom(integerScale(window.innerWidth, window.innerHeight, window.devicePixelRatio));
  const ui = withText(uiScale(window.innerWidth, window.innerHeight));
  document.documentElement.style.setProperty('--ui', String(ui));
  const tight = tightBar(window.innerWidth, window.innerHeight);
  document.body.classList.toggle('tight', tight);
  document.documentElement.style.setProperty('--tool-px', String(toolIconPx(tight ? ui / 2 : ui, window.devicePixelRatio)));
}
window.addEventListener('resize', fit);
fit();

// Text overlay: map canvas coordinates to screen coordinates every frame.
const overlay = document.getElementById('labels')!;
const labelEls = new Map<string, HTMLSpanElement>();
/** What a bubble keeps clear of. Live lists: they cost nothing on a frame where no card came or went. */
const inTheWay = ['card', 'parcel', 'dialog', 'serious'].map((c) => document.getElementsByClassName(c));
function drawLabels() {
  if (scene.sys.isActive()) {
    const rect = game.canvas.getBoundingClientRect();
    const s = rect.width / CANVAS.width;
    // Mood bubbles are pixel art: whole screen pixels per art pixel, smaller next to a line of text.
    overlay.style.setProperty('--emote-px', `${Math.max(1, Math.floor(s * 0.75))}px`);
    overlay.style.setProperty('--emote-px-small', `${Math.max(1, Math.floor(s / 2))}px`);
    const seen = new Set<string>();
    const bubbles: BubbleBox[] = [];
    const tags: BubbleBox[] = [];
    const spoken: Rect[] = [];
    for (const l of scene.labels()) {
      seen.add(l.key);
      let el = labelEls.get(l.key);
      if (!el) {
        el = document.createElement('span');
        el.className = `label ${l.kind}`;
        overlay.appendChild(el);
        labelEls.set(l.key, el);
      }
      const content = `${l.icon ?? ''}|${l.text}`;
      if (el.dataset.content !== content) {
        el.dataset.content = content;
        el.classList.toggle('icon-only', !!l.icon && !l.text);
        el.replaceChildren(...[l.icon ? emoteEl(l.icon) : null, l.text || null].filter((c): c is HTMLElement | string => c !== null));
      }
      el.style.left = `${rect.left + l.x * s}px`;
      el.style.top = `${rect.top + l.y * s}px`;
      if (l.kind !== 'actor') {
        const size = el.getBoundingClientRect();
        (l.kind === 'bubble' ? bubbles : tags).push({ key: l.key, x: rect.left + l.x * s, y: rect.top + l.y * s, w: size.width, h: size.height, iconOnly: !!l.icon && !l.text });
      }
    }
    if (bubbles.length) {
      const cards = inTheWay.flatMap((some) => Array.from(some, (c) => c.getBoundingClientRect())).filter((r) => r.width > 0);
      const board = ZONES.find((z) => z.id === 'board')!;
      const chalk = { left: rect.left + board.x * s, right: rect.left + (board.x + board.w) * s, top: rect.top + board.y * s, bottom: rect.top + (board.y + board.h) * s };
      // The crews' flags (B9) stay in sight too.
      const flags = scene.flagBoxes().map((f) => ({ left: rect.left + f.left * s, right: rect.left + f.right * s, top: rect.top + f.top * s, bottom: rect.top + f.bottom * s }));
      for (const [key, place] of placeBubbles(bubbles, cards, [chalk], window.innerWidth, flags)) {
        const el = labelEls.get(key)!;
        el.style.left = `${place.x}px`;
        el.style.top = `${place.y}px`;
        el.style.visibility = place.visible ? '' : 'hidden';
        if (place.visible) spoken.push(el.getBoundingClientRect());
      }
    }
    for (const tag of tags) {
      const at = placeTag(tag, spoken, window.innerWidth);
      const el = labelEls.get(tag.key)!;
      el.style.left = `${at.x}px`;
      el.style.top = `${at.y}px`;
    }
    for (const [key, el] of labelEls) {
      if (!seen.has(key)) { el.remove(); labelEls.delete(key); }
    }
    updateHotspots(scene, rect, s);
    // The step list is chalked onto the blackboard's slate and scales with the scene.
    const board = document.getElementById('board');
    if (board) {
      const b = BOARD_SLATE;
      Object.assign(board.style, {
        left: `${rect.left + b.x * s}px`,
        top: `${rect.top + b.y * s}px`,
        width: `${b.w * s}px`,
        height: `${b.h * s}px`,
        fontSize: `${3.1 * s}px`,
      });
    }
    // The project cards pinned on the same slate, while nothing is chalked on it.
    const pins = document.getElementById('board-pins');
    if (pins) {
      const b = BOARD_SLATE;
      Object.assign(pins.style, { left: `${rect.left + b.x * s}px`, top: `${rect.top + b.y * s}px`, width: `${b.w * s}px`, height: `${b.h * s}px`, fontSize: `${s}px` });
      pins.hidden = scene.boardInUse();
    }
  }
  requestAnimationFrame(drawLabels);
}
requestAnimationFrame(drawLabels);

const homeStage = new Stage(home);
let stage = homeStage;
stage.onEvent = noteEvent;
stage.onElsewhere = (cmd) => elsewhere(cmd);

/**
 * Every room at work stays (road-to-1.4.md D3): the home shop always, another while a round is played in it or it does an
 * errand for one, or while it is on screen. Each has its own scene and Stage; the one on screen is `scene` and `stage`.
 */
type Room = { scene: CafeScene; stage: Stage };
const rooms = new Map<RoomId, Room>([[home.room, { scene: home, stage: homeStage }]]);
const building = new Map<RoomId, Promise<Room>>();
/** Where each round under way is played: its shop, or the home shop's room. */
const runRoom = new Map<string, RoomId>();
const roomOfRun = (run?: string): RoomId => (run !== undefined && runRoom.get(run)) || home.room;
/** The rounds a room does an errand for (D3): it stays while any of them is under way. */
const helping = new Map<RoomId, Set<string>>();

/** A room, built the first time it is needed and kept out of sight until it is gone into; it takes the home shop's hooks. */
function roomOf(room: RoomId): Promise<Room> {
  const have = rooms.get(room);
  if (have) return Promise.resolve(have);
  const making = building.get(room) ?? (async () => {
    const next = new CafeScene(room);
    for (const hook of ROOM_HOOKS) Object.assign(next, { [hook]: home[hook] });
    game.scene.add(room, next, true);
    next.sys.setVisible(false);
    await next.ready;
    next.setOutside(true);
    showTownIn(room, next);
    if (current) next.setReducedMotion(current.reducedMotion || systemCalm.matches);
    const built = { scene: next, stage: new Stage(next) };
    built.stage.onEvent = noteEvent;
    built.stage.onElsewhere = (cmd) => elsewhere(cmd);
    built.stage.onScreen = false;
    built.stage.catchingUp = document.hidden;
    if (pendingContext) built.stage.setCommission(pendingContext);
    rooms.set(room, built);
    building.delete(room);
    return built;
  })();
  building.set(room, making);
  return making;
}

/** Another shop's part in an errand (D3): played in that shop, which stays while the round it helps is under way. */
function elsewhere(cmd: CharacterCommand) {
  const room = cmd.room!;
  if (cmd.run !== undefined) helping.set(room, new Set([...(helping.get(room) ?? []), cmd.run]));
  void roomOf(room).then((r) => r.stage.take([{ ...cmd, room: undefined }]));
}

/** Take down the rooms with nothing left to do: never the home shop, nor the one on screen. */
function tidyRooms() {
  const under = new Set(live().map((r) => r.run));
  for (const [room, r] of rooms) {
    if (room === home.room || r.scene === scene) continue;
    const help = [...(helping.get(room) ?? [])].filter((run) => under.has(run));
    helping.set(room, new Set(help));
    if (help.length || [...under].some((run) => roomOfRun(run) === room)) continue;
    r.stage.dispose();
    game.scene.remove(room);
    rooms.delete(room);
  }
}

/** The stage of the round the running card is about: the first under way. */
const leadStage = () => rooms.get(roomOfRun(live()[0]?.run))?.stage ?? stage;

/** The focus clock as it runs (plan-2.1.md K11), or undefined. */
let focusClock: FocusClock | undefined;
// Small talk when the shop is quiet: never while working, while a card waits for the user, or when hidden.
let replaying = false;
/**
 * What the staff remember (plan-1.9.md I5): each says now and then a work they were on, by title and day, among the
 * mutters at home and a street shop's idle lines. Filled in again whenever the shop's works change.
 */
const memoryBook = parseMemories(locale() === 'en' ? enMemories : zhMemories);
let memories: ReturnType<typeof memoryLines> = [];
const memoriesOf = (crew: readonly ActorId[]) => memories.filter((m) => crew.includes(m.speaker));
const mutters = () => [...(ruleBook(home.room).lines.idle_mutter ?? []), ...memoriesOf(STAFF)];
const chatter = new Chatter(ruleBook(home.room).chats, mutters(), Date.now());
onRuleBookChange(() => chatter.reload(ruleBook(home.room).chats, mutters()));
/** Someone new who has not opened the slip yet is told again where it is, a few times over: a line gone in seconds is easily missed. */
const pointed = { at: 0, times: 0 };
function pointAgain() {
  if (pointed.times >= 4 || Date.now() - pointed.at < 25_000 || cardUp() || onStreet || !atHome() || !scene.hints().includes('counter')) return;
  Object.assign(pointed, { at: Date.now(), times: pointed.times + 1 });
  greet(strings.ui.setup.greetHint);
}
setInterval(() => {
  setPeriod(scene.period);
  // While the focus clock runs the shop keeps its voice down and sends nobody in (plan-2.1.md K11).
  const blocked = document.hidden || document.querySelector('.backdrop') || focusClock;
  const busy = running || replaying;
  const mood: ShopMood = blocked ? 'blocked' : !busy ? 'idle' : stage.actorInfo('adeng').state === 'waiting' ? 'waiting' : 'working';
  const talk = chatter.next(mood, Date.now(), scene.period, scene.outside(), { ...shopDays, tower: towerAt, lamps: tales.path.length, ferry: tales.ferry.length, feast: feasted, cinema: tales.cinema.length });
  if (talk?.there && atHome()) void sayThere(talk.there);
  else if (talk) void stage.talk(talk.turns);
  // A one-off story is told once, ever.
  if (talk?.once) {
    shopDays.told.add(talk.id);
    void window.lamplight.markTold(talk.id);
  }
  if (atHome()) tendGarden(!busy);
  if (!busy && !blocked) pointAgain();
  bringLetter(!busy && !blocked && scene.view === 'shop');
  if (atHome()) bringYear(!busy && !blocked && scene.view === 'shop');
  if (atHome()) dropIn(!busy && !blocked && scene.view === 'shop');
  talkInShop(!busy && !blocked && scene.view === 'shop');
  if (scene.room === 'flowershop') void tendFlowers(!busy && !blocked && scene.view === 'shop');
  if (scene.room === 'bookshop') void tendBooks(!busy && !blocked && scene.view === 'shop');
  if (scene === home) void collectBook(!busy && !blocked && scene.view === 'shop');
  nudgeStaff();
  nudgeYear();
  if (running && !blocked) sayProgress();
}, 5000);

// The back garden: when the shop is quiet someone wanders out now and then; work calls everyone back in,
// and so do rain and nightfall.
const gardenPlanner = new GardenPlanner(Date.now());
/** The garden, the neighbours dropping in, what the shop gathered and the works shelf are the home shop's (D2). */
const atHome = () => scene === home;
function tendGarden(quiet: boolean) {
  const { sky } = scene.outside();
  const open = gardenOpen(sky, scene.period);
  const step = gardenPlanner.next(Date.now(), quiet && open, outdoorsFor(scene.freeForGarden(), sky, scene.period));
  for (const id of step.back) {
    const home = ACTORS.find((a) => a.id === id)!.home;
    // Someone a commission already sent for is on their way; only fetch whoever is still out there.
    if (scene.isInGarden(id)) void scene.walkTo(id, home);
  }
  if (step.go) void scene.visitGarden(step.go.actor, step.go.spot);
  talkInGarden();
}

// The keeper of a shop along the street (plan-1.6.md F5): a word as you walk in that fits the hour, the weather, the
// season or the holiday, and now and then something while the shop is quiet. The home shop has its chatter instead.
const shopTalk = new ShopTalk(Date.now());
const momentNow = (): Moment => ({ period: scene.period, ...scene.outside(), birthdays: birthdayOn(new Date()), bouquet: !!home.bouquet?.shown, gift: !!recipientIn(scene.room) && !!scene.bouquet?.shown, oldmap: mapMoment(oldMap.map, oldMap.earned),
  booksIn: scene.room === 'bookshop' && backToday(), booksRound: (ROUND_STOPS as string[]).includes(scene.room) && backToday(),
  hours: hoursNow(scene.room) });
/** The room's shop at lunch, closed or on its day off by the shop's clock (plan-2.0.md J18); null while open or at home. */
function hoursNow(room: RoomId): 'lunch' | 'closed' | 'rest' | null {
  if (!keepsHours(room)) return null;
  const state = shopState(room, towerClock.now());
  return state === 'open' ? null : state;
}
async function sayLine(line: Line) {
  const at = stage;
  const here = scene;
  for (const [i, text] of line.bubbles.entries()) {
    // Clicked meanwhile and answering that (J34): the rest of this line is dropped, not said over the answer.
    if (i > 0 && here.busyTalking(line.speaker)) return;
    await at.answer(line.speaker, text);
  }
}
function greetIn(room: RoomId) {
  shopTalk.enter(Date.now());
  const line = shopTalk.greet(ruleBook(room).lines.shop_in ?? [], momentNow());
  if (line) void sayLine(line);
}
/**
 * The flower shop (plan-2.0.md J12). The stand is what shared/flowers.ts says for today and the sales so far; the wall has
 * the shop's finished flower cards, newest first. While someone is in the shop and it is quiet, now and then a neighbour
 * comes in for flowers: in at the door, to the counter, a word with Fern, and that vase stands empty.
 */
const flowerShop: { day: string; sales: FlowerSale[]; cards: Work[]; cameAt: number; lastBuyer: number; synced: number } = {
  day: '', sales: [], cards: [], cameAt: 0, lastBuyer: 0, synced: 0,
};
/** The first neighbour comes a little after someone comes in, then one every so often while it is quiet. */
const FIRST_BUYER_MS = 20_000;
const BUYER_EVERY_MS = 90_000;
/** The stand is looked at again this often while someone is in the shop, so a new morning's flowers come in. */
const FLOWERS_SYNC_MS = 60_000;
async function syncFlowers(room: CafeScene) {
  const state = await window.lamplight.shopState();
  flowerShop.day = state.today;
  flowerShop.sales = state.town?.flowers ?? [];
  flowerShop.cards = state.works.filter((w) => w.template === 'flowercard');
  flowerShop.synced = Date.now();
  applyBouquet(state);
  const at = room.flowers;
  at?.setStand(shelfOn(flowerShop.day, flowerShop.sales), flowerShop.day);
  at?.setCards(flowerShop.cards.map((w) => w.title));
  orders.recs = readOrders(state.town?.orders);
  showOrders(room);
}
/**
 * The flower shop's festival orders (plan-2.0.md J38): on an eve the slips in a pile on the worktable, which opens
 * them; on the festival's first day whoever's was made up comes in for it; then the slip is pinned on the wall.
 */
const orders: { recs: OrderRecord[] } = { recs: [] };
const stemsText = (stems: Stem[]): string => {
  const names = strings.ui.flowers.names as Record<string, string>;
  const lower = locale().startsWith('en');
  const each = stems.map((s) => fill(strings.ui.orders.stem, { flower: lower ? names[s.flower].toLowerCase() : names[s.flower], n: String(s.n) }));
  return new Intl.ListFormat(locale(), { style: 'long', type: 'conjunction' }).format(each);
};
const madeOn = (day: string) => new Set(orders.recs.filter((r) => r.eve === day).map((r) => r.who as string));
function showOrders(room: CafeScene = scene) {
  const O = strings.ui.orders;
  const day = flowerShop.day;
  room.flowers?.setPile(ordersOn(day).some((o) => !madeOn(day).has(o.who)));
  room.flowers?.setSlips(onWall(orders.recs).map((r) => fill(O.wall, { who: (strings.guests as Record<string, string>)[r.who], holiday: O.holidays[orderOf(r)!.holiday] })));
}
const ordersOpen = () => scene.room === 'flowershop' && ordersOn(flowerShop.day).length > 0;
function openOrders() {
  const day = flowerShop.day;
  showOrdersCard({ day, orders: ordersOn(day), made: madeOn(day) }, stemsText, async (who) => {
    if (!(await window.lamplight.makeOrder(who))) return false;
    orders.recs = withMade(orders.recs, day, who as OrderRecord['who']) ?? orders.recs;
    showOrders();
    if (scene.anchorOf('fangjie') !== null) void stage.answer('fangjie', strings.ui.orders.wrapped);
    return true;
  });
}
home.onOrderSlip = (i) => {
  const r = onWall(orders.recs)[i];
  const order = r && orderOf(r);
  if (order && scene.anchorOf('fangjie') !== null) void stage.answer('fangjie', fill(strings.ui.orders.read, { stems: stemsText(order.stems) }));
};
/** On the festival's first day, a neighbour whose order was made up comes in for it, before anyone buying. */
function collectOrder(now: number): boolean {
  const due = dueOn(orders.recs, flowerShop.day)[0];
  const order = due && orderOf(due);
  if (!due || !order) return false;
  const O = strings.ui.orders;
  flowerShop.lastBuyer = now;
  void scene.guestVisit(due.who, [{ speaker: due.who, text: O.collect[order.holiday] }, { speaker: 'fangjie', text: O.handed }], async () => {
    if (!(await window.lamplight.takeOrder(due.who))) return;
    orders.recs = withTaken(orders.recs, flowerShop.day, due.who) ?? orders.recs;
    showOrders();
  });
  return true;
}
async function tendFlowers(quiet: boolean) {
  const now = Date.now();
  if (now - flowerShop.synced > FLOWERS_SYNC_MS) await syncFlowers(scene);
  if (!quiet || scene.hasGuest() || now - flowerShop.cameAt < FIRST_BUYER_MS || now - flowerShop.lastBuyer < BUYER_EVERY_MS) return;
  if (collectOrder(now)) return;
  const at = { day: flowerShop.day, hour: hourOf(scene.period, new Date().getHours()) };
  const buyer = nextBuyer(at, flowerShop.sales);
  if (!buyer) return dropInOnFern(at);
  const chat = pickOne(flowerBuyers().filter((c) => c.guest === buyer.who));
  if (!chat) return;
  flowerShop.lastBuyer = now;
  const name = strings.ui.flowers.names[shelfOn(flowerShop.day, flowerShop.sales)[buyer.slot].bunch!.flower];
  // In English the name comes mid-sentence ("Take the roses"), so in lower case.
  const flower = locale() === 'en' ? name.toLowerCase() : name;
  const turns = chat.turns.map((t) => ({ ...t, text: fill(t.text, { flower }) }));
  void scene.guestVisit(buyer.who, turns, async () => {
    await window.lamplight.sellFlower(buyer.slot, buyer.who);
    await syncFlowers(scene);
  });
}
/**
 * The day's flowers sold, an old neighbour may still drop in on Fern for a word (plan-2.0.md J33). Who has, today, is
 * kept while the shop is open: a new day starts the count again.
 */
const droppedIn: { day: string; who: GuestId[] } = { day: '', who: [] };
function dropInOnFern(at: { day: string; hour: number }) {
  if (droppedIn.day !== at.day) Object.assign(droppedIn, { day: at.day, who: [] });
  const who = nextDropIn(at, flowerShop.sales, droppedIn.who);
  const chat = who && pickOne(riverVisits().filter((c) => c.guest === who && c.turns.some((t) => t.speaker === 'fangjie')));
  if (!who || !chat) return;
  flowerShop.lastBuyer = Date.now();
  droppedIn.who.push(who);
  void scene.guestVisit(who, chat.turns);
}
let visitBook: { lang: string; buy: Chat[]; visit: Chat[] } | null = null;
const riverBook = () => {
  if (visitBook?.lang !== locale()) {
    const en = locale() === 'en';
    visitBook = { lang: locale(), buy: parseChats(en ? enBookBuyers : zhBookBuyers), visit: parseChats(en ? enRiverVisits : zhRiverVisits) };
  }
  return visitBook;
};
const riverVisits = (): Chat[] => riverBook().visit;
/**
 * Neighbours in the bookshop (plan-2.0.md J33): while someone is in and it is quiet, now and then one comes in, has a
 * word with Uncle Page and buys a book off the shelf, which leaves its gap for a few days; with nothing for them there,
 * they browse and go. Paced as the flower shop's buyers are.
 */
async function tendBooks(quiet: boolean) {
  const now = Date.now();
  if (now - bookShop.synced > BOOKS_SYNC_MS) await syncBooks();
  // Out on his round (plan-2.0.md J37): nobody minds the shop, nobody comes in; back, the new cubby is on the shelf.
  if (keepRound()) return;
  // Friday evening's book club (J39): nobody else comes in while it meets.
  if (keepClub()) return;
  if (bookShop.round !== lastRound(towerClock.now())) drawShelf();
  if (!quiet || scene.hasGuest() || now - bookShop.cameAt < FIRST_BUYER_MS || now - bookShop.lastVisit < BUYER_EVERY_MS) return;
  const visit = nextBookVisit({ day: bookShop.day, hour: hourOf(scene.period, new Date().getHours()) }, bookShop.sales, shelfNow(), onLoan(bookShop.loans)?.book ?? null, collected().books);
  if (!visit) return;
  const { buy, visit: browse } = riverBook();
  const chat = visit.book
    ? pickOne(buy.filter((c) => c.guest === visit.who))
    : pickOne(browse.filter((c) => c.guest === visit.who && c.turns.some((t) => t.speaker === 'jianbo')));
  if (!chat) return;
  bookShop.lastVisit = now;
  bookShop.visiting = visit;
  const book = visit.book ? bookName(visit.book).title : '';
  void scene.guestVisit(visit.who, chat.turns.map((t) => ({ ...t, text: fill(t.text, { book }) })), async () => {
    await window.lamplight.sellBook(visit.who, visit.book);
    await syncBooks();
  });
}
const pickOne = <T>(list: T[]): T | undefined => list[Math.floor(Math.random() * list.length)];
let buyerBook: { lang: string; chats: Chat[] } | null = null;
const flowerBuyers = (): Chat[] => {
  if (buyerBook?.lang !== locale()) buyerBook = { lang: locale(), chats: parseChats(locale() === 'en' ? enFlowerBuyers : zhFlowerBuyers) };
  return buyerBook.chats;
};
/**
 * The bookshop's books (plan-2.0.md J13): the bookcase filled a cubby to each book list made, its catalogue, the one
 * book that can be at home, and Uncle Page coming round for it a week later.
 */
const bookShop: { day: string; cubbies: Cubby[]; loans: readonly Loan[]; sales: BookSale[]; synced: number; collecting: boolean; cameAt: number; lastVisit: number; visiting: { who: string; book: string | null } | null; round: string; guide: { title: string; want?: string } | null } = {
  day: '', cubbies: [], loans: [], sales: [], synced: 0, collecting: false, cameAt: 0, lastVisit: 0, visiting: null, round: '', guide: null,
};
/** The books Uncle Page brought back from his last round (plan-2.0.md J37): its day, and four not on the lists' shelf. */
const collected = (): { day: string; books: string[] } => {
  const day = lastRound(towerClock.now());
  return { day, books: collectedOn(day, new Set(bookShop.cubbies.flatMap((c) => c.books))) };
};
/** The shelf as it stands: the lists' cubbies, and the one he brought back. */
const shelfNow = (): Cubby[] => {
  const c = collected();
  return withCollected(bookShop.cubbies, c.day, c.books);
};
/** The bookcase drawn as the shelf stands, with a gap for the book at home and each sold and not back (J33). */
function drawShelf() {
  bookShop.round = lastRound(towerClock.now());
  const loan = onLoan(bookShop.loans);
  const away = new Set([...(loan ? [loan.book] : []), ...offShelf(bookShop.sales, bookShop.day)]);
  for (const [, r] of rooms) r.scene.bookcase?.setShelf(shelfNow().map((c) => c.books), away);
}
/**
 * Uncle Page goes out of the bookshop's door when his round starts, if he is in it, and comes back to his place once it
 * is over. True while he is out.
 */
function keepRound(): boolean {
  const out = roundNow() !== null;
  const at = scene.anchorOf('jianbo');
  if (out && at !== null && at !== 'door' && !scene.hasGuest()) void scene.walkTo('jianbo', 'door');
  if (!out && at === null) void scene.walkTo('jianbo', ACTORS.find((a) => a.id === 'jianbo')!.home);
  return out;
}
/** Back from the round today: the bookshop says what came in, the shops he stopped at that he came. */
const backToday = (): boolean => {
  const now = towerClock.now();
  return bookShop.cubbies.length > 0 && lastRound(now) === localDay(now);
};
/**
 * The book club (plan-2.0.md J39): Friday evening at the reading table, once a guide has been made. Who sits and who
 * talks are set by the shop's clock; the bookshop's scene is kept in step while it is the one shown. A line is said
 * once per beat in each visit to the shop.
 */
const club: { said: string; scene: CafeScene | null; you: { sat: number; asked: boolean } | null; answered: string } = { said: '', scene: null, you: null, answered: '' };
/** The guide's book, by the catalogue's name for it if it is one of the shop's. */
const clubGuideBook = (): { title: string | null } | null => {
  const g = bookShop.guide;
  if (!g) return null;
  const titles = Object.fromEntries(Object.entries(strings.ui.books.titles as Record<string, { title: string }>).map(([id, t]) => [id, t.title]));
  const { book, title } = clubBook(`${g.want ?? ''} ${g.title}`, titles);
  return { title: book ? bookName(book).title : title };
};
const clubTonight = () => (bookShop.guide ? clubBeat(towerClock.now()) : null);
/** Keeps the readers at the table in step with the evening. True while the club meets. */
function keepClub(): boolean {
  const beat = clubTonight();
  const table = scene.club;
  if (!table) return beat !== null;
  if (club.scene !== scene) {
    club.said = '';
    club.you = null;
  }
  club.scene = scene;
  if (!beat) {
    table.setStoolOpen(false);
    table.seat([], 0);
    return false;
  }
  const day = localDay(towerClock.now());
  const readers = clubReaders(day);
  table.seat(readers, beat.seated);
  // The empty stool (J42): open while they sit and talk; at good night you get up.
  table.setStoolOpen((beat.phase === 'open' || beat.phase === 'talk') && beat.seated === readers.length);
  if (!table.youSeated()) club.you = null;
  if (club.you && !club.you.asked && askNow(club.you.sat, beat)) askAtClub(day, readers);
  const key = `${day}/${beat.phase}/${beat.turn}`;
  if (key === club.said) return true;
  club.said = key;
  const C = strings.ui.club;
  if (beat.speaker === 'jianbo' && scene.anchorOf('jianbo') !== null) {
    const book = clubGuideBook()?.title;
    void stage.answer('jianbo', beat.phase === 'open' ? (book ? fill(C.open, { book }) : C.openAny) : C.close);
  } else if (typeof beat.speaker === 'number') {
    table.say(readers[beat.speaker], C.remarks[remarkOf(day, beat.speaker, beat.remark)]);
  }
  return true;
}
home.onClubReader = (id) => scene.club?.again(id, strings.ui.objects.guest[id]);
/** On the empty stool: sit down, or get up again. Asked about the book once a night. */
home.onClubStool = () => {
  const table = scene.club;
  const beat = clubTonight();
  if (!table || !beat) return;
  if (table.youSeated()) {
    table.standYou();
    club.you = null;
    return;
  }
  table.sitYou();
  if (table.youSeated()) club.you = { sat: beat.phase === 'talk' ? beat.turn : -1, asked: club.answered === localDay(towerClock.now()) };
};
/** The reader beside the stool asks whether you have read the book; your answer goes into the town record. */
function askAtClub(day: string, readers: GuestId[]) {
  const C = strings.ui.club;
  const book = clubGuideBook()?.title ?? null;
  const asker = readers[ASKER];
  club.you!.asked = true;
  const ask = book ? fill(C.ask, { book }) : C.askAny;
  scene.club?.say(asker, ask);
  showClubAsk(ask, (answer: ClubAnswer) => {
    club.answered = day;
    scene.club?.say(asker, C.replies[answer]);
    void window.lamplight.sitClub(answer, book);
  });
}
/** Where he is on his round, if he is out: only once a book list has the shelf going. */
const roundNow = () => (bookShop.cubbies.length ? roundAt(towerClock.now()) : null);
/** Looked at again this often while at home, so a new day brings Uncle Page round for the book that is due. */
const BOOKS_SYNC_MS = 60_000;
function applyBooks(state: ShopState) {
  bookShop.day = state.today;
  bookShop.cubbies = shelfOf(state.works.filter((w) => w.template === 'booklist'));
  // The latest book club guide (plan-2.0.md J39): the club reads its book.
  bookShop.guide = state.works.filter((w) => w.template === 'bookclub').sort((a, b) => b.date.localeCompare(a.date))[0] ?? null;
  bookShop.loans = state.town?.loans ?? [];
  bookShop.sales = readBookSales(state.town?.bookSales);
  bookShop.synced = Date.now();
  const loan = onLoan(bookShop.loans);
  drawShelf();
  home.lentBook?.set(loan ? { id: loan.book, title: bookName(loan.book).title } : null);
  // Looked at as often as the book at home, so the bouquet wilts and goes with the days.
  applyBouquet(state);
  applyOldMap(state);
  noticeLetter(state);
  home.guestbook?.show();
  home.onWallPicture = () => void showFramed(window.lamplight, localDay(towerClock.now()), () => void hangPicture());
  void hangPicture();
}
/**
 * Uncle Page's old map (plan-2.0.md J29): a piece for each chapter of the year told and each book list made, put
 * together on the reading table, then up on the bookshop's wall; and the town as it was, from the wall or the town map.
 */
const oldMap: { map: OldMap; earned: number[] } = { map: { placed: [] }, earned: [] };
function applyOldMap(state: ShopState) {
  oldMap.map = readOldMap(state.town?.oldmap);
  oldMap.earned = piecesEarned(state.town?.year?.length ?? 0, state.works.filter((w) => w.template === 'booklist').length);
  for (const [, r] of rooms) r.scene.oldMap?.set(mapDone(oldMap.map));
}
const oldMapOpen = () => !mapDone(oldMap.map) && oldMap.earned.length > 0;
function openOldMap() {
  showOldMapPuzzle(oldMap, async (piece) => {
    await window.lamplight.placeMapPiece(piece);
    applyOldMap(await window.lamplight.shopState());
    return oldMap.map;
  }, () => {
    if (scene.room === 'bookshop' && scene.anchorOf('jianbo') !== null) void stage.answer('jianbo', strings.ui.oldmap.hung);
  });
}
home.onOldMap = () => showOldTown();
/** The user's own picture on the home wall (plan-2.1.md K15): another each day, or the one pinned. */
async function hangPicture() {
  const at = hangingOn((await window.lamplight.desk()).framed, localDay(towerClock.now()));
  await home.wallPicture?.set(at && await window.lamplight.framedPicture(at.id));
}
window.addEventListener('framed', () => void hangPicture());
setInterval(() => void hangPicture(), 10 * 60_000);
/** The guestbook on the counter (plan-2.0.md J47), open at the latest day or at `page`. */
async function openGuestbook(page?: number) {
  showGuestbook(readGuestbook((await window.lamplight.shopState()).town?.guestbook), page);
}
home.onGuestbook = () => void openGuestbook();
async function syncBooks() {
  applyBooks(await window.lamplight.shopState());
}
function openCatalogue(page?: number) {
  showCatalogue({
    cubbies: shelfNow(), loans: bookShop.loans, sales: bookShop.sales, day: bookShop.day, page,
    onBorrow: async (book, at) => {
      await window.lamplight.borrowBook(book);
      await syncBooks();
      openCatalogue(at);
      if (scene.room !== 'bookshop' || scene.anchorOf('jianbo') === null) return;
      // The third, sixth and tenth book on the library card (plan-2.0.md J41): his word for it, in place of the usual.
      const mark = markOn(bookShop.loans.length);
      if (mark) return void stage.answer('jianbo', strings.ui.libcard.marks[String(mark) as keyof typeof strings.ui.libcard.marks]);
      const line = pickOne(ruleBook('bookshop').lines.lend ?? []);
      if (line) void stage.talk(line.bubbles.map((text) => ({ speaker: line.speaker, text })));
    },
  });
}
home.onLentBook = () => {
  const loan = onLoan(bookShop.loans);
  if (loan) openCatalogue(pageOf(shelfNow(), loan.book));
};
let loanBook: { lang: string; chats: Chat[] } | null = null;
const bookLoans = (): Chat[] => {
  if (loanBook?.lang !== locale()) loanBook = { lang: locale(), chats: parseChats(locale() === 'en' ? enBookLoans : zhBookLoans) };
  return loanBook.chats;
};
/** A week after the book went home, Uncle Page comes in for it once the shop is quiet, and takes it back. */
async function collectBook(quiet: boolean) {
  if (Date.now() - bookShop.synced > BOOKS_SYNC_MS) await syncBooks();
  const loan = onLoan(bookShop.loans);
  if (!loan || !isDue(loan, bookShop.day) || bookShop.collecting || !quiet || yearVisiting || scene.hasGuest()) return;
  if (document.querySelector('#ui > .card, #ui > form.card, .legal-backdrop')) return;
  const chat = pickOne(bookLoans().filter((c) => c.turns.every((t) => t.speaker === 'bookseller' || scene.anchorOf(t.speaker as ActorId) !== null)));
  if (!chat) return;
  bookShop.collecting = true;
  await scene.guestVisit('bookseller', chat.turns, async () => {
    await window.lamplight.returnBook();
    await syncBooks();
  });
  bookShop.collecting = false;
}
/**
 * A bunch of your own (plan-2.0.md J28): made up from today's stand on the flower card, one a day, and on the big table
 * at home until every stem is over. Clicked there, someone at home says what is in it and how it is doing.
 */
const bouquetHeld: { b: Bouquet | undefined; day: string; pressedGift?: string; sales: FlowerSale[] } = { b: undefined, day: '', sales: [] };
function applyBouquet(state: ShopState) {
  bouquetHeld.b = readBouquet(state.town?.bouquet);
  // What Fern might press for you (J40) goes by the stand as last read, before the flower shop has been looked in.
  bouquetHeld.pressedGift = state.town?.pressedGift;
  bouquetHeld.sales = state.town?.flowers ?? [];
  bouquetHeld.day = state.today;
  home.bouquet?.set(onTable(bouquetHeld.b, state.today), state.today);
  giftsHeld.list = readGifts(state.town?.gifts);
  applyGifts();
}
/**
 * The bouquets sent to neighbours (plan-2.0.md J32). Fern walks only with one sent while the shop has been open: the
 * moment it was sent here is kept, and one from before is on their counter already.
 */
const giftsHeld: { list: Gift[]; sentHere: Map<string, number>; timer: number } = { list: [], sentHere: new Map(), timer: 0 };
const giftKey = (g: Pick<Gift, 'to' | 'day'>) => `${g.to}|${g.day}`;
const giftsHere = (): Gift[] => giftsHeld.list.map((g) => ({ ...g, sent: giftsHeld.sentHere.get(giftKey(g)) ?? -Infinity }));
/** Each neighbour's counter as it is now, and a look again when the next one gets there. */
function applyGifts() {
  const now = Date.now();
  window.clearTimeout(giftsHeld.timer);
  for (const g of giftsHere()) if (!arrived(g, now)) giftsHeld.timer = window.setTimeout(applyGifts, arrivesAt(g) - now + 50);
  for (const to of RECIPIENTS) {
    const g = giftsHere().find((h) => h.to === to);
    const on = g && arrived(g, now) ? giftIn(giftsHeld.list, to, bouquetHeld.day) : null;
    rooms.get(GIFT_ROOM[to])?.scene.bouquet?.set(on, bouquetHeld.day);
  }
}
/** Walking into their shop once it has come: they say thank you, the once. True if they did. */
/**
 * Feeding the ducks (plan-2.0.md J35): Auntie Olive's bag of crusts, given the first time each day you go into the
 * bakery, hangs in the corner with the handfuls left; on the river street each click on the water scatters one there.
 */
const crusts: { bag: Crusts | null; today: string; turn: number } = { bag: null, today: '', turn: 0 };
const crustBag = el('div.crust-bag.paper', { role: 'status', hidden: true });
/**
 * The night market on the bridge (plan-2.0.md J19): what was taken home, one thing a festival, and the last of them
 * on the bookcase at home with its label.
 */
type MarketWords = {
  say: string; offer: string; take: string; leave: string; taken: string; holidays: Record<string, string>;
  stalls: Record<StallId, { name: string; thing: string; lines: string[]; holiday: Record<string, string>; home: string }>;
};
const marketWords = () => (strings.ui as unknown as { market: MarketWords }).market;
const market: { list: MarketBuy[] } = { list: [] };
function applyMarket(state: ShopState) {
  market.list = readMarket(state.town?.market);
  showKeepsake();
}
function showKeepsake() {
  const b = latestBuy(market.list);
  const M = marketWords();
  home.keepsake?.set(b, b ? fill(M.stalls[b.stall].home, { holiday: M.holidays[b.holiday] }) : null);
}
function applyCrusts(state: ShopState) {
  crusts.bag = readCrusts(state.town?.crusts);
  crusts.today = state.today;
  showCrusts();
}
function showCrusts() {
  const left = crustsLeft(crusts.bag, crusts.today);
  if (!crustBag.isConnected) layer().append(crustBag);
  crustBag.hidden = left === 0;
  crustBag.textContent = fill(strings.ui.ducks.bag, { left: String(left) });
}
/** In the bakery the first time today, with Auntie Olive in: she hands over the bag with a word. True if she did. */
function giveCrustsIn(room: RoomId): boolean {
  if (room !== 'bakery' || !crusts.today || givenToday(crusts.bag, crusts.today) || scene.anchorOf('guiyi') === null) return false;
  crusts.bag = { day: crusts.today, left: HANDFULS };
  showCrusts();
  void window.lamplight.takeCrusts().then(async (bag) => {
    if (bag) crusts.bag = bag;
    else applyCrusts(await window.lamplight.shopState());
    showCrusts();
  });
  // The day's weather first; on a fine day the season's word or a plain one, turn and turn about by the date.
  const G = strings.ui.ducks.give as Record<string, string | string[]>;
  const out = scene.outside();
  const sky = SKY_LINE[out.sky];
  // Her birthday's or the festival's own word comes after the bag: it is only said on coming in, and most days that is once.
  const words = stage.answer('guiyi', sky && typeof G[sky] === 'string' ? (G[sky] as string) : dayLine(G, [out.season], Number(crusts.today.slice(-2)) || 0));
  const { holiday, birthdays } = momentNow();
  if (holiday || birthdays?.length) void words.then(() => { if (scene.room === room && !scene.busyTalking('guiyi')) greetIn(room); });
  return true;
}
/** A handful scattered on the river street's water at `x`: the ducks that are out come for it, and the note says so. */
function scatterCrusts(x: number, say: (text: string) => void) {
  const D = strings.ui.ducks;
  const left = crustsLeft(crusts.bag, crusts.today);
  if (left === 0) return say(D.empty);
  const out = scene.outside();
  const ducks = duckCount(out, scene.period);
  // Nothing comes, and nothing is thrown away: on the ice, at night, in a storm.
  if (ducks === 0) return say(waterOf(out, scene.period) === 'ice' ? D.ice : scene.period === 'night' ? D.night : D.storm);
  street.river?.feed(x, ducks);
  // The ducks come quacking for them (plan-2.0.md J20).
  sfx('quack');
  crusts.bag = { day: crusts.today, left: left - 1 };
  showCrusts();
  void window.lamplight.scatterCrust();
  say(left === 1 ? D.last : dayLine(D.scatter as Record<string, string | string[]>, [SKY_LINE[out.sky] ?? null, out.season], crusts.turn++));
}
function thankFor(room: RoomId): boolean {
  const to = recipientIn(room);
  const g = to && giftIn(giftsHeld.list, to, bouquetHeld.day);
  if (!to || !g || g.thanked || !scene.bouquet?.shown || scene.anchorOf(KEEPER[to]) === null) return false;
  giftsHeld.list = giftsHeld.list.map((h) => (h.to === to ? { ...h, thanked: true } : h));
  void window.lamplight.thankGift(to);
  void stage.answer(KEEPER[to], strings.ui.gift.thanks[to]);
  return true;
}
/** The flowers in a bouquet, as said at the start of a line: "Roses and tulips". */
function flowersOf(b: Bouquet): string {
  const names = strings.ui.flowers.names as Record<string, string>;
  // The names are labels ("Peonies"); in the middle of a sentence they are not, and every line starts with them.
  const list = new Intl.ListFormat(locale(), { style: 'long', type: 'conjunction' }).format(b.stems.map((s) => names[s.flower].toLowerCase()));
  return list.charAt(0).toUpperCase() + list.slice(1);
}
function openBouquet() {
  const day = flowerShop.day;
  const today = arrangedToday(bouquetHeld.b, day) ? bouquetHeld.b! : null;
  const fern = () => scene.room === 'flowershop' && scene.anchorOf('fangjie') !== null;
  showBouquetCard({ day, can: pickable(day, flowerShop.sales), today, sent: sentToday(giftsHeld.list, day) }, async (flowers, vase) => {
    if (!(await window.lamplight.arrangeBouquet(flowers, vase))) return;
    applyBouquet(await window.lamplight.shopState());
    if (fern()) void stage.answer('fangjie', strings.ui.bouquet.said);
  }, async (flowers, vase, to: Recipient) => {
    if (!(await window.lamplight.sendBouquet(flowers, vase, to))) return;
    giftsHeld.sentHere.set(giftKey({ to, day }), Date.now());
    applyBouquet(await window.lamplight.shopState());
    // Fern says she will take it; anywhere else, whoever is about says she will.
    if (fern()) void stage.answer('fangjie', strings.ui.gift.said);
    else void stage.answer(STAFF.find((a) => scene.anchorOf(a) !== null) ?? 'adeng', strings.ui.gift.sent);
  });
}
home.onFlowers = () => showTodayFlowers({ day: flowerShop.day, vases: shelfOn(flowerShop.day, flowerShop.sales), sold: soldOn(flowerShop.day, flowerShop.sales) }, openBouquet);
home.onBouquet = () => {
  const b = scene.bouquet?.shown;
  if (!b) return;
  const flowers = flowersOf(b);
  // One sent to a neighbour: they say how it is doing (plan-2.0.md J32).
  const to = recipientIn(scene.room);
  if (to) return void stage.answer(KEEPER[to], fill(strings.ui.gift.look[to][bouquetLook(b, bouquetHeld.day)], { flowers }));
  const who = STAFF.find((a) => scene.anchorOf(a) !== null) ?? 'adeng';
  void stage.answer(who, fill(strings.ui.bouquet.home[bouquetLook(b, bouquetHeld.day)], { flowers }));
  // Every stem wilted (plan-2.0.md J40): it can be pressed into the town record, and the table cleared.
  if (pressable(bouquetHeld.b, bouquetHeld.day)) {
    showPressCard(bouquetHeld.b, bouquetHeld.day, async () => {
      if (!(await window.lamplight.pressBouquet())) return false;
      applyBouquet(await window.lamplight.shopState());
      return true;
    });
  }
};
/**
 * In the flower shop with Fern in, a kind on her stand wilting today and none given this week (J40): she presses a stem
 * of it for you, with a word. True if she does.
 */
function pressIn(room: RoomId): boolean {
  const day = bouquetHeld.day;
  const flower = room === 'flowershop' && day && scene.anchorOf('fangjie') !== null && giftDue(bouquetHeld.pressedGift, day) ? giftFlower(day, bouquetHeld.sales) : null;
  if (!flower) return false;
  bouquetHeld.pressedGift = day;
  void window.lamplight.fernPress().then((got) => {
    if (!got) return;
    const name = (strings.ui.flowers.names as Record<string, string>)[got];
    if (scene.anchorOf('fangjie') !== null) void stage.answer('fangjie', fill(strings.ui.pressed.fern, { flower: locale().startsWith('en') ? name.toLowerCase() : name }));
  });
  return true;
}
home.onFlowerCard = (i) => {
  const work = flowerShop.cards[i];
  if (work) void window.lamplight.openWork(work.id);
};

function talkInShop(quiet: boolean) {
  if (atHome() || !isKeptRoom(scene.room) || guide.showing) return;
  // Not over someone already talking, such as a keeper answering a click (J34): the line waits for a later turn.
  // Nor while a neighbour is in: said as they ask, it would take the place of the keeper's answer to them.
  if (scene.hasGuest() || ROOM_CREW[scene.room].some((a) => scene.busyTalking(a))) return;
  const line = shopTalk.next(Date.now(), quiet, [...(ruleBook(scene.room).lines.shop_idle ?? []), ...memoriesOf(ROOM_CREW[scene.room])], momentNow());
  if (line) void sayThere(line);
}
/** A word about something in the room is said beside it: the keeper goes over first, and at the board chalks something up. */
async function sayThere(line: Line) {
  const here = scene;
  // Even one who is there already: they may stand next to some other thing by the same wall (beside.ts).
  if (line.at && !here.reducedMotion && here.anchorOf(line.speaker) !== null) {
    const there = await here.walkTo(line.speaker, line.at, line.by);
    // Work or a visitor came in meanwhile, they were called to something else, or the user left.
    if (!there || scene !== here || running || here.hasGuest() || here.anchorOf(line.speaker) !== line.at) return;
  }
  if (line.at === 'board' && !line.by) {
    here.play(line.speaker, 'idle', 'pencil');
    window.setTimeout(() => { if (!running) here.play(line.speaker, 'idle'); }, WRITES_MS);
  }
  void sayLine(line);
}

// Now and then a neighbour drops in for a word while the shop is quiet; work sends them on their way.
const visits = new VisitPlanner(Date.now());
scene.onGuestIn = (id) => {
  void window.lamplight.markMet(id);
  // Come into the home shop, they write their line in the guestbook on the counter (plan-2.0.md J47).
  if (scene === home) void window.lamplight.signGuestbook(id);
};
const heardVisits = new Set<string>();
function dropIn(quiet: boolean) {
  const guest = visits.next(Date.now(), quiet && !scene.hasGuest(), scene.period, welcomeGuests(shopDays.made));
  if (guest) welcome(guest);
}
function welcome(guest: GuestId) {
  const present = (who: string) => scene.anchorOf(who as ActorId) !== null;
  const chat = pickVisit(ruleBook(home.room).chats, guest, scene.outside(), scene.period, present, heardVisits, { ...shopDays, tower: towerAt, lamps: tales.path.length, ferry: tales.ferry.length, feast: feasted, cinema: tales.cinema.length });
  if (chat) void scene.guestVisit(guest, chat.turns.map((t) => ({ ...t, text: fill(t.text, { lastWork: shopDays.lastWork ?? '' }) })));
}

// A new version (road-to-1.1.md A1): the postman brings the letter once the shop is quiet and nothing lies over it,
// at any hour. Sent away by work before he hands it over, he brings it again later.
let letter: UpdateOffer | null = null;
/** A card is up: what a neighbour brings waits, rather than taking its place. */
const cardUp = () => document.querySelector('#ui > .card, #ui > form.card, .legal-backdrop') !== null;
window.lamplight.onUpdate((offer) => { letter = offer; });
function bringLetter(quiet: boolean) {
  if (!letter || !quiet || scene.hasGuest() || cardUp()) return;
  const offer = letter;
  letter = null;
  let handed = false;
  void scene.guestVisit('postman', [{ speaker: 'postman', text: strings.ui.update.postman }, { speaker: 'adeng', text: strings.ui.update.thanks }], () => {
    if (cardUp()) return false;
    handed = true;
    showUpdateLetter(offer, () => void fetchUpdate());
  }).then(() => { if (!handed) letter ??= offer; });
}
/** "Update": Adeng goes to fetch it, and says when it is in hand (it goes in when the shop closes). */
async function fetchUpdate() {
  greet(strings.ui.update.fetching);
  // The first line has its time even when the version is in hand at once.
  const [fetched] = await Promise.all([window.lamplight.downloadUpdate(), wait(GREET_MS)]);
  greet(fetched ? strings.ui.update.ready : strings.ui.update.failed);
}

// Out in the garden people say something about what they are doing, heard while you look out there.
const gardenTalk = new GardenTalk(Date.now());
function talkInGarden() {
  const now = Date.now();
  if (scene.view !== 'garden') return;
  const say = gardenTalk.next(now, ruleBook(home.room).lines.garden ?? [], scene.gardenVisitors(), scene.outside().sky);
  if (!say) return;
  // Whoever comes back in leaves what they were saying out there (CafeScene clears it).
  const hush = () => scene.isInGarden(say.actor) && scene.say(say.actor, null);
  if (!say.line) {
    scene.say(say.actor, null, 'zzz');
    setTimeout(hush, 2500);
    return;
  }
  const bubbles = say.line.bubbles;
  void (async () => {
    for (const text of bubbles) {
      if (!scene.isInGarden(say.actor)) break;
      scene.say(say.actor, text);
      await new Promise((r) => setTimeout(r, 2000 + 150 * [...text].length));
    }
    hush();
  })();
}
scene.onView = (v) => {
  document.body.classList.toggle('garden-view', v === 'garden');
  // Looking out: someone out there says something soon, instead of after a long silence.
  if (v === 'garden') gardenTalk.soon(Date.now());
};

// Long commissions: now and then Adeng says how far along it is (from the blackboard).
let runStartedAt = 0;
let runBudget = 0;
/** What was handed over for the commission under way, for the table to tell. */
let runMaterials: string[] = [];
let progressSaidAt: number | undefined;
let progressCount = 0;
function sayProgress() {
  const now = Date.now();
  // Said in the room of the first round under way, by whoever leads there: Adeng at home, a shop's own person (D3).
  const at = rooms.get(roomOfRun(live()[0]?.run)) ?? { scene, stage };
  const voice: ActorId = isScene(at.scene.room) ? 'adeng' : ROOM_CREW[at.scene.room][ROOM_CREW[at.scene.room].length - 1];
  if (!progressDue(runStartedAt, progressSaidAt, now) || at.scene.busyTalking(voice)) return;
  const lines = ruleBook(at.scene.room).lines.progress ?? [];
  const k = progressCount % Math.max(1, lines.length);
  const { done, left, doing } = at.stage.progress();
  const vars: Record<string, string> = { minutes: String(Math.round((now - runStartedAt) / 60_000)), done: String(done), left: String(left) };
  if (doing) vars.doing = doing;
  // Take the lines in turn; one that can't be filled (nothing under way) passes to the next.
  const picked = pickLine([...lines.slice(k), ...lines.slice(0, k)], [], vars);
  const turns = picked?.map((t) => ({ ...t, speaker: t.speaker === 'adeng' ? voice : t.speaker })).filter((t) => t.speaker === voice);
  if (!turns?.length) return;
  progressSaidAt = now;
  progressCount++;
  void at.stage.talk(turns);
}

// A meeting about one round: the bell on the counter calls one about the first under way, at the big table; a project's
// card on the board calls one about that project's round, at the blackboard (road-to-1.2.md B9). Its crew comes over:
// everyone in the shop but whoever works for another round, who carry on. What the user says goes to that round, and
// the crew at the meeting does not move for the work while it lasts. One meeting at a time.
let meetingOpen = false;
let meetingCount = 0;
/** A line said at the meeting, by those at it; Adeng's lines are said by the crew's lead. */
function sayFrom(group: string, k = 0, crew: ActorId[] = STAFF, lead: ActorId = 'adeng') {
  const lines = ruleBook(scene.room).lines[group] ?? [];
  const turns = pickLine([...lines.slice(k % Math.max(1, lines.length)), ...lines.slice(0, k % Math.max(1, lines.length))], [], {});
  const voiced = (turns ?? []).map((t) => ({ ...t, speaker: t.speaker === 'adeng' ? lead : t.speaker }));
  const present = voiced.filter((t, i) => crew.includes(t.speaker) && scene.anchorOf(t.speaker) !== null && voiced.findIndex((x) => x.speaker === t.speaker) === i);
  return present.length ? stage.talk(present) : Promise.resolve();
}
async function meeting(run = live()[0]?.run, place: AnchorId = 'table') {
  const about = live().find((r) => r.run === run);
  if (!about || meetingOpen) return;
  scene.setHint('bell', false);
  meetingOpen = true;
  sfx('ding');
  const lead = stage.leadOf(about.run);
  const here = STAFF.filter((a) => scene.anchorOf(a) !== null && (stage.crewOf(a) ?? about.run) === about.run);
  stage.holdStill(here);
  const before = new Map(here.map((a) => [a, scene.anchorOf(a)!]));
  // Qingdai's crew meets on her side of the blackboard: whoever joins it takes the second crew's places for the meeting.
  if (lead === 'qingdai') for (const a of here) if (stage.crewOf(a) === undefined) scene.setCrew(a, null, true);
  void sayFrom('meeting_call', meetingCount, here, lead);
  // The card opens straight away; the crew gathers meanwhile.
  const gathered = Promise.all(here.map((a) => scene.walkTo(a, place)));
  const files: Material[] = [];
  const note = await showMeeting(current?.avatar, stage.together || place === 'board' ? about.project.title : undefined, lead, { api: window.lamplight, items: files });
  await gathered;
  const heard = note ? await window.lamplight.addNote(note, about.run, files.map((m) => m.path)) : false;
  if (note) void sayFrom(heard ? 'meeting_heard' : 'meeting_late', meetingCount, here, lead);
  meetingCount++;
  stage.carryOn();
  stage.redress();
  // Whoever no command has sent elsewhere goes back to where they were.
  for (const [a, spot] of before) if (scene.anchorOf(a) === place && spot !== place) void scene.walkTo(a, spot);
  meetingOpen = false;
}
scene.onBellClick = () => void meeting();
onProjectMeet((row) => {
  const r = live().find((x) => x.project.id === row.id || x.run === row.id);
  if (r) void meeting(r.run, 'board');
});

// Frame pacing: 30 a second while anything is going on, 15 once the shop has been quiet for a while; 20 and 10 to save power.
let lastInput = Date.now();
for (const type of ['pointerdown', 'pointermove', 'keydown', 'wheel']) window.addEventListener(type, () => { lastInput = Date.now(); }, { passive: true, capture: true });
const pace = () => {
  const fps = framesPerSecond({ busy: running !== null, sinceInputMs: Date.now() - lastInput, saving: current?.powerSaving });
  if (game.loop.fpsLimit !== fps) applyFps(game.loop as unknown as Loop, fps);
};
setInterval(pace, 5000);

// Out of sight (minimized, or hidden to the tray) the stage skips the acting; back in view, it is up to date.
const syncVisibility = () => { for (const r of rooms.values()) r.stage.catchingUp = document.hidden; };
document.addEventListener('visibilitychange', syncVisibility);
// A member of staff with a chapter of their own story waiting tells it (plan-1.9.md I1); anyone else shows their card.
// The year's chapter comes before someone's own (plan-2.0.md J7).
scene.onActorClick = (actor) => (actor === 'cat' ? void openCat() : yearTeller() === actor ? hearYear()
  : isStaffTeller(actor) && staffChapter(actor) !== null ? hearStaffStory(actor) : showActorCard(actor, stage.actorInfo(actor), view.detailed));
scene.onSound = sfx;
// Lines from a replay (the trial) are marked in the caption log, so they never pass for real work.
scene.onSay = (who, text) => recordLine(who, replaying ? text + strings.ui.replayTag : text);
scene.onStreet = (open) => document.body.classList.toggle('street-open', open);
// The colours of a season (plan-1.7.md G2): someone says so when one goes up in its season, or the season turns to it.
function sayInSeason() {
  const turns = pickLine(ruleBook(scene.room).lines.furnish_in_season ?? [], [`season_${scene.outside().season}`], {});
  if (turns) void stage.talk(turns);
}
scene.onSeasonTurn = (season) => {
  const room = scene.room;
  if (current && isScene(room) && inSeason(current.furnish[room], season)) sayInSeason();
};

// Decisions from the main process: show the dialog or serious card, send the answer back.
// One at a time, in the order they came, so two cards never sit on top of each other.
let decisions = Promise.resolve();
/** Requests a paired phone answered first (E4); one still in the queue is never shown. */
const answeredOnPhone = new Set<string>();
window.lamplight.onDecisionSettled(({ id }) => {
  answeredOnPhone.add(id);
  dismissDecision(id);
});
window.lamplight.onDecision((req) => {
  // A question from a shop out of sight (D3): its front lights up on the toolbar until it is answered or gone into.
  const from = roomOfRun(req.run);
  if (from !== scene.room) setCalling(from);
  decisions = decisions.then(async () => {
    // In a street shop its own person asks (D3).
    const asker = isScene(from) ? undefined : ROOM_CREW[from][ROOM_CREW[from].length - 1];
    const choice = answeredOnPhone.has(req.id) ? '' : await showDecision(req, live().length > 1, asker);
    setCalling(null, from);
    if (answeredOnPhone.delete(req.id)) return recordLine(askerOf(req, asker), sentences(req.title, strings.ui.lan.answeredOnPhone));
    await window.lamplight.answerDecision({ id: req.id, choice });
  }).catch((e) => append(`decision failed: ${e}`));
});
// What the shop has gathered with the user, and the works shelf; refreshed whenever a commission comes back.
/** `bean`: the works Bean has been on (plan-1.9.md I2), which set their stage. */
let shopDays: { done: number; bean: number; told: Set<string>; made: Made; lastWork?: string; town: TownCounts; bonds?: Record<string, number> } = { done: 0, bean: 0, told: new Set(), made: {}, town: townCounts({ done: 0 }, homeScene()) };
/** What the town has grown (road-to-1.4.md D5): the street and its inset in every room, and a shop's own pieces inside it. */
function showTownIn(room: RoomId, at: CafeScene) {
  at.setTown(shopDays.town);
  at.tales.show(leftBehind(tales.stories), at.reducedMotion);
  if (isStreetShop(room)) at.growth.setGrown(roomGrown(room, shopDays.town.shops[room], shopDays.made).map((id) => `${room}-${id}`));
}
/** How many works were on the shelf before this result came back (the shelf only shows from the first). */
let worksKept = 0;
/** `justFinished`: a work has just come back, so the apprentice it brings walks in rather than simply being there. */
async function refreshShop(fresh: GrowthId[] = [], justFinished = false) {
  const state = await window.lamplight.shopState();
  // The scene builds its props on its first frame; wait for it when the shop has only just opened.
  while (!home.growth) await new Promise((r) => setTimeout(r, 100));
  home.growth.setGrown(state.grown.map((g) => g.id), fresh);
  applyBooks(state);
  applyCrusts(state);
  applyMarket(state);
  home.growth.setWorks(state.works.map((w) => w.icon));
  home.garden.setWorksDone(state.done);
  homeStage.setApprentice(apprenticeHere(state.done), justFinished && apprenticeNews(shopDays.done, state.done));
  const stage = apprenticeStage(state.crew.xiaodou);
  setApprenticeStage(stage);
  home.setApprenticeLook(stage);
  shopDays = { done: state.done, bean: state.crew.xiaodou, told: new Set(state.told), made: madeOf(state.works), lastWork: ((w) => w && shortWork(w.title))(state.works.find((w) => !w.hushed)), town: townCounts(state, homeScene()), bonds: state.bonds };
  memories = memoryLines(memoryBook, state.recall as Record<string, Recalled[]>, locale());
  chatter.reload(ruleBook(home.room).chats, mutters());
  street.setTown(shopDays.town);
  tellAbout(state);
  showTownIn(home.room, home);
  for (const [room, built] of rooms) showTownIn(room, built.scene);
  worksKept = state.works.length;
  const projects = await window.lamplight.projectBoard();
  projectsKept = projects.length;
  renderPins(projects);
}
/**
 * The neighbours' stories (road-to-1.4.md D4): who has a chapter waiting, by the shop's clock, stands out on the street
 * with a bubble; what the chapters told have left stands there too, or for Auntie Olive and Pip hangs in their shops
 * (plan-1.6.md F4). Nothing else says a chapter is waiting.
 */
let tales: { stories: Stories; done: number; today: string; staff: StaffStories; crew?: Record<Staffer, number>; year: YearDays; band: YearDays; path: YearDays; ferry: YearDays; cinema: YearDays; concerts: ConcertHeard[] } = { stories: {}, done: 0, today: '', staff: {}, year: [], band: [], path: [], ferry: [], cinema: [], concerts: [] };
function tellAbout(state: { done: number; today: string; crew?: Record<Staffer, number>; town?: { fed?: Fed; stories: Stories; staff?: StaffStories; year?: YearDays; band?: YearDays; path?: YearDays; ferry?: YearDays; cinema?: YearDays; lit?: { n: number; day: string }; concerts?: ConcertHeard[]; finds?: Found[]; bank?: BankDay; birds?: Seen[] } }) {
  tales = { stories: state.town?.stories ?? {}, done: state.done, today: state.today, staff: state.town?.staff ?? {}, crew: state.crew, year: state.town?.year ?? [], band: state.town?.band ?? [], path: state.town?.path ?? [], ferry: state.town?.ferry ?? [], cinema: state.town?.cinema ?? [], concerts: readConcerts(state.town?.concerts) };
  syncTower(yearTower(tales.year));
  syncBand(bandLook(tales.band.length));
  syncPathLamps(tales.path.length);
  syncFerry(tales.ferry.length);
  syncCinema(tales.cinema.length);
  litOn = state.town?.lit?.day ?? litOn;
  for (const b of readBirds(state.town?.birds)) knownBirds.add(b.id);
  fedBirds = readFed(state.town?.fed) ?? fedBirds;
  Object.assign(bank, { finds: readFound(state.town?.finds), kept: state.town?.bank, day: '' });
  layBank();
  nudgeYear();
  street.setStories(waiting(tales.stories, tales.done, tales.today), leftBehind(tales.stories));
  for (const [, built] of rooms) built.scene.tales.show(leftBehind(tales.stories), built.scene.reducedMotion);
  nudgeStaff();
}
/** The staff's own stories (plan-1.9.md I1): the chapter someone has waiting today, or null. */
/** The ferry goes to and fro once its year is told (plan-2.1.md K301). */
const ferryRuns = () => tales.ferry.length >= FERRY_TELLERS.length;
const openFarCards = () => void showFarCards(window.lamplight, localDay(new Date()), ferryRuns());
const staffChapter = (who: StaffTeller) => (tales.crew ? nextStaffChapter(who, tales.staff, tales.crew, tales.today) : null);
/** Whoever has a chapter waiting shows a note over their head, in whichever room they are in. */
function nudgeStaff() {
  if (!tales.crew) return;
  const ready = staffWaiting(tales.staff, tales.crew, tales.today);
  for (const [room, built] of rooms) for (const who of ready) if (ROOM_CREW[room].includes(who) && !built.scene.busyTalking(who) && !built.scene.isSaying(who, '')) built.scene.say(who, '', 'note');
}
/**
 * The year's story (plan-2.0.md J7): the chapter waiting today and who tells it. A neighbour comes into the home shop
 * and hands it over; one of the staff waits with a note over their head until clicked. Each told mends the tower on.
 */
/** Set by the debug switch: no chapter comes while it is, for the scenarios that are about something else. */
let yearHeld = false;
/** The second year's chapters (plan-2.1.md K6) come the same way once the first year's are all told. */
const yearChapter = (): { story: YearStory; n: number } | null => {
  if (yearHeld) return null;
  const first = nextYearChapter(tales.year, tales.done, tales.today);
  if (first !== null) return { story: 'year', n: first };
  const second = nextBandChapter(tales.year, tales.band, tales.done, tales.today);
  if (second !== null) return { story: 'band', n: second };
  // And the third year's (K243) after the second's.
  const third = nextLampChapter(tales.band, tales.path, tales.done, tales.today);
  if (third !== null) return { story: 'path', n: third };
  // And the fourth year's (K284) after the third's.
  const fourth = nextFerryChapter(tales.path, tales.ferry, tales.done, tales.today);
  if (fourth !== null) return { story: 'ferry', n: fourth };
  // And the fifth year's (K376) after the fourth's.
  const fifth = nextCinemaChapter(tales.ferry, tales.cinema, tales.done, tales.today);
  return fifth === null ? null : { story: 'cinema', n: fifth };
};
const yearTeller = (): YearTeller | null => { const c = yearChapter(); return c && STORY_TELLERS[c.story][c.n - 1]; };
function hearYear() {
  const chapter = yearChapter();
  if (chapter === null) return;
  const who = STORY_TELLERS[chapter.story][chapter.n - 1];
  for (const [, built] of rooms) if (!isVisitingTeller(who) && built.scene.isSaying(who as ActorId, '')) built.scene.say(who as ActorId, null);
  showYearChapter(chapter.story, chapter.n, () => void (chapter.story === 'cinema' ? window.lamplight.tellCinema() : chapter.story === 'ferry' ? window.lamplight.tellFerry() : chapter.story === 'path' ? window.lamplight.tellLamps() : chapter.story === 'band' ? window.lamplight.tellBand() : window.lamplight.tellYear()).then(async () => tellAbout(await window.lamplight.shopState())));
}
/** One of the staff with the year's chapter shows a note over their head, wherever they are. */
function nudgeYear() {
  const who = yearTeller();
  if (!who || isVisitingTeller(who)) return;
  for (const [room, built] of rooms) if (ROOM_CREW[room].includes(who) && !built.scene.busyTalking(who) && !built.scene.isSaying(who, '')) built.scene.say(who, '', 'note');
}
/**
 * A neighbour with the year's chapter comes in once the home shop is quiet, and hands it over at the counter: only
 * while you are in the shop to see them, not out on the street. Gone out or reading something else by the time they reach
 * the counter, you find them back another time.
 */
let yearVisiting = false;
const canHandYear = () => atHome() && !document.body.classList.contains('outside') && !cardUp();
function bringYear(quiet: boolean) {
  const who = yearTeller();
  if (!who || !isVisitingTeller(who) || yearVisiting || !quiet || !canHandYear() || scene.hasGuest()) return;
  yearVisiting = true;
  const chapter = yearChapter()!;
  void scene.guestVisit(who, [{ speaker: who, text: yearOpening(chapter.story, chapter.n) }], () => canHandYear() && hearYear()).then(() => { yearVisiting = false; });
}
/** How far the tower is mended, as the year's chapters say; the first time quietly, after that with a word at home. */
let towerSynced = false;
/** Set by the debug switch (J6): the year leaves the tower alone while it is. */
let towerPinned = false;
function syncTower(stage: TowerStage) {
  if (towerPinned) return;
  if (towerSynced) return setTower(stage);
  towerSynced = true;
  towerAt = stage;
  street.setTower(stage);
}
/** What was last put out for the birds (plan-2.1.md K126). */
let fedBirds: Fed | null = null;
/** The birds you can tell (plan-2.1.md K9), and the visits already counted. */
const knownBirds = new Set<string>();
const birdsMet = new Set<string>();
/** What the river has left on the bank (plan-2.1.md K8): laid out once a day, without what was picked up already. */
const bank: { finds: Found[]; kept?: BankDay; day: string } = { finds: [], day: '' };
function layBank() {
  const now = towerClock.now();
  const day = localDay(now);
  if (bank.day === day) return;
  bank.day = day;
  const before = skyOn(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 12));
  const taken = takenOn(bank.kept, day);
  street.setBank(bankOn(day, { season: seasonOf(now), rained: before === 'rain' || before === 'storm', festival: scene.outside().holiday !== null }).filter((l) => !taken.includes(l.spot)));
}
setInterval(layBank, 60_000);
/** How far the stage by the river is built (plan-2.1.md K6); the first time quietly, after that with a word at home. */
let bandAt: BandLook = 'none';
let bandSynced = false;
function syncBand(look: BandLook) {
  const news = bandSynced ? bandNews(bandAt, look) : null;
  bandSynced = true;
  bandAt = look;
  street.setBandLook(look);
  if (news) sayOnce(news, TOWER_LINE_DELAY_MS);
}
/** The lamps along the river path (plan-2.1.md K243): the first and the last one have a word at home. */
let lampsUp: number | null = null;
/** The day you last took the matches (K250), as the save has it, or since. */
let litOn = '';
function syncPathLamps(up: number) {
  const news = lampsUp === null || up <= lampsUp ? null : up === 1 ? 'path_first' : up === LAMP_TELLERS.length ? 'path_all' : null;
  lampsUp = up;
  street.setPathLamps(up);
  if (news) sayOnce(news, TOWER_LINE_DELAY_MS);
}
/** The old ferry (plan-2.1.md K284): the same, for the day it was found and the day it ran again. */
let ferryTold: number | null = null;
function syncFerry(told: number) {
  const news = ferryTold === null || told <= ferryTold ? null : told === 1 ? 'ferry_first' : told === FERRY_TELLERS.length ? 'ferry_all' : null;
  ferryTold = told;
  street.setFerry(told);
  if (news) sayOnce(news, TOWER_LINE_DELAY_MS);
}
/** The picture show on the bank (plan-2.1.md K376): the same, for the day the box came and the first film. */
let cinemaTold: number | null = null;
function syncCinema(told: number) {
  const news = cinemaTold === null || told <= cinemaTold ? null : told === 1 ? 'cinema_first' : told === CINEMA_TELLERS.length ? 'cinema_all' : null;
  cinemaTold = told;
  street.setCinema(told);
  if (news) sayOnce(news, TOWER_LINE_DELAY_MS);
}
/** What the band is playing on a Saturday evening, by the shop's clock; null when it is not out. */
const TUNE_MS = Object.fromEntries(TUNE_IDS.map((t) => [t, tuneMs(t)])) as Record<TuneId, number>;
/** One's own tune, when the band has been asked to play it (plan-2.1.md K328): every fifth in the evening. */
let bandOwn: MyTune | null = null;
const concertNow = () => {
  const now = towerClock.now();
  if (!concertOn(bandAt, now, scene.outside().sky === 'storm')) return null;
  const at = playingAt(now);
  const own = bandOwn && at.turn % 5 === 4 ? bandOwn : null;
  return { ...at, own, playing: own ? at.ms < score(asTune({ ...own, by: 'band' })).seconds * 1000 : at.ms < TUNE_MS[at.tune] };
};
street.concert = concertNow;
let concertSaidOn = '';
/** The band is heard out on the street, nearer on the river side, and faintly in the river shops. */
setInterval(() => {
  const c = concertNow();
  const where = hearingFrom();
  const level = 'street' in where ? (where.street === 'river' ? 1 : 0.35) : RIVER_ROOMS.includes(where.room) ? 0.25 : 0;
  if (c?.playing && level > 0) hearBand(c.own ? `own:${c.own.id}` : c.tune, c.ms, level, c.own ? asTune({ ...c.own, by: 'band' }) : undefined);
  else leaveBand();
  const day = localDay(towerClock.now());
  if (c && 'room' in where && where.room === home.room && concertSaidOn !== day) {
    concertSaidOn = day;
    sayOnce('band_concert', CHIME_LINE_DELAY_MS);
  }
}, 500);
/** Sit down on the bench and listen: the view goes to the stage, and the evening is written down once. */
function openConcert(say: (text: string) => void) {
  const c = concertNow();
  if (!c) return;
  const day = localDay(towerClock.now());
  showConcert({ tune: c.tune, own: c.own?.name, turn: c.turn, list: program(towerClock.now()), heard: tales.concerts.some((h) => h.day === day) }, () => {
    street.travelToX(RIVER.x + BANDSTAND.x + BANDSTAND.w / 2);
    const said = strings.ui.concert.said;
    say(said[c.turn % said.length]);
    void window.lamplight.hearConcert(c.tune).then(async (first) => { if (first) tellAbout(await window.lamplight.shopState()); });
  });
}
function hearStaffStory(who: StaffTeller) {
  const chapter = staffChapter(who);
  if (chapter === null) return;
  for (const [, built] of rooms) if (built.scene.isSaying(who, '')) built.scene.say(who, null);
  showStaffStory(who, chapter, () => void window.lamplight.tellStaffStory(who).then(async () => tellAbout(await window.lamplight.shopState())));
}
/** A waiting neighbour was clicked: the chapter on a card, written down as told once the card is closed. */
function hearStory(who: Teller) {
  const chapter = nextChapter(who, tales.stories, tales.done, tales.today);
  if (chapter === null) return;
  showStory(who, chapter, () => void window.lamplight.tellStory(who).then(async () => tellAbout(await window.lamplight.shopState())));
}
/** How many projects there are: with any, the blackboard doubles as the project board when nothing is chalked on it. */
let projectsKept = 0;
/** Something new in the shop: someone says a word about it. */
function noticeGrowth(ids: GrowthId[]) {
  const id = ids.at(-1);
  if (id) sayOnce(`grow_${id}`, GROWTH_LINE_DELAY_MS);
}
const GROWTH_LINE_DELAY_MS = 4000;
/** After anything new in the home shop has had its word: what grew in the town (D5). */
const TOWN_LINE_DELAY_MS = 7000;
/** After anything new in the shop has had its word. */
const BEDS_LINE_DELAY_MS = 10_000;
/** After the apprentice has walked in from the street. */
const APPRENTICE_LINE_DELAY_MS = 7000;
const ONCE_RETRY_MS = 2_000;
function noticeBeds(news: ReturnType<typeof bedNews>) {
  if (news) sayOnce(`grow_${news}`, BEDS_LINE_DELAY_MS);
}
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
/** On the rounds (shared/route.ts) the thing opens once you stand by it, and after this long at the latest. */
const CALL_WAIT_MS = 2200;

/**
 * The old clock tower on the river street (plan-2.0.md J6): the year's story mends it (J7); until then it stands as the
 * debug switch sets it. Once lit it strikes the hour by day, louder the nearer you are, and at home someone remarks on
 * the first chime of the day. `towerClock` is the shop's clock, which the scenarios can set.
 */
const towerClock = { now: () => new Date() };
let towerAt: TowerStage = towerStage(0);
let lastStruck = '';
let chimeSaidOn = '';
/** Every chime struck, for the scenarios. */
const chimes: { at: string; strokes: number; level: number }[] = [];
/** The bell swings where you can see it, if you are up in the tower when it strikes (plan-2.0.md J17). */
let onStrike = (_strokes: number) => {};
/** Where the bell is heard from: the room you are in, or the street, once you are out (openShop). */
let hearingFrom = (): Parameters<typeof chimeLevel>[0] => ({ room: scene.room });
/** After the bell's last stroke has died away. */
const CHIME_LINE_DELAY_MS = 8000;
/** After whatever else was new has had its word. */
const TOWER_LINE_DELAY_MS = 9000;
const STRIKE_CHECK_MS = 15_000;
/**
 * The step the tower has just been mended to, waiting to be played out on the street (plan-2.0.md J22) the next time you
 * are out there; the street keeps the old look till then. Not with the tower pinned by the debug switch, nor with less
 * motion asked for, nor once told.
 */
let showWaiting: Show | null = null;
let onTowerStep = () => {};
/** The scenes played, and whether each was cut short; what the line along the bottom says. For the scenarios. */
const shows: { show: Show; cut: boolean }[] = [];
let showCaption = (): string | null => null;
/** The pictures taken this run, and a way to take what is owed now; for the scenarios. */
const photos: string[] = [];
const albumDebug = { take: async () => {} };
function setTower(stage: TowerStage) {
  const news = towerNews(towerAt, stage);
  const show = towerPinned ? null : showFor(towerAt, stage);
  towerAt = stage;
  if (show && !shopDays.told.has(showTold(show)) && !scene.reducedMotion) {
    showWaiting = show;
    onTowerStep();
  } else street.setTower(stage);
  if (news) sayOnce(news, TOWER_LINE_DELAY_MS);
}
function strikeHour() {
  const now = towerClock.now();
  const strokes = strokesAt(now, towerAt);
  const at = chimeKey(now);
  if (!strokes || at === lastStruck) return;
  lastStruck = at;
  const where = hearingFrom();
  const level = chimeLevel(where);
  chime(strokes, level, true);
  chimes.push({ at, strokes, level });
  onStrike(strokes);
  const day = localDay(now);
  if ('room' in where && where.room === home.room && chimeSaidOn !== day) {
    chimeSaidOn = day;
    sayOnce('tower_chime', CHIME_LINE_DELAY_MS);
  }
}
setInterval(strikeHour, STRIKE_CHECK_MS);
/** A firework over the river (plan-2.0.md J45): heard only out in the town, nearer on the river street. */
function hearFirework(name: 'whistle' | 'boom') {
  const where = hearingFrom();
  if (!('street' in where)) return;
  const level = chimeLevel(where);
  sfx(name, level);
  fireworksHeard[name === 'whistle' ? 'whistles' : 'booms']++;
  fireworksHeard.level = level;
}
/** The town's shells on New Year's night, by the wall clock as FireworksView draws them: each whistles up, then booms. */
let fireworksHeardTo = Date.now();
setInterval(() => {
  const now = Date.now();
  const from = fireworksHeardTo;
  fireworksHeardTo = now;
  if (!fireworksOn(scene.outside().holiday, scene.period)) return;
  scheduled(from, now).forEach(() => hearFirework('whistle'));
  scheduled(from - FIREWORKS.riseMs, now - FIREWORKS.riseMs).forEach(() => hearFirework('boom'));
}, 200);
/** Once a year, whenever the shop is opened that day or is still open when the day comes. */
let birthdayWaiting = '';
async function noticeBirthday() {
  const { works, done, told } = await window.lamplight.shopState();
  const age = birthdayToday(works, done);
  // The cake stays out all day (plan-1.7.md G3), however often the shop is opened.
  scene.setCake(age > 0);
  const key = `birthday_${age}`;
  if (!age || told.includes(key) || birthdayWaiting === key) return;
  birthdayWaiting = key;
  // Counted as said only once it has been: a shop closed before then says it the next time.
  sayOnce('grow_birthday', BEDS_LINE_DELAY_MS, () => void window.lamplight.markTold(key));
  sayRound('anniversary');
}
let today = localDay(new Date());
setInterval(() => {
  if (localDay(new Date()) === today) return;
  today = localDay(new Date());
  void noticeBirthday();
}, 60_000);
/** The lines still to be said, one at a time; forgetting everything takes them back. */
let onceLines: Promise<unknown> = Promise.resolve();
let forgotten = 0;
/** A word from each one who is in, in turn, after the lines before it (the shop's anniversary, plan-1.7.md G3). */
function sayRound(group: string) {
  onceLines = onceLines.then(async () => {
    const turns = (ruleBook(home.room).lines[group] ?? [])
      .filter((l) => scene.anchorOf(l.speaker) !== null)
      .flatMap((l) => l.bubbles.map((text) => ({ speaker: l.speaker, text })));
    if (turns.length) await stage.talk(turns);
  });
}
/** Said only once in the life of the shop, so it waits until someone is in the room to hear it, nothing lies over the shop, and the speaker is there and free. */
function sayOnce(line: string, delay: number, said?: () => void, vars: Record<string, string> = {}) {
  const due = Date.now() + delay;
  const asked = forgotten;
  onceLines = onceLines.then(async () => {
    await wait(due - Date.now());
    while (asked === forgotten) {
      const turns = pickLine(ruleBook(home.room).lines.grow ?? [], [line], vars) ?? [];
      const unheard = document.hidden || scene.view !== 'shop' || document.querySelector('#ui > .card, #ui > form.card, .backdrop, .legal-backdrop');
      if (!unheard && turns.every((t) => scene.anchorOf(t.speaker) !== null && !scene.busyTalking(t.speaker))) {
        said?.();
        return stage.talk(turns);
      }
      await wait(ONCE_RETRY_MS);
    }
  });
}
/** Work with your own hands (plan-2.1.md K65): what the corner of a shop opens on the second click, after its keeper's word. */
const HANDIWORK: Partial<Record<RoomId, () => Promise<void>>> = {
  workshop: async () => showWires(window.lamplight, readHandiwork((await window.lamplight.shopState()).town?.handiwork)),
  post: async () => showSorting(window.lamplight, readHandiwork((await window.lamplight.shopState()).town?.handiwork)),
  bakery: async () => showBake(window.lamplight, readHandiwork((await window.lamplight.shopState()).town?.handiwork)),
};
/** Where the keeper stands by a thing that a tool lives in. */
const THING_SPOT: Partial<Record<ObjectId, AnchorId>> = { shelf: 'shelf', cookbook: 'shelf', workbench: 'corner', table: 'table', longboard: 'board', writingdesk: 'board', cabinet: 'shelf', newsrack: 'board', folkbook: 'board', portraitcorner: 'board', lanternshelf: 'board', noteboard: 'board', planner: 'board', routeboard: 'board', twinboxes: 'board', keyhooks: 'board', ballotbox: 'board', applyboard: 'board', posterrolls: 'board', foldingtable: 'board', cuttingtable: 'board', lighttable: 'board', twopages: 'board', typewriter: 'board' };
/** A thing a small tool lives in: it opens at once, and meanwhile the keeper goes over to it, unless there is work to do. */
let allActs = async (): Promise<FinderThing[]> => [];
/** Going the rounds from shop to shop (ui/round.ts); how one gets there is set once the street is up. */
const rounds = new Rounds(window.lamplight);
/** Being shown round a shop (ui/showround.ts): its keeper goes over to the thing, and what they say of it stays up until the next. */
const guide = new ShowRound();
guide.point = (stop, line) => {
  const here = scene;
  const keeper = ROOM_CREW[here.room][0];
  here.highlight(stop as Target);
  const gone = here.anchorOf(keeper) === null || !!running;
  if (!gone) {
    keeperOver(stop === 'counter' ? null : stop);
    here.say(keeper, line);
  }
  const hush = () => {
    here.highlight(null);
    if (here.isSaying(keeper, line)) here.say(keeper, null);
  };
  return gone ? null : hush;
};
guide.open = (stop) => (stop === 'counter' ? void newCommission([], false, undefined, () => guide.leave()) : clickObject(stop as ObjectId));
guide.answered = (room) => {
  if (shopDays.told.has(shownKey(room))) return;
  shopDays.told.add(shownKey(room));
  void window.lamplight.markTold(shownKey(room));
};
/** To a thing: next to it against the wall, or to its place in the room. */
const placeOfThing = (id: string | null): AnchorId => THING_SPOT[id as ObjectId] ?? (id && beside(scene.room, id) ? 'board' : 'counter');
function keeperOver(id: string | null) {
  const keeper = ROOM_CREW[scene.room][0];
  if (scene.anchorOf(keeper) !== null && !scene.reducedMotion && !running) void scene.walkTo(keeper, placeOfThing(id), id ?? undefined);
}
function openHere(id: ObjectId, tools: readonly string[]) {
  const room = scene.room;
  keeperOver(id);
  if (tools.length === 1) return openTool(tools[0]);
  const name = (withScene(LOCALES[locale()], room).ui.objects.names as Record<string, string>)[id];
  void allActs().then((acts) => showDrawer(name, tools, acts));
}
const WRITES_MS = 1800;
let writing = 0;
/** Something written down on a card that lives in the room on screen: the keeper writes it down too. Nothing waits for it. */
document.addEventListener('desk-written', () => {
  const room = scene?.room;
  const title = document.querySelector('.card .card-title')?.textContent;
  if (!title || !room || running || !livesIn(room).includes(toolTitled(title) ?? '')) return;
  const keeper = ROOM_CREW[room][0];
  if (scene.anchorOf(keeper) === null) return;
  scene.play(keeper, 'idle', 'pencil');
  clearTimeout(writing);
  writing = window.setTimeout(() => { if (!running) scene.play(keeper, 'idle'); }, WRITES_MS);
});
/** Clicking something in the shop: a line, a light, someone strolling over; never anything that costs money. */
const objectTurns = new Map<ObjectId, number>();
function clickObject(id: ObjectId) {
  // The small tools that live in this room (shared/places.ts).
  const lives = toolsAt(scene.room, id);
  if (lives.length) return openHere(id, lives);
  // The bookshop's bookcase opens its catalogue (plan-2.0.md J13).
  if (id === 'shelf' && scene.room === 'bookshop') return openCatalogue();
  // The cup on home's counter, while nothing is being made: the bar (plan-2.1.md K21).
  if (id === 'cup' && scene === home && !running) return void openBar();
  const thing = shopThing(scene.room, id);
  if (thing) return clickShopThing(id, thing);
  const turn = objectTurns.get(id) ?? 0;
  objectTurns.set(id, turn + 1);
  // Clicked again, what grows, swims or plays there opens as the tool it is.
  const again = ({ plant: 'pots', plant2: 'pots', 'grow-aquarium': 'tank', 'grow-gramophone': 'records' } as Partial<Record<ObjectId, string>>)[id];
  if (again && turn > 0 && scene === home && !running) return openTool(again);
  const now = new Date();
  const r = objectReaction(id, {
    running: running !== null, hour: now.getHours(), minute: now.getMinutes(), sky: scene.outside().sky, period: scene.period,
    errand: scene.outOnErrand, materials: runMaterials, laoshiDoing: stage.actorInfo('laoshi').doing ?? '', turn,
  }, strings.ui.objects);
  if ('open' in r) return openProgress();
  if ('lamp' in r) return void (sfx('click'), scene.toggleLamp());
  // The town's record on the shelf (plan-2.0.md J8): Laoshi goes over, and the book opens as the shop has it now. A
  // word said under the book would go unheard, so it is kept for when nothing covers the shop.
  if (r.book) {
    if (r.walk && !scene.reducedMotion && scene.anchorOf('laoshi') !== null) void scene.walkTo('laoshi', r.walk);
    return void openRecord();
  }
  const here = STAFF.filter((a) => scene.anchorOf(a) !== null);
  const speaker = here.includes(r.by) ? r.by : here[0];
  if (!speaker) return;
  if (r.wiggle) scene.wiggle(id);
  if (r.walk && !scene.reducedMotion) void scene.walkTo(speaker, r.walk);
  void stage.answer(speaker, r.say);
}
/**
 * A thing in a river shop (plan-2.0.md J26): it moves, and the keeper says the line that fits the day first, then the
 * plain ones in turn. The turn starts again when the day changes (a festival, rain, nightfall), as on the street (J15).
 */
const shopThingTurns = new Map<string, { day: string; turn: number }>();
function clickShopThing(id: ObjectId, thing: ShopThingId) {
  const room = scene.room as ThingShop;
  const day = { ...scene.outside(), period: scene.period };
  const key = Object.values(day).join('|');
  const was = shopThingTurns.get(`${room}.${thing}`);
  const turn = was?.day === key ? was.turn + 1 : 0;
  shopThingTurns.set(`${room}.${thing}`, { day: key, turn });
  const move = THING_MOVES[thing];
  if (move === 'spin') scene.spinGlobe();
  else if (move === 'wiggle') scene.wiggle(id);
  // The reading table holds the old map while it is being put together (plan-2.0.md J29).
  if (thing === 'readingtable' && oldMapOpen()) return openOldMap();
  // Otherwise the board is out on it (plan-2.1.md K23), under Uncle Page's first word about the table.
  if (thing === 'readingtable' && turn > 0) return void openGomoku();
  if (thing === 'corner' && turn > 0 && HANDIWORK[room]) return void HANDIWORK[room]!();
  // On an eve, Fern's worktable has the festival orders on it (plan-2.0.md J38).
  if (thing === 'worktable' && ordersOpen()) return openOrders();
  const keeper = ROOM_CREW[room][0];
  if (scene.anchorOf(keeper) === null) return;
  const now = new Date();
  const time = `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`;
  void stage.answer(keeper, shopThingLine(room, thing, { ...day, time, turn }, strings.ui.shopthings as unknown as ShopThingStrings));
}
/** Miss Willow's letters (plan-2.1.md K24): Wick says once that one has come; it is opened from the day's card. */
const letterNow = (state: ShopState) => letterWaiting(readAnswers(state.town?.letters), state.town?.year?.length ?? 0, localDay(towerClock.now()));
function noticeLetter(state: ShopState) {
  const n = letterNow(state);
  const key = `letter-${n}`;
  if (n === null || shopDays.told.has(key)) return;
  shopDays.told.add(key);
  sayOnce(n ? 'letter_next' : 'letter_first', 4000, () => void window.lamplight.markTold(key));
}
async function openLetters() {
  const state = await window.lamplight.shopState();
  showLetters(readAnswers(state.town?.letters), letterNow(state), (reply) => window.lamplight.answerLetter(reply));
}
/** Files let go over the corner window (plan-2.1.md K71). */
window.lamplight.onDroppedOnMini((paths) => { if (commissionFormOpen()) greet(strings.ui.mini.dropBusy); else void newCommission(paths, true); });
/** A note's time (plan-2.1.md K52): the bell, and Wick reads it out; from the notice, the notes open. */
const rings = ringBox(window.lamplight, (desk) => syncNotes(desk));
window.lamplight.onNoteRing(({ due, late, told }) => {
  rings.add(due);
  if (told) return;
  sfx('bell');
  const N = strings.ui.notes;
  const [many, words] = [due.length > 1, due[0].text];
  const room = locale() === 'zh-CN' ? (many ? 7 : 14) : many ? 18 : 26;
  const text = [...words].length > room ? `${[...words].slice(0, room - 1).join('')}\u2026` : words;
  greet(fill(late ? (many ? N.heldMany : N.held) : many ? N.ringMany : N.ring, { text, n: String(due.length - 1) }));
});
/** Small favours for the neighbours (plan-2.1.md K46). Once one is taken on, the shop looks now and then whether it is done and says so. */
let favourSaid = false;
const openFavour = () => showFavour(window.lamplight, localDay(towerClock.now()), () => { favourSaid = false; });
setInterval(async () => {
  if (favourSaid || document.hidden) return;
  const state = await window.lamplight.shopState();
  const f = favourToday(state, localDay(towerClock.now()));
  if (!f || !readFavours(state.town?.favours).now || !favourDone(state)) return;
  favourSaid = true;
  greet(fill(strings.ui.favours.isDone, { who: strings.guests[f.who] }));
}, 20_000);
/** The pots on the windowsill (plan-2.1.md K51). */
const openPots = async () => showPots(window.lamplight, readPots((await window.lamplight.shopState()).town?.pots), localDay(towerClock.now()));
/** Chestnut's card (plan-2.1.md K39), with a click on the cat or from the finder. */
const openCat = async () => showCat(readCat((await window.lamplight.shopState()).town?.cat, localDay(towerClock.now())),
  { days: (await window.lamplight.changeDesk({ do: 'catDay', sky: scene.outside().sky, season: scene.outside().season }) ?? await window.lamplight.desk()).catDays, pat: () => window.lamplight.patCat(), feed: (food) => window.lamplight.feedCat(food) });
/** Lanterns on the river (plan-2.1.md K36): set out with a click on the water of an evening, and read again from the finder. */
let lanterns: Lantern[] = [];
const lanternDay = () => localDay(towerClock.now());
void window.lamplight.shopState().then((s) => {
  lanterns = readLanterns(s.town?.lanterns);
  putLanternOut();
});
/** Tonight's is on the water still after the shop was closed and opened again; yesterday's has gone downstream. */
function putLanternOut() {
  const river = street.river;
  if (!river) return void setTimeout(putLanternOut, 2000);
  const tonight = floatedOn(lanterns, lanternDay());
  if (!tonight) river.own = null;
  else if (!river.own) river.float(tonight.kind, RIVER.x + DOCK_AT.x - 60);
}
setInterval(putLanternOut, 60_000);
const canFloat = () => !!street.river?.evening && !floatedOn(lanterns, lanternDay());
const offerLantern = (x: number, say: (text: string) => void) => showFloat(async (kind, wish) => {
  const next = await window.lamplight.floatLantern(kind, wish);
  if (!next) return;
  lanterns = next;
  street.river?.float(kind, x);
  sfx('open');
  say(strings.ui.lanterns.floated);
});
/** Skipping stones from the dock (plan-2.1.md K75). */
const openStones = async () => {
  const { sky } = scene.outside();
  showStones(window.lamplight, readSkipping((await window.lamplight.shopState()).town?.skipping), sky === 'rain' || sky === 'storm');
};
const openLanterns = () => showLanterns(lanterns, lanternDay(), async (day, how) => {
  const next = await window.lamplight.answerLantern(day, how);
  if (next) lanterns = next;
  return next;
});
/** Five in a row with the neighbours (plan-2.1.md K23), from the bookshop's reading table or the finder. */
const openGomoku = async () => showTable(window.lamplight, readTable((await window.lamplight.shopState()).town?.gomoku));
/** Out on the street, and not in any of the shops. */
let onStreet = false;
/** Mixing a drink and handing it to whoever is in (plan-2.1.md K21). They say how it is; Wick writes a new one down. */
async function openBar() {
  const day = localDay(towerClock.now());
  const bar = readBar((await window.lamplight.shopState()).town?.bar);
  const here = scene === home && !onStreet ? DRINKERS.filter((d) => home.anchorOf(d) !== null) : [];
  showBar(bar, day, { here, serve: async (mix, who) => {
    const poured = await window.lamplight.pourDrink(mix, who);
    if (!poured) return null;
    const D = strings.ui.drinks;
    sfx(poured.first || poured.found ? 'success' : 'click');
    await stage.answer(who, D.lines[who][poured.taste]);
    if (poured.found) await stage.answer('adeng', fill(D.foundBest, { who: strings.actors[who], drink: D.names[poured.id!] }));
    else if (poured.first) await stage.answer('adeng', fill(D.first, { drink: D.names[poured.id!] }));
    return poured;
  } });
}
async function openRecord(page = 0) {
  const [shop, postcards] = await Promise.all([window.lamplight.shopState(), window.lamplight.receivedPostcards()]);
  showChronicle({ shop, postcards }, page);
}
scene.onObjectClick = (id) => (id === 'board' && projectsKept ? void showProjects(window.lamplight) : clickObject(id));
scene.onYouClick = () => void stage.answer('adeng', strings.ui.objects.you);
// The post office's cork board (plan-1.6.md F2): a kept postcard opens its visit again; the bare board, Pip says it is bare.
scene.onWallCard = (i) => (i === null ? void stage.answer('axin', strings.ui.visit.wallEmpty) : void window.lamplight.openKeptPostcard(i));
scene.boardInUse = () => running !== null || boardSteps().length > 0;
scene.onBoardClick = () => {
  scene.setHint('board', false);
  if (running) openProgress();
  else showPlan(boardSteps());
};
scene.onWorksClick = () => void showShelf(window.lamplight, (id, title) => void revise(id, title), (project) => void showTimeline(window.lamplight, project), (id, title) => void orderAgain(id, title), (works, into, writeIn) => void goOnFrom(works, into, writeIn));
onNotebookAgain((id, title) => void orderAgain(id, title));
onNotebookForget(() => {
  forgotten++;
  void refreshShop();
});
window.lamplight.onResult((result) => {
  const before = shopDays.done;
  const bean = shopDays.bean;
  const town = shopDays.town;
  const made = shopDays.made;
  void refreshShop(result.grew ?? [], true).then(() => {
    for (const news of townNews(town, shopDays.town, { before: made, after: shopDays.made })) {
      sayOnce(news.line, TOWN_LINE_DELAY_MS, undefined, news.shop ? { shop: strings.ui.town.shops[news.shop] } : {});
    }
    noticeBeds(bedNews(before, shopDays.done));
    // Adeng introduces the apprentice once they are through the door.
    if (apprenticeNews(before, shopDays.done)) sayOnce('grow_apprentice', APPRENTICE_LINE_DELAY_MS);
    // And marks the day Bean reaches another stage (plan-1.9.md I2).
    const grew = stageNews(bean, shopDays.bean);
    if (grew) sayOnce(`grow_apprentice_${grew}`, APPRENTICE_LINE_DELAY_MS);
  });
  noticeGrowth(result.grew ?? []);
});
// A commission that stopped has its own card, which says what to do; putting a result card away first would end it.
window.lamplight.onResult((result) => {
  if (result.run) results.set(result.run, result);
  if (!hasFailureCard(result.error)) resultCard(result);
});
// A round's thumbnail (C1) comes after its result: kept with the result, so a card that waited or comes back has it too.
window.lamplight.onResultPreview(({ run, png }) => {
  const result = results.get(run);
  if (result) result.preview = png;
  showResultPreview(run, png);
});
/** The latest results by round, and the rounds whose card has been up: a notice clicked later brings its card back (B6). */
const results = new Map<string, CommissionResult>();
const resultShown = new Set<string>();
/** The other draft of the same slip (plan-2.1.md K61, K218), once both have come back; the one asked for plainly comes first. */
async function draftsOf(id: string | undefined): Promise<[Work, Work] | null> {
  if (!id) return null;
  const { works } = await window.lamplight.shopState();
  const second = `\n\n${strings.ui.two.other}`;
  const mine = works.find((w) => w.id === id);
  if (!mine?.want) return null;
  const other = mine.want.endsWith(second) ? works.find((w) => w.want === mine.want!.slice(0, -second.length)) : works.find((w) => w.want === mine.want + second);
  return other ? (mine.want.endsWith(second) ? [other, mine] : [mine, other]) : null;
}
/** The work up close from the card it was handed over on, and back to that card, with its picture as it is by then. */
const lookAt = (id: string) => void (async () => {
  const card = document.querySelector<HTMLElement>('#ui .result-card');
  const work = (await window.lamplight.shopState()).works.find((w) => w.id === id);
  if (!work) return;
  if (!card) return void showPeek(window.lamplight, [work], 0, () => scene.onWorksClick());
  void showPeek(window.lamplight, [work], 0, () => { replaceOpen(card); void freshThumb(window.lamplight, card, id); }, strings.ui.quickChange.back);
})();
function resultCard(result: CommissionResult) {
  // Asked now: by the time the card opens, this one is on the shelf too.
  const firstWork = worksKept === 0;
  void whenFree().then(async () => {
    const drafts = result.ok && !result.round ? await draftsOf(result.id) : null;
    if (result.run) resultShown.add(result.run);
    showResult(result, {
      open: (path, how) => window.lamplight.openOutput(path, how),
      openSource: (n) => void window.lamplight.openSource(result.run ?? '', n),
      // A repair is changed by another repair: its branch, once kept or dropped, is no longer the shop's to work on (H9).
      revise: result.repair ? undefined : (id) => void revise(id),
      pick: drafts ? () => {
        const card = document.querySelector<HTMLElement>('#ui .result-card');
        void showBeside(window.lamplight, drafts, () => (card ? replaceOpen(card) : scene.onWorksClick()));
      } : undefined,
      changes: result.project?.id && !result.lent ? () => void (async () => {
        const t = await window.lamplight.projectTimeline(result.project!.id!);
        const kept = t?.rounds.filter((r) => r.kept) ?? [];
        // The card comes back as it was, for what else there is to do with the work.
        const card = document.querySelector<HTMLElement>('#ui .result-card');
        if (t && kept.length > 1) void showCompare(window.lamplight, t.project, t.rounds, kept.at(-2)!.n, kept.at(-1)!.n, () => (card ? replaceOpen(card) : void showTimeline(window.lamplight, t.project.id)));
      })() : undefined,
      send: result.repair ? undefined : window.lamplight,
      copy: (text) => window.lamplight.copyText(text),
      mark: (id, marks) => void window.lamplight.markWork(id, marks),
      missing: result.repair ? undefined : (id, words) => void revise(id, undefined, words),
      lookIn: result.repair ? undefined : lookAt,
      copied: (id) => {
        const card = document.querySelector<HTMLElement>('#ui .result-card');
        void showCopied(window.lamplight, id, card ? () => replaceOpen(card) : undefined);
      },
      // Copied lines are put right in their own boxes: words swapped in the list to read would change none of them.
      quick: result.repair || result.copied !== undefined ? undefined : { api: window.lamplight, hand: (id, text) => void changeNow(id, text), look: lookAt },
      restore: (id) => window.lamplight.restorePrevious(id),
      undo: (id) => window.lamplight.undoWork(id),
      decideRepair: (id, keep) => window.lamplight.decideRepair(id, keep),
      firstWork,
      report: () => void window.lamplight.writeToUs({ about: 'content', title: result.project?.title ?? lastWant ?? undefined }),
    });
  });
}
// A notice about a finished round was clicked: its card is up, still to come after the one being read, or put away already.
window.lamplight.onOpenResult((run) => {
  const result = results.get(run);
  if (result && resultShown.has(run) && !document.querySelector(`.result-card[data-run="${run}"]`)) resultCard(result);
});
// A scheduled round ended (B6): its sound and, if it stopped, its card, as for one the user started.
window.lamplight.onScheduled((r) => void run(r.title, async () => r));
/**
 * With two rounds at once (B5) one may end while the user is filling in the next slip, or reading the other's result or a
 * neighbour's story: its card waits until that is put away, rather than wiping it.
 */
async function whenFree() {
  while (document.querySelector('#ui form.commission, #ui form.revise, #ui .result-card, #ui .story-card, #ui .consult')) await wait(ONCE_RETRY_MS);
}

// The counter holds the commission form; while a commission runs it shows what is being made instead.
let running: string | null = null;
/** The rounds under way and in the queue, as the main process last said (road-to-1.2.md B5). */
let runList: RunInfo[] = [];
const live = () => runList.filter((r) => r.state !== 'queued');
window.lamplight.onRuns((list) => {
  const was = live().length > 0;
  const fresh = list.filter((r) => r.state === 'queued' && !runList.some((x) => x.run === r.run));
  const before = new Set(live().map((r) => r.run));
  runList = list;
  const now = live();
  for (const r of now) {
    const from = runRoom.get(r.run);
    const to = roomFor(r.shop, homeScene());
    runRoom.set(r.run, to);
    // Carried on to the shop that finishes it (plan-1.8.md H4): whoever was watching it there goes along.
    if (from && from !== to) carriedOn(r.run, from, to);
  }
  // Each room hears only of its own rounds (D3).
  for (const [room, r] of rooms) {
    const mine = now.filter((x) => roomOfRun(x.run) === room);
    r.stage.keepRuns(mine.map((x) => x.run));
    r.stage.setRuns(mine.map((x) => ({ run: x.run, title: x.project.title, color: projectColor(x.color) })));
  }
  for (const r of now) if (!before.has(r.run)) started(r.run, r.shop);
  for (const run of [...runRoom.keys()]) if (!now.some((r) => r.run === run)) runRoom.delete(run);
  tidyRooms();
  running = now[0]?.project.title ?? null;
  if (!was && now.length) void workBegins(now[0].project.title);
  if (was && !now.length) workEnds();
  // A round that has to wait is said so once, with why.
  for (const r of fresh) greet(fill(r.waits === 'money' ? strings.ui.run.queuedMoney : strings.ui.run.queued, { title: r.project.title }));
  refreshRunning();
  refreshQueue();
});
/** When the user last placed an order, and when they last went into a room or out on the street themselves (D3). */
let placedAt: number | undefined;
let movedAt = 0;
/** How long Adeng takes to reach the home shop's door with the slip, and to come back from the shop. */
const SLIP_TO_DOOR_MS = 2500;
const SLIP_BACK_MS = 12_000;
/** Into a room: from the street, from the calling button, or following an order (set in openShop). */
let showRoom: (room: RoomId, byUser: boolean) => Promise<void> = async () => {};
/**
 * A round starts (D3). In a street shop: the shop is made ready, and Adeng takes the slip out of the home shop's door and
 * is back a little later. The view goes along to the round's room if the user placed it and has stayed put since.
 */
/**
 * A round moved on from one shop to another (plan-1.8.md H4): that shop's people take it up, before its next event comes
 * (in the same order the events are played in), and the view follows it if it was there.
 */
function carriedOn(run: string, from: RoomId, to: RoomId) {
  // Taken from the shop it leaves before that shop lets the round go, just below.
  const plan = rooms.get(from)?.stage.planOf(run);
  const ready = rooms.get(to);
  if (ready && !building.has(to)) ready.stage.join(run, plan);
  else void roomOf(to).then((r) => r.stage.join(run, plan));
  if (scene.room === from) void showRoom(to, false);
}
function started(run: string, shop: RunInfo['shop']) {
  const room = roomOfRun(run);
  const away = shop !== undefined && shop !== 'home';
  if (away) {
    void roomOf(room);
    homeStage.dispatch(run, shop as StreetShop);
    setTimeout(() => homeStage.homeAgain(), SLIP_BACK_MS);
  }
  // To wherever the round is by then: it may have moved on already (H4).
  if (followsOrder({ placedAt, movedAt }) && scene.room !== room) setTimeout(() => void showRoom(runRoom.get(run) ?? room, false), away && scene === home ? SLIP_TO_DOOR_MS : 0);
  placedAt = undefined;
}
/** The first round starts: you come in with the slip and wait by the lamp while it is made. */
async function workBegins(want: string) {
  setWorking(true);
  scene.showShop();
  tendGarden(false);
  scene.sendGuestAway();
  void scene.youArrive();
  runStartedAt = Date.now();
  progressSaidAt = undefined;
  scene.setFormWaiting(false);
  scene.setBell(true);
  // The very first commission: show what the bell and the blackboard are for, once they are there to be seen.
  if (worksKept === 0) {
    scene.setHint('bell', true);
    scene.setHint('board', true);
    setTimeout(() => { if (running === want) greet(strings.ui.run.firstHint); }, FIRST_HINT_MS);
  }
  runBudget = (await window.lamplight.getSettings()).budgetUsd;
}
/** The last round under way has ended. */
function workEnds() {
  closeRunning();
  setWorking(false);
  scene.setHint('bell', false);
  scene.setHint('board', false);
  runMaterials = [];
  scene.setFormWaiting(true);
  scene.setBell(false);
  void scene.youLeave();
}
/** How long into the first commission Adeng says what the bell and the blackboard are for. */
const FIRST_HINT_MS = 5000;
/** What the last commission (or round of changes) was, for a report about what came back. */
let lastWant: string | null = null;
/**
 * One round, from asking for it to its card. The shop's look while work is under way follows the main process's list of
 * rounds (onRuns above), since a round may wait in the queue first and two may run at once (B5).
 */
/** `work`: the one this is a change of; when the round never began, what was asked is still there to be handed in (D47). */
async function run(want: string, start: () => Promise<RunResult | null>, work?: string) {
  lastWant = want;
  if (work) handedIn(work);
  const r = await start();
  if (!r) return;
  const kept = !!work && cameBack(work, want, r);
  sfx(r.ok ? 'success' : 'fail');
  append(r.ok ? `done. folder: ${r.workDir}` : `failed: ${r.error ?? 'see recording'}\nrecording: ${r.recordingPath}`);
  if (r.ok) return;
  // No card to put away (called off, no key, no Claude Code): with nothing else going on, the plan goes now.
  // Nothing had begun: the same slip goes in again.
  const unbegun = r.error === 'source' || r.error === 'place' || r.error === 'held';
  // A cap's card offers to carry on only work that was under way; the vars say where the cap stands.
  const again = unbegun ? () => void run(want, start, work) : r.cap && !r.carryOn ? null : () => void run(want, () => window.lamplight.retryCommission(r.run));
  const cap: Record<string, string> = r.cap ? { spent: formatUsd(r.cap.spentUsd), cap: formatUsd(r.cap.capUsd), left: formatUsd(r.cap.leftUsd), project: r.cap.project ?? '', person: r.cap.person ?? '' } : {};
  if (hasFailureCard(r.error)) await whenFree();
  if (!showFailure(window.lamplight, r.error ?? '', again, { cost: formatUsd(r.spentThisRun ?? r.costUsd ?? 0), ...cap }, r.cap || unbegun ? undefined : r.workDir, [...(r.budget ?? []).map(budgetLine), ...(kept ? [strings.ui.run.kept] : [])]) && !live().some((x) => x.run !== r.run)) clearWorkSigns();
}
/** Who the running card names: the people of the room the lead round is played in, a street shop's own or the home staff. */
function crewOnCard(): ActorId[] {
  const room = roomOfRun(live()[0]?.run);
  return isKeptRoom(room) ? ROOM_CREW[room] : STAFF.filter((actor) => actor !== 'xiaodou' || apprenticeHere(shopDays.done));
}

/** The one card for work under way. */
function openProgress() {
  showRunning(window.lamplight, () => ({
    run: live()[0]?.run ?? '',
    others: runList.slice(1).map((r) => ({ title: r.project.title, queued: r.state === 'queued' })),
    want: running ?? '',
    startedAt: runStartedAt,
    budgetUsd: live()[0]?.capUsd ?? runBudget,
    steps: boardSteps(),
    realPlan: leadStage().planIsReal,
    now: leadStage().latestDoing,
    tally: repairLine(live()[0]?.run ?? ''),
    staff: crewOnCard().map((actor) => ({ actor, state: leadStage().actorInfo(actor).state, doing: leadStage().actorInfo(actor).doing ?? '' })),
  }), { meet: () => void meeting(), actor: (actor) => showActorCard(actor, leadStage().actorInfo(actor), view.detailed), another: () => void newCommission([], true), line: openQueue });
}
const openQueue = () => showQueue(window.lamplight, () => runList, () => void newCommission([], true));

/** The user chose to go ahead with an old Claude Code; not asked again until the app restarts. */
let oldClaudeOk = false;
/** What the shop needs before a commission: Claude Code, a key, and (unless waved through) a recent enough Claude Code. */
const notReady = (env: EnvStatus) => !env.hasClaude || !env.hasApiKey || (env.claudeCompat === 'old' && !oldClaudeOk);

const fileName = (path: string) => path.split(/[\\/]/).pop()!;
/** Between one slip of a pile and the next, so that they go into the line in order. */
const PILE_GAP_MS = 300;
/** The slip for one of a pile's materials (K25), named after it. */
const pileSlip = (one: CommissionForm, file: string, i: number, withEach: string[]): CommissionForm =>
  ({ ...one, consult: undefined, want: fill(strings.ui.materials.pileWant, { want: one.want, name: fileName(file).replace(/\.[^.]+$/, '') }), materials: [file, ...withEach], materialNotes: one.materialNotes?.[i] ? [one.materialNotes[i]] : undefined });
/** Put down for later (plan-2.1.md K196), and said so. */
async function putDown(at: string, slips: CommissionForm[]) {
  const kept: boolean[] = [];
  for (const slip of slips) kept.push(await window.lamplight.laterCommission(slip, at));
  greet(kept.every(Boolean) ? fill(strings.ui.startAt.put, { when: new Date(at).toLocaleString(locale(), { weekday: 'short', hour: 'numeric', minute: '2-digit' }) }) : strings.ui.startAt.past);
}
/** `another`: asked for from the running card, so a second commission is taken while the first is under way (B5). */
async function newCommission(dropped: string[] = [], another = false, start?: SlipStart, placed: () => void = () => {}) {
  if (answerFirst()) return;
  // Found, by whichever way in: the counter, the toolbar, a file dropped or a key.
  home.setHint('counter', false);
  if (running && !another) {
    if (dropped.length) return greet(strings.ui.materials.busy);
    return openProgress();
  }
  // Check what the shop needs before the form is filled in, not after.
  const env = await window.lamplight.envStatus();
  if (notReady(env)) return showNotReady(window.lamplight, env, startTrial, () => void newCommission(dropped, another, start, placed), () => { oldClaudeOk = true; void newCommission(dropped, another, start, placed); });
  const handed = dropped.length ? await window.lamplight.handOver(dropped, []) : undefined;
  const settings = await window.lamplight.getSettings();
  // The bouquet list starts from the next day for flowers, the book club guide from the book at home (plan-2.0.md J14).
  await syncBooks();
  setSlipFills(slipFills(strings, { day: nextFlowerDay(new Date(`${bookShop.day}T12:00`)), book: onLoan(bookShop.loans)?.book }));
  const form = await showCommissionForm(window.lamplight, settings.budgetUsd, handed, await window.lamplight.monthBudget(), settings.modelTier, settings.handInFirst, start);
  if (!form) return;
  placed();
  append(`commission: ${form.want}${form.demo ? ' (demo)' : ''}`);
  placedAt = Date.now();
  await prepare(form);
  runMaterials = (form.materials ?? []).map(fileName);
  const { pile, wants, later, withEach = [], alsoAs = [], ...one } = form;
  // Asked for by a neighbour (plan-2.1.md K265), as long as it is still that kind of work.
  if (start?.neighbour && one.template === start.template) one.neighbour = start.neighbour;
  // A pile has them with each of its slips, not as slips of their own.
  if (withEach.length && !pile) one.materials = [...(one.materials ?? []), ...withEach];
  // The same thing as other kinds too (plan-2.1.md K245): a slip each, told that it is one of several.
  const also = alsoAs.map((id): CommissionForm => ({ ...one, consult: undefined, template: id, layout: undefined, after: undefined, want: fill(strings.ui.alsoAs.want, { kind: strings.ui.templates[id], want: one.want }) }));
  if (also.length && later) return void putDown(later, [one, ...also]);
  if (also.length) return void (await Promise.all([one, ...also].map(async (slip, i) => {
    await wait(i * PILE_GAP_MS);
    await run(slip.want, () => window.lamplight.startCommission(slip));
  })));
  if (later) return void putDown(later, wants ? wants.map((want) => ({ ...one, consult: undefined, want })) : pile && one.materials ? one.materials.map((file, i) => pileSlip(one, file, i, withEach)) : [one]);
  if (wants) return void (await Promise.all(wants.map(async (want, i) => {
    await wait(i * PILE_GAP_MS);
    await run(want, () => window.lamplight.startCommission({ ...one, consult: undefined, want }));
  })));
  if (!pile || !one.materials) return run(one.want, () => window.lamplight.startCommission(one));
  // A pile (plan-2.1.md K25): a slip for each of the materials, named after it; two are made at once and the rest wait in line.
  await Promise.all(one.materials.map(async (file, i) => {
    await wait(i * PILE_GAP_MS);
    const slip = pileSlip(one, file, i, withEach);
    await run(slip.want, () => window.lamplight.startCommission(slip));
  }));
}

/** A set of saved slips handed in together (plan-2.1.md K82): two are made at once, and the rest wait in line. */
async function orderSet(slips: SavedSlip[]) {
  if (answerFirst()) return;
  const env = await window.lamplight.envStatus();
  if (notReady(env)) return showNotReady(window.lamplight, env, startTrial, () => void orderSet(slips), () => { oldClaudeOk = true; void orderSet(slips); });
  placedAt = Date.now();
  await Promise.all(slips.map(async ({ want, details, audience, template, layout, model, writeIn, look, musts, sketch, sample, capUsd, after }, i) => {
    await wait(i * PILE_GAP_MS);
    append(`commission: ${want}`);
    await run(want, () => window.lamplight.startCommission({ want, details, audience, template, layout, model, writeIn, look, musts, sketch, sample, capUsd, after }));
  }));
}

/**
 * "Change it a bit": what to change, in the user's words, then another round in the same folder.
 * `title` is shown when the commission was picked from the notebook rather than the card just handed over.
 */
async function revise(id: string, title?: string, words?: string, then?: () => void, picture?: string) {
  // Another round may be under way: this one runs beside it, or waits in the queue behind its own project's (B5).
  const env = await window.lamplight.envStatus();
  if (notReady(env)) return showNotReady(window.lamplight, env, startTrial, () => void revise(id, title, words, then, picture), () => { oldClaudeOk = true; void revise(id, title, words, then, picture); });
  const [{ asks }, book] = await Promise.all([window.lamplight.desk(), window.lamplight.getMemory()]);
  // In a folder the user lent nothing is put beside their files, so they put it there themselves.
  const files = book.commissions.find((c) => c.id === id)?.form?.inPlace ? undefined : { api: window.lamplight, items: [] as Material[] };
  const ask = await showRevise(current?.avatar, title, {
    mine: asks, keep: (text) => void window.lamplight.changeDesk({ do: 'keepAsk', text }), drop: (text) => void window.lamplight.changeDesk({ do: 'dropAsk', text }),
  }, words, files, { api: window.lamplight, id });
  if (!ask) return;
  then?.();
  await sendBack(id, ask, picture, files?.items.map((m) => m.path));
}
/** Straight from the card the work was handed over on (D42); what stands in the way is said as for any other change. */
async function changeNow(id: string, ask: string) {
  if (notReady(await window.lamplight.envStatus())) return revise(id, undefined, ask);
  closePanel();
  await sendBack(id, ask);
}
async function sendBack(id: string, ask: string, picture?: string, materials?: string[]) {
  append(`revise ${id}: ${ask}`);
  placedAt = Date.now();
  const { flags, vars } = await window.lamplight.recallForRevision(id);
  nextContext({ brief: shorten(ask), flags, vars });
  await run(ask, () => window.lamplight.reviseCommission({ id, ask, picture, materials }), id);
}
onNotebookRevise((id, title) => void revise(id, title));
/** One change asked of several works (plan-2.1.md K191): a round each, side by side or waiting their turn as any others do. */
onSameLook((id, title) => void sameLook(id, title));
onMerge((works, base, want) => void (async () => {
  const files = await window.lamplight.workFiles(works.map((w) => w.id));
  await newCommission(files, true, { want, ...(FROM_AFAR.some((k) => k === base.template) ? { template: base.template as TemplateId } : {}) });
})());
onAnotherWay((id, title) => void anotherWay(id, title));
onNeighbourOrder((who) => void newCommission([], true, { neighbour: who, template: NEIGHBOUR_ORDERS[who], want: strings.ui.neighbourOrders.list[who].want }));
onFollow((id, step) => void (async () => {
  const files = await window.lamplight.workFiles([id]);
  await newCommission(files, true, { want: step.want, ...(step.kind ? { template: step.kind } : {}) });
})());
onChangeAll((works) => void (async () => {
  const env = await window.lamplight.envStatus();
  if (notReady(env)) return showNotReady(window.lamplight, env, startTrial, () => {}, () => { oldClaudeOk = true; });
  const ask = await showRevise(current?.avatar, fill(strings.ui.shelf.changeTitle, { n: String(works.length) }), undefined, '');
  if (!ask) return;
  placedAt = Date.now();
  await Promise.all(works.map(async ({ id }, i) => {
    await wait(i * PILE_GAP_MS);
    append(`revise ${id}: ${ask}`);
    await run(ask, () => window.lamplight.reviseCommission({ id, ask }), id);
  }));
})());
onPicks((id, title, words, then, picture) => void revise(id, title, words, then, picture));
onProjectItem((id, title, words, then) => void revise(id, title, words, then));

/** The timers going (plan-2.1.md K85): the nearest one in the corner, and three rings when one is over. */
let timers: Timer[] = [];
// The day it has to be done by, counted back: everyday things for a big day, or steps of one's own. Each leads to the other.
const openPacks = () => showPacks(window.lamplight, localDay(new Date()), () => void showSets(window.lamplight, (slips) => void orderSet(slips)), openNotes, openBackward);
const openBackward = () => showBackward(window.lamplight, localDay(new Date()), syncNotes, openPacks);
const openDayEnd = () => void showDayLog(window.lamplight, localDay(new Date()), syncNotes, localDay(new Date()), true);
const openTimers = () => void showTimers(window.lamplight, syncNotes);
const drawTimers = timerPill(openTimers);
window.lamplight.onEyeRest(showEyes);
window.lamplight.onTimerRing((names) => {
  if (names === null) return openTimers();
  rings.rang(names);
  void window.lamplight.desk().then((desk) => rings.settle(desk));
  for (let i = 0; i < 3; i++) setTimeout(() => sfx('bell'), i * 900);
  greet(fill(strings.ui.timers.ring, { names }));
});
/** The user's own keys (plan-2.1.md K69), before the shop's. */
let ownKeys: Record<string, string> = {};
/** The notes by the board (plan-2.1.md K4); one handed in is ticked off as its slip goes in. */
/** What stands outside the shop at home (plan-2.1.md K159). */
let front: Front = readFront(null);
/** What of yours lies on the shelf under the lamp (plan-2.1.md K358), and since which day. */
let onShelf: Desk['swapShelf'] | null = null;
street.shelfLook = () => ({ mine: !!onShelf?.on, ready: !!onShelf && swapReady(onShelf, localDay(new Date())) });
/** 1 once the whole street has had breakfast (plan-2.1.md K365), for what people talk about since. */
let feasted = 0;
const syncNotes = (desk: Desk) => {
  rings.settle(desk);
  feasted = desk.nearTales.feast ? 1 : 0;
  onShelf = desk.swapShelf;
  front = desk.front;
  setNotes(noteCounts(desk, localDay(new Date())));
  focusClock = desk.clock;
  shelfSounds = desk.sounds;
  ownKeys = desk.keys;
  timers = desk.timers;
  bandOwn = desk.myTunes.list.find((t) => t.id === desk.myTunes.band) ?? null;
};
window.lamplight.onDesk((desk) => syncNotes(desk));
/** The shop's own hand on the desk: whatever a card changes, the board, the clock and the shelf in the shop know of it at once (plan-2.1.md K419). */
const shopApi: LamplightApi = { ...window.lamplight, changeDesk: async (change) => { const desk = await window.lamplight.changeDesk(change); if (desk) syncNotes(desk); return desk; } };
// Someone is looking on (plan-2.1.md K338): the user's own words are blurred, and a button says so and lifts it.
const uncover = el('button.cover-lift', { type: 'button', hidden: true, onclick: () => void window.lamplight.cover(false) }, strings.ui.cover.lift);
document.body.append(uncover);
const setCovered = (on: boolean) => { document.documentElement.classList.toggle('covered', on); uncover.hidden = !on; };
window.lamplight.onCovered(setCovered);
void window.lamplight.cover().then(setCovered);
/** The sound shelf (plan-2.1.md K22): what is on it, looked at with the focus clock. */
let shelfSounds: Sounds | undefined;
const softer = (s: Sounds) => { const by = fading(s, Date.now()); return by === 1 ? s.levels : Object.fromEntries(Object.entries(s.levels).map(([k, v]) => [k, Math.round(v * by)])); };
const openKept = () => void showKept(window.lamplight, syncNotes);
const openSounds = () => void showSounds(window.lamplight, syncNotes);
/** The focus clock (plan-2.1.md K11): its card, the time left in the corner, and what happens when it is over. */
const openFocus = () => void showFocus(window.lamplight, localDay(new Date()), syncNotes);
const drawFocus = focusPill(openFocus);
setInterval(() => {
  drawFocus(focusClock, Date.now());
  drawTimers(timers);
  playShelf(shelfSounds && playsNow(shelfSounds, focusClock !== undefined && !focusClock.resting) ? softer(shelfSounds) : {});
  // Its time is up (plan-2.1.md K103).
  if (shelfSounds && soundsOver(shelfSounds, Date.now())) {
    const { focus, levels } = shelfSounds;
    shelfSounds = { ...shelfSounds, on: false };
    void window.lamplight.changeDesk({ do: 'setSounds', on: false, focus, levels }).then((d) => { if (d) syncNotes(d); });
  }
  if (focusClock && leftMs(focusClock, Date.now()) === 0) void focusOver(focusClock);
}, 500);
async function focusOver(clock: FocusClock) {
  focusClock = undefined;
  // One that ran out while the shop was closed ends there; the next round does not begin by itself hours later (K102).
  const late = Date.now() - clock.from - clock.minutes * 60_000 > 60_000;
  const desk = await window.lamplight.changeDesk({ do: 'endClock', keep: true, next: !late });
  if (desk) syncNotes(desk);
  if (desk?.clock) {
    chime(1, 1);
    const F = strings.ui.focus;
    greet(desk.clock.resting ? fill(F.restNow, { time: String(desk.clock.minutes) }) : F.backNow);
    return void window.lamplight.focusNotice(clock.what ?? '', desk.clock.resting ? 'rest' : 'back');
  }
  const entry = stretchOf(clock, Date.now());
  if (!entry) return;
  // The tower strikes once, wherever you are.
  chime(1, 1);
  if (Date.now() - clock.from - clock.minutes * 60_000 > 60_000) return;
  void window.lamplight.focusNotice(clock.what ?? '');
  sayOnce('focus_over', 1500);
  const card = document.querySelector('#ui > .card, #ui > form.card, .backdrop');
  if (card) return;
  showFocusOver(entry, desk?.notes.find((n) => n.id === clock.note && !n.done)?.id, {
    tick: () => void window.lamplight.changeDesk({ do: 'editNote', id: clock.note!, done: true }).then((d) => { if (d) syncNotes(d); }),
    again: openFocus,
  });
}
const openNotes = () => void showNotes(window.lamplight, localDay(new Date()), (note) => {
  void newCommission([], true, { want: note.text }, () => void window.lamplight.changeDesk({ do: 'editNote', id: note.id, done: true }).then((desk) => { if (desk) syncNotes(desk); }));
}, syncNotes);

/** The next commission with finished works as its material (plan-2.1.md K19): their files are copied in, as anything handed over is. */
async function goOnFrom(works: Work[], into?: TemplateId, writeIn?: WriteIn) {
  const files = await window.lamplight.workFiles(works.map((w) => w.id));
  if (!files.length) return greet(strings.ui.shelf.gone);
  // The same thing in another language (plan-2.1.md K219): what is wanted is in the shop's language, the files in theirs.
  if (writeIn) return void (await newCommission(files, true, { writeIn, want: fill(strings.ui.into.translateWant, { title: works[0].title, lang: new Intl.DisplayNames(locale(), { type: 'language' }).of(writeIn) ?? writeIn }) }));
  // Made into another kind (plan-2.1.md K54): the kind is stuck on, and the words say where it all comes from.
  if (into) return void (await newCommission(files, true, { template: into, want: fill(strings.ui.into.want, { title: works[0].title, kind: (strings.ui.templates as unknown as Record<string, string>)[into] }) }));
  await newCommission(files, true, { want: fill(strings.ui.shelf.goOnWant, { titles: works.map((w) => fill(strings.ui.shelf.heldTitle, { title: w.title })).join('') }) });
}

/** Another one like an old work (plan-2.1.md K2): a new slip with the same words, to change before it goes in. */
async function orderAgain(id: string, title: string) {
  const { commissions } = await window.lamplight.getMemory();
  await newCommission(await window.lamplight.handedOver(id), true, againFrom(commissions.find((c) => c.id === id)?.form, title));
}
/** The same slip, done in a way as unlike the first as can be (plan-2.1.md K273). */
async function anotherWay(id: string, title: string) {
  const { commissions } = await window.lamplight.getMemory();
  const memo = commissions.find((c) => c.id === id);
  const from = againFrom(memo?.form, title);
  const O = strings.ui.anotherWay;
  await newCommission(await window.lamplight.handedOver(id), true, { ...from, look: undefined, after: undefined, want: `${from.want}\n\n${memo?.summary ? fill(O.want, { summary: memo.summary.slice(0, 600) }) : O.wantBare}` });
}
/** The same kind of work in the same look with something new in it (plan-2.1.md K252): the old one goes along to be looked at, not copied from. */
async function sameLook(id: string, title: string) {
  const { commissions } = await window.lamplight.getMemory();
  const form = commissions.find((c) => c.id === id)?.form;
  const files = await window.lamplight.workFiles([id]);
  const { details: _d, musts: _m, after: _a, ...kept } = againFrom(form, title);
  await newCommission(files, true, { ...kept, want: fill(strings.ui.shelf.sameWant, { title }) });
}
// A cap's card leads to where the cap is changed.
onCapGo({ settings: () => void showSettings(window.lamplight, applySettings, 'work'), notebook: () => void showNotebook(window.lamplight) });

/** Tell the stage what the commission is about and what Adeng remembers that bears on it. */
async function prepare(form: CommissionForm) {
  const brief = form.demo ? strings.demo.brief : shorten(form.want);
  const recall = await window.lamplight.recallForCommission(form);
  // The demo's one question is the colour question, which has its own line.
  const kind = [...(form.template ? [`tpl_${form.template}`] : []), ...(form.materials?.length ? ['handed'] : [])];
  nextContext({ brief, ...recall, flags: [...recall.flags, ...(form.demo ? ['demo_color'] : []), ...kind] });
}
/**
 * What the next round to start is about goes to every room (D3): the round takes it in whichever shop it is played. A
 * room built later for it starts from the same.
 */
let pendingContext: Parameters<Stage['setCommission']>[0] | undefined;
function nextContext(ctx: Parameters<Stage['setCommission']>[0]) {
  pendingContext = ctx;
  for (const r of rooms.values()) r.stage.setCommission(ctx);
}
// Files dragged onto the shop are handed to Adeng: onto an open commission form, or a new one at the counter.
// Never let a dropped file open in the window itself.
document.addEventListener('dragover', (e) => {
  e.preventDefault();
  if (e.dataTransfer?.types.includes('Files')) document.body.classList.add('drop-ready');
});
watchPaste();
watchPicked();
document.addEventListener('dragleave', (e) => { if (!e.relatedTarget) document.body.classList.remove('drop-ready'); });
document.addEventListener('drop', (e) => {
  e.preventDefault();
  document.body.classList.remove('drop-ready');
  const files = Array.from(e.dataTransfer?.files ?? []);
  const paths = window.lamplight.pathsOf(files);
  if (!files.length || document.querySelector('.backdrop')) return;
  const form = commissionFormOpen();
  if (form) return void (paths.length && form.add(paths));
  if (intoTool(files) || !paths.length) return;
  void newCommission(paths);
});
scene.onCounterClick = () => void newCommission();

// Settings that change how the shop looks and sounds. Less motion also follows the system setting.
const systemCalm = matchMedia('(prefers-reduced-motion: reduce)');
let current: Settings | null = null;
/** The names the shop at home has of its own, by the table they stand in (another language has another), before the user gave it one (plan-2.1.md K104). */
const ownNames = new WeakMap<object, Record<string, string>>();
const nameHome = (name: string) => {
  const put = (table: Record<string, string>, keys: string[]) => {
    const own = ownNames.get(table) ?? { ...table };
    ownNames.set(table, own);
    for (const k of keys) table[k] = name || own[k];
  };
  put(strings.ui.town.shops, ['cafe', 'study']);
  put(strings.ui.shelf.shops, ['home']);
  document.title = name ? `${name} \u00B7 ${strings.app.title}` : strings.app.title;
};
function applySettings(s: Settings) {
  nameHome(s.shopName);
  const before = current;
  current = s;
  askSky(s.skyWish === 'real' ? null : s.skyWish);
  askLamps(s.lampWish);
  askPeriod(s.hourWish === 'real' ? null : s.hourWish);
  for (const r of rooms.values()) r.scene.followAsked();
  setMix({ volume: s.volume, muted: s.muted || isQuiet(new Date().getHours(), s), period: scene.period, music: s.music, hush: s.hush });
  setMono(s.mono);
  setVoice(s);
  if (setComfort(s)) fit();
  setCaptionBar(s.captions);
  const calm = s.reducedMotion || systemCalm.matches;
  document.body.classList.toggle('reduce-motion', calm);
  scene.setReducedMotion(calm);
  // Saving power takes effect at once, not at the pacer's next look.
  pace();
  scene.setYouLook(s.avatar);
  // Furnishing is the home shop's; the shops along the street are as they are drawn.
  const room = scene.room;
  if (isScene(room)) {
    scene.setFurnishing(s.furnish[room]);
    // A colour of the season just put up gets a word (plan-1.7.md G2).
    if (before && newlyInSeason(before.furnish[room], s.furnish[room], scene.outside().season)) sayInSeason();
  }
  scene.youName = s.name;
  syncToolbar(s);
}
systemCalm.addEventListener('change', () => current && applySettings(current));
// The quiet hours begin and end by the clock (plan-2.1.md K56).
setInterval(() => { if (current) setMix({ muted: current.muted || isQuiet(new Date().getHours(), current) }); }, 60_000);

// Adeng greets the user by name; the first visit walks through setup first.
const GREET_MS = 3500;
const greet = (text: string) => {
  scene.say('adeng', text);
  setTimeout(() => scene.say('adeng', null), readFor(GREET_MS));
};
/** Something asked of the shop that came to an error nobody had words for (plan-2.1.md K467): Wick says so, since a button that does nothing tells nothing. The log has the rest. */
let toldAt = 0;
window.addEventListener('unhandledrejection', (e) => {
  if (!/Error invoking remote method/.test(String(e.reason)) || Date.now() - toldAt < 8000 || !scene) return;
  toldAt = Date.now();
  greet(strings.ui.notDone);
  const card = document.querySelector('#ui > .card');
  if (card && !card.querySelector('.not-done')) card.append(el('p.hint.warn.not-done', { role: 'alert' }, strings.ui.notDone));
});
/** Welcome back, bringing up the last commission once if there is one to ask about. */
async function greetBack(name: string) {
  const { flags, vars } = await window.lamplight.recallOnOpen();
  const lines = ruleBook(scene.room).lines;
  const turns = openingTurns(lines.app_open ?? [], flags, outsideFlags(scene.outside()), { ...vars, name }) ?? [];
  // The days of the year (plan-1.7.md G3): Wick names a solar term, and whoever is in marks a birthday.
  const now = new Date();
  const term = termOn(now);
  const days = [
    ...(term ? [pickLine(lines.solar_term ?? [], [`term_${term}`], {})] : []),
    ...birthdayOn(now).map((who) => pickLine(lines.birthday ?? [], [`birthday_${who}`], {})),
  ].flatMap((t) => (t && t.every((x) => scene.anchorOf(x.speaker) !== null) ? t : []));
  // A note whose day has come (plan-2.1.md K4): Wick reads out the one that has waited longest.
  const desk = await window.lamplight.desk();
  syncNotes(desk);
  const due = notesDue(desk.notes, localDay(now));
  const reminder = due.length ? [{ speaker: 'adeng' as const, text: fill(due.length > 1 ? strings.ui.notes.sayMany : strings.ui.notes.sayDue, { text: shorten(due[0].text), n: String(due.length) }) }] : [];
  if (turns.length || days.length || reminder.length) void stage.talk([...turns, ...days, ...reminder]);
}
async function openShop() {
  const api = shopApi;
  // The Store build's first open beside the installer build's shop: brought over or not, before anything is read.
  const move = await api.moveInOffer();
  let moved: boolean | null = null;
  if (move) {
    const yes = await askMoveIn(move);
    const ok = await api.moveIn(yes);
    if (yes) moved = ok;
  }
  // Said instead of the usual welcome back: the shop the user knows has just come over. A failed copy changed nothing.
  if (moved === false) greet(strings.ui.moveIn.failed);
  const shopShown = refreshShop();
  void noticeBirthday();
  let settings = await api.getSettings();
  applySettings(settings);
  // A shop from before 1.4 moves onto the street once (road-to-1.4.md D7); the welcome back waits for it.
  const days = await api.shopState();
  const moving = settings.onboarded && Boolean(days.town) && !days.told.includes(TOWN_MOVE);
  const S = strings.ui.setup;
  if (!settings.onboarded) {
    settings = await showWelcome(api, settings, await api.envStatus());
    // The name and look just picked show in the shop at once.
    applySettings(settings);
    greet(fill(S.greet, { name: settings.name }));
    // Someone who never had the version before is not told what is new in this one.
    void api.changeDesk({ do: 'readNews', of: NEWS, first: true });
    // First visit: point at the counter until it has been opened once.
    scene.setHint('counter', true);
    pointed.at = Date.now();
    setTimeout(() => greet(S.greetHint), 4000);
  } else if (moved) {
    greet(fill(strings.ui.moveIn.moved, { name: settings.name }));
  } else if (settings.name && !moving) {
    setTimeout(() => void greetBack(settings.name), 1200);
  }
  // After the welcome, so that nothing on it can be pushed aside; the same two the scene opens.
  // The town's street (road-to-1.4.md D1): out of the door and back in on the same page; the work inside goes on.
  let outside = false;
  const goOut = (out: boolean, byUser = true) => {
    if (out === outside) return;
    if (byUser) movedAt = Date.now();
    outside = onStreet = out;
    scene.setOutside(out);
    // The street button keeps focus otherwise, and the arrow keys and Enter would go to it.
    if (out) (document.activeElement as HTMLElement | null)?.blur();
    if (out) guide.leave();
    // A new day may have brought a chapter since the shop last looked (D4).
    if (out) void window.lamplight.shopState().then(tellAbout);
    if (out) game.scene.run('street', { at: scene.room });
    // The tower mended a step since you were last out: it is played out now (J22).
    // Then, a picture of the street for each thing the record owes one (J23).
    // Not while going the rounds, which only pass through: next time, then.
    if (out) { if (!rounds.walking) setTimeout(() => void playShow().then(takePhotos), 400); }
    else { street.endRound(); game.scene.sleep('street'); }
    document.body.classList.toggle('outside', out);
    setOutsideButton(out);
  };
  /**
   * Just looking (plan-2.1.md K89): out on the street with nothing on the screen but the street, the view going along by
   * itself. Any key or a click ends it, and does nothing else; so does a question from the staff, which must be seen.
   */
  const stroll = () => {
    if (riding || inTower) return;
    closePanel();
    goOut(true);
    const note = el('div.stroll-note', { role: 'status' }, strings.ui.stroll.note);
    document.querySelector('#ui')!.append(note);
    setTimeout(() => note.classList.add('gone'), 6000);
    document.body.classList.add('strolling');
    // The scene may only now be starting.
    setTimeout(() => street.drift(true), 300);
    const end = (e?: Event) => {
      e?.preventDefault();
      e?.stopPropagation();
      clearInterval(look);
      window.removeEventListener('pointerdown', end, true);
      window.removeEventListener('keydown', end, true);
      street.drift(false);
      note.remove();
      document.body.classList.remove('strolling');
    };
    const look = setInterval(() => { if (!outside || document.querySelector('.backdrop, #ui > .card, #ui > .dialog, #ui > .serious')) end(); }, 500);
    setTimeout(() => { window.addEventListener('pointerdown', end, true); window.addEventListener('keydown', end, true); }, 300);
  };
  /** The street from the first work to today (plan-2.1.md K217). */
  const lookBack = async () => {
    if (riding || inTower) return;
    const { works } = await api.shopState();
    closePanel();
    if (!works.length) return greet(strings.ui.lookback.none);
    goOut(true);
    setTimeout(() => showLookback({ works, now: () => shopDays.town, home: homeScene(), show: (c) => street.setTown(c), outside: () => outside }), 500);
  };
  const streetNote = el('div.street-note.paper', { role: 'status', hidden: true });
  layer().append(streetNote);
  // Just looking is a button on the street itself (plan-2.1.md D45).
  layer().append(el('button.stroll-button', { type: 'button', onclick: () => stroll() }, strings.ui.stroll.title));
  let noteTimer = 0;
  /**
   * The tower's scene (plan-2.0.md J22): who says what along the bottom, a click or a key cuts it short, the first stroke
   * rings out on the street. After it the tower has its new look, and it is told.
   */
  let showing = false;
  const playShow = async () => {
    const show = showWaiting;
    if (!show || showing || !outside) return;
    showing = true;
    showWaiting = null;
    const S = strings.ui.shows;
    const lines = S[show];
    const skip = (e: Event) => {
      if (e instanceof KeyboardEvent && !['Escape', 'Enter', ' '].includes(e.key)) return;
      e.preventDefault();
      e.stopPropagation();
      street.endShow();
    };
    window.addEventListener('pointerdown', skip, true);
    window.addEventListener('keydown', skip, true);
    clearTimeout(noteTimer);
    const cut = await street.stageShow(show, {
      line: (i) => {
        streetNote.replaceChildren(fill(S.line, { who: strings.guests[lines[i].who as GuestId], text: lines[i].text }), el('span.show-skip', {}, S.skip));
        streetNote.hidden = false;
      },
      strike: () => chime(1, chimeLevel(hearingFrom()), true),
    });
    window.removeEventListener('pointerdown', skip, true);
    window.removeEventListener('keydown', skip, true);
    streetNote.hidden = true;
    street.setTower(towerAt);
    shows.push({ show, cut });
    shopDays.told.add(showTold(show));
    await api.markTold(showTold(show));
    showing = false;
  };
  onTowerStep = () => void playShow().then(takePhotos);
  /**
   * The album (plan-2.0.md J23): out on the street, a picture for each chapter, festival or thing grown in the last few
   * days with none yet. The tower for a chapter of the year, the bridge for a festival, the home shop for what grew.
   */
  let photographing = false;
  // The shop on its way onto the street (moveToTown): no photograph of that, and no word over the one about the move.
  let movingIn = false;
  const photoAt = (part: AlbumPart) => (part === 'year' ? RIVER.tower.x + 28 : part === 'band' ? RIVER.x + BANDSTAND.x + BANDSTAND.w / 2 : part === 'path' ? RIVER.x + PATH_LAMPS[Math.max(0, tales.path.length - 1)].x : part === 'ferry' ? RIVER.x + 660 : part === 'cinema' ? RIVER.x + 753 : part === 'holidays' ? RIVER.bridge.x + RIVER.bridge.w / 2 : doorOf(home.room).x);
  const takePhotos = async () => {
    if (!outside || showing || photographing || movingIn) return;
    photographing = true;
    const shop = await api.shopState();
    const due = photosDue(chronicle({ shop, postcards: [] }), readAlbum(shop.town?.album), localDay(towerClock.now()));
    let took = 0;
    for (const d of due) {
      if (!outside || showing) break;
      const png = await street.takePhoto(photoAt(d.part));
      if (await api.savePhoto({ day: localDay(towerClock.now()), part: d.part, id: d.id }, png.replace(/^data:image\/png;base64,/, ''))) {
        took++;
        photos.push(d.id);
      }
      await new Promise((r) => setTimeout(r, 900));
    }
    if (took) say(strings.ui.chronicle.album.taken);
    photographing = false;
  };
  albumDebug.take = takePhotos;
  /** A picture of whatever is on the canvas now (plan-2.1.md K14): the shop, the garden, the street, the tower or the river. */
  let shooting = false;
  const takeOwn = async () => {
    if (shooting || photographing || movingIn || answerFirst() || commissionFormOpen() || document.querySelector('.backdrop')) return;
    shooting = true;
    const png = await new Promise<string>((done) => {
      game.events.once(Phaser.Core.Events.STEP, () => game.renderer.snapshot((shot) => done((shot as HTMLImageElement).src)));
    });
    shooting = false;
    sfx('click');
    keepOrPrint(png);
  };
  /** A picture taken: into the album, or out as a print. */
  const keepOrPrint = (png: string) => {
    const day = localDay(towerClock.now());
    showPhoto(png, day, {
      keep: async (words) => (await api.savePhoto({ day, part: 'mine', id: `m${Date.now()}`, words }, png.replace(/^data:image\/png;base64,/, ''))) !== null,
      save: (print, name) => api.exportPicture(print, name),
      together: () => openTool('groupphoto'),
    });
  };
  showCaption = () => (streetNote.hidden ? null : streetNote.firstChild?.textContent ?? null);
  street.tint = () => scene.tint;
  street.walker = () => scene.streetWalker();
  street.outside = () => scene.outside();
  street.calm = () => scene.reducedMotion;
  street.hour = () => hourOf(scene.period, new Date().getHours());
  street.now = () => towerClock.now();
  street.seed = () => (fedBirds?.day === localDay(towerClock.now()) ? fedBirds.seed : null);
  street.delivery = () => deliveryWalk(giftsHere(), Date.now());
  street.bookRound = roundNow;
  street.setTower(towerAt);
  hearingFrom = () => (outside ? { street: streetAt(street.cameras.main.scrollX + CANVAS.width / 2) } : { room: scene.room });
  street.onActor = (id) => scene.onActorClick(id);
  street.onNeighbour = hearStory;
  street.onFront = (id, open) => {
    const go = entering(id, { here: scene.room });
    if (go === 'back') return goOut(false);
    if (go === 'visit') return void enterRoom(id as RoomId, true);
    say(strings.ui.town.notes[id]);
  };
  // A stall at the night market (plan-2.0.md J19): its keeper's word for the festival first, then the everyday ones in
  // turn; and while nothing has gone home this festival, the card to take one thing.
  const stallTurns = new Map<StallId, number>();
  street.onStall = (stall) => {
    const holiday = scene.outside().holiday;
    if (!holiday) return;
    const M = marketWords();
    const st = M.stalls[stall];
    const turn = stallTurns.get(stall) ?? 0;
    stallTurns.set(stall, turn + 1);
    const who = STALL_KEEPER[stall];
    const name = (strings.guests as Record<string, string>)[who] ?? who;
    say(fill(M.say, { name, line: turn === 0 ? st.holiday[holiday] : st.lines[(turn - 1) % st.lines.length] }));
    if (!canBuy(market.list, holiday, localDay(towerClock.now()))) return;
    showMarketOffer(fill(M.offer, { name, thing: st.thing }), M, () => {
      const day = localDay(towerClock.now());
      const next = buyAt(market.list, stall, holiday, day);
      if (!next) return;
      market.list = next;
      showKeepsake();
      say(fill(M.taken, { thing: st.thing }));
      void window.lamplight.buyAtMarket(stall, holiday, day).then((list) => {
        if (list) market.list = readMarket(list);
        showKeepsake();
      });
    });
  };
  // A shop's sign by its door says whether it is open and its hours on the note (plan-2.0.md J18).
  street.onSign = (shop) => say(fill(strings.ui.hours.sign, { shop: strings.ui.town.shops[shop], line: hoursLine(shop, towerClock.now(), strings.ui.hours as unknown as HoursStrings, locale()) }));
  // The river street's things answer a click on the note, the line that fits the day first (plan-2.0.md J15): the count
  // goes round their lines, and starts again once the day has changed, so a festival or the rain is told first.
  const thingTurns = new Map<RiversideId, { day: string; turn: number }>();
  // A bird (plan-2.1.md K9): one you know is said hello to and counted once a visit; one you do not is a small riddle.
  street.front = () => front;
  street.onPaperBoat = (line) => { sfx('click'); showTheirBoat(api, line); };
  street.onFly = ({ lit, all }) => {
    sfx('click');
    say(all ? strings.ui.sights.fliesAll : fill(strings.ui.sights.fliesLit, { n: String(lit) }));
    void api.changeDesk({ do: 'sight', fly: true });
  };
  street.onMoon = () => say(strings.ui.sights.moonSaid[phaseOf(Date.now())]);
  street.onFigure = (id) => { const F = strings.ui.sights.figures[id]; sfx('click'); say(fill(strings.ui.sights.figureSaid, { name: F.name, note: F.note })); void api.changeDesk({ do: 'sight', stars: id }); };
  street.onStar = () => { sfx('bell'); showWish(api); };
  street.onRainbow = () => { say(strings.ui.sights.rainbow); void api.changeDesk({ do: 'sight', rainbow: true }); };
  street.onFrontBoard = () => void showFrontBoard(api, syncNotes);
  street.onBird = (v) => {
    const B = strings.ui.birds;
    if (!knownBirds.has(v.id)) return showBird(v.id, v.seed, () => {
      knownBirds.add(v.id);
      birdsMet.add(v.key);
      return window.lamplight.seeBird(v.id);
    });
    sing(v.id);
    say(fill(B.again[v.seed % B.again.length], { name: B.birds[v.id].name }));
    if (!birdsMet.has(v.key)) void window.lamplight.seeBird(v.id);
    birdsMet.add(v.key);
  };
  // Something on the bank picked up (plan-2.1.md K8).
  street.onFind = ({ id, spot }) => void window.lamplight.pickUp(id, spot).then((got) => {
    street.bank?.take(spot, scene.reducedMotion);
    if (!got) return;
    const day = localDay(towerClock.now());
    bank.kept = { day, taken: [...takenOn(bank.kept, day), spot] };
    const letters = strings.ui.finds.letters;
    const before = bank.finds.find((f) => f.id === id);
    showFind({ id, first: got === 'first', letter: id === 'bottle' ? letters[(before?.n ?? 0) % letters.length] : null, canReturn: isOwned(id) && !before?.back }, () => window.lamplight.giveFindBack(id));
    void window.lamplight.shopState().then((s) => { bank.finds = readFound(s.town?.finds); });
  });
  street.onCinema = (showing) => {
    if (showing) void showCinema(api, tales.cinema.at(-1)!.day, localDay(new Date()));
    else if (tales.cinema.length >= CINEMA_TELLERS.length) say(fill(strings.ui.films.tonight, { name: strings.ui.films.list[onTonight(tales.cinema.at(-1)!.day, localDay(new Date()))].name }));
    else if (tales.cinema.length) say(strings.ui.cinema[tales.cinema.length - 1]);
  };
  street.onFerry = (boarding) => {
    if (boarding) void showFerry(api, scene.outside().season);
    else if (tales.ferry.length) say(strings.ui.ferry[tales.ferry.length - 1]);
  };
  street.onSwapShelf = () => void showSwapShelf(api, localDay(new Date()), syncNotes);
  street.onPathLamp = (i) => {
    const left = street.lightLamp(i);
    // Your evening with the matches (plan-2.1.md K250), once all twelve are up and it is dark: one evening, once.
    if (left === null) {
      if (tales.path.length < LAMP_TELLERS.length || (scene.period !== 'dusk' && scene.period !== 'night') || litOn === tales.today) return say(strings.ui.pathLamps[i]);
      return showLightUp(() => { litOn = tales.today; street.lampsYours(true); say(strings.ui.lightUp.go); });
    }
    sfx('click');
    if (left) return say(fill(strings.ui.lightUp.left, { n: String(left) }));
    void window.lamplight.litLamps().then((n) => {
      street.lampsYours(false);
      const L = strings.ui.lightUp;
      say(n === null ? L.again : `${(L.nights as Record<string, string>)[String(n)] ?? L.nod} ${fill(L.count, { n: String(n) })}`);
    });
  };
  street.onThing = (id, x) => {
    // New Year's night: a round of fireworks from the dock (plan-2.0.md J45). Before the crusts: they only run at night,
    // when no duck comes for a handful anyway.
    if ((id === 'dock' || id === 'river') && street.fireworks?.on) return setOffFireworks();
    // Of an evening a lantern goes on the water (plan-2.1.md K36), once the ducks are asleep or the crusts are gone.
    if (id === 'river' && canFloat() && (scene.period === 'night' || !crustsLeft(crusts.bag, crusts.today))) return offerLantern(x, say);
    // With crusts from the bakery today, a click on the water scatters a handful there (plan-2.0.md J35).
    if (id === 'river' && givenToday(crusts.bag, crusts.today)) return scatterCrusts(x, say);
    // On a snowy day the wildflowers by the bench are where a snowman goes up (plan-2.0.md J43).
    if (id === 'wildflowers' && snowmanSpot(x) && snowmanClick()) return;
    const day = { ...scene.outside(), period: scene.period, tower: towerAt, angler: !!street.river?.anglerHere, stage: bandAt, concert: concertNow() !== null };
    const key = Object.values(day).join('|');
    const was = thingTurns.get(id);
    const turn = was?.day === key ? was.turn + 1 : 0;
    thingTurns.set(id, { day: key, turn });
    say(riversideLine(id, { ...day, turn }, strings.ui.riverside as unknown as RiversideStrings));
    // The festivals' small things (plan-2.0.md J25): the riddles under the lamps, the race from the bridge, the mooncakes.
    const moment = street.festival?.moment;
    if (id === 'lamp' && moment === 'riddles') askRiddle();
    if (id === 'bridge' && moment === 'race' && !street.festival?.racing) showRaceOffer(runRace);
    // A kite from the bridge on a spring day (plan-2.0.md J44).
    if (id === 'bridge' && street.kite?.canFly) offerKite();
    if (id === 'bench' && moment === 'moon') {
      if (street.festival?.mooncakesOut) say(strings.ui.festivals.moon.again);
      else showMooncakeOffer(() => { street.festival?.layMooncakes(); say(strings.ui.festivals.moon.laid); });
    }
    const again = openedAgain(id, { ...day, turn });
    const busy = (id === 'bench' && moment === 'moon') || (id === 'bridge' && (moment === 'race' || !!street.kite?.canFly));
    if (again && !busy) openTool(again);
    // At dawn and dusk the old angler will row you up the river (plan-2.0.md J30).
    if (id === 'angler' && day.angler) showRideOffer(startRide, sitAndFish);
    // Once the scaffolding is up, the door is open and you can go in (plan-2.0.md J17).
    if (id === 'tower' && canEnter(towerAt)) showBelfryOffer(enterTower);
    // The band on a Saturday evening (plan-2.1.md K6).
    if (id === 'stage' && day.concert) openConcert(say);
  };
  /** A round from the dock (J45): its shells whistle up and boom as they burst, and the note says so. */
  const setOffFireworks = () => {
    const F = strings.ui.fireworks;
    const now = Date.now();
    for (const l of street.fireworks!.setOff(now)) {
      setTimeout(() => hearFirework('whistle'), l.at - now);
      setTimeout(() => hearFirework('boom'), l.at - now + FIREWORKS.riseMs);
    }
    say(scene.reducedMotion ? F.calm : F.set[fireworksTurn++ % F.set.length]);
  };
  /**
   * The snowman (J43): in the snow by daylight the card to start one, then a step a click with its line, and once it has
   * its scarf, a line about it in turn. False when there is none to build, so the wildflowers say their own line.
   */
  const snowmanTurn = { night: false, turn: 0 };
  const snowmanClick = (): boolean => {
    const S = strings.ui.snowman;
    const add = () => say(S.steps[street.snowman!.add(localDay(towerClock.now())) - 1]);
    const step = street.snowman?.step ?? 0;
    if (step === 0) {
      if (!canStart(scene.outside().sky, scene.period)) return false;
      showSnowmanOffer(add);
    } else if (step < SNOWMAN_STEPS) add();
    else {
      // The night's line first once it is dark, then the rest in turn, as the street's things do.
      const night = scene.period === 'night';
      Object.assign(snowmanTurn, night === snowmanTurn.night ? { turn: snowmanTurn.turn + 1 } : { night, turn: 0 });
      say(dayLine(S.done, [night ? 'night' : null], snowmanTurn.turn));
    }
    return true;
  };
  /** The lantern festival's riddles (J25): each asked in turn from where the day starts, until all are guessed tonight. */
  const askRiddle = () => {
    const day = localDay(towerClock.now());
    if (riddleNight.day !== day) Object.assign(riddleNight, { day, solved: new Set<number>() });
    const order = riddleOrder(day);
    const next = () => order.find((i) => !riddleNight.solved.has(i)) ?? null;
    const first = next();
    if (first === null) return say(strings.ui.festivals.riddles.done);
    say(strings.ui.festivals.riddles.says);
    showRiddle(first, next, (i) => riddleNight.solved.add(i));
  };
  /** The dragon boat race (J25): off they go, and who was home first against the guess. */
  const runRace = (guess: Boat) => {
    const R = strings.ui.festivals.race;
    say(R.start);
    void street.startRace(racePlan(() => festivalDebug.rolls.shift() ?? Math.random()))
      .then((winner) => say(fill(winner === guess ? R.won : R.lost, { boat: R.boats[winner] })));
  };
  // A kite from the bridge in spring (plan-2.0.md J44): a strip to reel it while it is up; the first of each spring greeted.
  const reelKite = (way: 1 | -1) => {
    const K = kiteWords();
    say(street.kite?.reel(way) ? (way > 0 ? K.higher : K.lower) : way > 0 ? K.top : K.bottom);
  };
  const kiteBar = kiteStrip({
    up: () => reelKite(1),
    down: () => reelKite(-1),
    take: () => {
      street.kite?.takeIn();
      kiteBar.hide();
      say(kiteWords().taken);
    },
  });
  layer().append(kiteBar.strip);
  const offerKite = () => {
    if (street.kite?.flying) return say(kiteWords().again);
    showKiteOffer((kite) => {
      const K = kiteWords();
      street.kite?.fly(kite);
      kiteBar.show(kite);
      say(fill(K.flying, { kite: K.names[kite] }));
      const told = kiteTold(localDay(towerClock.now()));
      if (shopDays.told.has(told)) return;
      shopDays.told.add(told);
      void window.lamplight.markTold(told);
      setTimeout(() => say(K.first), 2600);
    });
  };
  street.onKite = () => reelKite(1);
  street.onKiteDown = () => {
    kiteBar.hide();
    say(kiteWords().grounded);
  };
  // The river shops' blackboards (plan-2.0.md J36): the line chalked for the day, read out on the note.
  street.onBoard = (shop) => {
    const day = bookShop.day;
    const names = strings.ui.flowers.names as Record<string, string>;
    const lower = locale().startsWith('en');
    const line = boardLine(shop, {
      day, holiday: scene.outside().holiday, fresh: freshOn(day), back: backOn(day, bookShop.sales),
      shelf: shelfNow().flatMap((c) => c.books),
      club: shop === 'bookshop' && bookShop.guide && clubStart(towerClock.now()) ? clubGuideBook() : null,
    }, strings.ui.boards as unknown as BoardStrings, {
      flower: (id) => (lower ? names[id].toLowerCase() : names[id]), book: (id) => bookName(id).title,
    }, (xs) => new Intl.ListFormat(locale(), { style: 'long', type: 'conjunction' }).format(xs));
    say(fill(strings.ui.boards.say[shop], { line }));
  };
  /** Sitting on the dock with the old angler (plan-2.0.md J31): his season, the hour and the festival decide the fish. */
  const sitAndFish = () => {
    const out = scene.outside();
    const card = showFishing({ season: out.season, period: scene.period, holiday: out.holiday, calm: scene.reducedMotion }, {
      roll: () => fishingDebug.rolls.shift() ?? Math.random(),
      keep: (fish) => window.lamplight.catchFish(fish),
    });
    fishingDebug.state = card.state;
  };
  /**
   * The boat ride (plan-2.0.md J30): its scene over the street, the street's clicks and keys held off, and his words in a
   * strip under the picture. Over at the cafe's back, a moment later the picture fades and you are on the dock again.
   */
  let riding = false;
  // The streets' sounds (plan-2.0.md J20): the murmur, the water, the rain and the oars, for where you are and what the
  // sky is doing, looked at a few times a second as the view moves.
  const hearingNow = () => ({ outside, x: street.cameras.main.scrollX + CANVAS.width / 2, room: scene.room, sky: scene.outside().sky, period: scene.period, riding });
  setInterval(() => setAmbience(ambience(hearingNow())), 400);
  let inTower = false;
  const strip = rideStrip(() => endRide());
  layer().append(strip.strip);
  const startRide = () => {
    if (riding || !outside) return;
    riding = true;
    movedAt = Date.now();
    const period = scene.period;
    const out = scene.outside();
    const opening = rideOpening(out, period);
    const R = strings.ui.ride;
    ride.onStop = (stop: RideStop) => strip.say(stop === 'dock' && opening ? R.festival[opening] : rideLine(stop, period, R.stops as Record<RideStop, string[]>));
    ride.onEnd = () => {
      strip.say(R.end);
      window.setTimeout(() => {
        if (!riding) return;
        ride.cameras.main.fadeOut(500);
        window.setTimeout(endRide, 550);
      }, 2500);
    };
    street.input.enabled = false;
    game.scene.run('ride', { period, outside: out, calm: scene.reducedMotion });
    game.scene.bringToTop('ride');
    strip.show();
    document.body.classList.add('riding');
  };
  const endRide = () => {
    if (!riding) return;
    riding = false;
    game.scene.stop('ride');
    street.input.enabled = true;
    strip.hide();
    document.body.classList.remove('riding');
  };
  Object.assign(rideDebug, { start: startRide, end: endRide, state: () => (riding ? { ...ride.state(), line: strip.text } : null) });
  window.addEventListener('keydown', (e) => {
    if (!riding || e.key !== 'Escape') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    endRide();
  }, true);
  /**
   * Inside the clock tower (plan-2.0.md J17): its scene over the street, the street's clicks and keys held off, the floor
   * and what is said in a strip under the picture. The arrow keys go up and down the stairs, Esc goes back out. Lit, the
   * bell rings once when clicked, by day; on the hour it swings as it strikes.
   */
  const belfryWords = () => strings.ui.belfry as unknown as BelfryStrings;
  const towerStrip = belfryStrip({ up: () => towerInside.step(1), down: () => towerInside.step(-1), out: () => leaveTower() });
  layer().append(towerStrip.strip);
  const insideTurns = new Map<BelfryThing, number>();
  const enterTower = () => {
    if (inTower || riding || !outside) return;
    inTower = true;
    movedAt = Date.now();
    insideTurns.clear();
    towerInside.onFloor = (floor: Floor) => towerStrip.at(floor, floorLine(floor, towerAt, belfryWords()));
    towerInside.onThing = (id: BelfryThing) => {
      const turn = insideTurns.get(id) ?? 0;
      insideTurns.set(id, turn + 1);
      if (id === 'bell' && towerAt === 'lit') {
        const hour = towerClock.now().getHours();
        if (hour >= QUIET_HOURS.from || hour < QUIET_HOURS.to) return towerStrip.say(belfryWords().quiet);
        chime(1, 1);
        towerInside.ring(1);
      }
      towerStrip.say(insideLine(id, towerAt, turn, belfryWords()));
    };
    towerInside.onScope = () => void lookUp();
    street.input.enabled = false;
    towerStrip.show();
    game.scene.run('belfry', { stage: towerAt, period: () => scene.period, calm: scene.reducedMotion, now: () => towerClock.now() });
    game.scene.bringToTop('belfry');
    document.body.classList.add('in-tower');
  };
  /** The telescope on the bell floor (plan-2.0.md J46): the season's sky on a clear night, else a word on why not. */
  const lookUp = async () => {
    const out = scene.outside();
    const why = lookFor(scene.period, out.sky);
    if (why) return towerStrip.say(strings.ui.stars[why]);
    // Why there was nothing to see, said before it got dark or cleared up, does not stay under the stars.
    towerStrip.say(floorLine(towerInside.floor, towerAt, belfryWords()));
    const found = (await window.lamplight.shopState()).town?.stars?.map((c) => c.id) ?? [];
    starsDebug.state = showStars({ season: out.season, calm: scene.reducedMotion }, { found, keep: (id) => window.lamplight.spotStars(id) }).state;
  };
  starsDebug.look = () => void lookUp();
  const leaveTower = () => {
    if (!inTower) return;
    if (document.querySelector('.stars-card')) closePanel();
    inTower = false;
    game.scene.stop('belfry');
    street.input.enabled = true;
    towerStrip.hide();
    document.body.classList.remove('in-tower');
  };
  onStrike = (strokes) => {
    if (!inTower) return;
    towerInside.ring(strokes);
    towerStrip.say(belfryWords().rang);
  };
  Object.assign(belfryDebug, { enter: enterTower, leave: leaveTower, state: () => (inTower && towerInside.sys.settings.status === Phaser.Scenes.RUNNING ? { ...towerInside.state(), line: towerStrip.text } : null) });
  window.addEventListener('keydown', (e) => {
    if (!inTower || document.querySelector('.stars-card')) return;
    const keys: Record<string, () => void> = { ArrowUp: () => towerInside.step(1), ArrowDown: () => towerInside.step(-1), Escape: leaveTower };
    if (!keys[e.key]) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    keys[e.key]();
  }, true);
  /**
   * Into another room, on the same page (D2): built the first time, it becomes `scene` and `stage`. The room left behind
   * waits out of sight and goes on working (D3); one with nothing left to do is taken down, unless it is the home shop.
   * `byUser`: gone into by the user, from the street or the calling button, rather than following an order.
   */
  const enterRoom = async (room: RoomId, byUser: boolean) => {
    if (byUser) movedAt = Date.now();
    const next = await roomOf(room);
    setCalling(null, room);
    if (next.scene !== scene) {
      guide.leave();
      const left = rooms.get(scene.room);
      left?.scene.setOutside(true);
      if (left) left.stage.onScreen = false;
      scene = next.scene;
      stage = next.stage;
      stage.onScreen = true;
      // Its blackboard is chalked as it comes on screen: the running card, if open, says the same.
      refreshRunning();
      if (current) applySettings(current);
    }
    if (outside) goOut(false, byUser);
    else scene.setOutside(false);
    tidyRooms();
    // A bouquet you sent on their counter (plan-2.0.md J32): their thank-you comes first, the once.
    if (recipientIn(room)) applyGifts();
    if (!outside && isKeptRoom(room) && !running && !thankFor(room) && !giveCrustsIn(room) && !pressIn(room)) greetIn(room);
    // A first visit: whoever is in offers to show one round, unless one is only calling on the rounds or work is under way.
    if (byUser && isShownIn(room) && !shopDays.told.has(shownKey(room)) && !running && !rounds.walking && !rounds.state()) guide.offer(room);
    // The postcards opened since last time are on the board by the time anyone looks.
    if (room === 'post') void window.lamplight.keptPostcards().then((cards) => next.scene.setPostcards(cards));
    // The flower shop's stand as it is this morning, and its flower cards on the wall (plan-2.0.md J12).
    if (room === 'flowershop') {
      flowerShop.cameAt = Date.now();
      void syncFlowers(next.scene);
    }
    if (room === 'bookshop') {
      bookShop.cameAt = Date.now();
      void syncBooks();
    }
  };
  showRoom = enterRoom;
  /** Going the rounds (shared/route.ts): to where a tool lives, along the street if it is another shop, over to the thing, and it opens. */
  rounds.callAt = async (tool, still) => {
    const room = livesAt(tool) ?? homeScene();
    const calm = scene.reducedMotion;
    guide.leave();
    if (outside || scene.room !== room) {
      const from = scene;
      if (!calm) {
        const way = street.walkRound(avatarKey(current?.avatar ?? DEFAULT_AVATAR), outside ? street.facing() : from.room, room);
        goOut(true);
        from.youGone();
        await way;
      } else from.youGone();
      if (!still()) return;
      await enterRoom(room, true);
      if (!still()) return;
    }
    const thing = thingAt(room, tool);
    keeperOver(thing);
    if (!calm) await Promise.race([scene.youCall(placeOfThing(thing), thing), wait(CALL_WAIT_MS)]);
    if (still()) openTool(tool);
  };
  rounds.over = () => void scene.youOff();
  rounds.busy = () => riding || inTower || answerFirst() || !!commissionFormOpen();
  guide.busy = rounds.busy;
  const say = (text: string) => {
    streetNote.textContent = text;
    streetNote.hidden = false;
    clearTimeout(noteTimer);
    noteTimer = window.setTimeout(() => { streetNote.hidden = true; }, readFor(3000));
  };
  /**
   * The move onto the street: out of the door, the four carry the shop in, back inside, and what it had gathered settles
   * into place. A click or a key cuts it short, and everything is in place at once; with calm motion nothing walks. Shown once.
   */
  const moveToTown = async (grown: GrowthId[], calm: boolean) => {
    let cut = false;
    if (!calm) {
      scene.growth.setGrown([]);
      movingIn = true;
      goOut(true);
      streetNote.textContent = strings.ui.town.moving;
      streetNote.hidden = false;
      const skip = (e: Event) => {
        if (e instanceof KeyboardEvent && !['Escape', 'Enter', ' '].includes(e.key)) return;
        e.preventDefault();
        e.stopPropagation();
        street.endParade();
      };
      window.addEventListener('pointerdown', skip, true);
      window.addEventListener('keydown', skip, true);
      cut = await street.parade(MOVERS, home.room);
      window.removeEventListener('pointerdown', skip, true);
      window.removeEventListener('keydown', skip, true);
      streetNote.hidden = true;
      goOut(false);
      movingIn = false;
    }
    // Cut short, they are simply there.
    scene.growth.setGrown(grown, calm || cut ? [] : grown);
    shopDays.told.add(TOWN_MOVE);
    await api.markTold(TOWN_MOVE);
  };
  /**
   * The town map (plan-2.0.md J16): who is in each room, as its scene has them if it has been built and otherwise its
   * keeper alone; who is out on the street (the one on an errand, a neighbour on the way over, those waiting with a
   * story, the angler on the dock); and where you are. A shop's name walks the view there, out of the room first.
   */
  const openMap = () => {
    const inside: MapInput['inside'] = {};
    for (const room of ROOMS) {
      const built = rooms.get(room)?.scene;
      if (!built) inside[room] = isKeptRoom(room) ? [...ROOM_CREW[room]] : [];
      else {
        const guest = built.guestId();
        inside[room] = [...[...ALL_STAFF, 'cat' as const].filter((a) => built.anchorOf(a) !== null), ...(guest ? [guest] : [])];
      }
    }
    const out: MapInput['out'] = [];
    const errand = scene.streetWalker();
    if (errand) out.push({ who: errand.actor, x: errand.x });
    if (street.strolling) out.push({ who: street.strolling.who, x: street.strolling.x });
    for (const who of waiting(tales.stories, tales.done, tales.today)) out.push({ who, x: waitAt(who).x });
    if (anglerOut(scene.period, scene.outside().sky)) out.push({ who: 'angler', x: RIVER.x + DOCK_AT.x + 16 });
    const here = outside ? { x: street.cameras.main.scrollX + CANVAS.width / 2 } : { room: scene.room };
    showTownMap(townMap({ inside, out, here }), (id) => {
      street.travelTo(id);
      if (!outside) goOut(true);
    }, mapDone(oldMap.map) ? () => showOldTown(openMap) : undefined, (id) => {
      // The shops at lunch, closed or resting say so on their tile (J18).
      const state = hoursNow(id as RoomId);
      return state ? strings.ui.hours.map[state] : null;
    });
  };
  /** Walk the view to a shop's door or a point along the town, out of the room first. */
  const walkTo = (at: ShopId | number) => {
    if (typeof at === 'number') street.travelToX(at);
    else street.travelTo(at);
    if (!outside) goOut(true);
  };
  /** What is on in the town today and this week (plan-2.1.md K7), and what is waiting for you, from the toolbar or T. */
  const openToday = async () => {
    if (riding || inTower || answerFirst() || commissionFormOpen() || document.querySelector('.backdrop')) return;
    const desk = await api.desk();
    const now = towerClock.now();
    const out = scene.outside();
    const so = { club: !!bookShop.guide, round: bookShop.cubbies.length > 0, concerts: bandAt === 'open' };
    const waits: Waiting[] = [];
    const teller = yearTeller();
    if (teller) waits.push({ kind: 'story', who: teller, go: () => void enterRoom(foundIn(teller, homeScene()), true) });
    for (const who of waiting(tales.stories, tales.done, tales.today)) waits.push({ kind: 'story', who, go: () => walkTo(waitAt(who).x) });
    if (letterNow(await api.shopState()) !== null) waits.push({ kind: 'letter', go: () => void openLetters() });
    const town = await api.shopState();
    const pots = readPots(town.town?.pots).pots.filter((p) => p !== null);
    if (pots.some(inBloom)) waits.push({ kind: 'bloom', go: () => void openPots() });
    else if (pots.some((p) => thirsty(p, localDay(now)))) waits.push({ kind: 'water', go: () => void openPots() });
    const favour = favourToday(town, localDay(now));
    if (favour) waits.push({ kind: favourDone(town) ? 'favourDone' : 'favour', who: favour.who, go: () => void openFavour() });
    if (lanternBack(lanterns, localDay(now))) waits.push({ kind: 'lantern', go: openLanterns });
    for (const n of desk.notes) if (!n.done && n.due && n.due <= localDay(now)) waits.push({ kind: 'note', text: n.text, again: !!n.every, go: openNotes, done: async (on) => { const next = await api.changeDesk({ do: 'editNote', id: n.id, done: on }); if (next) syncNotes(next); } });
    // Something made on this day some time ago (plan-2.1.md K100).
    const { works, met } = town;
    // A neighbour's birthday (plan-2.1.md K125), until something is given.
    const whose = neighbourBirthday(localDay(now));
    if (whose && met?.some((m) => m.id === whose) && !readBirthdays(town.town?.birthdays).some((b) => b.day === localDay(now))) waits.push({ kind: 'count', of: 'town', text: fill(strings.ui.birthday.title, { name: strings.guests[whose] }), go: () => void showBirthday(api, localDay(new Date())) });
    const then = backThen(works, localDay(now));
    if (then) {
      const B = strings.ui.backThen;
      const { ago, work } = then;
      const when = 'years' in ago ? (ago.years === 1 ? B.year : fill(B.years, { n: String(ago.years) })) : 'days' in ago ? B.hundred : ago.months === 6 ? B.half : B.month;
      waits.push({ kind: 'count', of: 'look', text: fill(B.line, { when, title: work.title }), go: () => void showPeek(api, [work], 0, () => void openToday()) });
    }
    // Projects due within a week, or past their day (plan-2.1.md K97), but not the ones put away.
    const dueSoon = Object.entries(desk.dues).filter(([, day]) => daysTo(localDay(now), day) <= 7);
    if (dueSoon.length) {
      const board = await api.projectBoard();
      for (const [id, day] of dueSoon.sort((a, b) => a[1].localeCompare(b[1]))) {
        const p = board.find((b) => b.id === id && !b.archived);
        if (p) waits.push({ kind: 'count', text: `${p.title} ${dueWords(day)}`, go: () => void showTimeline(api, id) });
      }
    }
    // Something with someone else for a month or more (plan-2.1.md K157).
    // Something to pay, or about to run out (plan-2.1.md K374).
    const due = billWords(desk.bills, localDay(now));
    // Money nearly at the most set for the month (plan-2.1.md K424).
    const tight = leftOf(desk.purse, desk.purseMost, localDay(now).slice(0, 7)).filter((l) => l.left < l.most * 0.1).sort((a, b) => a.left / a.most - b.left / b.most)[0];
    if (tight) waits.push({ kind: 'count', text: purseLeft(tight), go: () => void showPurse(api, localDay(new Date())) });
    // Someone comes today, or tomorrow, or should have come (D1).
    const booked = bookingWords(desk.bookings, localDay(now));
    if (booked) waits.push({ kind: 'count', text: booked, go: () => void showBookings(api, localDay(new Date()), syncNotes) });
    const pill = pillsWait(desk.pills, localDay(now));
    if (pill) waits.push({ kind: 'count', text: pill, go: () => void showPills(api, localDay(new Date()), syncNotes) });
    const school = homeworkWords(desk.homework, localDay(now), desk.schoolBag);
    if (school) waits.push({ kind: 'count', text: school, go: () => void showHomework(api, localDay(new Date()), syncNotes) });
    const working = workGoing(desk.worktime) ?? workPaidLow(desk.worktime, localDay(now));
    if (working) waits.push({ kind: 'count', text: working, go: () => void showWorktime(api, localDay(new Date()), syncNotes) });
    const owes = owedWords(desk.receipts.list, localDay(now));
    if (owes) waits.push({ kind: 'count', text: owes, go: () => void showReceipts(api, localDay(new Date()), syncNotes) });
    // The month before, not closed yet, for somebody who closes them (docs/closing.md).
    const unclosed = closingWords(desk, localDay(now));
    if (unclosed) waits.push({ kind: 'count', text: closingWaits(unclosed), go: () => openTool('closing') });
    const pages = manuscriptWords(desk.manuscripts, localDay(now));
    if (pages) waits.push({ kind: 'count', text: pages, go: () => void showManuscript(api, localDay(new Date()), syncNotes) });
    const talk = appliedWords(desk.applied, localDay(now));
    if (talk) waits.push({ kind: 'count', text: talk, go: () => void showApplied(api, localDay(new Date()), syncNotes, (want) => void newCommission([], true, { want })) });
    const doctor = visitWords(desk.visits, localDay(now));
    if (doctor) waits.push({ kind: 'count', text: doctor, go: () => void showVisits(api, localDay(new Date()), syncNotes) });
    const low = stockWords(desk.stock);
    if (low) waits.push({ kind: 'count', text: low, go: () => void showStock(api, localDay(new Date()), syncNotes) });
    if (due) waits.push({ kind: 'count', text: due, go: () => void showDues(api, localDay(new Date()), syncNotes) });
    const lent = [...desk.things].sort((a, b) => lentFor(b, localDay(now)) - lentFor(a, localDay(now)))[0];
    if (lent && lentFor(lent, localDay(now)) >= LENT_LONG) waits.push({ kind: 'count', text: fill(strings.ui.things.line, { name: lent.name, who: lent.to!, n: String(lentFor(lent, localDay(now))) }), go: () => void showThings(api, localDay(new Date())) });
    // What the day's plan has now, or next (plan-2.1.md K143).
    const on = nowOn(desk.plan[localDay(now)] ?? [], `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`);
    if (on.now ?? on.next) waits.push({ kind: 'count', text: blockWords((on.now ?? on.next)!), go: () => void showDayPlan(api, localDay(new Date())) });
    // The user's own people (plan-2.1.md K136): birthdays within the week, and one who has not been heard from in a while.
    const people = peopleNow(desk.people, localDay(now), locale());
    const openPeople = () => void showPeople(api, localDay(new Date()));
    for (const p of people) { const left = birthdayIn(p, localDay(now)); if (left !== null && left <= 7) waits.push({ kind: 'count', text: birthdayWords(p, left), go: openPeople }); }
    const long = people.find((p) => (overdue(p, localDay(now)) ?? -1) >= 0);
    if (long) waits.push({ kind: 'count', text: fill(strings.ui.people.line, { name: long.name }), go: openPeople });
    // The month just over, on the first two days of the next (plan-2.1.md K134).
    if (now.getDate() <= 2) {
      const past = monthsFrom(localDay(now).slice(0, 7), -1);
      if (!emptyMonth(monthSum(past, localDay(now), { works, commissions: [], desk }))) waits.push({ kind: 'count', of: 'look', text: strings.ui.monthSum.ready, go: () => void showMonthSum(api, localDay(new Date()), past) });
    }
    // A picture postcard from someone who took the ferry (plan-2.1.md K301).
    if (ferryRuns() && cardHere(desk.farCards, localDay(now)) !== null) waits.push({ kind: 'count', of: 'town', text: strings.ui.farCards.arrived, go: openFarCards });
    // A neighbour with something to say (plan-2.1.md K359).
    const state = await api.shopState();
    const near = nearWaiting(api, desk, (state.met ?? []).map((m) => m.id), state.works.length);
    if (near) waits.push({ kind: 'count', of: 'town', ...near });
    // The weekly paper on the counter (plan-2.1.md K334), until it has been opened.
    const paper = latestIssue(await api.shopState(), localDay(now));
    if (paper && paper > (desk.gazette ?? '')) waits.push({ kind: 'count', of: 'town', text: strings.ui.gazette.waiting, go: () => void showGazette(api, localDay(new Date()), syncNotes) });
    // Something else on the little shelf (plan-2.1.md K350).
    if (swapReady(desk.swapShelf, localDay(now))) waits.push({ kind: 'count', of: 'town', text: strings.ui.swapShelf.waiting, go: () => void showSwapShelf(api, localDay(new Date()), syncNotes) });
    // What this version brought (plan-2.1.md K315), for someone who was here before it.
    if (desk.news !== NEWS && works.length) waits.push({ kind: 'count', of: 'look', text: strings.ui.news.waiting, go: openNews });
    // A letter from oneself whose day has come (plan-2.1.md K132).
    if (lettersHere(desk.later, localDay(now)).length) waits.push({ kind: 'count', of: 'look', text: strings.ui.later.arrived, go: () => void showLater(api, localDay(new Date())) });
    // The day's sheet in one line: habits, chores, numbers, water, how the day was (plan-2.1.md K396).
    const toWrite = toNote(desk, localDay(now));
    if (toWrite.length) waits.push({ kind: 'habits', text: toWrite.slice(0, 5).join(strings.ui.habits.join) + (toWrite.length > 5 ? fill(strings.ui.dayLog.andMore, { n: String(toWrite.length - 5) }) : ''), go: () => void showDayLog(api, localDay(new Date()), syncNotes) });
    if (desk.decks.some((d) => dueCards(d, localDay(now)).length)) waits.push({ kind: 'decks', go: () => void showDecks(api, localDay(new Date()), syncNotes) });
    // The days counted down to (plan-2.1.md K60), the nearest two within a month.
    for (const c of counted(desk.counts, localDay(now)).filter((c) => c.left >= 0 && c.left <= 31).slice(0, 2)) waits.push({ kind: 'count', text: fill(strings.ui.counts.line, { name: c.name, left: leftWords(c) }), go: () => void showCounts(api, localDay(new Date()), syncNotes) });
    // The user's own words about this day before (plan-2.1.md K154).
    const wrote = wroteThen(desk.days, localDay(now));
    if (wrote) {
      const B = strings.ui.backThen;
      const when = 'years' in wrote.ago ? (wrote.ago.years === 1 ? B.year : fill(B.years, { n: String(wrote.ago.years) })) : wrote.ago.months === 6 ? B.half : B.month;
      const words = [...wrote.words.replace(/\s+/g, ' ')];
      waits.push({ kind: 'count', of: 'look', text: fill(B.wrote, { when, text: words.length > 40 ? `${words.slice(0, 40).join('')}\u2026` : words.join('') }), go: () => void showMonth(api, localDay(new Date()), wrote.day.slice(0, 7), wrote.day) });
    }
    // One of the user's own clippings, another each day (plan-2.1.md K146).
    const clip = clipOf(desk.clips, localDay(now));
    if (clip) {
      const words = [...clip.text.replace(/\s+/g, ' ')];
      waits.push({ kind: 'count', of: 'look', text: fill(strings.ui.clips.today, { text: words.length > 40 ? `${words.slice(0, 40).join('')}\u2026` : words.join('') }), go: () => void showClips(api, (want) => void newCommission([], true, { want })) });
    }
    if (anglerOut(scene.period, out.sky)) waits.push({ kind: 'angler', go: () => walkTo(RIVER.x + DOCK_AT.x + 16) });
    if (canEnter(towerAt) && lookFor(scene.period, out.sky) === null) waits.push({ kind: 'stars', go: () => walkTo(RIVER.tower.x) });
    // From the evening on, a look back at the day (plan-2.1.md K216).
    if (now.getHours() >= 18) waits.push({ kind: 'count', text: strings.ui.dayEnd.title, go: openDayEnd });
    const idea = hunchOf(hunchesFor(desk, (await api.getMemory()).commissions, localDay(now), (k) => strings.ui.purse.kinds[k]), localDay(now));
    const hunch = idea && hunchCard(api, idea, { slip: (start) => void newCommission([], true, start), revise: (w) => void revise(w.id, w.title) });
    const titles = new Map((await api.projectBoard()).map((p) => [p.id, p.title]));
    const own = { on: (day: string) => onDay(desk, day, localDay(now), titles).length + desk.notes.filter((n) => !n.done && n.due === day).length, go: (day: string) => void showWeekAhead(api, localDay(new Date()), day) };
    showToday({ own, hunch, now, sky: out.sky, events: eventsOn(now, so), waiting: waits, week: weekAfter(now, so), print: () => void printDay(api, localDay(now)), zones: { text: desk.zones.map((z) => zoneWords(z, new Date())), go: openKept }, three: threeBox(desk, localDay(now), async (c) => { const next = await api.changeDesk(c); if (next) syncNotes(next); return next; }) }, (e) => {
      const at = placeOf(e, { bridge: RIVER.bridge.x + RIVER.bridge.w / 2, stage: RIVER.x + BANDSTAND.x + BANDSTAND.w / 2 });
      return at === null ? null : () => walkTo(at);
    });
  };
  /**
   * Find anything by typing (plan-2.1.md K3): what can be done, the works, the projects, the saved slips, the kinds of
   * commission, the shops and the settings. With nothing typed: what is done most, then the latest works.
   */
  const openFinder = async () => {
    if (riding || inTower || answerFirst() || commissionFormOpen() || document.querySelector('.backdrop')) return;
    const { all, first, inside } = await finderThings();
    const U = strings.ui.finder.use;
    const use = (id: string, name: string, go: () => void): FinderThing => ({ id, kind: 'use', name, go });
    const known = await api.desk();
    showFinder(all, first, inside, openAll, (typed) => [
      // What can be worked out is told at once, and a click copies it (plan-2.1.md K412); what is written down opens where it stands (K521).
      ...answersTo(typed, known, new Date(), localDay(new Date()), unitSaid).map((a) => use(`mean-say-${a.of}`, answerSaid(a), PAGE_OF[a.of] === 'dayPlan' && a.with.day ? () => void showDayPlan(api, localDay(new Date()), a.with.day) : all.find((t) => t.kind === 'do' && t.id === PAGE_OF[a.of])?.go ?? (() => void api.copyText(a.copy).then(() => greet(fill(strings.ui.answers.copied, { what: a.copy })))))),
      // A line that has a place of its own goes there (plan-2.1.md K406).
      ...meant(typed, known, localDay(new Date())).map((m) => ({ ask: m.ask, ...use(`mean-${m.to}`, fill(strings.ui.oneLine[m.to], { what: m.what }), () => void api.changeDesk(m.change).then((desk) => { if (!desk) return greet(strings.ui.oneLine.full); syncNotes(desk); sfx('success'); void offerBack(api, doneWords(desk, m, localDay(new Date()))); })) })),
      // The kind of commission it sounds like, with the words on its slip; about somebody's health it comes first, for the clinic is the place.
      ...((k) => (k && !all.some((t) => t.kind === 'kind' && t.name.toLowerCase().includes(typed.toLowerCase())) ? [{ ...all.find((t) => t.kind === 'kind' && t.id === k)!, id: k === 'health' ? 'mean-health' : `like-${k}`, go: () => void newCommission([], true, { want: typed, template: k }) }] : []))(kindLike(typed)),
      use('use-order', fill(U.order, { words: typed }), () => void newCommission([], true, { want: typed })),
      ...((said) => {
        const own = meant(typed, known, localDay(new Date())).some((m) => m.to === 'plan' || m.to === 'weekly');
        const day = said.due ? new Intl.DateTimeFormat(locale(), { month: 'long', day: 'numeric', weekday: 'short', timeZone: 'UTC' }).format(new Date(`${said.due}T00:00:00Z`)) : '';
        const { due, at } = said;
        return [
          // With an hour in it, it may as well stand in the plan of that day (plan-2.1.md K436).
          ...(due && at && !own ? [use('use-plan', fill(U.plan, { day, at, words: typed }), () => void api.changeDesk({ do: 'planDay', day: due, blocks: [...(known.plan[due] ?? []), { at, to: later(at, 60), text: [...typed].slice(0, BLOCK_CHARS).join('') }].sort((a, b) => a.at.localeCompare(b.at)) }).then((desk) => { if (desk) void offerBack(api, fill(U.planned, { day, at })); else greet(strings.ui.dayPlan.full); }))] : []),
          use('use-note', fill(U.note, { words: typed }), () => void api.changeDesk({ do: 'addNote', text: typed, ...said }).then((desk) => greet(!desk ? strings.ui.notes.full : due ? fill(U.notedOn, { day: at ? `${day} ${at}` : day }) : U.noted))),
        ];
      })(whenSaid(typed, new Date(), strings.ui.mini.dayWords)),
    ], ownLines(known, localDay(new Date())));
  };
  /** Everything the finder lists; the user's own keys (plan-2.1.md K69) open the same things. */
  const copyOut = (first?: string) => showCopyOut(api, (want) => void newCommission([], true, { want }), first);
  /** A picture made here, on a slip of its own. */
  const handPicture = (png: string) => void api.pasteMaterial(Uint8Array.from(atob(png.slice(png.indexOf(',') + 1)), (c) => c.charCodeAt(0)), []).then((r) => { if (r.items.length) void newCommission(r.items.map((m) => m.path), true); });
  allActs = async () => (await finderThings()).acts;
  const finderThings = async () => {
    const [shop, projects, desk] = await Promise.all([api.shopState(), api.projectBoard(), api.desk()]);
    const F = strings.ui.finder;
    const T = strings.ui.toolbar;
    const S = strings.ui.setup;
    const act = (id: string, name: string, go: () => void, also = ''): FinderThing => ({ id, kind: 'do', name, also, go: () => { void api.changeDesk({ do: 'openedTool', id }); go(); } });
    const acts: FinderThing[] = [
      act('order', T.order, () => void newCommission([], true), F.also.order),
      act('shelf', strings.ui.shelf.title, scene.onWorksClick, F.also.shelf),
      act('portfolio', strings.ui.portfolio.button, () => void showPortfolio(api, () => scene.onWorksClick()), F.also.portfolio),
      act('regular', strings.ui.regular.title, () => void showRegular(api), F.also.regular),
      act('inbox', strings.ui.inbox.title, () => void showInbox(api), F.also.inbox),
      act('queue', strings.ui.queue.title, openQueue, F.also.queue),
      act('projects', strings.ui.projects.button, () => void showProjects(api), F.also.projects),
      act('notebook', strings.ui.notebook.title, () => void showNotebook(api), F.also.notebook),
      act('gazette', strings.ui.gazette.title, () => void showGazette(api, localDay(new Date()), syncNotes), F.also.gazette),
      act('record', strings.ui.chronicle.title, () => void openRecord(), F.also.record),
      act('notes', strings.ui.notes.title, openNotes, F.also.notes),
      act('focus', strings.ui.focus.title, openFocus, F.also.focus),
      act('week', strings.ui.alsoThen.card, () => void openSpan(api, localDay(new Date())), `${F.also.week} ${F.also.monthsum} ${F.also.yearsum}`),
      act('cover', strings.ui.cover.title, () => void api.cover(!document.documentElement.classList.contains('covered')), F.also.cover),
      act('sounds', strings.ui.sounds.title, openSounds, F.also.sounds),
      act('clips', strings.ui.clips.title, () => void showClips(api, (want) => void newCommission([], true, { want })), F.also.clips),
      act('calendar', strings.ui.icsIn.title, () => showIcsIn(api, localDay(new Date()), syncNotes, () => void api.saveCalendar().then((n) => { if (n !== null) greet(n ? fill(strings.ui.calendarFile.saved, { n: String(n) }) : strings.ui.calendarFile.none); })), F.also.calendar),
      act('decks', strings.ui.decks.title, () => void showDecks(api, localDay(new Date()), syncNotes), F.also.decks),
      act('counts', strings.ui.counts.title, () => void showCounts(api, localDay(new Date()), syncNotes), F.also.counts),
      act('packs', strings.ui.packs.title, openPacks, F.also.packs),
      act('sets', strings.ui.sets.title, () => void showSets(api, (slips) => void orderSet(slips)), F.also.sets),
      act('daylog', strings.ui.dayLog.title, () => void showDayLog(api, localDay(new Date()), syncNotes), `${F.also.daylog} ${F.also.mood}`),
      act('habits', strings.ui.habits.title, () => void showHabits(api, localDay(new Date()), syncNotes), F.also.habits),
      act('timers', strings.ui.timers.title, openTimers, F.also.timers),
      act('reckon', strings.ui.reckon.title, () => void showReckon(api), F.also.reckon),
      act('scores', strings.ui.scores.title, () => void showScores(api), F.also.scores),
      act('lots', strings.ui.luck.title, () => openLuck(api), F.also.lots),
      act('lookback', strings.ui.lookback.title, () => void lookBack(), F.also.lookback),
      act('stroll', strings.ui.stroll.title, stroll, F.also.stroll),
      act('monthPrint', strings.ui.monthPrint.title, () => void showMonthPrint(api, localDay(new Date())), F.also.monthPrint),
      act('dayPrint', strings.ui.dayPrint.title, () => void printDay(api, localDay(new Date())), F.also.dayPrint),
      act('twoTexts', strings.ui.twoTexts.title, () => showTwoTexts(api), `${F.also.twoTexts} ${F.also.twotables}`),
      act('labels', strings.ui.labels.title, () => showLabels(api), F.also.labels),
      act('practice', strings.ui.practice.title, () => showPractice(api), F.also.practice),
      act('knows', strings.ui.knows.title, () => void showKnows(api), F.also.knows),
      act('tidy', strings.ui.tidy.title, () => showTidy(api), `${F.also.tidy} ${F.also.tally}`),
      act('convert', strings.ui.convert.title, () => showConvert(api, localDay(new Date())), F.also.convert),
      act('split', strings.ui.split.title, () => void showSplit(api), F.also.split),
      act('purse', strings.ui.purse.title, () => void showPurse(api, localDay(new Date())), F.also.purse),
      act('reading', strings.ui.reading.title, () => void showReading(api, localDay(new Date())), F.also.reading),
      act('meals', strings.ui.meals.title, () => void showMeals(api, localDay(new Date()), (want) => void newCommission([], true, { want })), F.also.meals),
      act('palette', strings.ui.palette.title, () => showPalette(api), F.also.palette),
      act('joinPics', strings.ui.joinPics.title, () => showJoinPics(api), F.also.joinPics),
      act('sortfolder', strings.ui.sortFolder.title, () => showSortFolder(api), F.also.sortfolder),
      act('samefiles', strings.ui.sameFiles.title, () => showSameFiles(api), F.also.samefiles),
      act('renamefiles', strings.ui.renameFiles.title, () => showRenameFiles(api), F.also.renamefiles),
      act('copyout', strings.ui.copyOut.title, () => copyOut(), F.also.copyout),
      act('cutout', strings.ui.cutOut.title, () => showCutOut(api, handPicture), F.also.cutout),
      act('flatten', strings.ui.flatten.title, () => showFlatten(api, handPicture, (png) => copyOut(png)), F.also.flatten),
      act('survey', strings.ui.survey.title, () => void showSurvey(api, syncNotes, (csv) => void api.pasteMaterial(csv, []).then((r) => { if (r.items.length) void newCommission(r.items.map((m) => m.path), true); })), F.also.survey),
      act('roster', strings.ui.roster.title, () => void showRoster(api, localDay(new Date()), syncNotes), F.also.roster),
      act('seats', strings.ui.seats.title, () => void showSeats(api, syncNotes), F.also.seats),
      act('linesdrawn', strings.ui.linesDrawn.title, () => showLinesDrawn(api, handPicture), F.also.linesdrawn),
      act('dictation', strings.ui.dictation.title, () => void showDictation(api, syncNotes), F.also.dictation),
      act('chartof', strings.ui.chartOf.title, () => showChartOf(api), F.also.chartof),
      act('tablefix', strings.ui.tableFix.title, () => showTableFix(api, (csv) => void api.pasteMaterial(csv, []).then((r) => { if (r.items.length) void newCommission(r.items.map((m) => m.path), true); })), F.also.tablefix),
      act('cutpic', strings.ui.cutPic.title, () => showCutPic(api), F.also.cutpic),
      act('screenshot', strings.ui.screenshot.title, () => void showScreenshot(api, { hand: handPicture, draw: (png) => showDrawOn(api, handPicture, png), copy: (png) => copyOut(png) }), F.also.screenshot),
      act('idphoto', strings.ui.idPhoto.title, () => showIdPhoto(api), F.also.idphoto),
      act('photosheet', strings.ui.photoSheet.title, () => showPhotoSheet(api), F.also.photosheet),
      act('movingpic', strings.ui.movingPic.title, () => showMovingPic(api), F.also.movingpic),
      act('fromvideo', strings.ui.fromVideo.title, () => showFromVideo(api, handPicture), F.also.fromvideo),
      act('foldbook', strings.ui.foldBook.title, () => showFoldBook(api), F.also.foldbook),
      act('ruled', strings.ui.ruled.title, () => showRuled(api), F.also.ruled),
      act('ownfilm', strings.ui.ownFilm.title, () => void showOwnFilm(api), F.also.ownfilm),
      act('papergames', strings.ui.paperGames.title, () => showPaperGames(api), F.also.papergames),
      act('claim', strings.ui.claim.title, () => void showClaim(api, localDay(new Date())), F.also.claim),
      act('signsheet', strings.ui.signSheet.title, () => showSignSheet(api, localDay(new Date())), F.also.signsheet),
      act('sums', strings.ui.sums.title, () => showSums(api), F.also.sums),
      act('poster', strings.ui.poster.title, () => showPoster(api), F.also.poster),
      act('wallcalendar', strings.ui.wallCalendar.title, () => void showWallCalendar(api, localDay(new Date())), F.also.wallcalendar),
      act('drawon', strings.ui.drawOn.title, () => showDrawOn(api, handPicture), F.also.drawon),
      act('picture', strings.ui.picture.title, () => showPicture(api), `${F.also.picture} ${F.also.manypictures}`),
      act('recipes', strings.ui.recipes.title, () => void showRecipes(api, localDay(new Date())), F.also.recipes),
      act('qr', strings.ui.qr.title, () => showQr(api), F.also.qr),
      act('buying', strings.ui.buying.title, () => void showBuying(api, syncNotes, (text) => void api.copyText(text)), F.also.buying),
      act('backward', strings.ui.backward.title, openBackward, F.also.backward),
      act('bookings', strings.ui.bookings.title, () => void showBookings(api, localDay(new Date()), syncNotes), F.also.bookings),
      act('stock', strings.ui.stock.title, () => void showStock(api, localDay(new Date()), syncNotes), F.also.stock),
      act('marks', strings.ui.marks.title, () => void showMarks(api, syncNotes, (want) => void newCommission([], true, { want })), F.also.marks),
      act('pills', strings.ui.pills.title, () => void showPills(api, localDay(new Date()), syncNotes), F.also.pills),
      act('homework', strings.ui.homework.title, () => void showHomework(api, localDay(new Date()), syncNotes), F.also.homework),
      act('manuscript', strings.ui.manuscript.title, () => void showManuscript(api, localDay(new Date()), syncNotes), F.also.manuscript),
      act('manyOwn', strings.ui.manyOwn.title, () => showManyOwn(api), F.also.manyOwn),
      act('closing', strings.ui.closing.title, () => void showClosing(api, localDay(new Date()), syncNotes, (thing) => { if (!outside && scene.room === 'countinghouse') keeperOver(thing); }, (want) => void newCommission([], true, { want, template: 'letter' })), F.also.closing),
      act('receipts', strings.ui.receipts.title, () => void showReceipts(api, localDay(new Date()), syncNotes), F.also.receipts),
      act('worktime', strings.ui.worktime.title, () => void showWorktime(api, localDay(new Date()), syncNotes), F.also.worktime),
      act('applied', strings.ui.applied.title, () => void showApplied(api, localDay(new Date()), syncNotes, (want) => void newCommission([], true, { want })), F.also.applied),
      act('visits', strings.ui.visits.title, () => void showVisits(api, localDay(new Date()), syncNotes), F.also.visits),
      act('dues', strings.ui.dues.title, () => void showDues(api, localDay(new Date()), syncNotes), F.also.dues),
      act('gauges', strings.ui.gauges.title, () => void showGauges(api, localDay(new Date()), syncNotes), F.also.gauges),
      act('weekly', strings.ui.weekly.title, () => void showWeekly(api, syncNotes), F.also.weekly),
      act('dayPlan', strings.ui.dayPlan.title, () => void showDayPlan(api, localDay(new Date())), F.also.dayPlan),
      act('greeting', strings.ui.greeting.title, () => showGreeting(api), F.also.greeting),
      act('things', strings.ui.things.title, () => void showThings(api, localDay(new Date())), F.also.things),
      act('round', strings.ui.round.title, () => void showRounds(api, rounds, async () => (await finderThings()).acts), F.also.round),
      act('chores', strings.ui.chores.title, () => void showChores(api, localDay(new Date())), F.also.chores),
      act('aims', strings.ui.aims.title, () => void showAims(api, localDay(new Date())), F.also.aims),
      act('people', strings.ui.people.title, () => void showPeople(api, localDay(new Date())), F.also.people),
      act('farcards', strings.ui.farCards.title, openFarCards, F.also.farcards),
      act('news', strings.ui.news.title, () => openNews(), F.also.news),
      act('later', strings.ui.later.title, () => void showLater(api, localDay(new Date())), F.also.later),
      act('month', strings.ui.month.title, () => void showMonth(api, localDay(new Date())), F.also.month),
      act('carry', strings.ui.carry.title, () => void showCarry(api), F.also.carry),
      act('records', strings.ui.records.title, () => void showRecords(api, syncNotes), F.also.records),
      act('tunemaker', strings.ui.tuneMaker.title, () => showTuneMaker(api, null, () => void showRecords(api, syncNotes), syncNotes), F.also.tunemaker),
      act('crewBook', strings.ui.crewBook.title, () => void showCrewBook(api), F.also.crewBook),
      act('folk', strings.ui.folk.title, () => void showFolk(api), F.also.folk),
      act('favour', strings.ui.favours.title, () => void openFavour(), F.also.favour),
      act('spend', strings.ui.spendPage.title, () => void showSpending(api, localDay(new Date())), F.also.spend),
      act('seeds', strings.ui.seeds.title, () => void showSeeds(api, localDay(towerClock.now()), (fed) => { fedBirds = fed; greet(strings.ui.seeds.done); }), F.also.seeds),
      act('clouds', strings.ui.clouds.title, () => { const { sky } = scene.outside(); void showClouds(api, localDay(new Date()), scene.period === 'night' ? 'dark' : sky === 'rain' || sky === 'storm' || sky === 'snow' || sky === 'fog' ? 'covered' : 'fine'); }, F.also.clouds),
      act('boats', strings.ui.boats.title, () => void showBoats(api, (colour) => { walkTo(RIVER.x + 260); street.paperBoats?.launch(colour, Date.now()); }), F.also.boats),
      act('sights', strings.ui.sights.title, () => void showSights(api, () => walkTo(RIVER.x + 640)), F.also.sights),
      act('front', strings.ui.front.title, () => { walkTo(homeScene()); void showFrontBoard(api, syncNotes); }, F.also.front),
      act('skate', strings.ui.skate.title, () => void showSkate(api, scene.outside().season === 'winter', syncNotes), F.also.skate),
      act('stones', strings.ui.stones.title, () => void openStones(), F.also.stones),
      act('undo', strings.ui.undo.title, () => void finderThings().then(({ acts }) => showSteps(api, (id) => acts.find((a) => a.id === id)?.name ?? '', (id) => acts.find((a) => a.id === id)?.go())), F.also.undo),
      act('wires', strings.ui.wires.title, () => void HANDIWORK.workshop!(), F.also.wires),
      act('sorting', strings.ui.sorting.title, () => void HANDIWORK.post!(), F.also.sorting),
      act('bake', strings.ui.bake.title, () => void HANDIWORK.bakery!(), F.also.bake),
      act('tank', strings.ui.tank.title, () => void api.shopState().then((s) => showTank(s.town?.fish ?? [])), F.also.tank),
      act('nono', strings.ui.nono.title, () => void showNono(api), F.also.nono),
      act('sudoku', strings.ui.sudoku.title, () => void showSudoku(api), F.also.sudoku),
      act('drawings', strings.ui.drawings.title, () => void showDrawings(api, () => void hangPicture()), F.also.drawings),
      act('puzzle', strings.ui.puzzle.title, () => void showPuzzles(api), F.also.puzzle),
      act('pots', strings.ui.pots.title, () => void openPots(), F.also.pots),
      act('cat', strings.actors.cat, () => void openCat(), F.also.cat),
      act('stamps', strings.ui.stamps.title, () => void showStamps(api), F.also.stamps),
      act('lanterns', strings.ui.lanterns.title, openLanterns, F.also.lanterns),
      act('letters', strings.ui.letters.title, () => void openLetters(), F.also.letters),
      act('gomoku', strings.ui.gomoku.title, () => void openGomoku(), F.also.gomoku),
      act('bar', strings.ui.drinks.title, () => void openBar(), F.also.bar),
      act('swapshelf', strings.ui.swapShelf.title, () => void showSwapShelf(api, localDay(new Date()), syncNotes), F.also.swapshelf),
      act('groupphoto', strings.ui.groupPhoto.title, async () => showGroupPhoto(api, (await api.getSettings()).avatar, (png) => { sfx('click'); keepOrPrint(png); }), F.also.groupphoto),
      act('camera', strings.ui.camera.button, () => void takeOwn(), F.also.camera),
      act('map', strings.ui.map.button, openMap, F.also.map),
      act('today', strings.ui.today.button, () => void openToday(), F.also.today),
      act('street', outside ? T.back : T.street, () => goOut(!outside), F.also.street),
      act('captions', strings.ui.access.captionsButton, showCaptionLog, F.also.captions),
      act('keys', strings.ui.shortcuts.title, openShortcuts, F.also.keys),
      // Only where something was kept with the tools that were put away (plan-2.1.md D46).
      ...(hasKept(desk, readPairs(shop.town?.pairs)) || desk.tools.pins.includes('kept') ? [act('kept', strings.ui.putAway.title, openKept, F.also.kept)] : []),
      act('sound', view.muted ? T.unmute : T.mute, () => void api.saveSettings({ muted: !view.muted }).then(applySettings), F.also.sound),
    ];
    const works: FinderThing[] = shop.works.map((w, i) => ({
      id: w.id, kind: 'work', name: w.title, note: w.date, also: [w.want ?? '', ...w.tags, w.note ?? '', strings.ui.shelf.kinds[w.icon]].join(' '), icon: w.icon,
      fresh: (w.star ? 0.5 : 0) + 0.5 * (1 - i / shop.works.length),
      // A work whose folder has gone is dealt with on the shelf, which can be told where it is now.
      go: () => void api.openWork(w.id).then((found) => { if (!found) scene.onWorksClick(); }),
    }));
    const board: FinderThing[] = projects.map((p) => ({ id: p.id, kind: 'project', name: p.title, note: p.touched, go: () => void showTimeline(api, p.id) }));
    const slips: FinderThing[] = slipsInOrder(desk.slips).map((s) => ({ id: s.id, kind: 'slip', name: s.name, also: s.want, go: () => {
      void api.changeDesk({ do: 'useSlip', id: s.id });
      void newCommission([], true, s);
    } }));
    const words = strings.ui.templates as Record<string, string>;
    const kinds: FinderThing[] = TEMPLATES.map((t) => ({ id: t.id, kind: 'kind', name: words[t.id], note: strings.ui.shelf.shops[shopOf(t.id)], also: words[`${t.id}Fill`], icon: t.id, go: () => void newCommission([], true, { want: words[`${t.id}Fill`], template: t.id }) }));
    const places: FinderThing[] = ROOMS.filter((r) => isKeptRoom(r) || r === homeScene()).map((r) => ({ id: r, kind: 'place', name: strings.ui.town.shops[r], go: () => void enterRoom(r, true) }));
    const setting = (tab: SettingsTab, name: string, also = ''): FinderThing => ({ id: `${tab}-${name}`, kind: 'setting', name, note: S.settingsTabs[tab], also, go: () => void showSettings(api, applySettings, tab, name) });
    const settingsOf = SETTING_WORDS.map(([tab, name, also]) => setting(tab, name, also));
    // By day the clouds, by night the stars.
    const [clouds, sights] = ['clouds', 'sights'].map((id) => acts.find((a) => a.id === id)!);
    clouds.front = () => (scene.period === 'night' ? sights : clouds).go();
    // One that is a page of another card says which (plan-2.1.md D45).
    // One that lives in another shop says where (shared/places.ts).
    for (const a of acts) {
      const [host, place] = [hostOf(a.id), livesAt(a.id)];
      if (host) a.note = cardName(host, acts.find((x) => x.id === host)?.name ?? '');
      if (place) a.note = fill(strings.ui.places.at, { place: strings.ui.town.shops[place] });
    }
    knowTools(acts);
    return { acts, slips, all: [...acts, ...slips, ...works, ...board, ...kinds, ...places, ...settingsOf], tools: desk.tools, newcomer: desk.since === NEWS, first: [...inFront(desk.tools).flatMap((id) => acts.find((a) => a.id === id) ?? []), ...acts.filter((a) => !inFront(desk.tools).includes(a.id)), ...slips.slice(0, 4), ...works.slice(0, 6)],
      inside: async (typed: string): Promise<FinderThing[]> => [
        // One's own words first (plan-2.1.md K93): they are what one remembers writing.
        ...minesFound(minesOf(desk), typed).map((m): FinderThing => ({ id: `${m.where}-${m.id}`, kind: 'mine', name: m.shown, note: `${strings.ui.finder.mine[m.where]}${m.where === 'lists' ? ` ${projects.find((p) => p.id === m.at)?.title ?? ''}` : m.at ? ` ${m.at}` : ''}`, go: () => openMine(m, typed) })),
        ...((await api.searchInside(typed)) ?? []).slice(0, 12).flatMap((h) => works.filter((w) => w.id === h.id).map((w) => ({ ...w, note: h.line })))] };
  };
  /** Where something found in one's own words is (K93). */
  const openMine = (m: Mine, typed: string) => {
    const today = localDay(new Date());
    const by = KEPT_BY[m.where];
    // Its tool, with the same words in the tool's own search box when it has one (plan-2.1.md K398).
    if (by) return void finderThings().then(async ({ acts }) => {
      const act = acts.find((a) => a.id === by)!;
      act.go();
      for (let i = 0; i < 40; i++) {
        await new Promise((r) => requestAnimationFrame(r));
        const card = Array.from(document.querySelectorAll('.card')).find((c) => c.querySelector('.card-title')?.textContent === act.name);
        const box = card?.querySelector<HTMLInputElement>("input[type='search']");
        if (box) { box.value = typed; box.dispatchEvent(new Event('input', { bubbles: true })); }
        if (card) return;
      }
    });
    const go: Partial<Record<Mine['where'], () => unknown>> = {
      notes: openNotes, clips: () => showClips(api, (want) => void newCommission([], true, { want })), days: () => showMonth(api, today, m.at.slice(0, 7), m.at), weeks: () => showWeek(api, today, m.at),
      lists: () => showTimeline(api, m.at), cards: () => showCards(api), counts: () => showCounts(api, today, syncNotes), habits: () => showHabits(api, today, syncNotes), decks: () => showDecks(api, today, syncNotes),
      plan: () => showDayPlan(api, today, m.at),
    };
    void go[m.where]?.();
  };
  setBench({ order: (want) => void newCommission([], true, { want, template: 'copyin' }), own: openMine, names: (box) => nameBar(api, box), load: finderThings, hand: (files) => void (async () => {
    let r: HandOver = { items: [], refused: [] };
    for (const f of files) r = await api.pasteMaterial(f.type === 'text/plain' ? await wordsIn(f) : new Uint8Array(await f.arrayBuffer()), r.items);
    if (r.items.length) void newCommission(r.items.map((m) => m.path), true);
  })() });
  const openAll = () => void finderThings().then(({ acts, tools, newcomer }) => showAll(acts, tools, newcomer, async (id) => (await api.changeDesk({ do: 'pinTool', id }))?.tools ?? null, async (on) => (await api.changeDesk({ do: 'quietTools', on }))?.tools ?? null, localDay(new Date()), (room, shown) => void enterRoom(room, true).then(() => { if (shown && isShownIn(room)) guide.start(room); })));
  const openNews = () => void finderThings().then(({ acts }) => { void api.changeDesk({ do: 'readNews', of: NEWS }); showNews(acts, openAll); });
  const openShortcuts = () => void showShortcuts({ desk: () => api.desk(), things: finderThings, change: async (c) => { const next = await api.changeDesk(c); if (next) syncNotes(next); return next; } });
  onShortcuts(openShortcuts);
  // What was put back shows at once in the card it came from, if that one is still open (plan-2.1.md K77).
  // The card of that tool, if it is the one open, is drawn again as things now stand.
  const drawnAgain = (tool: string) => void finderThings().then(({ acts }) => { const a = acts.find((x) => x.id === tool); if (a && document.querySelector('#ui > .card .card-title')?.textContent === a.name) a.go(); });
  watchGone(api, drawnAgain);
  api.onOpenThing((id) => void finderThings().then(({ acts }) => { if (!answerFirst() && !commissionFormOpen()) acts.find((a) => a.id === id)?.go(); }));
  // Ctrl and Z outside a box of words takes back the last thing changed (plan-2.1.md K407); a card with an undo of its own has it first.
  window.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() !== 'z' || !(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || e.defaultPrevented || (e.target as HTMLElement).closest?.('input, textarea, select, [contenteditable]') || document.querySelector('.drawings-card, .nono-card, .sudoku-card, .draw-card')) return;
    e.preventDefault();
    void Promise.all([api.takeBack(), finderThings()]).then(([s, { acts }]) => { greet(s ? fill(strings.ui.undo.done, { what: `${acts.find((a) => a.id === s.tool)?.name ?? ''} ${stepWords(s)}`.trim() }) : strings.ui.undo.none); if (s) drawnAgain(s.tool); });
  });
  window.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() !== 'k' || !(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return;
    e.preventDefault();
    void openFinder();
  });
  // Alt and a number opens one of those put in front; Alt and 0 the last one again (plan-2.1.md K182).
  window.addEventListener('keydown', (e) => {
    const n = /^Digit(\d)$/.exec(e.code)?.[1];
    if (!n || !e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || riding || inTower || answerFirst() || commissionFormOpen()) return;
    e.preventDefault();
    void finderThings().then(({ acts, tools }) => { const id = n === '0' ? tools.last[0] : tools.pins[Number(n) - 1]; const t = acts.find((a) => a.id === id); if (!t) return openAll(); closePanel(); t.go(); });
  });
  window.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    if ((key !== '?' && !ownKeys[key] && !LETTERS.includes(key as Letter)) || riding || inTower || answerFirst() || commissionFormOpen() || document.querySelector('.backdrop')) return;
    if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest?.('input, textarea, select, [contenteditable]')) return;
    e.preventDefault();
    // One letter for each thing opened most (plan-2.1.md K10); ? lists them.
    const does: Record<Letter, () => void> = {
      n: () => void newCommission([], true), w: () => scene.onWorksClick(), b: () => void showProjects(api), p: openNotes,
      h: openAll, r: () => void showRecords(api, syncNotes), z: () => void showStamps(api), k: () => void showMonth(api, localDay(new Date())), i: () => void showKnows(api), s: openSounds, d: () => void openBar(), l: () => void showWeek(api, localDay(new Date())), c: () => void takeOwn(), f: openFocus, j: () => void openRecord(), m: openMap, t: () => void openToday(), g: () => goOut(!outside),
    };
    if (key === '?') openShortcuts();
    else if (ownKeys[key]) void finderThings().then(({ acts, slips }) => { const t = [...acts, ...slips].find((x) => x.id === ownKeys[key]); if (t) t.go(); else openShortcuts(); });
    else does[key as Letter]();
  });
  window.addEventListener('keydown', (e) => {
    if (!outside || riding || inTower || (e.target as HTMLElement).closest?.('input, textarea, select, button, [role=dialog]')) return;
    const keys: Record<string, () => void> = {
      ArrowLeft: () => street.pan(-1),
      ArrowRight: () => street.pan(1),
      Enter: () => { const id = street.facing(); street.onFront(id, OPEN.has(id)); },
      Escape: () => goOut(false),
    };
    if (!keys[e.key]) return;
    e.preventDefault();
    keys[e.key]();
  });
  mountToolbar(api, applySettings, { order: scene.onCounterClick, projects: () => void showProjects(api), shelf: scene.onWorksClick, street: () => goOut(!outside), map: openMap, today: () => void openToday(), focus: openFocus, camera: () => void takeOwn(), find: () => void openFinder(), notes: openNotes, calling: (room) => void enterRoom(room, true) });
  syncToolbar(settings);
  if (moving) {
    await shopShown;
    await moveToTown(days.grown.map((g) => g.id), settings.reducedMotion || systemCalm.matches);
    greet(fill(strings.ui.town.moved, { name: settings.name }));
  }
  // Rounds left unfinished when the app last closed. Those a shutdown interrupted come on one card (B7); otherwise the
  // earliest is offered, the rest next time.
  const left = await api.pendingRounds();
  const carry = (l: PendingRound) => void prepare(l.form).then(() => run(l.form.want, () => api.resumePending(l.run)));
  const oneByOne = (list: PendingRound[]) => { if (list[0]) showPending(api, list[0], () => carry(list[0]), () => oneByOne(list.slice(1))); };
  const cut = left.filter((l) => l.state === 'interrupted');
  if (cut.length) {
    showInterrupted(cut, {
      all: () => cut.forEach(carry),
      each: () => oneByOne(cut),
      none: () => cut.forEach((l) => void api.dropPending(l.run)),
    });
  } else if (left[0]) oneByOne(left.slice(0, 1));
  // Said once, when nothing else is on the table: a card that came up mid-commission would be pushed away unread.
  while (running || document.querySelector('#ui > .card, #ui > form.card, .backdrop')) await wait(ONCE_RETRY_MS);
  const damage = await api.dataDamage();
  // Read again: the limit may have changed while the card waited.
  if (damage.notebook || damage.settings || damage.ledger) showDataTrouble(damage, (await api.getSettings()).budgetUsd);
  while (document.querySelector('#ui > .card')) await wait(ONCE_RETRY_MS);
  const raised = await api.monthCapNews();
  if (raised) showMonthCapNews(raised);
}
void openShop();


// -- Debug panel --
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const actorSel = $<HTMLSelectElement>('actor');
const anchorSel = $<HTMLSelectElement>('anchor');
for (const a of ACTORS) actorSel.add(new Option(a.name, a.id));
for (const id of Object.keys(ANCHORS)) anchorSel.add(new Option(id, id));
$('walk').addEventListener('click', () => scene.walkTo(actorSel.value as ActorId, anchorSel.value as AnchorId));

const log = $<HTMLPreElement>('log');
const append = (line: string) => { log.textContent = `${line}\n${log.textContent}`.slice(0, 20000); };

window.lamplight.envStatus().then(({ hasApiKey, hasClaude, debug }) => {
  // The debug panel is for development only.
  document.body.classList.toggle('debug', debug);
  // Handles for driving the scene from dev tools and screenshot scripts.
  if (debug) {
    const api = shopApi;
    const ui = {
      showFailure: (kind: string) => showFailure(api, kind, () => {}, { cost: formatUsd(0.5) }),
      showCommissionForm: () => showCommissionForm(api),
      showActorCard, showPlan, renderBoard, showDecision, showLegal: (which: 'privacy' | 'terms' | 'notices') => showLegal(api, which),
      showResult: (r: CommissionResult) => showResult(r, { open: () => {}, revise: () => {}, restore: async () => true, firstWork: true, report: () => {} }),
      showNotReady: (env: EnvStatus) => showNotReady(api, env, () => {}),
      showTrialEnd: () => showTrialEnd(() => {}),
      showDataTrouble,
      showMonthCapNews,
      showMeeting: () => showMeeting(),
      showRevise: (title?: string) => showRevise(undefined, title),
      showShelf: () => showShelf(api, () => {}, () => {}, () => {}, () => {}),
      showProjects: () => showProjects(api),
      showTimeline: (id: string) => showTimeline(api, id),
      showNotebook: (at?: 'connections') => showNotebook(api, at),
      showGrant,
      showCaptionLog,
      showPending: (form: CommissionForm) => showPending(api, { run: 'r0', form }, () => {}),
      showInterrupted: (titles: string[]) => showInterrupted(titles.map((title, i) => ({ run: `r${i}`, state: 'interrupted', form: { want: title }, title })), { all: () => {}, each: () => {}, none: () => {} }),
      showUpdateLetter: (offer: UpdateOffer) => showUpdateLetter(offer, () => {}),
    };
    // pretendRunning: show what the shop looks like mid-commission (bell out, form away) without running one.
    const pretendRunning = (on: boolean) => { running = on ? 'debug' : null; setWorking(on); scene.setFormWaiting(!on); scene.setBell(on); };
    // `rooms`: every room at work just now (D3), by room, with its scene and stage.
    // `tower`: show it in a look (plan-2.0.md J6), set the shop's clock and strike if it is the hour, and what it has struck.
    const tower = {
      set: (s: TowerStage) => { towerPinned = true; setTower(s); },
      tick: (iso: string) => { const offset = new Date(iso).getTime() - Date.now(); towerClock.now = () => new Date(Date.now() + offset); strikeHour(); },
      chimes,
      look: () => street.tower?.look(),
    };
    // `year`: move the shop's clock (main/clock.ts) and look again; what the year's story is at.
    const year = {
      clock: async (iso: string) => { await window.lamplight.debugClock(iso); tellAbout(await window.lamplight.shopState()); },
      state: () => ({ told: tales.year.length, chapter: yearChapter()?.n ?? null, story: yearChapter()?.story ?? null, band: tales.band.length, look: bandAt, teller: yearTeller(), tower: towerAt }),
      hold: () => { yearHeld = true; },
    };
    // `flowers`: the flower shop's stand as drawn, and a neighbour sent in for flowers now (plan-2.0.md J12).
    const flowers = {
      look: () => scene.flowers?.look(),
      buyerNow: () => { flowerShop.cameAt = 0; flowerShop.lastBuyer = 0; },
      state: () => ({ day: flowerShop.day, sales: flowerShop.sales, cards: flowerShop.cards.map((w) => w.title) }),
      /** The festival orders (J38): the day's, those kept, and the stand's pile and wall. */
      orders: () => ({ day: flowerShop.day, today: ordersOn(flowerShop.day), recs: orders.recs, look: rooms.get('flowershop')?.scene.flowers?.look() ?? null }),
      /** The stem Fern would press for you today (J40), if any, and the day she last did. */
      pressGift: () => ({ day: bouquetHeld.day, flower: giftFlower(bouquetHeld.day, bouquetHeld.sales), last: bouquetHeld.pressedGift ?? null }),
      /** What is keeping a buyer out, if anything. */
      why: () => ({
        room: scene.room, view: scene.view, running, replaying, hidden: document.hidden, backdrop: !!document.querySelector('.backdrop'),
        guest: scene.hasGuest(), sinceCame: Date.now() - flowerShop.cameAt, sinceBuyer: Date.now() - flowerShop.lastBuyer,
        hour: hourOf(scene.period, new Date().getHours()), buyer: nextBuyer({ day: flowerShop.day, hour: hourOf(scene.period, new Date().getHours()) }, flowerShop.sales),
      }),
    };
    // `books`: the bookshop's shelf and loans as worked out, what is drawn, and a fresh look at the shop (plan-2.0.md J13).
    const books = {
      state: () => ({ day: bookShop.day, cubbies: bookShop.cubbies.map((c) => ({ topic: c.topic, books: c.books })), loans: bookShop.loans }),
      /** Uncle Page's round (J37): where he is, the shelf with what he brought back, and whether he is out of the shop. */
      round: () => ({ walk: roundNow(), shelf: shelfNow().map((c) => ({ collected: !!c.collected, day: c.day, books: c.books })), out: rooms.get('bookshop')?.scene.anchorOf('jianbo') ?? null, street: street.rounding }),
      look: () => ({ shelf: rooms.get('bookshop')?.scene.bookcase?.look() ?? null, home: home.lentBook?.title ?? null }),
      sync: () => syncBooks(),
      /** Neighbours in the bookshop (J33): who has come this week, and the next one in without waiting. */
      sales: () => bookShop.sales,
      visiting: () => bookShop.visiting,
      visitNow: () => { bookShop.cameAt = 0; bookShop.lastVisit = 0; },
      /** The book club (J39): the evening's beat, who comes, the book, and who sits at the table as drawn. */
      club: () => ({ beat: clubTonight(), readers: clubReaders(localDay(towerClock.now())), book: clubGuideBook(), table: rooms.get('bookshop')?.scene.club?.state() ?? null, you: club.you, seated: rooms.get('bookshop')?.scene.club?.youSeated() ?? false }),
    };
    Object.assign(window, { lamplightDebug: { get scene() { return scene; }, street, tower, year, flowers, books, bouquet: { open: openBouquet, state: () => ({ held: bouquetHeld.b ?? null, table: home.bouquet?.state() ?? null }) }, gift: { state: () => ({ list: giftsHeld.list, walk: street.delivering, counters: Object.fromEntries(RECIPIENTS.map((to) => [to, rooms.get(GIFT_ROOM[to])?.scene.bouquet?.state() ?? null])) }) }, oldmap: { state: () => ({ ...oldMap, wall: rooms.get('bookshop')?.scene.oldMap?.shown ?? null }), open: openOldMap }, ride: { start: () => rideDebug.start(), end: () => rideDebug.end(), jump: (p: number) => ride.jump(p), state: () => rideDebug.state() }, sounds: () => heard(), album: { take: () => albumDebug.take(), taken: () => photos }, guestbook: { open: (page?: number) => openGuestbook(page), sign: (who: string) => window.lamplight.signGuestbook(who), shown: () => home.guestbook?.shown ?? false }, shows: { waiting: () => showWaiting, step: (s: TowerStage) => { towerPinned = false; setTower(s); towerPinned = true; }, played: () => shows, seen: () => street.showSeen, caption: () => showCaption() }, market: { on: () => street.marketOn, touch: (stall: StallId) => street.touchStall(stall), list: () => market.list, home: () => ({ shown: home.keepsake?.shown ?? null, text: home.keepsake?.text ?? null }) }, hours: { signs: () => street.signsShown, touch: (shop: HoursShop) => street.touchSign(shop), walker: () => street.strolling, moment: () => momentNow().hours ?? null }, belfry: { enter: () => belfryDebug.enter(), leave: () => belfryDebug.leave(), step: (way: 1 | -1) => towerInside.step(way), touch: (id: BelfryThing) => towerInside.onThing(id), state: () => belfryDebug.state() }, stars: { look: () => starsDebug.look(), state: () => (document.querySelector('.stars-card') ? starsDebug.state?.() ?? null : null) }, festival: { seen: () => street.festival?.seen() ?? null, roll: (...r: number[]) => { festivalDebug.rolls.push(...r); }, touch: (id: RiversideId) => street.onThing(id, 0) }, kite: { seen: () => street.kite?.seen() ?? null, click: () => street.onKite(), told: () => [...shopDays.told].filter((t) => t.startsWith('kite-')) }, snowman: { seen: () => street.snowman?.seen() ?? null, touch: () => street.touchThing('wildflowers') }, fireworks: { seen: () => street.fireworks?.seen() ?? null, touch: (id: RiversideId) => street.onThing(id, 0), heard: () => ({ ...fireworksHeard }) }, fishing: { state: () => (document.querySelector('.fishing-card') ? fishingDebug.state?.() ?? null : null), roll: (...r: number[]) => { fishingDebug.rolls.push(...r); } }, ducks: { state: () => ({ bag: crusts.bag, today: crusts.today, chip: crustBag.hidden ? null : crustBag.textContent, river: street.river?.seen() ?? null }) }, get stage() { return stage; }, rooms, ui, view, replay: startReplay, pretendRunning, welcome, chatter, get shopDays() { return shopDays; }, get memories() { return memories; }, lines: () => ruleBook(scene.room).lines, sayThere, rounds: () => rounds.state() } });
  }
  const env = $('env');
  env.textContent = [
    hasApiKey ? 'Credentials found (saved key, ANTHROPIC_API_KEY, or dev subscription).' : 'No credentials: paste a key in Settings, or set ANTHROPIC_API_KEY.',
    hasClaude ? 'Claude Code found.' : 'Claude Code not installed.',
  ].join(' ');
  env.classList.toggle('missing', !hasApiKey || !hasClaude);
});

// Live runs: normalized events drive the stage and are logged.
/** What each repair's fixer has done so far (plan-1.8.md H9), for the running card's line in the workshop. */
const repairs = new Map<string, RepairTally>();
/** The running card's line for a repair under way, or nothing for any other work. */
function repairLine(run: string): string | undefined {
  return runList.some((r) => r.run === run && r.repair) ? tallyLine(repairs.get(run) ?? NO_TALLY, strings.ui.repair) : undefined;
}

window.lamplight.onAiEvent((e) => {
  append(`${e.agent} | ${e.kind} | ${e.plain}${e.risk ? ` (${e.risk})` : ''}`);
  if (e.run && runList.some((r) => r.run === e.run && r.repair)) repairs.set(e.run, tallyRepair(repairs.get(e.run) ?? NO_TALLY, e));
  // Played in the room of its round (D3); a room still being built takes its events once it is drawn, in order.
  const play = (r: Room) => {
    r.stage.speed = 1;
    r.stage.handle(e);
    refreshRunning();
  };
  const room = roomOfRun(e.run);
  const ready = rooms.get(room);
  if (ready && !building.has(room)) play(ready);
  else void roomOf(room).then(play);
});

for (const [btn, kind] of [['run-hello', 'hello'], ['run-sub', 'subagents']] as const) {
  $(btn).addEventListener('click', async () => {
    append(`start: ${kind}`);
    const r = await window.lamplight.runDebugTask(kind);
    append(r.ok ? `done. folder: ${r.workDir}\nrecording: ${r.recordingPath}` : `failed: ${r.error ?? 'see recording'}\nrecording: ${r.recordingPath}`);
  });
}

$('commission').addEventListener('click', () => void newCommission());

// Preview both decision cards with sample content (nothing is sent to the AI).
$('preview-cards').addEventListener('click', async () => {
  const D = strings.decision;
  const [cream, mint] = strings.demo.colors;
  const picked = await showDecision({
    id: 'preview-q', kind: 'question', agent: 'main', tool: 'AskUserQuestion', title: strings.demo.colorQuestion, defaultId: '0',
    options: [
      { id: '0', label: cream, hint: strings.demo.colorHints[0] },
      { id: '1', label: mint, hint: strings.demo.colorHints[1] },
      { id: 'delegate', label: D.delegate, hint: D.delegateHint },
    ],
  });
  append(`preview question -> ${picked}`);
  const action = fill(D.deleteFiles, { files: ['draft-1.html', 'draft-2.html'].join(strings.app.listSeparator) });
  const confirmed = await showDecision({
    id: 'preview-s', kind: 'serious', agent: 'main', tool: 'Bash', title: action, reason: strings.risk.delete,
    detail: 'rm draft-1.html draft-2.html', defaultId: 'deny',
    options: [{ id: 'deny', label: D.deny }, { id: 'allow', label: action }],
  });
  append(`preview serious -> ${confirmed}`);
});

// Replay the bundled real recording without calling the API.
let cancelReplay = () => {};
function startReplay(speed = 3) {
  cancelReplay();
  // The bundled recording is a stranger's commission: nothing from this user's memory applies.
  stage.setCommission({ brief: strings.demo.brief });
  const raw: RawAgentEvent[] = replayText.split('\n').filter(Boolean).map((l: string) => JSON.parse(l));
  const events = normalizeAll(raw);
  append(`replay: ${events.length} events at ${speed}x`);
  setReplayBadge(true);
  replaying = true;
  scene.showShop();
  tendGarden(false);
  scene.sendGuestAway();
  cancelReplay = replay(stage, events, speed, () => { setReplayBadge(false); replaying = false; });
}
$('replay').addEventListener('click', () => startReplay());

/**
 * The trial: a recorded demo commission played in the shop, for people without Claude Code or a key yet.
 * It is marked as a replay throughout and spends nothing; at the end it points to setting up.
 */
const TRIAL_SPEED = 0.8;
const TRIAL_WRAP_UP_MS = 6000;
function startTrial() {
  cancelReplay();
  stage.setCommission({ brief: strings.demo.brief, flags: ['demo_color'] });
  const trialText = locale() === 'en' ? enTrial : zhTrial;
  const events = normalizeAll(trialText.split('\n').filter(Boolean).map((l: string) => JSON.parse(l) as RawAgentEvent));
  setReplayBadge(true);
  replaying = true;
  scene.showShop();
  tendGarden(false);
  scene.sendGuestAway();
  void scene.youArrive();
  scene.setFormWaiting(false);
  // A little slower than recorded, and the end card waits for the wrap-up lines to finish.
  cancelReplay = replay(stage, events, TRIAL_SPEED, () => {
    setReplayBadge(false);
    replaying = false;
    scene.setFormWaiting(true);
    void scene.youLeave();
    // The trial leaves nothing behind: a clean blackboard and no parcel on the counter.
    clearWorkSigns();
    showTrialEnd(async () => showNotReady(window.lamplight, await window.lamplight.envStatus(), undefined, () => void newCommission()));
  }, TRIAL_WRAP_UP_MS);
}

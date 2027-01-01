import { DEFAULT_FURNISHING, FURNISH_CHOICES, FURNISH_PARTS, type FurnishPart, type Furnishing } from '../../shared/furnish';
import Phaser from 'phaser';
import adengUrl from '../../../assets/sprites/adeng.png';
import cafeUrl from '../../../assets/sprites/cafe-room.png';
import cafePiecesUrl from '../../../assets/sprites/cafe-pieces.png';
import studyUrl from '../../../assets/sprites/study-room.png';
import studyPiecesUrl from '../../../assets/sprites/study-pieces.png';
import printUrl from '../../../assets/sprites/print-room.png';
import printPiecesUrl from '../../../assets/sprites/print-pieces.png';
import studioUrl from '../../../assets/sprites/studio-room.png';
import studioPiecesUrl from '../../../assets/sprites/studio-pieces.png';
import workshopUrl from '../../../assets/sprites/workshop-room.png';
import workshopPiecesUrl from '../../../assets/sprites/workshop-pieces.png';
import bakeryUrl from '../../../assets/sprites/bakery-room.png';
import bakeryPiecesUrl from '../../../assets/sprites/bakery-pieces.png';
import bakeryBoardUrl from '../../../assets/sprites/bakery-board.png';
import cakeUrl from '../../../assets/sprites/cake.png';
import globeUrl from '../../../assets/sprites/globe.png';
import clubStoolUrl from '../../../assets/sprites/club-stool.png';
import postUrl from '../../../assets/sprites/post-room.png';
import postPiecesUrl from '../../../assets/sprites/post-pieces.png';
import flowershopUrl from '../../../assets/sprites/flowershop-room.png';
import flowershopPiecesUrl from '../../../assets/sprites/flowershop-pieces.png';
import bookshopUrl from '../../../assets/sprites/bookshop-room.png';
import bookshopPiecesUrl from '../../../assets/sprites/bookshop-pieces.png';
import clinicUrl from '../../../assets/sprites/clinic-room.png';
import clinicPiecesUrl from '../../../assets/sprites/clinic-pieces.png';
import schoolUrl from '../../../assets/sprites/school-room.png';
import schoolPiecesUrl from '../../../assets/sprites/school-pieces.png';
import countingUrl from '../../../assets/sprites/countinghouse-room.png';
import countingPiecesUrl from '../../../assets/sprites/countinghouse-pieces.png';
import gardenUrl from '../../../assets/sprites/garden.png';
import gardenCropsUrl from '../../../assets/sprites/garden-crops.png';
import dogUrl from '../../../assets/sprites/dog.png';
import dogSleepUrl from '../../../assets/sprites/dog-sleep.png';
import hensUrl from '../../../assets/sprites/hens.png';
import bakerUrl from '../../../assets/sprites/baker.png';
import postmanUrl from '../../../assets/sprites/postman.png';
import mechanicUrl from '../../../assets/sprites/mechanic.png';
import cookUrl from '../../../assets/sprites/cook.png';
import lodgerUrl from '../../../assets/sprites/lodger.png';
import floristUrl from '../../../assets/sprites/florist.png';
import organizerUrl from '../../../assets/sprites/organizer.png';
import pupilUrl from '../../../assets/sprites/pupil.png';
import bookkeeperUrl from '../../../assets/sprites/bookkeeper.png';
import dadUrl from '../../../assets/sprites/dad.png';
import editorUrl from '../../../assets/sprites/editor.png';
import mumUrl from '../../../assets/sprites/mum.png';
import booksellerUrl from '../../../assets/sprites/bookseller.png';
import grannyUrl from '../../../assets/sprites/granny.png';
import studentUrl from '../../../assets/sprites/student.png';
import catUrl from '../../../assets/sprites/cat.png';
import clockUrl from '../../../assets/sprites/clock.png';
import cupUrl from '../../../assets/sprites/cup.png';
import doorUrl from '../../../assets/sprites/door.png';
import backDoorUrl from '../../../assets/sprites/back-door.png';
import laoshiUrl from '../../../assets/sprites/laoshi.png';
import qingdaiUrl from '../../../assets/sprites/qingdai.png';
import townFrontsUrl from '../../../assets/sprites/town-fronts.png';
import townPropsUrl from '../../../assets/sprites/town-props.png';
import townSignsUrl from '../../../assets/sprites/town-signs.png';
import townStreetUrl from '../../../assets/sprites/town-street.png';
import shopsDecorUrl from '../../../assets/sprites/shops-decor.png';
import roomsDecorUrl from '../../../assets/sprites/rooms-decor.png';
import christmasUrl from '../../../assets/sprites/decor-christmas.png';
import halloweenUrl from '../../../assets/sprites/decor-halloween.png';
import newYearUrl from '../../../assets/sprites/decor-new_year.png';
import lanternUrl from '../../../assets/sprites/decor-lantern.png';
import dragonBoatUrl from '../../../assets/sprites/decor-dragon_boat.png';
import midAutumnUrl from '../../../assets/sprites/decor-mid_autumn.png';
import springUrl from '../../../assets/sprites/season-spring.png';
import summerUrl from '../../../assets/sprites/season-summer.png';
import autumnUrl from '../../../assets/sprites/season-autumn.png';
import winterUrl from '../../../assets/sprites/season-winter.png';
import leavesUrl from '../../../assets/sprites/weather-leaves.png';
import petalsUrl from '../../../assets/sprites/weather-petals.png';
import rainUrl from '../../../assets/sprites/weather-rain.png';
import snowUrl from '../../../assets/sprites/weather-snow.png';
import fogUrl from '../../../assets/sprites/weather-fog.png';
import windUrl from '../../../assets/sprites/weather-wind.png';
import stormUrl from '../../../assets/sprites/weather-storm.png';
import xiaodouUrl from '../../../assets/sprites/xiaodou.png';
import xiaodou2Url from '../../../assets/sprites/xiaodou-2.png';
import xiaodou3Url from '../../../assets/sprites/xiaodou-3.png';
import aqianUrl from '../../../assets/sprites/aqian.png';
import xiaozheUrl from '../../../assets/sprites/xiaozhe.png';
import xiaodingUrl from '../../../assets/sprites/xiaoding.png';
import guiyiUrl from '../../../assets/sprites/guiyi.png';
import axinUrl from '../../../assets/sprites/axin.png';
import fangjieUrl from '../../../assets/sprites/fangjie.png';
import jianboUrl from '../../../assets/sprites/jianbo.png';
import clinicianUrl from '../../../assets/sprites/clinician.png';
import teacherUrl from '../../../assets/sprites/teacher.png';
import accountantUrl from '../../../assets/sprites/accountant.png';
import xiaojuUrl from '../../../assets/sprites/xiaoju.png';
import you1Url from '../../../assets/sprites/you-1.png';
import you2Url from '../../../assets/sprites/you-2.png';
import you3Url from '../../../assets/sprites/you-3.png';
import you4Url from '../../../assets/sprites/you-4.png';
import you5Url from '../../../assets/sprites/you-5.png';
import you6Url from '../../../assets/sprites/you-6.png';
import you7Url from '../../../assets/sprites/you-7.png';
import you8Url from '../../../assets/sprites/you-8.png';
import { AVATAR_COUNT, DEFAULT_AVATAR, avatarKey } from '../../shared/avatars';
import { fill, strings, wordsIn } from '../../shared/i18n';
import type { ActorId, AnchorId, Bubble, GuestId, Speaker } from '../../shared/types';
import type { RoomId } from '../../shared/scenes';
import { ROOM_CREW, apprenticeLook, type ApprenticeStage } from '../../shared/staff';
import catWalkUrl from '../../../assets/sprites/cat-walk.png';
import { counterTop, overlayDepth, pieceData } from './pieces';
import { type PropId, PROPS, propFrame, propOffset } from './props';
import { type ObjectBox, type ObjectId, objectBoxes } from './objects';
import { CORK, WALL_CARD, stampColour, wallIndex, wallSpots } from './postwall';
import { ShopPet, preloadPet } from './ShopPet';
import { PET_SHEETS, SHOP_PET } from './shoppets';
import type { SceneId } from '../../shared/scenes';
import type { GrowthId } from '../../shared/growth';
import { walkBetween } from './layout';
import { ACTORS, CUP_AT, GIFT_AT, GUESTBOOK, MAILSLOT, OUTBOX, ZONES, pathBetween, standPoint, type Facing, type Spot } from './layout';
import { LOOKS, type Look, type Period, lampsNow, msToNextHour, periodNow, withLamps } from './daytime';
import { WALK_SPEED, glanceFacing, idleDelay, napDelay } from './life';
import { GardenView } from './GardenView';
import { StreetView, type Walker } from './StreetView';
import { SKIES, WeatherLayer } from './WeatherLayer';
import { SHELF, ShopGrowth, preloadGrowth } from './ShopGrowth';
import { RoomTales, preloadTales } from './RoomTales';
import { INSET, VIEW } from './street';
import { preloadTownDecor } from './TownDecor';
import { preloadTownGrowth } from './TownGrowth';
import type { TownCounts } from '../../shared/towngrow';
import { BACK_DOOR, BACK_DOOR_SPOT, GARDEN_DOOR, GARDEN_X, type GardenSpot, type SpotId, pathToBackDoor } from './garden';
import { DOG_FRAME, HEN_FRAME } from './animals';
import { GUEST_DOOR, GUEST_IDS, GUEST_SPEED, GUEST_SPOT, POST_SPOT } from './guests';
import { ClubTable, readerOf, readerTarget, STOOL_TARGET } from './ClubTable';
import { PASSER_FEET, WINDOW_PANES, passBy } from './passers';
import { lineMs } from '../comfort';
import { HOLIDAYS, SEASONS, type Holiday, type Season, type Sky, holidayOn, seasonOf, skyNow, withWeather } from './weather';
import { MENU_BOARD, menuFrame } from '../../shared/menu';
import { COUNTER_CARD, FlowerStand, cardSpot, flowerCardIndex, orderSlipIndex, preloadFlowers, slipSpot } from './FlowerStand';
import { BookCase, LentBook, lentSpot } from './BookCase';
import { HomeKeepsake, preloadMarket } from './HomeKeepsake';
import { WALL_PICTURE, WallPicture } from './WallPicture';
import { HomeGuestbook, preloadGuestbook } from './HomeGuestbook';
import { KEEPSAKE, KEEPSAKE_AT } from './market';
import { extraBoxes, GLOBE, WIGGLES } from './shopthings';
import { HomeBouquet, preloadBouquet } from './HomeBouquet';
import { OLDMAP_WALL, OldMapFrame, preloadOldMap } from './OldMapFrame';
import { BOUQUET } from '../../shared/bouquet';
import { beside } from './beside';
import { CALL_SPEED, HAND_OVER_MS, PICK_UP_MS, YOU_COUNTER, YOU_DOOR, YOU_SEAT, YOU_SPEED } from './you';
import { CAT_FRAME, CAT_WALK_FRAME, DIRECTIONS, STAFF_ANIMS, STAFF_FRAME, STAFF_IDS, animKey, facingTowards, staffFrames } from './sprites';

const DECOR_URLS: Record<Holiday, string> = {
  halloween: halloweenUrl, christmas: christmasUrl, new_year: newYearUrl, lantern: lanternUrl, dragon_boat: dragonBoatUrl, mid_autumn: midAutumnUrl,
};
const SEASON_URLS: Record<Season, string> = { spring: springUrl, summer: summerUrl, autumn: autumnUrl, winter: winterUrl };
const WEATHER_URLS: Record<(typeof SKIES)[number], string> = {
  rain: rainUrl, snow: snowUrl, leaves: leavesUrl, petals: petalsUrl, fog: fogUrl, wind: windUrl, storm: stormUrl,
};
const SHEETS: Record<ActorId | GuestId, string> = { adeng: adengUrl, xiaoju: xiaojuUrl, laoshi: laoshiUrl, qingdai: qingdaiUrl, xiaodou: xiaodouUrl, aqian: aqianUrl, xiaozhe: xiaozheUrl, xiaoding: xiaodingUrl, guiyi: guiyiUrl, axin: axinUrl, fangjie: fangjieUrl, jianbo: jianboUrl, clinician: clinicianUrl, teacher: teacherUrl, accountant: accountantUrl, cat: catUrl, baker: bakerUrl, postman: postmanUrl, mechanic: mechanicUrl, granny: grannyUrl, student: studentUrl, cook: cookUrl, lodger: lodgerUrl, florist: floristUrl, organizer: organizerUrl, pupil: pupilUrl, bookkeeper: bookkeeperUrl, dad: dadUrl, editor: editorUrl, mum: mumUrl, bookseller: booksellerUrl };
/** The neighbours' sheets, for a picture of one on a card (plan-2.1.md K46). */
export const GUEST_SHEETS: Record<GuestId, string> = SHEETS;
/** And everyone's, for a picture of them all (K349). */
export const PEOPLE_SHEETS = SHEETS;
/** The player's looks, in order (shared/avatars.ts). */
/** Bean's later looks (plan-1.9.md I2): the first is SHEETS.xiaodou. */
const BEAN_SHEETS: Record<string, string> = { 'xiaodou-2': xiaodou2Url, 'xiaodou-3': xiaodou3Url };
/** Which of them Bean's animations are drawn from; they belong to the whole game, like the animations. */
let beanLook = 'xiaodou';
export const YOU_SHEETS = [you1Url, you2Url, you3Url, you4Url, you5Url, you6Url, you7Url, you8Url];
/** Pause at each corner of a walk, so a turn reads as a turn. */
const CORNER_PAUSE_MS = 90;
/** Top-left of the door sprite; the doorway behind it is painted into cafe.png (scripts/art/scene.py, DOOR). */
const DOOR_POS = { x: 288, y: 16 };
const DOOR_MS = 260;
/** Over the sky in the glass (0.5), under the weather falling past it (0.6). */
const PASSER_DEPTH = 0.55;
/** A dark shape against the daylight; after dark, lit by the street lamps. */
const PASSER_COLOR: Record<Period, number> = { dawn: 0x2c2a35, day: 0x2c2a35, dusk: 0x2c2a35, night: 0xa89c86 };
/** The window panes in cafe.png (scripts/art/scene.py) and the colours of their glass, which takes the sky's colour. */
const GLASS = new Set(['216,208,224', '235,228,242', '248,248,248']);
/** How long the room takes to change its light when the hour turns a new period. */
const DAYLIGHT_MS = 4000;
/** Weather in the garden falls over the lawn, under the garden's light and shade. */
const GARDEN_WEATHER_DEPTH = 0.6;
const VIEW_FADE_MS = 180;
/** Furnishing overlays for every scene (scripts/art/furnish.py); only this scene's are loaded. */
const FURNISH_URLS = import.meta.glob<string>('../../../assets/sprites/furnish-*.png', { eager: true, query: '?url', import: 'default' });
const furnishUrl = (room: RoomId, part: FurnishPart, choice: string) => FURNISH_URLS[`../../../assets/sprites/furnish-${room}-${part}-${choice}.png`];
/** Over the room, under the window glass and everything in it. */
const FURNISH_DEPTH = 0.2;
/**
 * The crew flag over a head (B9): its pole this far right of the middle, its top this far above the feet and the pole this
 * long, down to the hair; a bubble over the head (height + 2) still clears it.
 */
const FLAG = { x: 2, top: 29, pole: 8 } as const;
/** The dark brown the pixel art is outlined in. */
const INK = 0x3b2a1e;
/** Each room's picture without its furniture, and the furniture (scripts/art/pieces.py). */
const ROOM_ART = {
  cafe: [cafeUrl, cafePiecesUrl], study: [studyUrl, studyPiecesUrl], print: [printUrl, printPiecesUrl],
  studio: [studioUrl, studioPiecesUrl], workshop: [workshopUrl, workshopPiecesUrl], bakery: [bakeryUrl, bakeryPiecesUrl],
  post: [postUrl, postPiecesUrl], flowershop: [flowershopUrl, flowershopPiecesUrl], bookshop: [bookshopUrl, bookshopPiecesUrl], clinic: [clinicUrl, clinicPiecesUrl], school: [schoolUrl, schoolPiecesUrl], countinghouse: [countingUrl, countingPiecesUrl],
} as const;
/** Where the blank commission form lies on the counter (top-left corner, canvas pixels). */
const FLOOR_LAMP = 0.2;
const FORM_POS = { x: 224, y: 78 };
/** The meeting bell at the left end of the counter (top-left corner, canvas pixels); shown while a commission runs. */
const BELL_POS = { x: 216, y: 78 };
/** A brass service bell, 7x6: k knob, g brass, h highlight, s shade, b wooden base. */
const BELL = ['...k...', '..ggg..', '.ghggg.', '.ghggs.', 'gggggss', 'bbbbbbb'];
const BELL_COLORS: Record<string, number> = { k: 0x8a5a1c, g: 0xe2b04a, h: 0xfff0b0, s: 0xb07d2a, b: 0x5a3b28 };
/** `backdoor` looks out at the garden; `shopdoor` (the same door, from the garden) comes back in; `dog` and `hens` live out there. */
export type HintSpot = 'counter' | 'bell' | 'board';
export type Target = ActorId | ObjectId | 'wallpicture' | 'counter' | 'bell' | 'backdoor' | 'shopdoor' | 'dog' | 'hens' | 'beds' | 'works' | 'guest' | 'you' | 'cork' | 'pet' | `wall-${number}` | 'flowers' | `flowercard-${number}` | `orderslip-${number}` | `reader-${string}` | 'clubstool' | 'lentbook' | 'bouquet' | 'oldmap' | 'keepsake' | 'guestbook';

type Guest = { id: GuestId; sprite: Phaser.GameObjects.Sprite; shadow: Phaser.GameObjects.Ellipse; tween?: Phaser.Tweens.Tween; speech?: string; hovered?: boolean };

/** The player, in the shop while their commission is made (game/you.ts). `trip` is bumped to call a walk off. */
type You = { sprite: Phaser.GameObjects.Sprite; shadow: Phaser.GameObjects.Ellipse; tween?: Phaser.Tweens.Tween; seated: boolean; hovered?: boolean; trip: number; arriving?: Promise<void>; leaving?: Promise<void>; /** Only calling at one of the shop's things, on their rounds. */ calling?: true };

type Actor = {
  id: ActorId;
  sprite: Phaser.GameObjects.Sprite;
  shadow: Phaser.GameObjects.Ellipse;
  facing: Facing;
  /** The anchor the character is at (or walking to). */
  at: AnchorId;
  /** Next to a thing against the wall instead of at the anchor itself (beside.ts). */
  near?: Spot;
  /** The animation the character should hold when not walking. */
  pose: string;
  prop?: Phaser.GameObjects.Image;
  propId?: PropId;
  height: number;
  tween?: Phaser.Tweens.TweenChain;
  /** Pending idle-life timer: a glance around, or the cat's nap. */
  idle?: Phaser.Time.TimerEvent;
  /** Gone out through the door (a subagent off on an errand); hidden until it walks somewhere again. */
  outside?: boolean;
  /** Out in the back garden; comes back in through the back door when it walks somewhere. */
  inGarden?: boolean;
  /** Counts walks, so a trip to the garden knows when a newer walk has taken over. */
  trip: number;
};

/**
 * Text label positions in canvas coordinates. Text is drawn by an HTML overlay:
 * the canvas is 320x180 scaled up, so CJK text drawn on it would be blurry.
 */
export type LabelPos = { key: string; text: string; x: number; y: number; kind: 'zone' | 'actor' | 'bubble'; icon?: Bubble };

/** The cafe: a pixel-art background with the three staff and the shop cat as animated sprites. */
export class CafeScene extends Phaser.Scene {
  private actors = new Map<ActorId, Actor>();
  /** What each character is currently saying, and its mood bubble (either may be empty). */
  private speech = new Map<ActorId, { text: string; icon?: Bubble }>();
  /** Two rounds at once (B9): the flag over each head working for one, in its project's colour. */
  private flags = new Map<ActorId, Phaser.GameObjects.Graphics>();
  /** Who works in the second crew just now, and so takes its places (layout.ts SECOND_SEATS). */
  private second = new Set<ActorId>();
  /** A neighbour in the shop (at most one), what they are saying, and whether the pointer is over them. */
  private guest?: Guest;
  /** A neighbour has really come in. */
  onGuestIn?: (id: GuestId) => void;
  /** A neighbour on the street, on the way to the door. */
  private guestComing = false;
  /** Bumped to send a guest on their way (a commission came in). */
  private guestTrip = 0;
  /** The letter Axin left in the holder, until whoever goes there takes it; the draft waiting in the outbox (C8). */
  private letter!: Phaser.GameObjects.Graphics;
  private envelope!: Phaser.GameObjects.Graphics;
  /** The player, while in the shop; their look and the name they go by. */
  private you?: You;
  private youLook = DEFAULT_AVATAR;
  youName = '';
  /** What the pointer is over: its name is shown only then, so the scene stays free of text. */
  private hovered: Target | null = null;
  private objects: ReturnType<typeof objectBoxes>;
  private growthZones = new Map<string, Phaser.GameObjects.Zone>();
  private pieceImages = new Map<string, Phaser.GameObjects.Image>();
  private cup!: Phaser.GameObjects.Sprite;
  private floorLamp!: { img: Phaser.GameObjects.Image; base: number; sun: boolean };
  /** How strong the lamps are at this time of day. */
  private lampLevel = 1;
  /** How the user had the lamps when the light was last set (plan-2.1.md K168). */
  private lampsAt = lampsNow();
  onObjectClick: (id: ObjectId) => void = () => {};
  onYouClick: () => void = () => {};
  /** A postcard on the post office's cork board was clicked (plan-1.6.md F2), by its place; null for the bare board. */
  onWallCard: (i: number | null) => void = () => {};
  /** The card on the flower shop's counter was clicked (plan-2.0.md J12): today's flowers. */
  onFlowers: () => void = () => {};
  /** One of the flower shop's finished flower cards on its wall was clicked, by its place, newest first. */
  onFlowerCard: (i: number) => void = () => {};
  /** A festival order slip on the flower shop's wall was clicked (plan-2.0.md J38). */
  onOrderSlip: (i: number) => void = () => {};
  /** A book club reader at the reading table was clicked (plan-2.0.md J39). */
  onClubReader: (id: GuestId) => void = () => {};
  /** The book club's empty stool was clicked (plan-2.0.md J42). */
  onClubStool: () => void = () => {};
  /** The flower shop's stand, its counter card and its wall of cards; in the flower shop only. */
  flowers?: FlowerStand;
  /** The book borrowed from the bookshop, on top of the shelf at home, was clicked (plan-2.0.md J13). */
  onLentBook: () => void = () => {};
  /** The bookshop's bookcase, filled a cubby to a book list; in the bookshop only. */
  bookcase?: BookCase;
  /** The bouquet from the flower shop on the big table at home (plan-2.0.md J28), or one sent to this neighbour (J32). */
  bouquet?: HomeBouquet;
  onBouquet: () => void = () => {};
  /** Uncle Page's old map on the bookshop's wall, once it is put together (plan-2.0.md J29). */
  oldMap?: OldMapFrame;
  /** The book club's stools and readers round the bookshop's reading table (plan-2.0.md J39). */
  club?: ClubTable;
  onOldMap: () => void = () => {};
  /** The bookshop's globe, drawn over the one in the room so it can turn (plan-2.0.md J26). */
  private globe?: Phaser.GameObjects.Sprite;
  /** The book borrowed from the bookshop, lying on the shelf; at home only. */
  lentBook?: LentBook;
  /** The thing last taken home from the night market, on the bookcase (plan-2.0.md J19). */
  keepsake?: HomeKeepsake;
  /** The guestbook open on the counter, in the home shop only (plan-2.0.md J47). */
  guestbook?: HomeGuestbook;
  /** The user's own picture in its frame (plan-2.1.md K15), in the home shop only, and what clicking it does. */
  wallPicture?: WallPicture;
  onWallPicture: () => void = () => {};
  onGuestbook: () => void = () => {};
  /** The postcards pinned on the cork board, in the post office only. */
  private wallCards: { name: string; x: number; y: number; img: Phaser.GameObjects.Graphics; zone: Phaser.GameObjects.Zone }[] = [];
  private bell!: Phaser.GameObjects.Graphics;
  private bellZone!: Phaser.GameObjects.Zone;
  private glow?: { sprite: Phaser.GameObjects.Sprite; fx: Phaser.FX.Glow };
  /** Settings or the system asked for less motion: no hops, no pulsing, light changes at once. */
  reducedMotion = false;
  private door!: Phaser.GameObjects.Sprite;
  /** The blank commission form on the counter; it glows softly while it waits to be filled in. */
  private form!: Phaser.GameObjects.Graphics;
  private hintMarks = new Map<HintSpot, Phaser.GameObjects.Graphics>();
  private formGlow?: Phaser.Tweens.Tween;
  /** Time-of-day layers: a tint over the room, the sky in the window glass, and the lamp glows with their base strength. */
  private shade!: Phaser.GameObjects.Rectangle;
  private sky!: Phaser.GameObjects.Image;
  private glows: { img: Phaser.GameObjects.Image; base: number; sun: boolean }[] = [];
  period: Period = 'day';
  /** The colour currently laid over the room, which the street inset takes too. */
  private tintColor = 0xffffff;
  /** The colour laid over the room just now; the town's street takes it too (road-to-1.4.md D1). */
  get tint(): number { return this.tintColor; }
  /** Who is out on an errand and where on the town's street, as the inset shows her. */
  streetWalker(): Walker | null { return this.street?.walkerState() ?? null; }
  /** Who is visiting, if anyone (for the town map, plan-2.0.md J16). */
  guestId(): GuestId | null { return this.guest?.id ?? null; }
  /** What the guest is saying now, if anything (for the acceptance scenarios, plan-2.0.md J33). */
  guestSaying(): string | null { return this.guest?.speech ?? null; }
  /** What the town has grown, in the inset (D5); kept for when the inset is built. */
  setTown(counts: TownCounts) {
    this.town = counts;
    this.street?.setTown(counts);
  }
  private town?: TownCounts;
  /** Out on the street: the room is not drawn and takes no clicks, but the work in it goes on. */
  setOutside(out: boolean) {
    this.sys.setVisible(!out);
    this.input.enabled = !out;
  }
  /** The street outside, shown in an inset while someone is out on an errand. */
  private street!: StreetView;
  /** The back garden, beside the shop in this scene; the camera slides over to look at it. */
  garden!: GardenView;
  /** The street shop's own animal, in the bakery, the post office and the studio (plan-1.9.md I3). */
  pet?: ShopPet;
  private backDoor!: Phaser.GameObjects.Sprite;
  private glassMask!: Phaser.Display.Masks.BitmapMask;
  /** What the window shows: the shop, or the garden through the back door. */
  view: 'shop' | 'garden' = 'shop';
  /** Called when the view changes (the page hides the blackboard's chalk in the garden). */
  onView?: (view: 'shop' | 'garden') => void;
  /** Rain or snow past the windows and in the street, holiday decorations in the room; they follow the calendar. */
  private weather!: WeatherLayer;
  /** Called when a character or the counter is clicked. */
  onActorClick: (actor: ActorId) => void = () => {};
  onCounterClick: () => void = () => {};
  /** The meeting bell on the counter was rung. */
  onBellClick: () => void = () => {};
  /** The works shelf on the wall was clicked. */
  onWorksClick: () => void = () => {};
  /** The blackboard was clicked while it holds a plan: show the whole list. */
  onBoardClick: () => void = () => {};
  /** Whether the blackboard has something chalked on it (the page knows). */
  boardInUse: () => boolean = () => false;
  /** What the shop has gathered, and the works shelf. */
  growth!: ShopGrowth;
  /** What Auntie Olive's and Pip's stories left, hung in their shops (plan-1.6.md F4). */
  tales!: RoomTales;
  /** The season has turned while the shop was open (plan-1.7.md G2: a word if the room wears its colour). */
  onSeasonTurn?: (season: Season) => void;
  /** The cake on the big table on the shop's anniversary (plan-1.7.md G3); only at home. */
  private cake?: Phaser.GameObjects.Image;
  /** Whether the cake should be out: said before the room is built, or kept while away in another room. */
  private cakeWanted = false;
  /** The bakery's menu for the season, over the bare blackboard (plan-1.7.md G2). */
  menu?: Phaser.GameObjects.Image;
  /** Sounds the room makes: the door bell, Laoshi's mallet, Adeng's pencil. */
  onSound?: (name: 'door' | 'mallet' | 'pencil') => void;
  /** The street inset opened or closed (the page moves what sits in that corner). */
  onStreet?: (open: boolean) => void;
  /** Every line said out loud, for the caption log. */
  onSay?: (who: Speaker, text: string) => void;

  private furnishing: Furnishing = DEFAULT_FURNISHING;
  private furnishLayers = new Map<FurnishPart, Phaser.GameObjects.Image>();

  /** Who is in this room; the rest are elsewhere (road-to-1.4.md D2). */
  private crew: readonly ActorId[];
  /** The steaming cup: beside the coffee machine on the counter, or between the form and the lamp on the desk. */
  private cupPos: { x: number; y: number };
  /** Above the counter: what stands on it (the cup, the slip, the bell). */
  private counterTop: number;
  /** The names of the spots as this room says them. */
  private words: ReturnType<typeof wordsIn>;
  /** Settles once the room is drawn: a room gone into from the street is shown only then (D2). */
  readonly ready: Promise<void>;
  private drawn!: () => void;

  /** Each room is its own scene, keyed by the room, and knows which it is from the start (D2): going in needs no reload. */
  constructor(readonly room: RoomId) {
    super(room);
    this.crew = ROOM_CREW[room];
    this.cupPos = CUP_AT[room];
    this.counterTop = counterTop(room);
    this.words = wordsIn(room);
    this.objects = objectBoxes(room);
    this.ready = new Promise((done) => { this.drawn = done; });
  }

  preload() {
    // The room itself; every room shares the floor plan in layout.ts. Kept when the room is left, for next time.
    if (!this.textures.exists(`room-${this.room}`)) {
      this.load.image(`room-${this.room}`, ROOM_ART[this.room][0]);
      this.load.image(`pieces-${this.room}`, ROOM_ART[this.room][1]);
    }
    for (const part of FURNISH_PARTS) {
      for (const choice of FURNISH_CHOICES[part]) {
        const url = furnishUrl(this.room, part, choice);
        const key = `furnish-${this.room}-${part}-${choice}`;
        if (url && !this.textures.exists(key)) this.load.image(key, url);
      }
    }
    // What the baker's and the postman's stories leave, in their own shops only (F4).
    preloadTales(this.load, this.room);
    const pet = SHOP_PET[this.room];
    if (pet && !this.textures.exists(PET_SHEETS[pet].key)) preloadPet(this.load, pet);
    if ((this.room === 'cafe' || this.room === 'study') && !this.textures.exists('cake')) this.load.image('cake', cakeUrl);
    if ((this.room === 'cafe' || this.room === 'study' || this.room in GIFT_AT) && !this.textures.exists('bouquet')) preloadBouquet(this.load);
    if (this.room === 'bookshop' && !this.textures.exists('oldmap')) preloadOldMap(this.load);
    if (this.room === 'cafe' && !this.textures.exists('market')) preloadMarket(this.load);
    if ((this.room === 'cafe' || this.room === 'study') && !this.textures.exists('guestbook')) preloadGuestbook(this.load);
    if (this.room === 'bookshop' && !this.textures.exists('globe')) this.load.spritesheet('globe', globeUrl, { frameWidth: GLOBE.w, frameHeight: GLOBE.h });
    if (this.room === 'bookshop' && !this.textures.exists('club-stool')) this.load.image('club-stool', clubStoolUrl);
    if (this.room === MENU_BOARD.room && !this.textures.exists('bakery-board')) {
      this.load.spritesheet('bakery-board', bakeryBoardUrl, { frameWidth: MENU_BOARD.w, frameHeight: MENU_BOARD.h });
    }
    // The flower shop's vases and cards (plan-2.0.md J12).
    if (this.room === 'flowershop' && !this.textures.exists('flowers')) preloadFlowers(this.load);
    // Everything else the rooms share, loaded by the first one (the home shop's) for the whole game.
    if (this.textures.exists('cat')) return;
    // The town's street, seen through the inset and, out of the door, in the street scene (road-to-1.4.md D1).
    this.load.image('town-street', townStreetUrl);
    this.load.image('town-fronts', townFrontsUrl);
    this.load.image('town-props', townPropsUrl);
    this.load.image('town-signs', townSignsUrl);
    preloadTownGrowth(this.load);
    preloadTownDecor(this.load);
    this.load.image('shops-decor', shopsDecorUrl);
    this.load.image('rooms-decor', roomsDecorUrl);
    this.load.image('garden', gardenUrl);
    this.load.spritesheet('garden-crops', gardenCropsUrl, { frameWidth: 16, frameHeight: 16 });
    this.load.spritesheet('dog', dogUrl, { frameWidth: DOG_FRAME.width, frameHeight: DOG_FRAME.height });
    this.load.spritesheet('dog-sleep', dogSleepUrl, { frameWidth: 32, frameHeight: 48 });
    this.load.spritesheet('hens', hensUrl, { frameWidth: HEN_FRAME.width, frameHeight: HEN_FRAME.height });
    for (const h of HOLIDAYS) this.load.image(`decor-${h}`, DECOR_URLS[h]);
    for (const s of SEASONS) this.load.image(`season-${s}`, SEASON_URLS[s]);
    for (const s of SKIES) this.load.image(`weather-${s}`, WEATHER_URLS[s]);
    for (const id of [...STAFF_IDS, ...GUEST_IDS]) this.load.spritesheet(id, SHEETS[id], { frameWidth: STAFF_FRAME.width, frameHeight: STAFF_FRAME.height });
    for (const [key, url] of Object.entries(BEAN_SHEETS)) this.load.spritesheet(key, url, { frameWidth: STAFF_FRAME.width, frameHeight: STAFF_FRAME.height });
    YOU_SHEETS.slice(0, AVATAR_COUNT).forEach((url, i) => this.load.spritesheet(avatarKey(i + 1), url, { frameWidth: STAFF_FRAME.width, frameHeight: STAFF_FRAME.height }));
    this.load.spritesheet('cat', SHEETS.cat, { frameWidth: CAT_FRAME.width, frameHeight: CAT_FRAME.height });
    this.load.spritesheet('cat-walk', catWalkUrl, { frameWidth: CAT_WALK_FRAME.width, frameHeight: CAT_WALK_FRAME.height });
    this.load.spritesheet('clock', clockUrl, { frameWidth: 16, frameHeight: 32 });
    this.load.spritesheet('cup', cupUrl, { frameWidth: 16, frameHeight: 32 });
    this.load.spritesheet('door', doorUrl, { frameWidth: 16, frameHeight: 32 });
    this.load.spritesheet('back-door', backDoorUrl, { frameWidth: BACK_DOOR.w, frameHeight: BACK_DOOR.h });
    preloadGrowth(this.load);
  }

  /** Recolour the wall, the curtains and the rug; `default` shows the room as drawn. Safe before create(). */
  setFurnishing(f: Furnishing) {
    this.furnishing = f;
    if (!this.furnishLayers.size) return;
    for (const part of FURNISH_PARTS) {
      const layer = this.furnishLayers.get(part)!;
      const key = `furnish-${this.room}-${part}-${f[part]}`;
      const on = f[part] !== 'default' && this.textures.exists(key);
      if (on) layer.setTexture(key);
      layer.setVisible(on);
    }
  }

  create() {
    this.add.image(0, 0, `room-${this.room}`).setOrigin(0);
    const sheet = this.textures.get(`pieces-${this.room}`);
    for (const p of pieceData(this.room).pieces) {
      if (!sheet.has(p.name)) sheet.add(p.name, 0, 0, p.sy, p.w, p.h);
      this.pieceImages.set(p.name, this.add.image(p.x, p.y, `pieces-${this.room}`, p.name).setOrigin(0).setDepth(p.base));
    }
    for (const part of FURNISH_PARTS) this.furnishLayers.set(part, this.add.image(0, 0, `room-${this.room}`).setOrigin(0).setDepth(FURNISH_DEPTH).setVisible(false));
    this.setFurnishing(this.furnishing);
    this.createAnims();
    this.addProps();
    this.growth = new ShopGrowth(this, this.room, () => {});
    this.growth.onShelfClick = () => this.activate('works');
    this.tales = new RoomTales(this, this.room);
    if (this.room === 'flowershop') {
      this.flowers = new FlowerStand(this, {
        activate: (target) => this.activate(target),
        hover: (target) => (target ? this.highlight(target as Target) : this.hovered?.startsWith('flower') && this.highlight(null)),
      });
    }
    if (this.room === 'bookshop') {
      this.bookcase = new BookCase(this);
      this.club = new ClubTable(this, {
        openDoor: () => this.openDoor(), closeDoor: () => this.closeDoor(),
        activate: (id) => this.activate(readerTarget(id)),
        hover: (id, on) => (on ? this.highlight(readerTarget(id)) : this.hovered === readerTarget(id) && this.highlight(null)),
        youKey: () => avatarKey(this.youLook),
      });
      if (!this.anims.exists('globe-spin')) this.anims.create({ key: 'globe-spin', frames: this.anims.generateFrameNumbers('globe', {}), duration: GLOBE.ms });
      this.globe = this.add.sprite(GLOBE.x, GLOBE.y, 'globe', 0).setOrigin(0).setDepth(this.pieceImages.get('workbench')!.depth + 0.01);
      this.oldMap = new OldMapFrame(this, {
        activate: () => this.activate('oldmap'),
        hover: (on) => (on ? this.highlight('oldmap') : this.hovered === 'oldmap' && this.highlight(null)),
      });
    }
    if (this.room === 'cafe') {
      this.keepsake = new HomeKeepsake(this, pieceData('cafe').pieces.find((p) => p.name === 'shelf')!.base + 0.05, {
        activate: () => this.activate('keepsake'),
        hover: (on) => (on ? this.highlight('keepsake') : this.hovered === 'keepsake' && this.highlight(null)),
      });
    }
    if (this.room === 'cafe' || this.room === 'study') {
      this.wallPicture = new WallPicture(this, {
        activate: () => this.activate('wallpicture'),
        hover: (on) => (on ? this.highlight('wallpicture') : this.hovered === 'wallpicture' && this.highlight(null)),
      });
      this.guestbook = new HomeGuestbook(this, this.room, {
        activate: () => this.activate('guestbook'),
        hover: (on) => (on ? this.highlight('guestbook') : this.hovered === 'guestbook' && this.highlight(null)),
      });
      this.lentBook = new LentBook(this, this.room, {
        activate: () => this.activate('lentbook'),
        hover: (on) => (on ? this.highlight('lentbook') : this.hovered === 'lentbook' && this.highlight(null)),
      });
    }
    // Home's bouquet on the big table (plan-2.0.md J28), or one sent to a neighbour on their counter (J32).
    if (this.room === 'cafe' || this.room === 'study' || this.room in GIFT_AT) {
      this.bouquet = new HomeBouquet(this, this.room, {
        activate: () => this.activate('bouquet'),
        hover: (on) => (on ? this.highlight('bouquet') : this.hovered === 'bouquet' && this.highlight(null)),
      });
    }
    // On the wall behind everyone, like what the stories leave.
    // Beside the season's vase on the big table, and drawn at its depth.
    if (this.room === 'cafe' || this.room === 'study') {
      this.cake = this.add.image(0, 0, 'cake').setOrigin(0).setDepth(overlayDepth(this.room, 'season-spring', 1.5)).setVisible(this.cakeWanted);
    }
    if (this.room === MENU_BOARD.room) this.menu = this.add.image(MENU_BOARD.x, MENU_BOARD.y, 'bakery-board', 0).setOrigin(0).setDepth(1.4);
    this.addObjects();
    const pet = SHOP_PET[this.room];
    if (pet) this.pet = new ShopPet(this, pet, () => this.reducedMotion, () => this.activate('pet'));
    const slate = ZONES.find((z) => z.id === 'board')!;
    this.add
      .zone(slate.x, slate.y, slate.w, slate.h)
      .setOrigin(0)
      .setInteractive({ useHandCursor: true })
      .on('pointerover', () => this.highlight('board'))
      .on('pointerout', () => this.hovered === 'board' && this.highlight(null))
      .on('pointerdown', () => this.activate('board'));
    const counter = ZONES.find((z) => z.id === 'counter')!;
    this.add
      .zone(counter.x, counter.y, counter.w, counter.h)
      .setOrigin(0)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.onCounterClick())
      .on('pointerover', () => this.highlight('counter'))
      .on('pointerout', () => this.hovered === 'counter' && this.highlight(null));
    for (const a of ACTORS) {
      const spot = standPoint(a.home, a.id, this.room);
      const isCat = a.id === 'cat';
      const shadow = this.add.ellipse(spot.x, spot.y, isCat ? 20 : 11, 4, 0x3b2a1e, 0.28);
      const sprite = this.add.sprite(spot.x, spot.y, a.id).setOrigin(0.5, 1).setDepth(spot.y);
      const actor: Actor = { id: a.id, sprite, shadow, facing: spot.facing, at: a.home, pose: isCat ? 'lie' : 'idle', height: a.height, trip: 0 };
      sprite
        .setInteractive({ useHandCursor: true, pixelPerfect: true })
        .on('pointerdown', () => this.activate(a.id))
        .on('pointerover', () => this.highlight(a.id))
        .on('pointerout', () => this.hovered === a.id && this.highlight(null));
      // One-off actions (picking up, handing over, lifting) end in the standing pose instead of freezing.
      sprite.on(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
        if (isCat || actor.tween?.isPlaying()) return;
        actor.pose = 'idle';
        this.hold(actor);
      });
      this.actors.set(a.id, actor);
      if (!this.crew.includes(a.id)) {
        this.keepAway(actor);
        continue;
      }
      this.hold(actor);
      this.scheduleIdle(actor);
    }
    // The apprentice is not in the shop until the tenth work.
    this.setApprentice(false, false);
    this.addLight();
    this.street = new StreetView(this);
    if (this.town) this.street.setTown(this.town);
    this.street.onClick = (id) => this.onActorClick(id);
    this.garden = new GardenView(this);
    this.garden.onDoorClick = () => this.activate('shopdoor');
    this.garden.onActorClick = (id) => this.onActorClick(id);
    this.garden.onAnimalClick = (what) => this.activate(what);
    this.street.onOpen = (open) => {
      this.weather?.setOutdoorsVisible(open);
      this.onStreet?.(open);
    };
    this.addDaylight();
    this.drawn();
  }

  /** Where a character stands at an anchor, in its crew's places. */
  private spot(anchor: AnchorId, id: ActorId) {
    return standPoint(anchor, id, this.room, this.second.has(id));
  }

  /**
   * Which round a character works for (B9): `color` puts a little flag in its project's colour over their head (null takes
   * it down), `second` gives them the second crew's places.
   */
  setCrew(id: ActorId, color: string | null, second: boolean) {
    if (second) this.second.add(id);
    else this.second.delete(id);
    const old = this.flags.get(id);
    if (old?.getData('color') === color) return;
    old?.destroy();
    this.flags.delete(id);
    const actor = this.actors.get(id);
    if (!color || !actor) return;
    // A pole and a pennant just over the hair, outlined like the rest of the pixel art; the lower row a shade darker.
    const cloth = Phaser.Display.Color.HexStringToColor(color);
    const g = this.add.graphics().setData('color', color);
    g.fillStyle(INK).fillRect(FLAG.x, -FLAG.top, 1, FLAG.pole);
    g.fillStyle(INK).fillRect(FLAG.x + 1, -FLAG.top, 6, 5);
    g.fillStyle(cloth.color).fillRect(FLAG.x + 1, -FLAG.top + 1, 5, 3);
    g.fillStyle(cloth.darken(20).color).fillRect(FLAG.x + 1, -FLAG.top + 3, 5, 1);
    this.flags.set(id, g);
  }

  /** The flags showing, in canvas pixels, for keeping words off them. */
  flagBoxes(): { left: number; top: number; right: number; bottom: number }[] {
    return [...this.flags].flatMap(([id, g]) => {
      const a = this.actors.get(id)!;
      if (!g.visible) return [];
      const top = a.sprite.y - FLAG.top;
      return [{ left: a.sprite.x + FLAG.x, right: a.sprite.x + FLAG.x + 7, top, bottom: top + 5 }];
    });
  }

  update() {
    // Out of sight (road-to-1.4.md D8) nothing in the room is drawn: the work goes on, but shadows, props and flags wait
    // until it is looked at again. The street keeps up, for whoever is out on an errand there.
    if (!this.sys.settings.visible) {
      this.street.update();
      return;
    }
    if (this.you) this.you.shadow.setPosition(this.you.sprite.x, this.you.sprite.y - 1).setDepth(this.you.sprite.depth - 0.5).setAlpha(0.28 * this.you.sprite.alpha);
    if (this.guest) this.guest.shadow.setPosition(this.guest.sprite.x, this.guest.sprite.y - 1).setDepth(this.guest.sprite.depth - 0.5).setAlpha(0.28 * this.guest.sprite.alpha);
    this.club?.update();
    this.street.update();
    this.garden.update();
    // Shadows follow their characters; the cat's sits under its body, which is drawn left of centre.
    for (const a of this.actors.values()) {
      if (a.prop && a.propId) {
        const now = this.reducedMotion ? 0 : this.time.now;
        const { x, y } = propOffset(a.propId, a.facing, a.pose, now);
        // A page lies on the table, so above it; anything else is in the hand, behind the body when walking away.
        const depth = a.sprite.depth + (a.pose === 'sit' ? 40 : a.facing === 'up' ? -0.1 : 0.1);
        a.prop.setTexture(`prop-${a.propId}-${propFrame(a.propId, now)}`).setFlipX(a.facing === 'left')
          .setPosition(a.sprite.x + x, a.sprite.y + y).setDepth(depth).setVisible(a.sprite.visible && !a.outside && !a.inGarden);
      }
      a.shadow.setPosition(a.sprite.x + (a.id === 'cat' && a.sprite.anims.getName() !== 'cat-walk' ? 3 : 0), a.sprite.y - 1).setDepth(a.sprite.depth - 0.5).setAlpha(0.28 * a.sprite.alpha);
      this.flags.get(a.id)?.setPosition(a.sprite.x, a.sprite.y).setDepth(a.sprite.depth + 0.2).setAlpha(a.sprite.alpha)
        .setVisible(a.sprite.visible && !a.outside && !a.inGarden && this.view === 'shop');
    }
  }

  /** Every animation of one person, drawn from `sheet`: their own, or for Bean the look of their stage. */
  private personAnims(id: Parameters<typeof animKey>[0], sheet: string) {
    for (const [name, def] of Object.entries(STAFF_ANIMS)) {
      // The player's sheets stop after the hand-over row (scripts/art/characters.py, PLAYER_ROWS).
      if (id.startsWith('you-') && def.row > STAFF_ANIMS.gift.row) continue;
      const dirs = def.dirs === 'front' ? [DIRECTIONS[3]] : def.dirs;
      for (const facing of dirs) {
        const key = animKey(id, name, facing);
        if (this.anims.exists(key)) this.anims.remove(key);
        this.anims.create({ key, frames: this.anims.generateFrameNumbers(sheet, { frames: staffFrames(name, facing) }), frameRate: def.fps, repeat: def.repeat });
      }
    }
  }

  /**
   * Bean's look for their stage (plan-1.9.md I2). The animations keep their names and are drawn from the stage's sheet,
   * so every room shows the new look; here Bean changes at once, mid-step or standing.
   */
  setApprenticeLook(stage: ApprenticeStage) {
    const look = apprenticeLook(stage);
    if (look === beanLook) return;
    beanLook = look;
    if (!this.anims.exists('cup')) return;
    this.personAnims('xiaodou', look);
    const sprite = this.actors.get('xiaodou')?.sprite;
    const playing = sprite?.anims.currentAnim?.key;
    if (sprite) sprite.setTexture(look, sprite.frame.name);
    if (sprite && playing) sprite.play(playing);
  }

  /** Bean's look now, for the acceptance scenarios. */
  get apprenticeLook() {
    return beanLook;
  }

  private createAnims() {
    // Animations belong to the whole game: the first room makes them for every other.
    if (this.anims.exists('cup')) return;
    const looks = Array.from({ length: AVATAR_COUNT }, (_, i) => avatarKey(i + 1));
    for (const id of [...STAFF_IDS, ...GUEST_IDS, ...looks]) this.personAnims(id, id === 'xiaodou' ? beanLook : id);
    this.anims.create({ key: 'cat-walk', frames: this.anims.generateFrameNumbers('cat-walk', {}), frameRate: 10, repeat: -1 });
    this.anims.create({ key: 'cat-lie', frames: this.anims.generateFrameNumbers('cat', {}), frameRate: 8, repeat: -1 });
    this.anims.create({ key: 'clock', frames: this.anims.generateFrameNumbers('clock', {}), frameRate: 4, repeat: -1, yoyo: true });
    this.anims.create({ key: 'cup', frames: this.anims.generateFrameNumbers('cup', {}), frameRate: 5, repeat: -1 });
    this.anims.create({ key: 'door-open', frames: this.anims.generateFrameNumbers('door', { start: 0, end: 4 }), duration: DOOR_MS });
    this.anims.create({ key: 'door-close', frames: this.anims.generateFrameNumbers('door', { start: 4, end: 0 }), duration: DOOR_MS });
    this.anims.create({ key: 'back-door-open', frames: this.anims.generateFrameNumbers('back-door', { start: 0, end: 3 }), duration: DOOR_MS });
    this.anims.create({ key: 'back-door-close', frames: this.anims.generateFrameNumbers('back-door', { start: 3, end: 0 }), duration: DOOR_MS });
  }

  /** Small animated things that make the room feel lived in. */
  /** A hit zone for everything fixed in the shop, under the people and over the counter. A growth piece's goes with it. */
  private addObjects() {
    for (const box of this.objects) {
      if (box.id === 'board') continue;
      // What only the river shops have lies over the furniture it is part of (the globe on the corner piece).
      const depth = box.id.startsWith('grow-') ? 0.6 : extraBoxes(this.room).some((b) => b.id === box.id) ? 0.55 : 0.5;
      const zone = this.add.zone(box.x, box.y, box.w, box.h).setOrigin(0).setDepth(depth)
        .setInteractive({ useHandCursor: true })
        .on('pointerover', () => this.highlight(box.id))
        .on('pointerout', () => this.hovered === box.id && this.highlight(null))
        .on('pointerdown', () => this.activate(box.id));
      if (box.id.startsWith('grow-')) this.growthZones.set(box.id, zone);
    }
  }

  private shows(box: ObjectBox): boolean {
    return !box.id.startsWith('grow-') || this.growth.shows(box.id.slice(5) as GrowthId);
  }

  /** The floor lamp, on or off: only for the look of it. */
  toggleLamp() {
    const g = this.floorLamp;
    g.base = g.base ? 0 : FLOOR_LAMP;
    g.img.setAlpha(Math.min(1, g.base * this.lampLevel));
    return g.base > 0;
  }

  /** A little shake of a plant, the cup, or a river shop's table or buckets (J26); nothing at all with reduced motion. */
  wiggle(id: ObjectId) {
    const piece = WIGGLES[id];
    const target = id === 'cup' ? this.cup : piece ? this.pieceImages.get(piece) : undefined;
    if (!target || this.reducedMotion) return;
    this.tweens.add({ targets: target, x: target.x + 1, duration: 70, yoyo: true, repeat: 3 });
  }

  /** The bookshop's globe goes round once (plan-2.0.md J26); it stays still with reduced motion. */
  spinGlobe() {
    if (!this.globe || this.reducedMotion || this.globe.anims.isPlaying) return;
    this.globe.play('globe-spin');
  }

  /**
   * Xiaodou the apprentice is in the shop from the tenth work on (shared/staff.ts). The day they come, they walk in at
   * the front door and over to the counter; on any later day they are simply there. Forgetting everything sends them off.
   */
  setApprentice(here: boolean, walkIn: boolean) {
    const actor = this.actors.get('xiaodou')!;
    if (here === actor.sprite.visible || !this.crew.includes('xiaodou')) return;
    if (!here) return this.keepAway(actor);
    actor.sprite.setVisible(true);
    if (walkIn && !this.reducedMotion) void this.walkTo('xiaodou', 'counter');
    else this.place('xiaodou', 'counter');
  }

  /** Out of sight beyond the front door, and not on the street either: not in this room, or not come yet. */
  private keepAway(actor: Actor) {
    actor.trip++;
    actor.tween?.stop();
    actor.outside = true;
    actor.at = 'door';
    actor.sprite.setVisible(false).setAlpha(0);
  }

  /** Who is out on an errand. */
  get outOnErrand(): ActorId | null {
    return this.street.who as ActorId | null;
  }

  private addProps() {
    this.add.sprite(180, 14, 'clock').setOrigin(0).play('clock');
    this.cup = this.add.sprite(this.cupPos.x, this.cupPos.y, 'cup').setOrigin(0).setDepth(this.counterTop).play('cup');
    this.door = this.add.sprite(DOOR_POS.x, DOOR_POS.y, 'door', 0).setOrigin(0).setDepth(1);
    // The back door: click it to look out at the garden.
    this.backDoor = this.add.sprite(BACK_DOOR.x, BACK_DOOR.y, 'back-door', 0).setOrigin(0).setDepth(1);
    this.add.zone(BACK_DOOR.x, BACK_DOOR.y, BACK_DOOR.w, BACK_DOOR.h).setOrigin(0)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.activate('backdoor'))
      .on('pointerover', () => this.highlight('backdoor'))
      .on('pointerout', () => this.hovered === 'backdoor' && this.highlight(null));
    // A sheet of paper with two pencilled lines, slightly askew on the counter top.
    this.form = this.add.graphics({ x: FORM_POS.x, y: FORM_POS.y }).setDepth(this.counterTop + 0.1);
    this.form.fillStyle(0x7a5236, 0.35).fillRect(1, 1, 9, 7);
    this.form.fillStyle(0xfbf6ec, 1).fillRect(0, 0, 9, 7);
    this.form.fillStyle(0xc9b79f, 1).fillRect(2, 2, 5, 1).fillRect(2, 4, 4, 1);
    this.setFormWaiting(true);
    // An envelope sticking out of the letter holder, and one lying in the outbox basket (road-to-1.3.md C8).
    const envelope = (g: Phaser.GameObjects.Graphics, w: number, h: number) =>
      g.fillStyle(0x2a2233, 1).fillRect(0, 0, w, h).fillStyle(0xfaf6ec, 1).fillRect(1, 1, w - 2, h - 2).fillStyle(0xc8483c, 1).fillRect(Math.floor(w / 2) - 1, 1, 2, 1);
    this.letter = envelope(this.add.graphics({ x: MAILSLOT.x + 2, y: MAILSLOT.y - 3 }), 6, 5).setDepth(1.6).setVisible(false);
    const box = OUTBOX[this.room];
    this.envelope = envelope(this.add.graphics({ x: box.x + 1, y: box.y - 2 }), 6, 4).setDepth(this.counterTop + 0.1).setVisible(false);
    this.bell = this.add.graphics({ x: BELL_POS.x, y: BELL_POS.y }).setDepth(this.counterTop + 0.1).setVisible(false);
    BELL.forEach((row, y) => [...row].forEach((c, x) => { if (BELL_COLORS[c]) this.bell.fillStyle(BELL_COLORS[c], 1).fillRect(x, y, 1, 1); }));
    // Over the counter's own zone, so a click on the bell rings it instead of opening the counter.
    this.bellZone = this.add.zone(BELL_POS.x - 1, BELL_POS.y - 2, 9, 9).setOrigin(0).setDepth(this.counterTop + 0.2)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.activate('bell'))
      .on('pointerover', () => this.highlight('bell'))
      .on('pointerout', () => this.hovered === 'bell' && this.highlight(null));
    this.bellZone.disableInteractive();
  }

  /** The meeting bell is out on the counter only while a commission runs. */
  setBell(on: boolean) {
    this.bell.setVisible(on);
    if (on) this.bellZone.setInteractive({ useHandCursor: true });
    else this.bellZone.disableInteractive();
    if (!on && this.hovered === 'bell') this.highlight(null);
  }

  /** Ring the bell: a little wobble (the sound is played by whoever handles the click). */
  private ringBell() {
    if (this.reducedMotion) return;
    this.tweens.add({ targets: this.bell, y: BELL_POS.y - 1, duration: 70, yoyo: true, repeat: 1 });
  }

  /** The lamps dip twice, like the power just wavered (the connection dropped). Skipped with reduced motion. */
  flickerLamps() {
    if (this.reducedMotion) return;
    for (const g of this.glows) {
      if (g.sun) continue;
      const lit = g.img.alpha;
      this.tweens.add({ targets: g.img, alpha: lit * 0.15, duration: 90, yoyo: true, repeat: 1, repeatDelay: 140, onComplete: () => g.img.setAlpha(lit) });
    }
  }

  /** Where a character stands now, or null while out on an errand. */
  anchorOf(actorId: ActorId): AnchorId | null {
    const actor = this.actors.get(actorId);
    return !actor || actor.outside || actor.inGarden ? null : actor.at;
  }

  setReducedMotion(on: boolean) {
    this.reducedMotion = on;
    if (this.street) this.street.reducedMotion = on;
    this.weather?.setReducedMotion(on);
    if (this.form?.visible) this.setFormWaiting(true);
  }

  /** Where a small "!" is bobbing just now. */
  hints(): HintSpot[] {
    return [...this.hintMarks.keys()];
  }

  /** A small "!" bobbing over the form, the bell or the blackboard, for someone who hasn't found them yet. */
  setHint(spot: HintSpot, on: boolean) {
    this.hintMarks.get(spot)?.destroy();
    this.hintMarks.delete(spot);
    if (!on) return;
    const slate = ZONES.find((z) => z.id === 'board')!;
    const at = { counter: { x: FORM_POS.x - 7, y: FORM_POS.y - 11 }, bell: { x: BELL_POS.x + 1, y: BELL_POS.y - 11 }, board: { x: slate.x + slate.w - 3, y: slate.y - 6 } }[spot];
    // 5x9: a white tag with an ink "!" and a little tail pointing at the form.
    const TAG = ['wwwww', 'wwkww', 'wwkww', 'wwkww', 'wwwww', 'wwkww', 'wwwww', '.www.', '..w..'];
    // Over the night's shade: somebody new may well come of an evening, and this is what shows them where to start.
    const g = this.add.graphics(at).setDepth(1001);
    TAG.forEach((row, y) => [...row].forEach((c, x) => {
      if (c === 'w') g.fillStyle(0xfbf6ec, 1).fillRect(x, y, 1, 1);
      if (c === 'k') g.fillStyle(0xb5653b, 1).fillRect(x, y, 1, 1);
    }));
    if (!this.reducedMotion) this.tweens.add({ targets: g, y: g.y - 2, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.hintMarks.set(spot, g);
  }

  /** Show the blank form glowing on the counter (nothing running), or put it away (a commission is under way). */
  setFormWaiting(on: boolean) {
    this.formGlow?.stop();
    this.form.setVisible(on).setAlpha(1);
    if (on && this.reducedMotion) this.form.setAlpha(0.8);
    else if (on) this.formGlow = this.tweens.add({ targets: this.form, alpha: 0.55, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  /** Warm pools of light from the window, the counter, the floor lamp and the wall lamp; additive so they only brighten. */
  private addLight() {
    // One glow for every room, made by the first.
    if (!this.textures.exists('glow')) {
      const size = 128;
      const tex = this.textures.createCanvas('glow', size, size)!;
      const ctx = tex.getContext();
      const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      g.addColorStop(0, 'rgba(255, 210, 122, 1)');
      g.addColorStop(1, 'rgba(255, 210, 122, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
      tex.refresh();
    }
    const glow = (x: number, y: number, r: number, alpha: number, sun = false) => {
      const img = this.add.image(x, y, 'glow').setDisplaySize(r * 2, r * 2).setAlpha(alpha).setBlendMode(Phaser.BlendModes.ADD).setDepth(1000);
      this.glows.push({ img, base: alpha, sun });
    };
    glow(48, 60, 56, 0.22, true);
    glow(243, 86, 48, 0.18);
    glow(278, 146, 36, FLOOR_LAMP);
    this.floorLamp = this.glows[this.glows.length - 1];
    // The window by the clock lets the day in too.
    glow(211, 58, 26, 0.14, true);
  }

  /**
   * The light follows the system clock: a colour multiplied over the room, the sky showing in the
   * window glass, and lamps that glow brighter after dark. Checked again at every whole hour.
   */
  private addDaylight() {
    // A mask of the glass pixels, so the sky colour lands on the panes and nowhere else.
    const src = this.textures.get(`room-${this.room}`).getSourceImage() as HTMLImageElement;
    const glass = `glass-${this.room}`;
    if (!this.textures.exists(glass)) this.paintGlass(glass, src);
    this.sky = this.add.image(0, 0, glass).setOrigin(0).setDepth(0.5).setAlpha(0);
    this.glassMask = this.make.image({ x: 0, y: 0, key: glass, origin: 0 }, false).createBitmapMask();
    this.shade = this.add.rectangle(0, 0, src.width, src.height, 0xffffff).setOrigin(0).setDepth(999).setBlendMode(Phaser.BlendModes.MULTIPLY);
    const garden = { x: GARDEN_X, y: 0, w: src.width, h: src.height };
    const gardenMask = this.make.graphics({}, false).fillStyle(0xffffff).fillRect(garden.x, garden.y, garden.w, garden.h).createGeometryMask();
    this.weather = new WeatherLayer(this, this.room, glass, [
      { area: VIEW, mask: this.street.mask, depth: StreetView.WEATHER_DEPTH, inset: true },
      { area: garden, mask: gardenMask, depth: GARDEN_WEATHER_DEPTH },
    ]);
    this.addDaylightRest();
  }

  /** A mask of the room's glass pixels, so the sky colour lands on the panes and nowhere else. */
  private paintGlass(key: string, src: HTMLImageElement) {
    const tex = this.textures.createCanvas(key, src.width, src.height)!;
    const ctx = tex.getContext();
    ctx.drawImage(src, 0, 0);
    const img = ctx.getImageData(0, 0, src.width, src.height);
    const mask = ctx.createImageData(src.width, src.height);
    for (const p of WINDOW_PANES) {
      for (let y = p.y; y < p.y + p.h; y++) {
        for (let x = p.x; x < p.x + p.w; x++) {
          const i = (y * src.width + x) * 4;
          if (!GLASS.has(`${img.data[i]},${img.data[i + 1]},${img.data[i + 2]}`)) continue;
          mask.data.fill(255, i, i + 4);
        }
      }
    }
    ctx.clearRect(0, 0, src.width, src.height);
    ctx.putImageData(mask, 0, 0);
    tex.refresh();
  }

  private addDaylightRest() {
    this.weather.setReducedMotion(this.reducedMotion);
    // The hour first, so today's weather (and the animals) start out right for it.
    this.period = periodNow(new Date().getHours());
    this.followCalendar(new Date(), false);
    this.setPeriod(periodNow(new Date().getHours()), true);
    const tick = () => this.time.delayedCall(msToNextHour(new Date()) + 1000, () => {
      this.followCalendar(new Date(), true);
      this.setPeriod(periodNow(new Date().getHours()));
      tick();
    });
    tick();
  }

  /** Another hour or weather was asked for in the settings (plan-2.1.md K44): turn to it now. */
  followAsked() {
    if (!this.weather) return;
    this.followCalendar(new Date(), false);
    const period = periodNow(new Date().getHours());
    if (period !== this.period || this.lampsAt !== lampsNow()) this.setPeriod(period);
  }

  /** A new day may bring new weather, a new season or put the decorations up (checked every hour with the light). */
  private followCalendar(date: Date, open: boolean) {
    const sky = skyNow(date);
    const holiday = holidayOn(date);
    if (seasonOf(date) !== this.weather.season) {
      this.setSeason(seasonOf(date));
      // Only a season turning while the shop is open, not the one it opens in.
      if (open) this.onSeasonTurn?.(seasonOf(date));
    }
    if (sky !== this.weather.sky || holiday !== this.weather.holiday) this.setWeather(sky, holiday, false);
  }

  /** Today's weather, holiday and season, for small talk about them. */
  outside(): { sky: Sky; holiday: Holiday | null; season: Season } {
    return { sky: this.weather?.sky ?? 'clear', holiday: this.weather?.holiday ?? null, season: this.weather?.season ?? 'spring' };
  }

  /** The shop's anniversary cake on the big table, or not (also for screenshots). */
  setCake(on: boolean) {
    this.cakeWanted = on;
    this.cake?.setVisible(on);
  }

  /** Whether the cake is out, for the acceptance scenarios. */
  cakeOut(): boolean {
    return !!this.cake?.visible;
  }

  /** The season's piece in the shop and what grows in the garden (also for screenshots: lamplightDebug.scene.setSeason). */
  setSeason(season: Season) {
    this.weather.setSeason(season);
    this.menu?.setFrame(menuFrame(season));
    this.garden.setSeason(season);
    this.pet?.setOutdoors(this.weather.sky, this.period, season);
    this.street?.setOutside(this.outside());
  }

  /** Show a kind of weather and a holiday's decorations (also for screenshots: lamplightDebug.scene.setWeather). */
  setWeather(sky: Sky, holiday: Holiday | null = null, now = true) {
    const before = withLamps(withWeather(LOOKS[this.period], this.weather.sky));
    this.weather.set(sky, holiday);
    this.street?.setOutside(this.outside());
    this.setPeriod(this.period, now, before);
  }

  /** Change the light to a time of day, fading over a few seconds unless `now`. */
  private lightChange?: Phaser.Tweens.Tween;

  setPeriod(period: Period, now = false, fromLook?: Look) {
    const look = withLamps(withWeather(LOOKS[period], this.weather?.sky ?? 'clear'));
    this.lampsAt = lampsNow();
    const from = fromLook ?? withLamps(withWeather(LOOKS[this.period], this.weather?.sky ?? 'clear'));
    this.period = period;
    this.garden?.setOutdoors(this.weather?.sky ?? 'clear', period);
    this.pet?.setOutdoors(this.weather?.sky ?? 'clear', period, this.outside().season);
    this.weather?.setPeriod(period);
    const apply = (t: number) => {
      const mix = (a: number, b: number) => Phaser.Display.Color.Interpolate.ColorWithColor(
        Phaser.Display.Color.ValueToColor(a), Phaser.Display.Color.ValueToColor(b), 1, t);
      const tint = mix(from.tint, look.tint);
      this.tintColor = Phaser.Display.Color.GetColor(tint.r, tint.g, tint.b);
      this.shade.setFillStyle(this.tintColor);
      this.street?.setTint(this.tintColor);
      this.garden?.setTint(this.tintColor);
      this.weather?.setTint(this.tintColor);
      const sky = mix(from.sky, look.sky);
      this.sky.setTint(Phaser.Display.Color.GetColor(sky.r, sky.g, sky.b)).setAlpha(from.skyAlpha + (look.skyAlpha - from.skyAlpha) * t);
      const lamps = from.lamps + (look.lamps - from.lamps) * t;
      this.lampLevel = lamps;
      const sun = from.sun + (look.sun - from.sun) * t;
      for (const g of this.glows) g.img.setAlpha(Math.min(1, g.base * (g.sun ? sun : lamps)));
    };
    // A change of light still under way would keep pulling the room back to the old one.
    this.lightChange?.stop();
    this.lightChange = undefined;
    if (now || this.reducedMotion) return apply(1);
    this.lightChange = this.tweens.addCounter({ from: 0, to: 1, duration: DAYLIGHT_MS, onUpdate: (tw) => apply(tw.getValue() ?? 1) });
  }

  /** Play the actor's current pose at its current facing. */
  private hold(actor: Actor) {
    if (actor.id === 'cat') {
      actor.sprite.setFlipX(false).play('cat-lie', true);
      return;
    }
    const key = animKey(actor.id, actor.pose, actor.facing);
    if (this.anims.exists(key)) actor.sprite.play(key, true);
  }

  /** Put something in a character's hand, or take it away. */
  private setProp(actor: Actor, prop?: PropId) {
    actor.prop?.destroy();
    actor.prop = undefined;
    actor.propId = prop;
    if (!prop) return;
    const { frames, colors } = PROPS[prop];
    frames.forEach((rows, i) => {
      const key = `prop-${prop}-${i}`;
      if (this.textures.exists(key)) return;
      const g = this.make.graphics({ x: 0, y: 0 });
      rows.forEach((row, y) => [...row].forEach((c, x) => {
        if (c !== '.') g.fillStyle(colors[c], 1).fillRect(x, y, 1, 1);
      }));
      g.generateTexture(key, rows[0].length, rows.length);
      g.destroy();
    });
    actor.prop = this.add.image(actor.sprite.x, actor.sprite.y, `prop-${prop}-0`).setOrigin(0.5, 1);
  }

  /** One character turns to another, unless busy with something that has its own way of facing. */
  lookAt(id: ActorId, other: ActorId) {
    const [actor, them] = [this.actors.get(id), this.actors.get(other)];
    if (!actor || !them || id === 'cat' || actor.outside || actor.inGarden || them.outside || them.inGarden) return;
    if (actor.pose !== 'idle' || actor.tween?.isPlaying()) return;
    actor.facing = facingTowards(actor.sprite, them.sprite);
    this.hold(actor);
  }

  /** Sitting only makes sense on a chair; elsewhere the character stands. */
  private poseAt(anim: string, actor: Actor): string {
    return anim === 'sit' && !this.spot(actor.at, actor.id).chair ? 'idle' : anim;
  }

  /** Switch a character to an animation (a name from STAFF_ANIMS); unknown names keep the current pose. */
  play(actorId: ActorId, anim: string | undefined, prop?: string) {
    const actor = this.actors.get(actorId);
    if (!actor || actorId === 'cat' || !anim || anim === 'walk' || !STAFF_ANIMS[anim]) return;
    // A room is taken down once one has left it, and someone may still have been about to put the pencil away.
    if (!actor.sprite.active) return;
    this.setProp(actor, prop as PropId | undefined);
    actor.pose = this.poseAt(anim, actor);
    if (!actor.tween?.isPlaying()) {
      // Handing something over faces the nearest colleague; everything else faces the way the spot faces.
      actor.facing = anim === 'gift' ? this.facingNearest(actor) : (actor.near ?? this.spot(actor.at, actorId)).facing;
      this.hold(actor);
    }
  }

  private facingNearest(actor: Actor): Facing {
    const others = [...this.actors.values()].filter((o) => o !== actor && o.id !== 'cat' && !o.outside);
    const near = others.sort((a, b) => Phaser.Math.Distance.BetweenPoints(a.sprite, actor.sprite) - Phaser.Math.Distance.BetweenPoints(b.sprite, actor.sprite))[0];
    return near ? facingTowards(actor.sprite, near.sprite) : actor.facing;
  }

  /** Point at the counter or a character (mouse over or keyboard focus): show its name and a soft glow. */
  highlight(target: Target | null) {
    if (this.glow) this.glow.sprite.preFX?.remove(this.glow.fx);
    this.glow = undefined;
    const actor = target ? this.actors.get(target as ActorId) : undefined;
    if (actor?.outside || actor?.inGarden) target = null;
    this.hovered = target;
    const fx = actor && target ? actor.sprite.preFX?.addGlow(0xfff1c8, 1.5, 0, false, 0.1, 4) : undefined;
    if (actor && fx) this.glow = { sprite: actor.sprite, fx };
  }

  /** Click (or Enter on) the counter or a character. */
  activate(target: Target) {
    if (target === 'counter') return this.onCounterClick();
    if (target === 'works') return this.growth.hasWorks ? this.onWorksClick() : undefined;
    if (target === 'board') return this.boardInUse() ? this.onBoardClick() : this.onObjectClick('board');
    if (target === 'guest') return this.guestHello();
    if (target === STOOL_TARGET) return this.onClubStool();
    const reader = readerOf(target);
    if (reader) return this.onClubReader(reader);
    if (target === 'pet') return this.pet?.poke();
    if (target === 'you') return this.onYouClick();
    if (target === 'cork') return this.onWallCard(null);
    if (target === 'flowers') return this.onFlowers();
    if (target === 'lentbook') return this.lentBook?.shown ? this.onLentBook() : undefined;
    if (target === 'bouquet') return this.bouquet?.shown ? this.onBouquet() : undefined;
    if (target === 'oldmap') return this.oldMap?.shown ? this.onOldMap() : undefined;
    if (target === 'keepsake') return void this.highlight('keepsake');
    if (target === 'wallpicture') return this.wallPicture?.shown ? this.onWallPicture() : undefined;
    if (target === 'guestbook') return this.guestbook?.shown ? this.onGuestbook() : undefined;
    const flowerCard = flowerCardIndex(target);
    if (flowerCard !== null) return this.onFlowerCard(flowerCard);
    const slip = orderSlipIndex(target);
    if (slip !== null) return this.onOrderSlip(slip);
    const card = wallIndex(target);
    if (card !== null) return this.onWallCard(card);
    const object = this.objects.find((b) => b.id === target);
    if (object) return this.shows(object) ? this.onObjectClick(object.id) : undefined;
    if (target === 'backdoor') return this.showGarden();
    if (target === 'shopdoor') return this.showShop();
    if (target === 'dog') return this.garden.animals.pat();
    if (target === 'hens') return this.garden.animals.scatterGrain();
    if (target === 'beds') return this.highlight('beds');
    if (target === 'bell') {
      if (!this.bell.visible) return;
      this.ringBell();
      return this.onBellClick();
    }
    const actor = this.actors.get(target as ActorId);
    // Someone out on an errand can still be clicked in the street inset, and someone in the garden out there.
    if (actor?.outside && this.street.who === target) return this.onActorClick(target as ActorId);
    if (actor?.inGarden) return this.view === 'garden' ? this.onActorClick(target as ActorId) : undefined;
    if (!actor || actor.outside) return;
    this.react(actor);
    this.onActorClick(target as ActorId);
  }

  /** What can be clicked, in canvas pixels, for the keyboard hotspots laid over the canvas. */
  hotspots(): { id: Target; x: number; y: number; w: number; h: number }[] {
    if (this.view === 'garden') return this.garden.hotspots().map((h) => ({ ...h, id: h.id === 'door' ? 'shopdoor' : h.id }));
    const counter = ZONES.find((z) => z.id === 'counter')!;
    const people = [...this.actors.values()].filter((a) => !a.outside && !a.inGarden).map((a) => {
      const b = a.sprite.getBounds();
      return { id: a.id, x: b.x, y: b.y, w: b.width, h: b.height };
    });
    const bell = this.bell.visible ? [{ id: 'bell' as const, x: BELL_POS.x - 1, y: BELL_POS.y - 2, w: 9, h: 9 }] : [];
    const out = this.street.open && this.street.who ? [{ id: this.street.who, x: INSET.x, y: INSET.y, w: INSET.w, h: INSET.h }] : [];
    const back = { id: 'backdoor' as const, ...BACK_DOOR };
    const works = this.growth.hasWorks ? [{ id: 'works' as const, ...SHELF }] : [];
    for (const [id, zone] of this.growthZones) zone.input!.enabled = this.growth.shows(id.slice(5) as GrowthId);
    const objects = this.objects.filter((o) => o.id !== 'board' && this.shows(o));
    const guest = this.guest ? [{ id: 'guest' as const, x: this.guest.sprite.x - 8, y: this.guest.sprite.y - 32, w: 16, h: 32 }] : [];
    const you = this.you ? [{ id: 'you' as const, x: this.you.sprite.x - 8, y: this.you.sprite.y - 32, w: 16, h: 32 }] : [];
    const slate = ZONES.find((z) => z.id === 'board')!;
    const board = [{ id: 'board' as const, x: slate.x, y: slate.y, w: slate.w, h: slate.h }];
    const cork = this.room !== 'post' ? [] : this.wallCards.length
      ? this.wallCards.map((c, i) => ({ id: `wall-${i}` as const, x: c.x, y: c.y, w: WALL_CARD.w, h: WALL_CARD.h }))
      : [{ id: 'cork' as const, ...CORK }];
    const pet = this.pet?.shown ? [{ id: 'pet' as const, ...this.pet.bounds() }] : [];
    return [{ id: 'counter' as const, x: counter.x, y: counter.y, w: counter.w, h: counter.h }, ...bell, back, ...objects, ...guest, ...you, ...works, ...board, ...cork, ...(this.flowers?.targets() ?? []), ...(this.lentBook?.targets() ?? []), ...(this.keepsake?.targets() ?? []), ...(this.guestbook?.targets() ?? []), ...(this.bouquet?.targets() ?? []), ...(this.oldMap?.targets() ?? []), ...(this.wallPicture?.targets() ?? []), ...(this.club?.targets() ?? []), ...pet, ...people, ...out];
  }

  /**
   * Pin the postcards the post office keeps on its cork board (plan-1.6.md F2), newest top left: a cream card with a
   * stamp in the colour of where the friend's shop is and two pencilled lines, each a target of its own. Other rooms have
   * no board. With none kept, the bare board says so when pointed at.
   */
  setPostcards(cards: { name: string; home: SceneId }[]) {
    if (this.room !== 'post') return;
    for (const c of this.wallCards) {
      c.img.destroy();
      c.zone.destroy();
    }
    this.corkZone ??= this.add.zone(CORK.x, CORK.y, CORK.w, CORK.h).setOrigin(0).setDepth(0.55)
      .on('pointerdown', () => this.activate('cork'))
      .on('pointerover', () => this.highlight('cork'))
      .on('pointerout', () => this.hovered === 'cork' && this.highlight(null));
    if (cards.length) this.corkZone.disableInteractive();
    else this.corkZone.setInteractive({ useHandCursor: true });
    this.wallCards = wallSpots(cards.length).map((at, i) => {
      const id = `wall-${i}` as const;
      const img = this.add.graphics({ x: at.x, y: at.y }).setDepth(0.6);
      img.fillStyle(0x2a2233, 0.35).fillRect(1, 1, WALL_CARD.w, WALL_CARD.h);
      img.fillStyle(0xfaf6ec, 1).fillRect(0, 0, WALL_CARD.w, WALL_CARD.h);
      img.fillStyle(stampColour(cards[i].home), 1).fillRect(WALL_CARD.w - 3, 1, 2, 2);
      img.fillStyle(0xc9b79f, 1).fillRect(1, 3, 4, 1).fillRect(1, 4, 3, 1);
      img.fillStyle(0xc8483c, 1).fillRect(Math.floor(WALL_CARD.w / 2), 0, 1, 1);
      const zone = this.add.zone(at.x, at.y, WALL_CARD.w, WALL_CARD.h).setOrigin(0).setDepth(0.65)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => this.activate(id))
        .on('pointerover', () => this.highlight(id))
        .on('pointerout', () => this.hovered === id && this.highlight(null));
      return { name: cards[i].name, ...at, img, zone };
    });
    if (this.hovered && (this.hovered === 'cork' || wallIndex(this.hovered) !== null)) this.highlight(null);
  }

  private corkZone?: Phaser.GameObjects.Zone;

  /** What a pinned postcard is called, on hover and to a screen reader. */
  wallLabel(i: number): string {
    return `${fill(strings.ui.visit.wallTitle, { name: this.wallCards[i]?.name ?? '' })} · ${strings.ui.visit.wallOpen}`;
  }

  /** A neighbour says hello when clicked. */
  private guestHello() {
    const g = this.guest;
    if (!g || g.speech) return;
    g.speech = strings.ui.objects.guest[g.id];
    this.time.delayedCall(2600, () => { g.speech = undefined; });
  }

  /** A click gets a small reaction: staff hop and look at you; the cat purrs a heart and wakes up. */
  private react(actor: Actor) {
    const { sprite } = actor;
    if (actor.id === 'cat') {
      sprite.anims.resume();
      if (!this.speech.has('cat')) {
        const purr = { text: '', icon: 'heart' as const };
        this.speech.set('cat', purr);
        this.time.delayedCall(1500, () => this.speech.get('cat') === purr && this.speech.delete('cat'));
      }
      return;
    }
    if (actor.tween?.isPlaying() || this.tweens.isTweening(sprite)) return;
    const before = actor.facing;
    if (actor.pose === 'idle') {
      actor.facing = 'down';
      this.hold(actor);
    }
    if (!this.reducedMotion) this.tweens.add({ targets: sprite, y: sprite.y - 3, duration: 110, yoyo: true, ease: 'Quad.easeOut' });
    this.time.delayedCall(1600, () => {
      if (actor.tween?.isPlaying() || actor.pose !== 'idle') return;
      actor.facing = before;
      this.hold(actor);
    });
  }

  private openDoor(): Promise<void> {
    this.onSound?.('door');
    this.door.play('door-open');
    return new Promise((r) => this.time.delayedCall(DOOR_MS, r));
  }

  private closeDoor() {
    this.door.play('door-close');
  }

  /** Someone goes by outside: a dark shape behind the glass, gone behind the curtains and the wall between panes. */
  private async passWindows(key: ActorId | GuestId, way: 'in' | 'out') {
    if (this.reducedMotion) return;
    const { from, to, ms } = passBy(way);
    const shape = this.add.sprite(from, PASSER_FEET, key).setOrigin(0.5, 1).setDepth(PASSER_DEPTH).setTintFill(PASSER_COLOR[this.period]).setAlpha(0.8).setMask(this.glassMask);
    shape.play(animKey(key, 'walk', to > from ? 'right' : 'left'), true);
    await new Promise<void>((done) => this.tweens.add({ targets: shape, x: to, duration: ms, onComplete: () => done() }));
    shape.destroy();
  }

  /** Step out through the open door and fade away; the character stays hidden until it walks somewhere. */
  private async leave(actor: Actor) {
    await this.openDoor();
    actor.sprite.play(animKey(actor.id, 'walk', 'up'), true);
    await new Promise<void>((r) => this.tweens.add({ targets: actor.sprite, y: actor.sprite.y - 8, alpha: 0, duration: 420, onComplete: () => r() }));
    actor.outside = true;
    this.closeDoor();
    this.street.goOut(actor.id, this.tintColor);
    void this.passWindows(actor.id, 'out');
  }

  /** Come back in through the door, facing into the room. */
  private async enter(actor: Actor) {
    await Promise.all([this.street.comeBack(actor.id), this.passWindows(actor.id, 'in')]);
    const spot = this.spot('door', actor.id);
    actor.sprite.setPosition(spot.x, spot.y - 8).setAlpha(0).setDepth(spot.y);
    await this.openDoor();
    actor.sprite.play(animKey(actor.id, 'walk', 'down'), true);
    await new Promise<void>((r) => this.tweens.add({ targets: actor.sprite, y: spot.y, alpha: 1, duration: 420, onComplete: () => r() }));
    actor.outside = false;
    this.closeDoor();
  }

  /**
   * Idle life: a character standing idle glances around now and then and turns back; the cat naps
   * (its tail stops) and wakes up again. Nothing happens while walking, talking or working.
   */
  private scheduleIdle(actor: Actor) {
    actor.idle?.remove();
    const isCat = actor.id === 'cat';
    actor.idle = this.time.delayedCall(isCat ? napDelay(Math.random()) : idleDelay(Math.random()), () => {
      const busy = actor.tween?.isPlaying() || this.speech.has(actor.id);
      if (isCat && !busy) {
        if (actor.sprite.anims.isPlaying) actor.sprite.anims.pause();
        else actor.sprite.anims.resume();
      } else if (!busy && actor.pose === 'idle') {
        const home = this.spot(actor.at, actor.id).facing;
        actor.facing = glanceFacing(home, Math.random());
        this.hold(actor);
        this.time.delayedCall(1200 + Math.random() * 1600, () => {
          if (actor.tween?.isPlaying() || actor.pose !== 'idle') return;
          actor.facing = home;
          this.hold(actor);
        });
      }
      this.scheduleIdle(actor);
    });
  }

  /** Someone out on an errand starts a new piece of work: in the street inset she heads for the shop it belongs to. */
  errand(actorId: ActorId, tool?: string) {
    if (this.actors.get(actorId)?.outside) this.street.errand(actorId, tool);
  }

  /**
   * Whether a character is showing a bubble right now, or is out of the shop (either way, not free to chat). The note
   * of a story waiting to be told (plan-1.9.md I1) is not talk: it gives way to a chat and comes back after.
   */
  busyTalking(actorId: ActorId): boolean {
    const actor = this.actors.get(actorId);
    const said = this.speech.get(actorId);
    return (!!said && !(said.icon === 'note' && !said.text)) || !!actor?.outside || !!actor?.inGarden;
  }

  isSaying(actorId: ActorId, text: string): boolean {
    return this.speech.get(actorId)?.text === text;
  }

  /** Show a line above a character (text may be empty to show just the bubble). Pass null and no bubble to clear. */
  say(actorId: ActorId, text: string | null, bubble?: Bubble) {
    if (text === null && !bubble) this.speech.delete(actorId);
    else this.speech.set(actorId, { text: text ?? '', icon: bubble });
    if (text) this.onSay?.(actorId, text);
  }

  /**
   * Walk a character to an anchor along the aisle, easing in and out and pausing briefly at each turn.
   * Someone who is out comes back in through the door first; anyone sent to the door goes out. `by`: next to that thing,
   * if it stands against the back wall (beside.ts). Resolves to whether they got there, or were called somewhere else on the way.
   */
  async walkTo(actorId: ActorId, anchor: AnchorId, by?: string): Promise<boolean> {
    const actor = this.actors.get(actorId);
    if (!actor) return false;
    actor.trip++;
    actor.tween?.stop();
    if (actor.outside && anchor === 'door') return false;
    if (actor.inGarden) await this.backFromGarden(actor);
    if (actor.outside) await this.enter(actor);
    const trip = actor.trip;
    // A trip to the garden cut short on the doorstep: back in full view.
    if (!actor.outside) actor.sprite.setAlpha(1);
    actor.at = anchor;
    if (actorId === 'cat') actor.sprite.anims.resume();
    const near = by ? beside(this.room, by) : null;
    actor.near = near ?? undefined;
    const path = near ? walkBetween({ x: actor.sprite.x, y: actor.sprite.y }, near, this.room) : pathBetween({ x: actor.sprite.x, y: actor.sprite.y }, anchor, actorId, this.room, this.second.has(actorId));
    if (path.length) {
      await this.followPath(actor, path);
      actor.facing = (near ?? this.spot(anchor, actorId)).facing;
      actor.pose = this.poseAt(actor.pose, actor);
      this.hold(actor);
    }
    // At the letter holder: whatever Axin left there is taken (C8).
    if (anchor === 'mailslot' && actor.at === 'mailslot') this.letter.setVisible(false);
    // Staff sent to the door are going out on an errand.
    const there = trip === actor.trip;
    if (anchor === 'door' && actorId !== 'cat' && !actor.outside) await this.leave(actor);
    return there;
  }

  /** Walk a path, easing in and out and pausing briefly at each turn. Resolves when done or stopped by a newer walk. */
  private followPath(actor: Actor, path: { x: number; y: number }[]): Promise<void> {
    const { sprite, id } = actor;
    this.setProp(actor);
    const speed = WALK_SPEED[id];
    let from = { x: sprite.x, y: sprite.y };
    const steps = path.map((to, i) => {
      const start = from;
      const first = i === 0;
      const last = i === path.length - 1;
      // Eased segments are slower on average; stretch them so the top speed stays the same.
      const stretch = first || last ? 1.3 : 1;
      from = to;
      return {
        targets: [sprite],
        x: to.x,
        y: to.y,
        duration: (Math.hypot(to.x - start.x, to.y - start.y) / speed) * 1000 * stretch,
        delay: first ? 0 : CORNER_PAUSE_MS / 3,
        ease: first && last ? 'Sine.easeInOut' : first ? 'Sine.easeIn' : last ? 'Sine.easeOut' : 'Linear',
        onStart: () => {
          actor.facing = facingTowards(start, to);
          if (id === 'cat') sprite.setFlipX(actor.facing === 'left').play('cat-walk', true);
          else sprite.play(animKey(id, 'walk', actor.facing), true);
        },
        onUpdate: () => sprite.setDepth(sprite.y),
      };
    });
    if (!steps.length) return Promise.resolve();
    return new Promise((done) => {
      actor.tween = this.tweens.chain({ tweens: steps, onComplete: () => done(), onStop: () => done() });
    });
  }

  /**
   * A neighbour drops in: in at the front door, over to the end of the counter, a few words with
   * whoever is about (turns from someone not in the shop are left out), then out again.
   * Resolves once they have gone. sendGuestAway() cuts it short. `handed` is called as they hand over what they brought
   * (the postman's letter about a new version), and never if they were sent away before that.
   */
  async guestVisit(id: GuestId, turns: { speaker: Speaker; text: string }[], handed?: () => unknown): Promise<void> {
    if (this.guest || this.guestComing) return;
    const trip = ++this.guestTrip;
    const gone = () => trip !== this.guestTrip;
    this.guestComing = true;
    await this.passWindows(id, 'in');
    this.guestComing = false;
    // A commission came in while they were on their way: they carry on down the street.
    if (gone()) return;
    this.onGuestIn?.(id);
    this.pet?.noticeDoor();
    const wait = (ms: number) => new Promise((r) => this.time.delayedCall(ms, r));
    const sprite = this.add.sprite(GUEST_DOOR.x, GUEST_DOOR.y - 8, id).setOrigin(0.5, 1).setAlpha(0).setDepth(GUEST_DOOR.y);
    const shadow = this.add.ellipse(GUEST_DOOR.x, GUEST_DOOR.y, 11, 4, 0x3b2a1e, 0.28);
    const g: Guest = { id, sprite, shadow };
    this.guest = g;
    sprite.setInteractive({ useHandCursor: true, pixelPerfect: true })
      .on('pointerover', () => (g.hovered = true))
      .on('pointerout', () => (g.hovered = false))
      .on('pointerdown', () => this.guestHello());
    await this.openDoor();
    sprite.play(animKey(id, 'walk', 'down'), true);
    await new Promise<void>((r) => this.tweens.add({ targets: sprite, y: GUEST_DOOR.y, alpha: 1, duration: 420, onComplete: () => r() }));
    this.closeDoor();
    if (!gone()) await this.walkGuest(g, walkBetween({ x: g.sprite.x, y: g.sprite.y }, GUEST_SPOT, this.room));
    if (!gone()) {
      this.faceGuest(true);
      // Something for the shop: bread from the bakery, letters from the post.
      sprite.play(animKey(id, 'gift', 'left'), true);
      await wait(1000);
      // Nobody free to take it: they go again without a word.
      if (!gone() && handed?.() === false) turns = [];
      sprite.play(animKey(id, 'idle', 'left'), true);
      for (const t of turns) {
        if (gone()) break;
        if (t.speaker === id) {
          g.speech = t.text;
          this.onSay?.(id, t.text);
        } else if (this.anchorOf(t.speaker as ActorId) === null || this.speech.has(t.speaker as ActorId)) {
          continue;
        } else {
          this.say(t.speaker as ActorId, t.text);
        }
        await wait(lineMs(t.text));
        if (t.speaker === id) g.speech = undefined;
        else if (this.speech.get(t.speaker as ActorId)?.text === t.text) this.say(t.speaker as ActorId, null);
        await wait(300);
      }
    }
    g.speech = undefined;
    this.faceGuest(false);
    await this.walkGuest(g, walkBetween({ x: g.sprite.x, y: g.sprite.y }, GUEST_DOOR, this.room));
    await this.openDoor();
    sprite.play(animKey(id, 'walk', 'up'), true);
    await new Promise<void>((r) => this.tweens.add({ targets: sprite, y: GUEST_DOOR.y - 8, alpha: 0, duration: 420, onComplete: () => r() }));
    this.closeDoor();
    sprite.destroy();
    shadow.destroy();
    this.guest = undefined;
    void this.passWindows(id, 'out');
  }

  /** Work came in: a guest in the shop says goodbye and heads out. */
  sendGuestAway() {
    // Also tells someone still out on the street, who then walks on past the door.
    this.guestTrip++;
    this.guest?.tween?.stop();
  }

  /** Whether someone is standing at an anchor, done walking. */
  private settledAt(anchor: AnchorId): boolean {
    return [...this.actors.values()].some((a) => a.at === anchor && !a.outside && !a.tween?.isPlaying());
  }

  /**
   * Axin comes with the post for a connection (road-to-1.3.md C8): in at the front door and over to the letter holder,
   * where he leaves a letter (`deliver`) or, once someone comes to the holder, takes a parcel from them (`collect`), and
   * out again. A connection comes before a neighbour: whoever is calling leaves first. Resolves once he has gone.
   */
  async post(kind: 'deliver' | 'collect'): Promise<void> {
    const wait = (ms: number) => new Promise((r) => this.time.delayedCall(ms, r));
    if (this.hasGuest()) {
      this.sendGuestAway();
      while (this.hasGuest()) await wait(250);
    }
    const id = 'postman';
    const trip = ++this.guestTrip;
    const gone = () => trip !== this.guestTrip;
    const sprite = this.add.sprite(GUEST_DOOR.x, GUEST_DOOR.y - 8, id).setOrigin(0.5, 1).setAlpha(0).setDepth(GUEST_DOOR.y);
    const shadow = this.add.ellipse(GUEST_DOOR.x, GUEST_DOOR.y, 11, 4, 0x3b2a1e, 0.28);
    const g: Guest = { id, sprite, shadow };
    this.guest = g;
    await this.openDoor();
    sprite.play(animKey(id, 'walk', 'down'), true);
    await new Promise<void>((r) => this.tweens.add({ targets: sprite, y: GUEST_DOOR.y, alpha: 1, duration: 420, onComplete: () => r() }));
    this.closeDoor();
    if (!gone()) await this.walkGuest(g, walkBetween({ x: sprite.x, y: sprite.y }, POST_SPOT, this.room));
    if (!gone()) {
      sprite.play(animKey(id, 'idle', 'up'), true);
      // A parcel waits for someone to bring it, a little while at most.
      for (let i = 0; kind === 'collect' && i < 40 && !gone() && !this.settledAt('mailslot'); i++) await wait(250);
      sprite.play(animKey(id, 'gift', 'up'), true);
      await wait(800);
      if (kind === 'deliver' && !gone()) this.letter.setVisible(!this.settledAt('mailslot'));
      sprite.play(animKey(id, 'idle', 'up'), true);
    }
    await this.walkGuest(g, walkBetween({ x: sprite.x, y: sprite.y }, GUEST_DOOR, this.room));
    await this.openDoor();
    sprite.play(animKey(id, 'walk', 'up'), true);
    await new Promise<void>((r) => this.tweens.add({ targets: sprite, y: GUEST_DOOR.y - 8, alpha: 0, duration: 420, onComplete: () => r() }));
    this.closeDoor();
    sprite.destroy();
    shadow.destroy();
    if (this.guest === g) this.guest = undefined;
  }

  /** A finished draft in the outbox for the user to send, or the outbox empty again (C8). */
  outbox(waiting: boolean) {
    this.envelope.setVisible(waiting);
  }

  /** Is a neighbour in the shop? */
  hasGuest(): boolean {
    return !!this.guest || this.guestComing;
  }

  /** The player's look changed (settings): the shop shows it at once, even mid-walk. */
  setYouLook(n: number) {
    if (n === this.youLook) return;
    this.youLook = n;
    const y = this.you;
    if (!y) return;
    const anim = y.sprite.anims.currentAnim?.key;
    const prefix = /^you-\d+-/;
    y.sprite.setTexture(avatarKey(n), y.sprite.frame.name);
    if (anim && prefix.test(anim)) y.sprite.play(anim.replace(prefix, `${avatarKey(n)}-`), true);
  }

  /**
   * A commission starts: the player comes in at the front door, hands the slip over at the counter and
   * sits down in the chair by the lamp to wait. Resolves once they are seated (or called off).
   */
  youArrive(): Promise<void> {
    // Straight back with another slip (a retry): let them finish going out first, then come in again.
    if (this.you?.leaving) return this.you.leaving.then(() => this.youArrive());
    // On their rounds they were at some thing in the room: now they come in with a slip.
    if (this.you?.calling) this.dropYou();
    if (this.you) return this.you.arriving ?? Promise.resolve();
    const y = this.youIn();
    const { sprite } = y;
    const trip = y.trip;
    const off = () => trip !== y.trip;
    y.arriving = (async () => {
      // A neighbour on the way out goes first, so two people never squeeze through the door at once.
      for (let i = 0; i < 20 && this.guest; i++) await this.wait(200);
      await this.youThroughDoor(y);
      if (!off()) await this.walkYou(y, walkBetween({ x: sprite.x, y: sprite.y }, YOU_COUNTER, this.room));
      if (off()) return;
      this.faceGuest(true);
      sprite.play(this.youAnim('gift', 'left'), true);
      await this.wait(HAND_OVER_MS);
      this.faceGuest(false);
      if (!off()) await this.walkYou(y, walkBetween({ x: sprite.x, y: sprite.y }, YOU_SEAT, this.room));
      if (off()) return;
      y.seated = true;
      sprite.play(this.youAnim('sit', YOU_SEAT.facing), true);
    })();
    return y.arriving;
  }

  /** The player outside the front door, about to come in. */
  private youIn(): You {
    const sprite = this.add.sprite(YOU_DOOR.x, YOU_DOOR.y - 8, avatarKey(this.youLook)).setOrigin(0.5, 1).setAlpha(0).setDepth(YOU_DOOR.y);
    const shadow = this.add.ellipse(YOU_DOOR.x, YOU_DOOR.y, 11, 4, 0x3b2a1e, 0.28).setAlpha(0);
    const y: You = { sprite, shadow, seated: false, trip: 0 };
    this.pet?.noticeDoor();
    this.you = y;
    sprite.setInteractive({ useHandCursor: true, pixelPerfect: true })
      .on('pointerover', () => (y.hovered = true))
      .on('pointerout', () => (y.hovered = false))
      .on('pointerdown', () => this.onYouClick());
    return y;
  }
  private async youThroughDoor(y: You): Promise<void> {
    await this.openDoor();
    y.sprite.play(this.youAnim('walk', 'down'), true);
    await new Promise<void>((r) => this.tweens.add({ targets: y.sprite, y: YOU_DOOR.y, alpha: 1, duration: 420, onComplete: () => r() }));
    this.closeDoor();
  }

  /**
   * On their rounds (shared/route.ts) the player comes in, unless they are in already, and goes over to the thing called
   * for, next to where the keeper stands. Nothing while a commission has them in the shop. Resolves once they are there.
   */
  async youCall(at: AnchorId, by: string | null = null): Promise<void> {
    if (this.you && !this.you.calling) return;
    const was = this.you;
    const y = was ?? this.youIn();
    y.calling = true;
    const trip = ++y.trip;
    y.tween?.stop();
    if (!was) await this.youThroughDoor(y);
    if (trip !== y.trip || this.you !== y) return;
    const near = by ? beside(this.room, by, beside(this.room, by)?.x) : null;
    const spot = near ?? (at === 'counter' ? { ...YOU_COUNTER, facing: 'left' as const } : standPoint(at, 'xiaoju', this.room));
    await this.walkYou(y, walkBetween({ x: y.sprite.x, y: y.sprite.y }, spot, this.room), CALL_SPEED);
    if (trip === y.trip && this.you === y) y.sprite.play(this.youAnim('idle', spot.facing), true);
  }
  /** The rounds are over: out at the front door again. */
  async youOff(): Promise<void> {
    const y = this.you;
    if (!y?.calling) return;
    const trip = ++y.trip;
    y.tween?.stop();
    await this.walkYou(y, walkBetween({ x: y.sprite.x, y: y.sprite.y }, YOU_DOOR, this.room), CALL_SPEED);
    if (trip !== y.trip || this.you !== y) return;
    await this.openDoor();
    y.sprite.play(this.youAnim('walk', 'up'), true);
    await new Promise<void>((r) => this.tweens.add({ targets: y.sprite, y: YOU_DOOR.y - 8, alpha: 0, duration: 420, onComplete: () => r() }));
    this.closeDoor();
    if (this.you === y && trip === y.trip) this.dropYou();
  }
  /** Gone on to another shop: no longer in this one. */
  youGone() {
    if (this.you?.calling) this.dropYou();
  }

  /** The commission is over: up from the chair, over to the counter for the result, and home through the front door. */
  youLeave(): Promise<void> {
    const y = this.you;
    if (!y) return Promise.resolve();
    y.leaving ??= this.leaveShop(y);
    return y.leaving;
  }

  private async leaveShop(y: You): Promise<void> {
    await y.arriving;
    if (this.you !== y) return;
    const trip = ++y.trip;
    const off = () => trip !== y.trip;
    y.seated = false;
    await this.walkYou(y, walkBetween({ x: y.sprite.x, y: y.sprite.y }, YOU_COUNTER, this.room));
    if (off()) return;
    this.faceGuest(true);
    y.sprite.play(this.youAnim('idle', 'left'), true);
    await this.wait(PICK_UP_MS);
    this.faceGuest(false);
    if (off()) return;
    await this.walkYou(y, walkBetween({ x: y.sprite.x, y: y.sprite.y }, YOU_DOOR, this.room));
    if (off()) return;
    await this.openDoor();
    y.sprite.play(this.youAnim('walk', 'up'), true);
    await new Promise<void>((r) => this.tweens.add({ targets: y.sprite, y: YOU_DOOR.y - 8, alpha: 0, duration: 420, onComplete: () => r() }));
    this.closeDoor();
    if (this.you === y) this.dropYou();
  }

  /** Take the player out of the shop at once (a replay was stopped part way). */
  dropYou() {
    const y = this.you;
    if (!y) return;
    y.trip++;
    y.tween?.stop();
    y.sprite.destroy();
    y.shadow.destroy();
    this.you = undefined;
  }

  /** Is the player in the shop, and are they sitting down? */
  youState(): 'away' | 'about' | 'seated' {
    return !this.you ? 'away' : this.you.seated ? 'seated' : 'about';
  }

  private youAnim(anim: string, facing: Facing) {
    return animKey(avatarKey(this.youLook), anim, facing);
  }

  private wait(ms: number) {
    return new Promise<void>((r) => this.time.delayedCall(ms, r));
  }

  /** Walk the player along points; a newer walk (the trip changed) stops this one where it is. */
  private walkYou(y: You, points: { x: number; y: number }[], speed = YOU_SPEED): Promise<void> {
    const trip = y.trip;
    return points.reduce((done, to) => done.then(() => new Promise<void>((r) => {
      const from = { x: y.sprite.x, y: y.sprite.y };
      const dist = Math.hypot(to.x - from.x, to.y - from.y);
      if (dist < 1 || trip !== y.trip || !y.sprite.active) return r();
      y.sprite.play(this.youAnim('walk', facingTowards(from, to)), true);
      y.tween = this.tweens.add({
        targets: y.sprite, x: to.x, y: to.y, duration: (dist / speed) * 1000,
        onUpdate: () => y.sprite.setDepth(y.sprite.y), onComplete: () => r(), onStop: () => r(),
      });
    })), Promise.resolve());
  }

  /** Walk a guest along points; sent away (the trip changed) part way, they stop where they are. */
  private walkGuest(g: Guest, points: { x: number; y: number }[]): Promise<void> {
    const trip = this.guestTrip;
    return points.reduce((done, to) => done.then(() => new Promise<void>((r) => {
      const from = { x: g.sprite.x, y: g.sprite.y };
      const dist = Math.hypot(to.x - from.x, to.y - from.y);
      if (dist < 1 || trip !== this.guestTrip) return r();
      g.sprite.play(animKey(g.id, 'walk', facingTowards(from, to)), true);
      g.tween = this.tweens.add({
        targets: g.sprite, x: to.x, y: to.y, duration: (dist / GUEST_SPEED) * 1000,
        onUpdate: () => g.sprite.setDepth(g.sprite.y), onComplete: () => r(), onStop: () => r(),
      });
    })), Promise.resolve());
  }

  /** Adeng turns to a guest at the counter while they talk, and back again after. */
  private faceGuest(on: boolean) {
    const adeng = this.actors.get('adeng')!;
    if (adeng.at !== 'counter' || adeng.outside || adeng.inGarden || adeng.tween?.isPlaying() || adeng.pose !== 'idle') return;
    adeng.facing = on ? 'right' : this.spot('counter', 'adeng').facing;
    this.hold(adeng);
  }

  /** Who is out in the garden and settled at a spot, for what they say out there. */
  gardenVisitors(): { id: ActorId; spot: SpotId }[] {
    return this.garden.settled().filter((v) => this.actors.get(v.id)?.inGarden);
  }

  isInGarden(actorId: ActorId): boolean {
    return !!this.actors.get(actorId)?.inGarden;
  }

  /** Who could wander out to the garden now: at home, standing about, not talking, not out. */
  freeForGarden(): ActorId[] {
    return ACTORS.filter((a) => {
      const actor = this.actors.get(a.id)!;
      return actor.at === a.home && !actor.outside && !actor.inGarden && !actor.tween?.isPlaying() && !this.speech.has(a.id)
        && (a.id === 'cat' || actor.pose === 'idle');
    }).map((a) => a.id);
  }

  /**
   * Go out to the garden through the back door, and over to a spot there. Any walk that comes along
   * meanwhile (a commission needing them) takes over and the trip is off.
   */
  async visitGarden(actorId: ActorId, spot: GardenSpot) {
    const actor = this.actors.get(actorId);
    if (!actor || actor.outside || actor.inGarden) return;
    const trip = ++actor.trip;
    actor.tween?.stop();
    if (actorId === 'cat') actor.sprite.anims.resume();
    await this.followPath(actor, pathToBackDoor({ x: actor.sprite.x, y: actor.sprite.y }, this.room));
    if (actor.trip !== trip) return;
    await this.throughBackDoor(actor, 'out');
    if (actor.trip !== trip) return;
    actor.inGarden = true;
    void this.garden.arrive(actorId, spot);
  }

  /** In from the garden: across the lawn if anyone is watching out there, then in through the back door. */
  private async backFromGarden(actor: Actor) {
    // Already on the way in: nobody else needs to fetch them. What they were saying out there stays out there.
    actor.inGarden = false;
    this.speech.delete(actor.id);
    await this.garden.leave(actor.id, this.view !== 'garden');
    actor.sprite.setPosition(BACK_DOOR_SPOT.x, BACK_DOOR_SPOT.y + 8).setDepth(BACK_DOOR_SPOT.y);
    await this.throughBackDoor(actor, 'in');
  }

  /** Open the back door and step through it, fading out going out or in coming back. */
  private async throughBackDoor(actor: Actor, way: 'out' | 'in') {
    if (this.view === 'shop') this.onSound?.('door');
    this.backDoor.play('back-door-open');
    await new Promise((r) => this.time.delayedCall(DOOR_MS, r));
    if (actor.id !== 'cat') actor.sprite.play(animKey(actor.id, 'walk', way === 'out' ? 'down' : 'up'), true);
    const to = way === 'out' ? { y: BACK_DOOR_SPOT.y + 8, alpha: 0 } : { y: BACK_DOOR_SPOT.y, alpha: 1 };
    await new Promise<void>((done) => {
      actor.tween = this.tweens.chain({ tweens: [{ targets: [actor.sprite], ...to, duration: 420 }], onComplete: () => done(), onStop: () => done() });
    });
    this.backDoor.play('back-door-close');
  }

  /** Look out at the garden, or back into the shop: a quick fade while the camera moves over. */
  showGarden() {
    this.setView('garden');
  }

  showShop() {
    this.setView('shop');
  }

  private setView(view: 'shop' | 'garden') {
    if (view === this.view) return;
    this.view = view;
    this.highlight(null);
    const cam = this.cameras.main;
    const move = () => cam.setScroll(view === 'garden' ? GARDEN_X : 0, 0);
    this.onView?.(view);
    if (this.reducedMotion) return move();
    cam.fadeOut(VIEW_FADE_MS, 27, 23, 18);
    cam.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      move();
      cam.fadeIn(VIEW_FADE_MS, 27, 23, 18);
    });
  }

  /** Put a character at an anchor at once, without walking (catching up after the window was hidden). */
  place(actorId: ActorId, anchor: AnchorId) {
    const actor = this.actors.get(actorId);
    if (!actor) return;
    actor.trip++;
    actor.tween?.stop();
    if (actor.inGarden) this.garden.remove(actorId);
    actor.inGarden = false;
    const spot = this.spot(anchor, actorId);
    actor.at = anchor;
    actor.outside = anchor === 'door' && actorId !== 'cat';
    this.street.place(actorId, actor.outside, this.tintColor);
    actor.sprite.setPosition(spot.x, spot.y).setDepth(spot.y).setAlpha(actor.outside ? 0 : 1);
    actor.facing = spot.facing;
    actor.pose = this.poseAt(actor.pose, actor);
    this.hold(actor);
  }

  labels(): LabelPos[] {
    if (this.view === 'garden') return this.gardenLabels();
    // Names appear only on hover; the art shows who is who and what each place is.
    const object = this.hovered !== 'board' ? this.objects.find((o) => o.id === this.hovered) : undefined;
    const zones = ZONES.filter((z) => z.id === this.hovered && !object).map((z) => ({ key: `z-${z.id}`, text: this.words.zones[z.id as keyof typeof this.words.zones], x: z.x + z.w / 2, y: z.y - 2, kind: 'zone' as const }));
    if (object) {
      const O = this.words.ui.objects;
      const name = object.id.startsWith('grow-') ? O.grown[object.id.slice(5) as GrowthId] : O.names[object.id as keyof typeof O.names];
      zones.push({ key: `z-${object.id}`, text: name, x: object.x + object.w / 2, y: object.y - 2, kind: 'zone' as const });
    }
    const card = this.hovered ? wallIndex(this.hovered) : null;
    if (card !== null && this.wallCards[card]) zones.push({ key: `z-wall-${card}`, text: this.wallLabel(card), x: this.wallCards[card].x + WALL_CARD.w / 2, y: this.wallCards[card].y - 2, kind: 'zone' as const });
    if (this.hovered === 'flowers') zones.push({ key: 'z-flowers', text: strings.ui.flowers.label, x: COUNTER_CARD.x + COUNTER_CARD.w / 2, y: COUNTER_CARD.y - 2, kind: 'zone' as const });
    const slip = this.hovered ? orderSlipIndex(this.hovered) : null;
    if (slip !== null && this.flowers?.slips[slip]) {
      const at = slipSpot(slip);
      zones.push({ key: `z-orderslip-${slip}`, text: this.flowers.slips[slip], x: at.x + 3, y: at.y - 2, kind: 'zone' as const });
    }
    const flowerCard = this.hovered ? flowerCardIndex(this.hovered) : null;
    if (flowerCard !== null && this.flowers?.titles[flowerCard]) {
      const at = cardSpot(flowerCard);
      zones.push({ key: `z-flowercard-${flowerCard}`, text: fill(strings.ui.flowers.wall, { title: this.flowers.titles[flowerCard] }), x: at.x + 4, y: at.y - 2, kind: 'zone' as const });
    }
    if (this.hovered === 'lentbook' && this.lentBook?.title) {
      const at = lentSpot(this.room);
      zones.push({ key: 'z-lentbook', text: fill(strings.ui.books.home, { title: this.lentBook.title }), x: at.x + at.w / 2, y: at.y - 2, kind: 'zone' as const });
    }
    if (this.hovered === 'keepsake' && this.keepsake?.text) zones.push({ key: 'z-keepsake', text: this.keepsake.text, x: KEEPSAKE_AT.x + KEEPSAKE.w / 2, y: KEEPSAKE_AT.y - 2, kind: 'zone' as const });
    if (this.hovered === 'wallpicture' && this.wallPicture?.shown) zones.push({ key: 'z-wallpicture', text: strings.ui.framed.label, x: WALL_PICTURE.x + WALL_PICTURE.w / 2, y: WALL_PICTURE.y - 2, kind: 'zone' as const });
    if (this.hovered === 'guestbook' && this.guestbook?.shown) zones.push({ key: 'z-guestbook', text: strings.ui.guestbook.label, x: this.guestbook.at.x + GUESTBOOK.w / 2, y: this.guestbook.at.y - 2, kind: 'zone' as const });
    if (this.hovered === 'oldmap' && this.oldMap?.shown) zones.push({ key: 'z-oldmap', text: strings.ui.oldmap.wall, x: OLDMAP_WALL.x + OLDMAP_WALL.w / 2, y: OLDMAP_WALL.y - 2, kind: 'zone' as const });
    if (this.hovered === 'bouquet' && this.bouquet?.shown) zones.push({ key: 'z-bouquet', text: this.room in GIFT_AT ? strings.ui.gift.label : strings.ui.bouquet.label, x: this.bouquet.at.x + BOUQUET.w / 2, y: this.bouquet.at.y - 2, kind: 'zone' as const });
    if (this.hovered === 'cork') zones.push({ key: 'z-cork', text: strings.ui.visit.wallEmpty, x: CORK.x + CORK.w / 2, y: CORK.y - 2, kind: 'zone' as const });
    if (this.hovered === 'bell') zones.push({ key: 'z-bell', text: strings.zones.bell, x: BELL_POS.x + 3, y: BELL_POS.y - 2, kind: 'zone' as const });
    if (this.hovered === 'backdoor') zones.push({ key: 'z-garden', text: strings.zones.garden, x: BACK_DOOR.x + 8, y: BACK_DOOR.y - 2, kind: 'zone' as const });
    const actors = ACTORS.filter((a) => a.id === this.hovered).map((a) => {
      const { sprite, height } = this.actors.get(a.id)!;
      return { key: `a-${a.id}`, text: a.name, x: sprite.x, y: sprite.y - height - 1, kind: 'actor' as const };
    });
    // Someone out on an errand can't be heard in the shop, but her mood shows over her in the street inset.
    const bubbles = ACTORS.filter((a) => this.speech.has(a.id)).flatMap((a) => {
      const { sprite, height, outside, inGarden } = this.actors.get(a.id)!;
      const { text, icon } = this.speech.get(a.id)!;
      if (inGarden) return [];
      if (!outside) return [{ key: `b-${a.id}`, text, icon, x: sprite.x, y: sprite.y - height - 2, kind: 'bubble' as const }];
      const head = this.street.who === a.id ? this.street.headPos(height) : null;
      return head && icon ? [{ key: `b-${a.id}`, text: '', icon, x: head.x, y: head.y, kind: 'bubble' as const }] : [];
    });
    const g = this.guest;
    const guest = !g ? [] : [
      ...(g.hovered ? [{ key: `a-${g.id}`, text: strings.guests[g.id], x: g.sprite.x, y: g.sprite.y - 31, kind: 'actor' as const }] : []),
      ...(g.speech ? [{ key: `b-${g.id}`, text: g.speech, x: g.sprite.x, y: g.sprite.y - 32, kind: 'bubble' as const }] : []),
    ];
    const you = this.you?.hovered
      ? [{ key: 'a-you', text: this.youName || strings.you.label, x: this.you.sprite.x, y: this.you.sprite.y - (this.you.seated ? 26 : 31), kind: 'actor' as const }]
      : [];
    const club = this.club?.labels(this.hovered, (id) => strings.guests[id], strings.ui.club.stool) ?? [];
    return [...zones, ...actors, ...bubbles, ...guest, ...club, ...you];
  }

  private bedsLabel(): string {
    const count = (stage: string) => this.garden.beds.filter((b) => b === stage).length;
    const A = strings.ui.access;
    const words = { ripe: A.bedsRipe, sprout: A.bedsSprout, young: A.bedsYoung, harvest: A.bedsHarvest, winter: A.bedsWinter, rest: A.bedsRest };
    const says = Object.entries(words).filter(([stage]) => count(stage)).map(([stage, say]) => fill(say, { n: String(count(stage)) }));
    return says.length ? `${A.hotspotBeds}${A.bedsSay}${says.join(A.bedsAnd)}` : A.bedsBare;
  }

  /** In the garden view: the door's name on hover, and what anyone out there says. */
  private gardenLabels(): LabelPos[] {
    const door = this.garden.hovered === 'door' || this.hovered === 'shopdoor'
      ? [{ key: 'z-shop', text: strings.zones.shop, x: GARDEN_DOOR.x + 8, y: GARDEN_DOOR.y - 2, kind: 'zone' as const }]
      : [];
    const { animals } = this.garden;
    const beds = this.garden.hovered === 'beds' || this.hovered === 'beds'
      ? [{ key: 'z-beds', text: this.bedsLabel(), x: 53, y: 68, kind: 'zone' as const }]
      : [];
    const dog = animals.dogHead();
    const hens = animals.hensHead();
    const names = [
      ...(this.garden.hovered === 'dog' || this.hovered === 'dog' ? [{ key: 'a-dog', text: strings.animals.dog, x: dog.x, y: dog.y - 1, kind: 'actor' as const }] : []),
      ...((this.garden.hovered === 'hens' || this.hovered === 'hens') && hens ? [{ key: 'a-hens', text: strings.animals.hens, x: hens.x, y: hens.y - 1, kind: 'actor' as const }] : []),
    ];
    const pat = animals.bubble ? [{ key: 'b-dog', text: '', icon: animals.bubble.icon, x: dog.x, y: dog.y - 2, kind: 'bubble' as const }] : [];
    const bubbles = this.garden.heads().filter((h) => this.speech.has(h.id)).map((h) => {
      const { text, icon } = this.speech.get(h.id)!;
      return { key: `b-${h.id}`, text, icon, x: h.x, y: h.y, kind: 'bubble' as const };
    });
    return [...door, ...beds, ...names, ...pat, ...bubbles];
  }
}

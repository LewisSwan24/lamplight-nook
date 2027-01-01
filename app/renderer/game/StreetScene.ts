import Phaser from 'phaser';
import frontsUrl from '../../../assets/sprites/town-fronts.png';
import propsUrl from '../../../assets/sprites/town-props.png';
import signsUrl from '../../../assets/sprites/town-signs.png';
import streetUrl from '../../../assets/sprites/town-street.png';
import riverStreetUrl from '../../../assets/sprites/river-street.png';
import riverFrontsUrl from '../../../assets/sprites/river-fronts.png';
import riverPropsUrl from '../../../assets/sprites/river-props.png';
import riverBoardsUrl from '../../../assets/sprites/river-boards.png';
import bookCartUrl from '../../../assets/sprites/book-cart.png';
import doorSignsUrl from '../../../assets/sprites/door-signs.png';
import marketUrl from '../../../assets/sprites/market.png';
import type { RoundWalk } from './bookround';
import { BOARD, BOARD_AT, boardAt, BOARDS, type BoardShop } from './boards';
import { SIGN, SIGN_FRAMES, signAt, signHit } from './doorsigns';
import { HOURS_SHOPS, shopState, type HoursShop, type ShopState } from '../../shared/hours';
import { lunchAt } from './lunch';
import { keeperAt, marketFrame, stallAt, stallHit } from './market';
import { marketOpen, STALL_KEEPER, STALLS, type StallId } from '../../shared/market';
import { streetGrown, type TownCounts } from '../../shared/towngrow';
import type { ActorId } from '../../shared/types';
import { CANVAS } from './layout';
import { animKey } from './sprites';
import type { Walker } from './StreetView';
import { cameraFor, doorOf, FRONTS, frontAt, OPEN, paradePlan, RIVER, riverInView, type ShopId, TOWN } from './town';
import { type Outside, putAway } from './streetdecor';
import { addUmbrella, holdUmbrella, preloadTownDecor, TownDecor } from './TownDecor';
import { preloadTownGrowth, TownGrowth } from './TownGrowth';
import { preloadTownStories, TownStories } from './TownStories';
import { preloadRiverLife, RiverView } from './RiverView';
import { FestivalView } from './FestivalView';
import { FireworksView } from './FireworksView';
import { KiteView } from './KiteView';
import { preloadSnowman, SnowmanView } from './SnowmanView';
import { localDay } from '../../shared/localday';
import type { Boat, RacePlan } from './festivals';
import { preloadTower, TowerView } from './TowerView';
import { BandstandView, preloadBandstand } from './BandstandView';
import { BAND, type BandLook } from '../../shared/bandstand';
import { BankView, preloadFinds } from './BankView';
import { BirdsView, preloadBirds } from './BirdsView';
import { FrontBoard } from './FrontBoard';
import { FrontLights } from './FrontLights';
import { lampAt, PathLamps } from './PathLamps';
import { shelfAt, SwapShelfView, type ShelfLook } from './SwapShelfView';
import { FerryView } from './FerryView';
import { CinemaView } from './CinemaView';
import { SkyView } from './SkyView';
import type { ConstellationId } from '../../shared/constellations';
import { PaperBoats } from './PaperBoats';
import { strings } from '../../shared/i18n';
import { Fireflies } from './Fireflies';
import { skyOn } from './weather';
import { readFront, type Front } from '../../shared/front';
import { homeScene } from '../../shared/scenes';
import type { Seed, Visit } from '../../shared/birds';
import type { Lying } from '../../shared/finds';
import { strollAt, type Stroll } from './strolls';
import { CAST, showAt, showPlan, type Show, type ShowFrame, type ShowPlan } from './staging';
import type { Delivery } from './delivery';
import { preloadBouquet } from './HomeBouquet';
import bouquetData from '../../../assets/sprites/bouquet.json';

/** How far above her feet Fern holds the bunch (plan-2.0.md J32). */
const CARRY_UP = 5;
import type { TowerStage } from '../../shared/tower';
import type { Teller } from '../../shared/stories';
import { FALLING, FLASH_GAP_MS, flashesFor, fogFor } from './weather';
import { periodAt } from './daytime';
import { riversideAt, SPOTS, type RiversideId } from './riverside';
import { travelMs } from './townmap';
import { roundMs } from './you';
import { Crowd, PASSER_LOOKS, type Passer } from './crowd';
import { umbrellaUp } from './streetdecor';
import { DIRECTIONS, STAFF_ANIMS, STAFF_FRAME, staffFrames } from './sprites';
import passer1Url from '../../../assets/sprites/passer-1.png';
import passer2Url from '../../../assets/sprites/passer-2.png';
import passer3Url from '../../../assets/sprites/passer-3.png';
import passer4Url from '../../../assets/sprites/passer-4.png';
import passer5Url from '../../../assets/sprites/passer-5.png';
import passer6Url from '../../../assets/sprites/passer-6.png';
import passer7Url from '../../../assets/sprites/passer-7.png';
import passer8Url from '../../../assets/sprites/passer-8.png';
import passer9Url from '../../../assets/sprites/passer-9.png';
import passer10Url from '../../../assets/sprites/passer-10.png';

/** The passers' sheets (scripts/art/characters.py, PASSERS), in the order of their looks. */
const PASSER_SHEETS = [passer1Url, passer2Url, passer3Url, passer4Url, passer5Url, passer6Url, passer7Url, passer8Url, passer9Url, passer10Url];
const passerKey = (look: number) => `passer-${look}`;

/** How far one press of an arrow key moves along the street. */
const PAN_STEP = 48;
/** A press that moves further than this is a drag along the street, not a click on a front. */
const DRAG = 3;
/** The box each mover carries in (road-to-1.4.md D7). */
const BOX = { w: 8, h: 6, fill: 0xa8743f, edge: 0x5e3b1e, ahead: 4, up: 7 };
/** Stepping in at the door: up the step and out of sight. */
const IN_MS = 360;
/**
 * Drawn bottom to top: the street, what lies on it, the fronts and props, what has grown, what the stories left (D4), then
 * what stands in front (D6), the people and what falls.
 */
const DEPTH = { street: 0, ground: 0.5, fronts: 1, grown: 2, story: 2.5, up: 3, people: 10, falling: 20 };
/** The river's ducks and boats lie on its water; its lanterns over the shop's light (the shade), so they glow at night. */
const RIVER_DEPTH = { water: DEPTH.ground + 0.2, glow: 1000 };

/** The river street's layers (plan-2.0.md J1), laid on at the end of the first street; the clock tower is TowerView's (J6). */
const RIVER_LAYERS = [['river-street', riverStreetUrl], ['river-fronts', riverFrontsUrl], ['river-props', riverPropsUrl]] as const;

/** What a tower scene tells the shop as it plays (plan-2.0.md J22). */
export type ShowCues = { line: (i: number) => void; strike: () => void };

/**
 * The town's street (road-to-1.4.md D1): seven fronts in a row, wider than the canvas, and past the bridge at its far
 * end the street along the river with two more (plan-2.0.md J1). Dragging or the arrow keys
 * move along it; a click on a front goes in, or the front says why not. The shop lays its light over it.
 */
/** The stroll nobody takes (plan-2.1.md K89): how fast, and how long it rests at an end or between steps. */
const DRIFT = { pxPerS: 14, restMs: 5000, stepMs: 9000 };

export class StreetScene extends Phaser.Scene {
  /** A front was clicked; `open` says whether it can be gone into. */
  onFront: (id: ShopId, open: boolean) => void = () => {};
  /** One of the river street's things was clicked (plan-2.0.md J15). */
  onThing: (id: RiversideId, x: number) => void = () => {};
  /** The kite up over the river was clicked (plan-2.0.md J44). */
  onKite: () => void = () => {};
  /** The kite was brought down because the weather or the season turned (plan-2.0.md J44). */
  onKiteDown: () => void = () => {};
  /** A shop's blackboard on the river street was clicked (plan-2.0.md J36). */
  onBoard: (shop: BoardShop) => void = () => {};
  /** A shop's sign by its door was clicked (plan-2.0.md J18). */
  onSign: (shop: HoursShop) => void = () => {};
  /** A stall at the night market on the bridge was clicked (plan-2.0.md J19). */
  onStall: (stall: StallId) => void = () => {};
  /** The colour the shop lays over everything at this hour (CafeScene.tint). */
  tint: () => number = () => 0xffffff;
  /** Who is out on an errand and where, as the shop's inset has her (CafeScene.streetWalker). */
  walker: () => Walker | null = () => null;
  /** She was clicked out here. */
  onActor: (id: ActorId) => void = () => {};
  /** A neighbour waiting with a chapter was clicked (D4). */
  onNeighbour: (who: Teller) => void = () => {};
  /** Today's season, festival and weather, as the shop has them (CafeScene.outside). */
  outside: () => Outside = () => ({ season: 'spring', holiday: null, sky: 'clear' });
  /** Less motion asked for: nothing falls, the day is only greyer. */
  calm: () => boolean = () => false;
  /** The street's season, festival and weather (D6), once the scene is up. */
  decor?: TownDecor;
  private umbrella?: Phaser.GameObjects.Image;
  private falling?: Phaser.GameObjects.Particles.ParticleEmitter;
  /** Fog over the whole street (plan-1.7.md G4), and the white of a lightning flash. */
  private fog?: Phaser.GameObjects.Rectangle;
  private flashSheet?: Phaser.GameObjects.Rectangle;
  private flashTimer?: Phaser.Time.TimerEvent;
  /** What the street was last dressed for, so it changes only when the day does. */
  private dressed = '';
  /** The one out on an errand, copied from the inset every frame so both show her in the same place and pose. */
  private seen?: Phaser.GameObjects.Sprite;
  private shade!: Phaser.GameObjects.Rectangle;
  /** Ends the move under way, if one is. */
  private paradeEnd?: (cut: boolean) => void;
  private press: { x: number; scroll: number; moved: boolean } | null = null;
  /** What the town has grown (D5), once the scene is up; the counts it was last told, for when it comes up. */
  growth?: TownGrowth;
  private counts?: TownCounts;
  /** The neighbours' stories (D4), once the scene is up; who waits and what was left, as last told. */
  stories?: TownStories;
  /** The river in front of the river street (plan-2.0.md J5), once the scene is up. */
  river?: RiverView;
  /** The festivals' small things on the river street (plan-2.0.md J25). */
  festival?: FestivalView;
  /** Fireworks over the river on New Year's night (plan-2.0.md J45). */
  fireworks?: FireworksView;
  /** A kite from the bridge in spring (plan-2.0.md J44). */
  kite?: KiteView;
  /** The snowman on the bank on a snowy day (plan-2.0.md J43). */
  snowman?: SnowmanView;
  /** The old clock tower (plan-2.0.md J6), once the scene is up, and the look the year's story has mended it to. */
  tower?: TowerView;
  private towerStage: TowerStage = 'stopped';
  /** The little stage by the river (plan-2.1.md K6), the look the second year has built it to, and the evening's playing. */
  stand?: BandstandView;
  private bandLook: BandLook = 'none';
  /** What the band is doing, as main.ts has it: null when it is not on the stage. */
  concert: () => { playing: boolean } | null = () => null;
  private bandAway = '';
  /** What the river has left on the bank today (plan-2.1.md K8), and what picking one up does. */
  bank?: BankView;
  private lying: readonly Lying[] = [];
  onFind: (at: Lying) => void = () => {};
  /** The birds about (plan-2.1.md K9), and what clicking one does. */
  birds?: BirdsView;
  /** What the user has put outside the shop at home (plan-2.1.md K159). */
  front: () => Front = () => readFront(null);
  private frontBoard?: FrontBoard;
  private frontLights?: FrontLights;
  /** The lamps along the river path (plan-2.1.md K243), and a click on one. */
  private pathLamps?: PathLamps;
  /** The little shelf under the lamp (plan-2.1.md K358): what lies on it, and a click on it. */
  private swapShelf?: SwapShelfView;
  shelfLook: () => ShelfLook = () => ({ mine: false, ready: false });
  onSwapShelf: () => void = () => {};
  /** The picture show on the bank (plan-2.1.md K376), and a click on it; `showing`: a film is on just now. */
  private cinema?: CinemaView;
  private cinemaTold = 0;
  onCinema: (showing: boolean) => void = () => {};
  /** The old ferry (plan-2.1.md K284): how far it is mended, and a click on it; `boarding`: it takes people over just now. */
  private ferry?: FerryView;
  private ferryTold = 0;
  onFerry: (boarding: boolean) => void = () => {};
  private lampsUp = 0;
  onPathLamp: (i: number) => void = () => {};
  /** Falling stars and rainbows over the river (plan-2.1.md K161). */
  private skyView?: SkyView;
  onStar: () => void = () => {};
  onMoon: () => void = () => {};
  onFigure: (id: ConstellationId) => void = () => {};
  /** Paper boats (plan-2.1.md K163). */
  paperBoats?: PaperBoats;
  onPaperBoat: (line: number) => void = () => {};
  private fireflies?: Fireflies;
  /** One was touched (plan-2.1.md K162): how many are alight, and whether it is all of them. */
  onFly: (at: { lit: number; all: boolean }) => void = () => {};
  onRainbow: () => void = () => {};
  onFrontBoard: () => void = () => {};
  /** What was put out for them today (plan-2.1.md K126). */
  seed: () => Seed | null = () => null;
  onBird: (v: Visit) => void = () => {};
  /** A neighbour on the way to the other street (plan-2.0.md J9), as last drawn; null when nobody is. */
  strolling: Stroll | null = null;
  /** The tower's scene playing (plan-2.0.md J22): its plan, when it began, its people, what it has said so far. */
  private showing: { plan: ShowPlan; began: number; people: Phaser.GameObjects.Sprite[]; line: number | null; struck: boolean; frame: ShowFrame | null; end: (cut: boolean) => void; on: ShowCues } | null = null;
  private stroller?: Phaser.GameObjects.Sprite;
  private strollUmbrella?: Phaser.GameObjects.Image;
  /** Fern taking a bouquet to a neighbour (plan-2.0.md J32, delivery.ts), as main.ts has it; null when she is not. */
  delivery: () => Delivery | null = () => null;
  /** The walk as last drawn, and the bunch in her arms on the way there. */
  delivering: Delivery | null = null;
  /** Uncle Page out with his book cart on a Wednesday (plan-2.0.md J37, bookround.ts), as main.ts has it. */
  bookRound: () => RoundWalk | null = () => null;
  rounding: RoundWalk | null = null;
  /** The signs by the doors (J18) and what each shows. */
  private doorSigns = new Map<HoursShop, Phaser.GameObjects.Image>();
  signsShown: Partial<Record<HoursShop, ShopState>> = {};
  /** The night market's stalls and keepers (J19), and whether it is out. */
  private market: Phaser.GameObjects.GameObject[] = [];
  marketOn = false;
  private cart?: Phaser.GameObjects.Image;
  private carried?: Phaser.GameObjects.Image;
  /** The shop's clock, which the tower's hands keep and the neighbours' walks go by. */
  now: () => Date = () => new Date();
  private tales: { waiting: Teller[]; left: string[] } = { waiting: [], left: [] };
  /** The hour the street goes by, as the shop shows the day (crowd.ts hourOf). */
  hour: () => number = () => new Date().getHours();
  /** People passing along the street (plan-1.6.md F3), and how each is drawn. */
  readonly crowd = new Crowd();
  /** The view is elsewhere for a picture (takePhoto): the people on the street stay as they are. */
  private photographing = false;
  private drawnPassers = new Map<number, { sprite: Phaser.GameObjects.Sprite; umbrella: Phaser.GameObjects.Image }>();

  constructor() {
    super({ key: 'street', active: false });
  }

  preload() {
    // The shop has usually loaded them already, for its inset.
    for (const [key, url] of [['town-street', streetUrl], ['town-fronts', frontsUrl], ['town-props', propsUrl], ['town-signs', signsUrl]]) {
      if (!this.textures.exists(key)) this.load.image(key, url);
    }
    for (const [key, url] of RIVER_LAYERS) if (!this.textures.exists(key)) this.load.image(key, url);
    if (!this.textures.exists('town-grow')) preloadTownGrowth(this.load);
    if (!this.textures.exists('town-decor')) preloadTownDecor(this.load);
    if (!this.textures.exists('town-story')) preloadTownStories(this.load);
    if (!this.textures.exists('river-life')) preloadRiverLife(this.load);
    if (!this.textures.exists('snowman')) preloadSnowman(this.load);
    if (!this.textures.exists('river-boards')) this.load.spritesheet('river-boards', riverBoardsUrl, { frameWidth: BOARD.w, frameHeight: BOARD.h });
    if (!this.textures.exists('door-signs')) this.load.spritesheet('door-signs', doorSignsUrl, { frameWidth: SIGN.w, frameHeight: SIGN.h });
    if (!this.textures.exists('market')) this.load.image('market', marketUrl);
    if (!this.textures.exists('book-cart')) this.load.spritesheet('book-cart', bookCartUrl, { frameWidth: 22, frameHeight: 14 });
    if (!this.textures.exists('tower')) preloadTower(this.load);
    if (!this.textures.exists('bandstand')) preloadBandstand(this.load);
    if (!this.textures.exists('finds')) preloadFinds(this.load);
    if (!this.textures.exists('birds')) preloadBirds(this.load);
    if (!this.textures.exists('bouquet')) preloadBouquet(this.load);
    PASSER_SHEETS.forEach((url, i) => {
      if (!this.textures.exists(passerKey(i + 1))) this.load.spritesheet(passerKey(i + 1), url, { frameWidth: STAFF_FRAME.width, frameHeight: STAFF_FRAME.height });
    });
  }

  create(data: { at?: ShopId }) {
    for (const key of ['town-street', 'town-fronts', 'town-props', 'town-signs']) {
      this.add.image(0, 0, key).setOrigin(0).setDepth(key === 'town-street' ? DEPTH.street : DEPTH.fronts);
    }
    this.add.image(RIVER.x, 0, 'river-street').setOrigin(0).setDepth(DEPTH.street);
    this.add.image(RIVER.x, 0, 'river-fronts').setOrigin(0).setDepth(DEPTH.fronts);
    this.add.image(RIVER.x, 0, 'river-props').setOrigin(0).setDepth(DEPTH.fronts);
    // The two river shops' blackboards on the pavement (J36).
    BOARDS.forEach((b, i) => this.add.image(RIVER.x + BOARD_AT[b].x, BOARD_AT[b].y, 'river-boards', i).setOrigin(0).setDepth(DEPTH.up));
    // The signs by the shops' doors, turned by the clock (J18).
    this.signsShown = {};
    for (const id of HOURS_SHOPS) this.doorSigns.set(id, this.add.image(signAt(id).x, signAt(id).y, 'door-signs', 0).setOrigin(0).setDepth(DEPTH.up));
    this.turnSigns();
    // The night market on the bridge (J19): each stall's back, its keeper, then its counter in front of them.
    const sheet = this.textures.get('market');
    this.market = [];
    for (const id of STALLS) {
      for (const part of ['back', 'front'] as const) if (!sheet.has(`${id}-${part}`)) sheet.add(`${id}-${part}`, 0, ...marketFrame(id, part));
      const at = stallAt(id);
      const k = keeperAt(id);
      const who = STALL_KEEPER[id];
      this.market.push(this.add.image(at.x, at.y, 'market', `${id}-back`).setOrigin(0).setDepth(DEPTH.up),
        this.add.sprite(k.x, k.y, who).setOrigin(0.5, 1).setDepth(DEPTH.up + 0.1).play(animKey(who, 'idle', 'down')),
        this.add.image(at.x, at.y, 'market', `${id}-front`).setOrigin(0).setDepth(DEPTH.up + 0.2));
    }
    this.marketOn = false;
    for (const o of this.market) (o as Phaser.GameObjects.Image).setVisible(false);
    this.tower = new TowerView(this, { tower: DEPTH.fronts, glow: RIVER_DEPTH.glow });
    this.tower.set(this.towerStage, periodAt(this.hour()));
    // Behind the trees and the bench, which are on the props' picture.
    this.stand = new BandstandView(this, { stand: DEPTH.fronts - 0.1, glow: RIVER_DEPTH.glow });
    this.stand.set(this.bandLook, periodAt(this.hour()));
    this.bandAway = '';
    this.bank = new BankView(this, DEPTH.up + 0.02);
    this.bank.set(this.lying);
    this.birds = new BirdsView(this, { ground: DEPTH.up + 0.03, roof: DEPTH.fronts + 0.5 });
    this.frontBoard = new FrontBoard(this, DEPTH.up + 0.04);
    this.pathLamps = new PathLamps(this, { posts: DEPTH.people + 5, glow: RIVER_DEPTH.glow });
    this.pathLamps.set(this.lampsUp);
    this.swapShelf = new SwapShelfView(this, DEPTH.up + 0.04);
    this.ferry = new FerryView(this, { ashore: DEPTH.people + 6, afloat: RIVER_DEPTH.water + 0.22, glow: RIVER_DEPTH.glow });
    this.ferry.set(this.ferryTold);
    this.cinema = new CinemaView(this, { ground: DEPTH.up + 0.05, glow: RIVER_DEPTH.glow });
    this.cinema.set(this.cinemaTold);
    this.frontLights = new FrontLights(this, { wire: DEPTH.grown + 0.1, glow: RIVER_DEPTH.glow });
    this.skyView = new SkyView(this, { behind: DEPTH.street + 0.1, glow: RIVER_DEPTH.glow });
    this.fireflies = new Fireflies(this, RIVER_DEPTH.glow);
    this.paperBoats = new PaperBoats(this, RIVER_DEPTH.water + 0.1, strings.ui.boats.lines.length);
    this.growth = new TownGrowth(this);
    for (const image of this.growth.images) image.setDepth(DEPTH.grown);
    if (this.counts) this.growth.show(this.counts);
    this.decor = new TownDecor(this);
    for (const image of this.decor.ground) image.setDepth(DEPTH.ground);
    for (const image of this.decor.up) image.setDepth(DEPTH.up);
    if (this.counts) this.decor.setGrown(streetGrown(this.counts.total));
    this.river = new RiverView(this, RIVER_DEPTH);
    this.festival = new FestivalView(this, { ...RIVER_DEPTH, bench: DEPTH.up + 0.1 });
    this.fireworks = new FireworksView(this, RIVER_DEPTH.glow);
    this.kite = new KiteView(this, DEPTH.up + 0.2);
    this.kite.onGrounded = () => this.onKiteDown();
    this.snowman = new SnowmanView(this, DEPTH.up + 0.05);
    this.stories = new TownStories(this, { things: DEPTH.story, people: DEPTH.people });
    this.showTales();
    this.umbrella = addUmbrella(this).setDepth(DEPTH.people + 0.5);
    this.passerAnims();
    this.dressed = '';
    this.shade = this.add.rectangle(0, 0, CANVAS.width, CANVAS.height, 0xffffff).setOrigin(0).setScrollFactor(0).setDepth(999)
      .setBlendMode(Phaser.BlendModes.MULTIPLY);
    this.cameras.main.setBounds(0, 0, TOWN.width, TOWN.height);
    this.arrive(data?.at ?? 'cafe');
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => { this.press = { x: p.x, scroll: this.cameras.main.scrollX, moved: false }; });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!this.press || !p.isDown) return;
      const dx = p.x - this.press.x;
      if (Math.abs(dx) > DRAG) this.press.moved = true;
      if (this.press.moved) this.scrollTo(this.press.scroll - dx);
    });
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      const press = this.press;
      this.press = null;
      if (!press || press.moved) return;
      const out = this.walker();
      if (out && this.seen?.visible && this.seen.getBounds().contains(p.worldX, p.worldY)) return this.onActor(out.actor);
      const who = this.stories?.at(p.worldX, p.worldY);
      if (who) return this.onNeighbour(who);
      const passer = this.crowd.idAt(p.worldX, p.worldY);
      if (passer !== null) return this.crowd.glance(passer);
      const stall = this.marketOn ? stallHit(p.worldX, p.worldY) : null;
      if (stall) return this.onStall(stall);
      const sign = signHit(p.worldX, p.worldY);
      if (sign) return this.onSign(sign);
      if (this.kite?.hit(p.worldX, p.worldY)) return this.onKite();
      if (this.touch(p.worldX, p.worldY)) return;
      const id = frontAt(p.worldX, p.worldY);
      if (id) this.onFront(id, OPEN.has(id));
    });
    this.events.on(Phaser.Scenes.Events.WAKE, (_sys: unknown, d?: { at?: ShopId }) => this.arrive(d?.at ?? 'cafe'));
  }

  /** A click on one of the river street's things answers it; true if there was one at (x, y). */
  touch(x: number, y: number): boolean {
    const board = boardAt(x, y);
    if (board) {
      this.onBoard(board);
      return true;
    }
    if (this.frontBoard?.hit(x, y)) {
      this.onFrontBoard();
      return true;
    }
    const boat = this.paperBoats?.take(x, y);
    if (boat != null) {
      this.onPaperBoat(boat);
      return true;
    }
    const fly = this.fireflies?.touch(x, y, this.time.now);
    if (fly) {
      this.onFly(fly);
      return true;
    }
    if (this.skyView?.hitMoon(x, y)) {
      this.onMoon();
      return true;
    }
    if (this.skyView?.hitStar(x, y)) {
      this.onStar();
      return true;
    }
    const figure = this.skyView?.hitFigure(x, y);
    if (figure) {
      this.onFigure(figure);
      return true;
    }
    if (this.skyView?.hitBow(x, y)) {
      this.onRainbow();
      return true;
    }
    const bird = this.birds?.at(x, y);
    if (bird) {
      this.onBird(bird);
      return true;
    }
    const find = this.bank?.at(x, y);
    if (find) {
      this.onFind(find);
      return true;
    }
    if (this.cinema?.under(x, y)) {
      this.onCinema(this.cinema.showing);
      return true;
    }
    if (this.ferry?.under(x, y)) {
      this.onFerry(this.ferry.boarding);
      return true;
    }
    const lamp = lampAt(x, y, this.lampsUp);
    if (lamp >= 0) {
      this.onPathLamp(lamp);
      return true;
    }
    if (shelfAt(x, y)) {
      this.onSwapShelf();
      return true;
    }
    const thing = riversideAt(x, y, !!this.river?.anglerHere, this.bandLook !== 'none');
    if (thing) this.onThing(thing, x);
    return thing !== null;
  }

  /** For the scenarios: click the middle of a thing, the first of its kind along the street. */
  touchThing(id: RiversideId): boolean {
    const s = SPOTS.find((p) => p.id === id)!;
    return this.touch(s.x + s.w / 2, s.y + s.h / 2);
  }

  /** For the scenarios: click the middle of a shop's blackboard. */
  touchBoard(shop: BoardShop): boolean {
    return this.touch(RIVER.x + BOARD_AT[shop].x + BOARD.w / 2, BOARD_AT[shop].y + BOARD.h / 2);
  }

  /** For the scenarios: click a shop's sign by its door. */
  touchSign(shop: HoursShop) {
    this.onSign(shop);
  }

  /** For the scenarios: click a stall at the night market. */
  /** The dragon boat race (plan-2.0.md J25): resolves with the winner once it is home. */
  startRace(plan: RacePlan): Promise<Boat> {
    return this.festival ? this.festival.startRace(plan) : Promise.resolve(plan.winner);
  }

  touchStall(stall: StallId) {
    if (this.marketOn) this.onStall(stall);
  }

  /** Put the night market out on a festival evening, and away after (J19); its keepers are not at their doors meanwhile. */
  private setMarket() {
    const on = marketOpen(this.outside().holiday, this.now());
    if (on === this.marketOn) return;
    this.marketOn = on;
    for (const o of this.market) (o as Phaser.GameObjects.Image).setVisible(on);
    this.showTales();
  }

  /** Turn each door's sign to open, lunch, closed or rest by the shop's clock (J18). */
  private turnSigns() {
    const now = this.now();
    for (const [id, image] of this.doorSigns) {
      const state = shopState(id, now);
      if (this.signsShown[id] === state) continue;
      this.signsShown[id] = state;
      image.setFrame(SIGN_FRAMES.indexOf(state));
    }
  }

  /** What the town has done, so the street shows what has grown with it (D5). */
  setTown(counts: TownCounts) {
    this.counts = counts;
    this.growth?.show(counts);
    this.decor?.setGrown(streetGrown(counts.total));
  }

  /** Show the clock tower mended so far (plan-2.0.md J6). */
  setTower(stage: TowerStage) {
    this.towerStage = stage;
    this.tower?.set(stage, periodAt(this.hour()));
  }

  /** Lay today's finds along the bank (plan-2.1.md K8). */
  setBank(list: readonly Lying[]) {
    this.lying = list;
    this.bank?.set(list);
  }

  /** Your evening with the matches (plan-2.1.md K250). */
  lampsYours(on: boolean) {
    this.pathLamps?.yours(on);
  }

  lightLamp(i: number): number | null {
    return this.pathLamps?.light(i) ?? null;
  }

  setCinema(told: number) {
    this.cinemaTold = told;
    this.cinema?.set(told);
  }

  setFerry(told: number) {
    this.ferryTold = told;
    this.ferry?.set(told);
  }

  setPathLamps(up: number) {
    this.lampsUp = up;
    this.pathLamps?.set(up);
  }

  /** Show the stage by the river built so far (plan-2.1.md K6). */
  setBandLook(look: BandLook) {
    this.bandLook = look;
    this.stand?.set(look, periodAt(this.hour()));
  }

  /** Put the band on the stage or take them off, and move them to the beat. */
  private playBand() {
    const c = this.concert();
    const away = c ? [...this.tales.waiting, ...(this.marketOn ? Object.values(STALL_KEEPER) : []), ...(this.strolling ? [this.strolling.who] : [])] : [];
    const key = c ? `on ${away.join(' ')}` : 'off';
    if (key !== this.bandAway) {
      this.bandAway = key;
      this.stand?.setBand(!!c, away);
    }
    if (c) this.stand?.update(this.time.now, c.playing, this.calm());
  }

  /** Who has a chapter waiting and what the chapters told have left (D4). */
  setStories(waiting: Teller[], left: string[]) {
    this.tales = { waiting, left };
    this.showTales();
  }

  /**
   * The neighbours waiting with a chapter, but not Fern while she is out with a bouquet (plan-2.0.md J32), nor Uncle
   * Page while he is out with his cart (J37).
   */
  private showTales() {
    const stalls: string[] = this.marketOn ? Object.values(STALL_KEEPER) : [];
    const cast: readonly string[] = this.showing ? CAST[this.showing.plan.show] : [];
    const waiting = this.tales.waiting.filter((who) => !(who === 'florist' && this.delivering) && !(who === 'bookseller' && this.rounding) && !stalls.includes(who) && !cast.includes(who));
    this.stories?.show(waiting, this.tales.left, this.calm());
  }

  /**
   * Play the tower's scene for `show` (plan-2.0.md J22): the view goes to the tower, the cast walk up, the new part goes
   * on, and they walk off. `on` hears each line and the first stroke. Resolves when it is over, or at once when `endShow`
   * cuts it short: true then. Either way the tower is left as it was; the caller sets the new look.
   */
  stageShow(show: Show, on: ShowCues): Promise<boolean> {
    this.going = null;
    return new Promise((done) => {
      const plan = showPlan(show, this.cameras.main.scrollX);
      const people = plan.cast.map((c) => this.add.sprite(c.from, TOWN.kerb + 4, c.who).setOrigin(0.5, 1).setDepth(DEPTH.people));
      const end = (cut: boolean) => {
        for (const p of people) p.destroy();
        this.tower?.endReveal();
        this.showing = null;
        this.showTales();
        done(cut);
      };
      this.showing = { plan, began: this.time.now, people, line: null, struck: false, frame: null, end, on };
      this.showTales();
    });
  }

  /**
   * A picture of the street for the town's record (plan-2.0.md J23): the view centred on town x `at` for one frame, taken
   * as a PNG data URL the size of the canvas, a flash, and the view back where it was. It goes and comes back within one
   * step of the game, so no tap or scroll falls in between.
   */
  takePhoto(at: number): Promise<string> {
    const cam = this.cameras.main;
    return new Promise((done) => {
      this.game.events.once(Phaser.Core.Events.STEP, () => {
        const was = cam.scrollX;
        this.photographing = true;
        cam.scrollX = cameraFor(at);
        this.game.renderer.snapshot((shot) => done((shot as HTMLImageElement).src));
        this.game.events.once(Phaser.Core.Events.POST_RENDER, () => {
          cam.scrollX = was;
          this.photographing = false;
          cam.flash(220, 255, 255, 255);
        });
      });
    });
  }

  /** Cut the scene short: the new part is on and everyone has gone. */
  endShow() {
    this.showing?.end(true);
  }

  /** For the scenarios: the scene playing, the line it is at, who is where, the view. */
  get showSeen() {
    const s = this.showing;
    return s && { show: s.plan.show, line: s.line, reveal: s.frame?.reveal ?? 0, struck: s.struck, camera: this.cameras.main.scrollX, people: s.frame?.people.map((p) => ({ who: p.who, x: p.x, facing: p.facing })) ?? [] };
  }

  /** Move the scene on a frame: the view, its people, the new part, its lines and stroke. */
  private playShow() {
    const s = this.showing!;
    const f = (s.frame = showAt(s.plan, this.time.now - s.began));
    if (f.done) return s.end(false);
    this.cameras.main.scrollX = f.camera;
    f.people.forEach((p, i) => {
      s.people[i].setPosition(p.x, TOWN.kerb + 4).setDepth(DEPTH.people + i / 100).play(animKey(p.who, p.walking ? 'walk' : 'idle', p.facing), true);
    });
    this.tower?.reveal(s.plan.show, f.reveal, s.plan.reveal.how);
    if (f.line !== null && f.line !== s.line) s.on.line(f.line);
    s.line = f.line;
    if (f.struck && !s.struck) {
      s.on.strike();
      this.tower?.blink(true);
      this.time.delayedCall(2500, () => this.tower?.blink(false));
    }
    s.struck = f.struck;
  }

  update(_time: number, delta: number) {
    if (this.showing) this.playShow();
    if (this.onRound) this.goRound();
    if (this.going !== null) {
      this.startTravel(this.going);
      this.going = null;
    }
    this.shade.setFillStyle(this.tint());
    this.dress();
    if (!this.photographing) this.walkCrowd(delta);
    this.walkNeighbour();
    this.turnSigns();
    this.setMarket();
    this.snowman?.set(this.outside().sky, localDay(this.now()), this.calm());
    this.birds?.update(this.now().getTime(), { season: this.outside().season, period: periodAt(this.hour()), sky: this.outside().sky, seed: this.seed() }, this.calm());
    this.frontBoard?.update(this.front(), homeScene());
    this.swapShelf?.update(this.time.now, this.shelfLook(), localDay(this.now()), this.calm());
    this.pathLamps?.update(this.time.now, periodAt(this.hour()), this.calm());
    this.cinema?.update(this.time.now, this.outside(), periodAt(this.hour()), this.calm());
    this.ferry?.update(this.time.now, this.outside(), periodAt(this.hour()), this.calm());
    this.frontLights?.update(this.time.now, this.front().lights, homeScene(), periodAt(this.hour()), this.calm());
    if (this.drifting && !this.festival?.racing) this.driftOn(delta);
    // The river street left behind rests (plan-2.0.md J10, road-to-1.4.md D8): nothing on the water moves out of sight.
    if (riverInView(this.cameras.main.scrollX)) {
      this.playBand();
      const today = this.now();
      const [sky, period] = [this.outside().sky, periodAt(this.hour())];
      // On a clear morning after a day of rain.
      const bow = sky === 'clear' && period === 'day' && this.hour() < 12 && ['rain', 'storm'].includes(skyOn(new Date(today.getTime() - 86_400_000)));
      this.fireflies?.update(this.time.now, { season: this.outside().season, period, sky }, this.calm());
      if (!this.festival?.racing) this.paperBoats?.update(Date.now(), sky, this.calm());
      this.skyView?.update(Date.now(), { sky, period, bow, moon: this.outside().holiday !== 'mid_autumn', season: this.outside().season }, this.calm());
      this.bank?.update(this.time.now, this.calm());
      this.festival?.update(this.time.now);
      this.fireworks?.update(Date.now());
      this.kite?.update(this.time.now);
      if (this.river) this.river.racing = !!this.festival?.racing;
      this.river?.update(this.time.now);
    }
    // The camera goes down the river with the boat in front (plan-2.0.md J25).
    const leader = this.festival?.leader;
    if (leader != null) this.cameras.main.scrollX = cameraFor(leader);
    this.tower?.update(this.now());
    const w = this.walker();
    if (!w) {
      this.seen?.setVisible(false);
      this.umbrella?.setVisible(false);
      return;
    }
    this.seen ??= this.add.sprite(w.x, w.y, w.texture).setOrigin(0.5, 1).setDepth(DEPTH.people);
    this.seen.setVisible(true).setPosition(w.x, w.y).setAlpha(w.alpha).setTexture(w.texture, w.frame);
    if (this.umbrella) holdUmbrella(this.umbrella.setVisible(!!this.decor?.umbrella).setAlpha(w.alpha), w.x, w.y);
  }

  /** The passers' standing and walking, made once for the whole game. */
  private passerAnims() {
    for (let look = 1; look <= PASSER_LOOKS; look++) {
      const key = passerKey(look);
      for (const name of ['idle', 'walk'] as const) {
        const def = STAFF_ANIMS[name];
        for (const facing of DIRECTIONS) {
          if (this.anims.exists(`${key}-${name}-${facing}`)) continue;
          this.anims.create({ key: `${key}-${name}-${facing}`, frames: this.anims.generateFrameNumbers(key, { frames: staffFrames(name, facing) }), frameRate: def.fps, repeat: def.repeat });
        }
      }
    }
  }

  /**
   * Move the passers on and draw them (plan-1.6.md F3): walking left or right, facing the shop at a door, facing out when
   * clicked, an umbrella over each in the rain or the snow. Only while the street is on screen and the window shown.
   */
  private walkCrowd(delta: number) {
    const cam = this.cameras.main;
    const sky = this.outside().sky;
    this.crowd.tick(Math.min(delta, 250), {
      hour: this.hour(), sky, view: { left: cam.scrollX, right: cam.scrollX + CANVAS.width }, onScreen: this.sys.isVisible() && !document.hidden,
    });
    const here = new Set<number>();
    for (const p of this.crowd.passers) {
      here.add(p.id);
      let drawn = this.drawnPassers.get(p.id);
      if (!drawn) {
        drawn = { sprite: this.add.sprite(p.x, p.y, passerKey(p.look)).setOrigin(0.5, 1), umbrella: addUmbrella(this) };
        this.drawnPassers.set(p.id, drawn);
      }
      const depth = DEPTH.people - 1 + p.y / 1000;
      drawn.sprite.setPosition(Math.round(p.x), p.y).setDepth(depth).play(this.passerAnim(p), true);
      holdUmbrella(drawn.umbrella.setVisible(umbrellaUp(sky)).setDepth(depth + 0.0005), p.x, p.y);
    }
    for (const [id, drawn] of this.drawnPassers) {
      if (here.has(id)) continue;
      drawn.sprite.destroy();
      drawn.umbrella.destroy();
      this.drawnPassers.delete(id);
    }
  }

  /**
   * A neighbour walking over the bridge to the other street or back (strolls.ts), under an umbrella in the rain. While
   * Fern is taking a bouquet to someone (J32) it is her, whatever the hour or the weather, the bunch in her arms.
   */
  private walkNeighbour() {
    const sky = this.outside().sky;
    const was = [!!this.delivering, !!this.rounding];
    const d = (this.delivering = this.delivery());
    const r = (this.rounding = d ? null : this.bookRound());
    if (was[0] !== !!d || was[1] !== !!r) this.showTales();
    const s: Stroll | null = d ? { who: 'florist', x: d.x, y: d.y, dir: d.dir }
      : r ? { who: 'bookseller', x: r.x, y: r.y, dir: r.dir }
      // Walking to the bakery for lunch or back (J18), before anyone out for a stroll.
      : lunchAt(this.now(), { sky, away: this.tales.waiting }) ?? strollAt(this.now().getTime(), { hour: this.hour(), sky, away: this.away() });
    this.strolling = s;
    this.cart ??= this.add.image(0, 0, 'book-cart', 0).setOrigin(0.5, 1).setVisible(false);
    this.cart.setVisible(!!r);
    if (!this.carried) {
      const sheet = this.textures.get('bouquet');
      const [x, y, w, h] = (bouquetData as { frames: Record<string, number[]> }).frames.wrapped;
      if (!sheet.has('wrapped')) sheet.add('wrapped', 0, x, y, w, h);
      this.carried = this.add.image(0, 0, 'bouquet', 'wrapped').setOrigin(0.5, 1).setVisible(false);
    }
    this.carried.setVisible(!!d?.carrying);
    if (!s) {
      this.stroller?.setVisible(false);
      this.strollUmbrella?.setVisible(false);
      return;
    }
    this.stroller ??= this.add.sprite(s.x, s.y, s.who).setOrigin(0.5, 1);
    this.strollUmbrella ??= addUmbrella(this);
    if (this.stroller.texture.key !== s.who) this.stroller.setTexture(s.who);
    const depth = DEPTH.people - 1 + s.y / 1000;
    // At a door on his round he stands facing it; otherwise walking.
    const anim = r?.stopped ? animKey(s.who, 'idle', 'up') : animKey(s.who, 'walk', s.dir > 0 ? 'right' : 'left');
    this.stroller.setVisible(true).setPosition(Math.round(s.x), s.y).setDepth(depth).play(anim, true);
    // The cart ahead of him, the way he goes; its wheel turns as it rolls.
    if (r) this.cart.setPosition(Math.round(s.x) + 13 * s.dir, s.y).setFlipX(s.dir < 0).setDepth(depth + 0.0003)
      .setFrame((r.full ? 2 : 0) + (r.stopped ? 0 : Math.floor(s.x / 4) % 2));
    holdUmbrella(this.strollUmbrella.setVisible(umbrellaUp(sky)).setDepth(depth + 0.0005), s.x, s.y);
    if (d?.carrying) this.carried.setPosition(Math.round(s.x) + 4 * s.dir, s.y - CARRY_UP).setDepth(depth + 0.0004);
  }

  /** Who is not free for a stroll: those waiting with a story, and the night market's keepers while it is out (J19). */
  private away(): Teller[] {
    const cast = this.showing ? CAST[this.showing.plan.show] : [];
    return [...this.tales.waiting, ...(this.marketOn ? Object.values(STALL_KEEPER) : []), ...cast, ...(this.concert() ? BAND : [])];
  }

  private passerAnim(p: Passer): string {
    const key = passerKey(p.look);
    if (p.pose === 'look') return `${key}-idle-up`;
    if (p.pose === 'glance') return `${key}-idle-down`;
    return `${key}-walk-${p.dir > 0 ? 'right' : 'left'}`;
  }

  /** Follow the shop's day: the season, the festival, the weather and what falls from the sky (D6), and on the river (J5). */
  private dress() {
    const outside = this.outside();
    const calm = this.calm();
    const period = periodAt(this.hour());
    const key = `${outside.season} ${outside.holiday} ${outside.sky} ${calm} ${period}`;
    if (key === this.dressed || !this.decor) return;
    this.dressed = key;
    this.decor.setOutside(outside);
    this.river?.set(outside, period, calm);
    this.festival?.set(outside, period, calm);
    this.fireworks?.set(outside, period, calm);
    this.kite?.set(outside, period, calm);
    this.tower?.set(this.towerStage, period);
    this.stand?.set(this.bandLook, period);
    this.growth?.putAway(putAway(outside));
    this.falling?.destroy();
    this.falling = undefined;
    this.fog ??= this.add.rectangle(0, 0, CANVAS.width, CANVAS.height, 0xe8ecf0).setOrigin(0).setScrollFactor(0).setDepth(DEPTH.falling - 0.5);
    this.fog.setAlpha(fogFor(outside.sky, periodAt(new Date().getHours())) * 0.8);
    this.flashSheet ??= this.add.rectangle(0, 0, CANVAS.width, CANVAS.height, 0xffffff).setOrigin(0).setScrollFactor(0).setDepth(DEPTH.falling + 0.5).setAlpha(0);
    this.flashTimer?.remove();
    this.flashTimer = undefined;
    if (flashesFor(outside.sky, calm)) this.flash();
    const f = FALLING[outside.sky];
    if (!f || calm) return;
    // As past the shop's windows (WeatherLayer), over the whole view, which moves with nobody.
    const lifespan = ((CANVAS.height + 8) / f.speed) * 1000;
    const sway = outside.sky === 'rain' || outside.sky === 'storm' ? 0 : f.drift / (outside.sky === 'wind' ? 4 : 1);
    this.falling = this.add.particles(0, 0, 'weather-px', {
      x: { min: -Math.abs(f.drift), max: CANVAS.width + Math.abs(f.drift) },
      y: -4,
      speedY: { min: f.speed * 0.8, max: f.speed * 1.2 },
      speedX: { min: f.drift - sway, max: f.drift + sway },
      scaleX: f.w,
      scaleY: f.h,
      tint: f.color,
      lifespan,
      frequency: 1000 / (f.perSecond * (CANVAS.width / 64)),
      advance: lifespan,
    }).setScrollFactor(0).setDepth(DEPTH.falling);
  }

  /** Lightning now and then in a storm: the whole street goes white for a moment. */
  private flash() {
    this.flashTimer = this.time.delayedCall(Phaser.Math.Between(...FLASH_GAP_MS), () => {
      this.tweens.add({ targets: this.flashSheet, alpha: { from: 0.6, to: 0 }, duration: 350, ease: 'Quad.easeOut' });
      this.flash();
    });
  }

  /**
   * The shop moving onto the street (road-to-1.4.md D7): the movers walk in from the right, a box each, one after
   * another, and go in at the door. Resolves when the last is in, or at once when `endParade` cuts it short: true then.
   */
  parade(actors: ActorId[], at: ShopId): Promise<boolean> {
    this.lookAt(at);
    const y = doorOf(at).y;
    const made: Phaser.GameObjects.GameObject[] = [];
    return new Promise((done) => {
      const plan = paradePlan(actors, at);
      let walking = plan.length;
      const end = (cut: boolean) => {
        this.paradeEnd = undefined;
        this.tweens.killTweensOf(made);
        for (const o of made) o.destroy();
        done(cut);
      };
      this.paradeEnd = end;
      for (const step of plan) {
        const person = this.add.sprite(step.from, y, step.actor).setOrigin(0.5, 1).setDepth(DEPTH.people).play(animKey(step.actor, 'walk', 'left'), true);
        const box = this.add.rectangle(step.from - BOX.ahead, y - BOX.up, BOX.w, BOX.h, BOX.fill).setStrokeStyle(1, BOX.edge).setDepth(DEPTH.people + 1);
        made.push(person, box);
        this.tweens.add({
          targets: [person, box], x: `-=${step.from - step.to}`, delay: step.delay, duration: step.ms,
          onComplete: () => {
            person.play(animKey(step.actor, 'walk', 'up'), true);
            this.tweens.add({ targets: [person, box], y: '-=6', alpha: 0, duration: IN_MS, onComplete: () => { if (--walking === 0) end(false); } });
          },
        });
      }
    });
  }

  /** Cut the move short: everyone is in. */
  endParade() {
    this.paradeEnd?.(true);
  }

  /**
   * Walk the view along the street to a shop's door (plan-2.0.md J16): quick when near, two seconds at most, at once when
   * less motion is asked for. Started on the next frame, so it works on the way out of a room as well.
   */
  travelTo(id: ShopId) {
    this.going = id;
  }
  /** The same to any point along the town. */
  travelToX(x: number) {
    this.going = x;
  }
  private going: ShopId | number | null = null;
  private travel?: Phaser.Tweens.Tween;

  private startTravel(at: ShopId | number) {
    const cam = this.cameras.main;
    const to = cameraFor(typeof at === 'number' ? at : doorOf(at).x);
    this.travel?.stop();
    const ms = travelMs(cam.scrollX, to);
    if (this.calm() || ms === 0) cam.scrollX = to;
    else this.travel = this.tweens.add({ targets: cam, scrollX: to, duration: ms, ease: 'Sine.easeInOut' });
  }

  /** Stand in front of a shop's door. */
  lookAt(id: ShopId) {
    this.cameras.main.scrollX = cameraFor(doorOf(id).x);
  }

  /** Out of a shop's door: look at whoever is out on an errand, or else at the door. */
  private arrive(at: ShopId) {
    const out = this.walker();
    if (out) this.cameras.main.scrollX = cameraFor(out.x);
    else this.lookAt(at);
  }

  /** The view going along both streets by itself, to the end and back (plan-2.1.md K89); half a view at a time when motion is not wanted. */
  private drifting: { x: number; by: 1 | -1; wait: number } | null = null;
  drift(on: boolean) {
    this.travel?.stop();
    this.going = null;
    this.drifting = on ? { x: this.cameras.main.scrollX, by: 1, wait: 0 } : null;
  }
  private driftOn(delta: number) {
    const s = this.drifting!;
    // A breath at each end before it turns; not over a boat race or a show, which move the view themselves.
    s.wait -= delta;
    if (s.wait > 0) return;
    const most = TOWN.width - CANVAS.width;
    if (this.calm()) { s.x += (s.by * CANVAS.width) / 2; s.wait = DRIFT.stepMs; } else s.x += (s.by * DRIFT.pxPerS * delta) / 1000;
    if (s.x >= most || s.x <= 0) { s.x = Math.min(Math.max(s.x, 0), most); s.by = s.by === 1 ? -1 : 1; s.wait = DRIFT.restMs; }
    this.scrollTo(s.x);
  }

  /**
   * The player on their rounds (shared/route.ts): out of one shop's door, along the pavement and in at the next, the view
   * going along with them. Resolves when they are in, or at once when `endRound` cuts it short.
   */
  walkRound(key: `you-${number}`, from: ShopId, to: ShopId): Promise<void> {
    this.endRound();
    this.travel?.stop();
    this.going = null;
    return new Promise((done) => { this.onRound = { key, from, to, done }; });
  }
  endRound() {
    const r = this.onRound;
    if (!r) return;
    this.onRound = null;
    if (r.who) {
      this.tweens.killTweensOf(r.who);
      r.who.destroy();
      r.umbrella!.destroy();
    }
    r.done();
  }
  /** Where the player is on the way to, for the acceptance scenarios. */
  roundTo(): { to: ShopId; x: number } | null {
    return this.onRound?.who ? { to: this.onRound.to, x: this.onRound.who.x } : null;
  }
  private onRound: { key: `you-${number}`; from: ShopId; to: ShopId; done: () => void; who?: Phaser.GameObjects.Sprite; umbrella?: Phaser.GameObjects.Image } | null = null;
  private goRound() {
    const r = this.onRound!;
    if (!r.who) {
      const [a, b] = [doorOf(r.from), doorOf(r.to)];
      const ms = roundMs(a.x, b.x);
      const who = (r.who = this.add.sprite(a.x, a.y, r.key).setOrigin(0.5, 1).setDepth(DEPTH.people - 1 + a.y / 1000).setAlpha(0));
      r.umbrella = addUmbrella(this).setDepth(who.depth + 0.0005);
      who.play({ key: animKey(r.key, 'walk', b.x < a.x ? 'left' : 'right'), timeScale: Math.max(1, Math.abs(b.x - a.x) / (ms / 1000) / 40) }, true);
      this.tweens.add({ targets: who, alpha: 1, duration: 250 });
      this.tweens.add({
        targets: who, x: b.x, duration: ms, ease: 'Sine.easeInOut',
        onComplete: () => {
          who.play(animKey(r.key, 'walk', 'up'), true);
          this.tweens.add({ targets: who, y: '-=6', alpha: 0, duration: 300, onComplete: () => this.endRound() });
        },
      });
    }
    this.cameras.main.scrollX = cameraFor(r.who.x);
    holdUmbrella(r.umbrella!.setVisible(umbrellaUp(this.outside().sky) && r.who.alpha === 1), r.who.x, r.who.y);
  }

  /** Move along the street, left or right, as an arrow key does. */
  pan(direction: -1 | 1) {
    this.scrollTo(this.cameras.main.scrollX + direction * PAN_STEP);
  }

  /** The front in the middle of the view, which Enter goes into. */
  facing(): ShopId {
    const middle = this.cameras.main.scrollX + CANVAS.width / 2;
    return FRONTS.reduce((a, b) => (Math.abs(b.door - middle) < Math.abs(a.door - middle) ? b : a)).id;
  }

  private scrollTo(x: number) {
    this.cameras.main.scrollX = Math.round(Math.min(Math.max(x, 0), TOWN.width - CANVAS.width));
  }
}

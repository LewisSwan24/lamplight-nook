import Phaser from 'phaser';
import rideUrl from '../../../assets/sprites/ride.png';
import rideData from '../../../assets/sprites/ride.json';
import lifeData from '../../../assets/sprites/river-life.json';
import type { Period } from './daytime';
import { CANVAS } from './layout';
import { BANK_W, CALM_STOP_MS, calmScroll, LOOK_X, RIDE_MS, RIDE_SKY, RIDE_STOPS, rideOpening, rideScroll, stopAt, type RideStop } from './ride';
import { preloadRiverLife } from './RiverView';
import type { Outside } from './streetdecor';

const FRAMES = (rideData as unknown as { frames: Record<string, number[]> }).frames;
const LIFE = (lifeData as { frames: Record<string, number[]> }).frames;
/** Where the far bank stands in the picture, and where the water starts below it. */
const BANK_Y = 14;
const WATER_Y = BANK_Y + FRAMES.bank[3] - 2;
/** The near bank's reeds go by this much faster than the far bank. */
const NEAR = 1.6;
const REEDS = Array.from({ length: 30 }, (_, i) => ({ x: i * 72 + ((i * 29) % 37), y: CANVAS.height - 20 + ((i * 7) % 5) }));
/** The ducks paddle downstream (to the right) at their own pace; the lanterns drift. */
const DUCKS = [{ x: 980, y: WATER_Y + 10, speed: 5 }, { x: 640, y: WATER_Y + 16, speed: 4 }];
const LANTERNS = Array.from({ length: 22 }, (_, i) => ({ x: 20 + i * 61 + ((i * 17) % 23), y: WATER_Y + 6 + ((i * 13) % 40) }));
const SHINE = Array.from({ length: 16 }, (_, i) => ({ x: (i * 47) % CANVAS.width, y: WATER_Y + 4 + ((i * 11) % 54), w: 6 + (i % 4) * 3 }));
const STROKE_MS = 700;

export type RideStart = { period: Period; outside: Outside; calm: boolean };

/**
 * The boat ride up the river (plan-2.0.md J30), its own scene over the street: the sky by the hour, the far bank going by
 * (ride.ts says where), the water, the old angler rowing you along, reeds on the near side going by faster. Ducks and
 * the festival's lanterns or dragon boat are on the water when they are out. With less motion the bank stops at each
 * shop in turn instead of sliding. `onStop` as each shop's back comes level, `onEnd` at the cafe's.
 */
export class RiverRide extends Phaser.Scene {
  onStop: (id: RideStop) => void = () => {};
  onEnd: () => void = () => {};
  private start!: RideStart;
  private p = 0;
  private calmAt = 0;
  private calmFor = 0;
  private scroll = 0;
  private ended = false;
  private readonly said = new Set<RideStop>();
  private bank!: Phaser.GameObjects.Image;
  private glow!: Phaser.GameObjects.Image;
  private boat!: Phaser.GameObjects.Image;
  private reeds: Phaser.GameObjects.Image[] = [];
  private ducks: Phaser.GameObjects.Image[] = [];
  private floats: { img: Phaser.GameObjects.Image; x: number; speed: number; depth: number }[] = [];
  private shine!: Phaser.GameObjects.Graphics;

  constructor() {
    super('ride');
  }

  init(start: RideStart) {
    this.start = start;
    this.p = 0;
    this.calmAt = 0;
    this.calmFor = 0;
    this.ended = false;
    this.said.clear();
    // The scene is started afresh each ride: what was on the water last time went with it.
    this.ducks = [];
    this.floats = [];
    this.reeds = [];
  }

  preload() {
    if (!this.textures.exists('ride')) this.load.image('ride', rideUrl);
    if (!this.textures.exists('river-life')) preloadRiverLife(this.load);
  }

  create() {
    const sheet = this.textures.get('ride');
    for (const [name, [x, y, w, h]] of Object.entries(FRAMES)) if (!sheet.has(name)) sheet.add(name, 0, x, y, w, h);
    const life = this.textures.get('river-life');
    for (const [name, [x, y, w, h]] of Object.entries(LIFE)) if (!life.has(name)) life.add(name, 0, x, y, w, h);
    const { period, outside, calm } = this.start;
    const sky = RIDE_SKY[period];
    const evening = period === 'dusk' || period === 'night';

    this.add.graphics().fillGradientStyle(sky.top, sky.top, sky.low, sky.low, 1).fillRect(0, 0, CANVAS.width, WATER_Y + 2).setDepth(0);
    this.bank = this.add.image(0, BANK_Y, 'ride', 'bank').setOrigin(0).setDepth(1);
    this.glow = this.add.image(0, BANK_Y, 'ride', 'lights').setOrigin(0).setDepth(1.1).setVisible(evening);
    if (evening) this.bank.setTint(0xb8a8c8);
    this.add.rectangle(0, WATER_Y, CANVAS.width, CANVAS.height - WATER_Y, sky.water).setOrigin(0).setDepth(2);
    this.shine = this.add.graphics().setDepth(2.1);

    const opening = rideOpening(outside, period);
    const water = this.textures.get('river-life');
    if (opening === 'lantern' || opening === 'moon') {
      const frame = opening === 'lantern' ? 'lantern' : 'moonlantern';
      for (const l of LANTERNS) this.floats.push({ img: this.add.image(0, l.y, 'river-life', frame).setDepth(3 + l.y / 1000), x: l.x, speed: 4, depth: 1 + (l.y - WATER_Y) / 120 });
    }
    if (opening === 'dragon' && water.has('dragonboat')) {
      this.floats.push({ img: this.add.image(0, WATER_Y + 30, 'river-life', 'dragonboat').setDepth(3.5), x: 200, speed: 26, depth: 1.2 });
    }
    if (!evening) this.ducks = DUCKS.map((d) => this.add.image(0, d.y, 'river-life', 'duck-0').setDepth(3 + d.y / 1000));

    this.boat = this.add.image(LOOK_X - FRAMES['rideboat-0'][2] / 2, CANVAS.height - 46, 'ride', 'rideboat-0').setOrigin(0).setDepth(5);
    this.reeds = REEDS.map((r) => this.add.image(0, r.y, 'ride', 'reeds').setOrigin(0).setDepth(6));
    this.scroll = calm ? calmScroll(0) : rideScroll(0);
    this.place(0);
  }

  update(time: number, delta: number) {
    if (this.ended) return;
    if (this.start.calm) {
      this.calmFor += delta;
      if (this.calmFor >= CALM_STOP_MS) {
        this.calmFor = 0;
        this.calmAt += 1;
      }
      if (this.calmAt >= RIDE_STOPS.length) return this.finish();
      this.scroll = calmScroll(this.calmAt);
    } else {
      this.p = Math.min(1, this.p + delta / RIDE_MS);
      this.scroll = rideScroll(this.p);
    }
    this.place(time);
    const at = stopAt(this.scroll + LOOK_X);
    if (at && !this.said.has(at)) {
      this.said.add(at);
      this.onStop(at);
    }
    if (!this.start.calm && this.p >= 1) this.finish();
  }

  private finish() {
    this.ended = true;
    this.onEnd();
  }

  /** Everything where it is with the bank's left edge at `scroll`, at `time`. */
  private place(time: number) {
    const calm = this.start.calm;
    const s = this.scroll;
    this.bank.x = -s;
    this.glow.x = -s;
    const t = calm ? 0 : time / 1000;
    this.ducks.forEach((img, i) => {
      const d = DUCKS[i];
      img.x = Math.round(((d.x + d.speed * t) % BANK_W) - s);
      img.setFrame(`duck-${calm ? 0 : Math.floor(time / 400) % 2}`);
    });
    // The nearer a lantern, the faster it goes by; each comes round again, so the river stays full of them.
    for (const f of this.floats) f.img.x = Math.round((((f.x + f.speed * t - s * f.depth) % BANK_W) + BANK_W) % BANK_W - 16);
    const span = REEDS.at(-1)!.x + 72;
    this.reeds.forEach((img, i) => {
      img.x = Math.round(((((REEDS[i].x - s * NEAR) % span) + span) % span) - 36);
    });
    this.boat.setFrame(`rideboat-${calm ? 0 : Math.floor(time / STROKE_MS) % 2}`);
    this.boat.y = CANVAS.height - 46 + (calm ? 0 : Math.round(Math.sin(time / 500)));
    const sky = RIDE_SKY[this.start.period];
    this.shine.clear().fillStyle(sky.shine, 0.5);
    for (const g of SHINE) {
      const x = (((g.x - s * 1.2) % CANVAS.width) + CANVAS.width) % CANVAS.width;
      if (calm || Math.sin(time / 300 + g.x) > -0.4) this.shine.fillRect(Math.round(x), g.y, g.w, 1);
    }
  }

  /** For the scenarios: go straight to `p` of the way (or, with less motion, to that stop). */
  jump(p: number) {
    if (this.start.calm) this.calmAt = Math.min(RIDE_STOPS.length - 1, Math.floor(p * RIDE_STOPS.length));
    else this.p = p;
  }

  state() {
    return {
      p: this.p, scroll: this.scroll, stop: stopAt(this.scroll + LOOK_X), said: [...this.said], ended: this.ended,
      floats: this.floats.length, ducks: this.ducks.length, lights: this.glow.visible, boat: this.boat.frame.name,
    };
  }
}

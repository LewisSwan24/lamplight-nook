import Phaser from 'phaser';
import type { Period } from './daytime';
import { flyable, KITE, kiteAt, kiteHit, launch, reel, stringPoints, takeIn, type Flight, type KiteAt, type KiteId } from './kites';
import type { Outside } from './streetdecor';
import { RIVER } from './town';

/**
 * A kite from the bridge, drawn (plan-2.0.md J44, kites.ts): the reel on the bridge rail, the string and the kite over
 * the river. Uses river-life.png's frames, which RiverView adds to the texture. When the weather or the season turns
 * while it is up, it is brought down and `onGrounded` is told.
 */
export class KiteView {
  private flight: Flight | null = null;
  private pos: KiteAt | null = null;
  private air = { windy: false, calm: false, ok: false };
  private readonly kite: Phaser.GameObjects.Image;
  private readonly reelImage: Phaser.GameObjects.Image;
  private readonly line: Phaser.GameObjects.Graphics;
  private now = 0;
  onGrounded: () => void = () => {};

  constructor(scene: Phaser.Scene, depth: number) {
    this.line = scene.add.graphics().setDepth(depth).setVisible(false);
    this.kite = scene.add.image(0, 0, 'river-life', 'kite-carp').setDepth(depth + 0.01).setVisible(false);
    this.reelImage = scene.add.image(RIVER.x + KITE.hand.x, KITE.hand.y + 3, 'river-life', 'kite-reel').setOrigin(0.5, 1).setDepth(depth + 0.02).setVisible(false);
  }

  /** The day changed: a kite up comes down when it is no longer a day for one. */
  set(outside: Outside, period: Period, calm: boolean) {
    this.air = { windy: outside.sky === 'wind', calm, ok: flyable(outside.season, outside.sky, period) };
    if (!this.air.ok && this.flying) {
      this.takeIn();
      this.onGrounded();
    }
  }

  /** Whether today is a day for a kite. */
  get canFly() {
    return this.air.ok;
  }

  /** Whether a kite is up, not on its way down. */
  get flying() {
    return !!this.flight && !this.flight.down;
  }

  get level() {
    return this.flight?.level ?? null;
  }

  fly(kite: KiteId) {
    this.flight = launch(kite, this.now);
    this.kite.setTexture('river-life', `kite-${kite}`);
    this.draw();
  }

  /** Reel higher (1) or lower (-1); false when the string goes no further that way. */
  reel(way: 1 | -1): boolean {
    if (!this.flight || !this.pos) return false;
    const before = this.flight.level;
    this.flight = reel(this.flight, way, this.now, this.pos);
    return this.flight.level !== before;
  }

  takeIn() {
    if (this.flight && this.pos) this.flight = takeIn(this.flight, this.now, this.pos);
    this.draw();
  }

  /** Whether a click at a point in the town is on the kite. */
  hit(x: number, y: number) {
    return this.flying && !!this.pos && kiteHit({ x: RIVER.x + this.pos.x, y: this.pos.y }, x, y);
  }

  update(now: number) {
    this.now = now;
    if (this.flight) this.draw();
  }

  /** For the scenarios. */
  seen() {
    return {
      kite: this.flight?.kite ?? null,
      level: this.flight?.level ?? null,
      down: this.flight?.down ?? false,
      at: this.pos && this.kite.visible ? { x: Math.round(this.pos.x), y: Math.round(this.pos.y), tilt: this.pos.tilt, gust: this.pos.gust } : null,
      string: this.line.visible,
      reel: this.reelImage.visible,
    };
  }

  private draw() {
    const f = this.flight;
    this.pos = f ? kiteAt(f, this.now, this.air) : null;
    if (f && this.pos?.landed) {
      this.flight = null;
      this.pos = null;
    }
    const p = this.pos;
    this.kite.setVisible(!!p);
    this.reelImage.setVisible(!!p);
    this.line.setVisible(!!p).clear();
    if (!p) return;
    this.kite.setPosition(RIVER.x + p.x, p.y).setRotation(p.tilt);
    // The string to the kite's bridle, a little under its middle.
    const pts = stringPoints(KITE.hand, { x: p.x, y: p.y + 3 });
    this.line.lineStyle(1, 0x2a2233, 0.8).beginPath();
    pts.forEach((q, i) => (i ? this.line.lineTo(RIVER.x + q.x, q.y) : this.line.moveTo(RIVER.x + q.x, q.y)));
    this.line.strokePath();
  }
}

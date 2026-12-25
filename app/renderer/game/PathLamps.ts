import Phaser from 'phaser';
import type { Period } from './daytime';
import { RIVER } from './town';

/** Where each of the twelve hangs along the river street's own picture, the last out by the dock, and how it was made (lines/year3.yaml). */
type Lamp = { x: number; shape: 'desk' | 'box' | 'round' | 'cloth' | 'jar' | 'square'; body: number; light: number; short?: true };
export const PATH_LAMPS: readonly Lamp[] = [
  { x: 124, shape: 'desk', body: 0x3f6b57, light: 0xffd98a }, { x: 180, shape: 'box', body: 0xa8453a, light: 0xffcf7a },
  { x: 232, shape: 'round', body: 0x8d929c, light: 0xfff0c4 }, { x: 280, shape: 'cloth', body: 0xc98f9d, light: 0xffc9b0 },
  { x: 356, shape: 'square', body: 0x4a4038, light: 0xffd27a, short: true }, { x: 408, shape: 'square', body: 0x6b4a2f, light: 0xffc46a },
  { x: 460, shape: 'round', body: 0xd9822f, light: 0xffb45c }, { x: 520, shape: 'jar', body: 0x9fc4c9, light: 0xffe0a0 },
  { x: 568, shape: 'cloth', body: 0xd8c08a, light: 0xffe2a0 }, { x: 618, shape: 'square', body: 0x3f5f86, light: 0xcfe2ff },
  { x: 664, shape: 'box', body: 0x7a5a3c, light: 0xffd08a }, { x: 701, shape: 'desk', body: 0x2f3f52, light: 0xffdf9a },
];
/** The water's edge, and the height of a post. */
const FOOT = 154;
const TALL = 17;
const POST = 0x3a322c;

/** Which lamp is under a point on the town's street, of those already up; -1 for none. */
export const lampAt = (x: number, y: number, up: number): number =>
  PATH_LAMPS.findIndex((l, i) => i < up && Math.abs(x - RIVER.x - l.x - 1) <= 5 && y >= FOOT - TALL - 4 && y <= FOOT);

/**
 * The lamps along the river path (plan-2.1.md K243), one more with each chapter of the third year, lit from dusk till dawn. They come
 * on one after the other, from the bridge to the dock, as whoever lights them walks along.
 */
export class PathLamps {
  private readonly posts: Phaser.GameObjects.Graphics;
  private readonly glow: Phaser.GameObjects.Graphics;
  private up = 0;
  private lit = 0;
  private nextAt = 0;
  private dark = false;
  private drawn = '';
  /** The ones you have lit yourself, while you go along with the matches (plan-2.1.md K250); null when nobody waits for you. */
  private own: Set<number> | null = null;

  constructor(scene: Phaser.Scene, depth: { posts: number; glow: number }) {
    this.posts = scene.add.graphics().setDepth(depth.posts);
    this.glow = scene.add.graphics().setDepth(depth.glow);
  }

  set(up: number) {
    this.up = up;
  }

  get count() {
    return this.up;
  }

  /** All out, and yours to light one by one; `false` hands them back, all of them lit. */
  yours(on: boolean) {
    this.own = on ? new Set() : null;
  }

  /** Lights one of them; how many are still dark, or null when it is not your turn. */
  light(i: number): number | null {
    if (!this.own) return null;
    this.own.add(i);
    return this.up - this.own.size;
  }

  update(now: number, period: Period, calm: boolean) {
    const dark = period === 'dusk' || period === 'night';
    if (dark !== this.dark) {
      this.dark = dark;
      // Already night when the street is first seen: they have been lit a while.
      this.lit = !dark ? 0 : period === 'night' || calm ? this.up : 0;
    }
    if (dark && this.lit < this.up && now >= this.nextAt) {
      this.lit = calm ? this.up : this.lit + 1;
      this.nextAt = now + 2200;
    }
    // Day has come, or it was let go: whoever does it every evening sees to the rest.
    if (this.own && !dark) this.own = null;
    const beat = this.lit && !calm ? Math.floor(now / 1700) % 4 : -1;
    const key = `${this.up} ${this.lit} ${beat} ${this.own ? [...this.own].join() : '-'}`;
    if (key === this.drawn) return;
    this.drawn = key;
    this.posts.clear();
    this.glow.clear();
    PATH_LAMPS.slice(0, this.up).forEach((l, i) => this.one(l, this.own ? this.own.has(i) : i < this.lit, i % 4 === beat));
  }

  private one(l: Lamp, on: boolean, low: boolean) {
    const x = RIVER.x + l.x;
    const top = FOOT - TALL + (l.short ? 5 : 0);
    const g = this.posts;
    g.fillStyle(POST).fillRect(x, top, 1, FOOT - top).fillRect(x - 1, FOOT - 1, 3, 1).fillRect(x, top, 4, 1);
    // The lantern hangs off the arm, five wide and six high at the most.
    const [lx, ly] = [x + 1, top + 2];
    const pane = on ? l.light : 0xe9e0cc;
    g.fillStyle(POST).fillRect(lx + 2, top + 1, 1, 1);
    g.fillStyle(l.body);
    if (l.shape === 'desk') g.fillRect(lx + 1, ly, 3, 1).fillRect(lx, ly + 1, 5, 2).fillStyle(pane).fillRect(lx + 1, ly + 3, 3, 1);
    else if (l.shape === 'box') g.fillRect(lx, ly, 5, 6).fillStyle(pane).fillRect(lx + 1, ly + 2, 3, 1).fillRect(lx + 1, ly + 4, 3, 1);
    else if (l.shape === 'round') g.fillRect(lx + 1, ly, 3, 5).fillRect(lx, ly + 1, 5, 3).fillStyle(pane).fillRect(lx + 1, ly + 1, 3, 3);
    else if (l.shape === 'cloth') g.fillRect(lx + 1, ly, 3, 1).fillRect(lx, ly + 1, 5, 4).fillStyle(pane).fillRect(lx + 1, ly + 4, 1, 1).fillRect(lx + 3, ly + 4, 1, 1).fillRect(lx + 2, ly + 2, 1, 2);
    else if (l.shape === 'jar') g.fillRect(lx + 1, ly, 3, 1).fillRect(lx, ly + 1, 5, 5).fillStyle(pane).fillRect(lx + 1, ly + 1, 3, 4).fillStyle(0xc96f7e).fillRect(lx + 1, ly + 4, 1, 1).fillRect(lx + 3, ly + 3, 1, 1);
    else g.fillRect(lx, ly, 5, 1).fillRect(lx, ly + 5, 5, 1).fillRect(lx, ly, 1, 6).fillRect(lx + 4, ly, 1, 6).fillStyle(pane).fillRect(lx + 1, ly + 1, 3, 4);
    if (!on) return;
    const k = low ? 0.7 : 1;
    this.glow.fillStyle(l.light, 0.1 * k).fillCircle(lx + 2.5, ly + 3, 13).fillStyle(l.light, 0.16 * k).fillCircle(lx + 2.5, ly + 3, 7);
    // A patch of light on the path, and a streak on the water below.
    this.glow.fillStyle(l.light, 0.12 * k).fillEllipse(lx + 2, FOOT - 2, 24, 5).fillStyle(l.light, 0.22 * k).fillRect(lx + 1, FOOT + 5, 3, 1).fillRect(lx + 2, FOOT + 8, 2, 1).fillRect(lx, FOOT + 11, 3, 1);
    this.glow.fillStyle(l.light, 0.9 * k).fillRect(lx + 1, ly + 2, 3, 2);
  }
}

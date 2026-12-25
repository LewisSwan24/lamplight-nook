import Phaser from 'phaser';
import type { Period } from './daytime';
import { riverOut, WATER } from './riverlife';
import type { Outside } from './streetdecor';
import { RIVER } from './town';

/** Where the ferry stands on the bank while it is mended, and where it lies in the water after, along the river street's own picture. */
const ASHORE = { x: 626, y: 151 } as const;
const MOORED = { x: 658, y: WATER.top + 13 } as const;
const W = 36;
/** Afloat from this chapter on (lines/year4.yaml), and crossing after the last. */
const AFLOAT = 8;
export const FERRY_RUNS = 12;
/** Every three minutes by day: out over the bottom of the picture, a while at the far bank, and back. */
const TRIP = { everyMs: 180_000, waitMs: 90_000, outMs: 22_000, thereMs: 16_000 } as const;

const WOOD = 0x8a6a4a;
const OILED = 0x6b4a2c;
const GREEN = 0x4d7a5a;
const OAR = 0xb98a55;

/** How far over it is at `now`: 0 at the dock, 1 out of the picture; null for one that is not running. */
function over(now: number): number {
  const k = now % TRIP.everyMs;
  if (k < TRIP.waitMs) return 0;
  const t = k - TRIP.waitMs;
  const ease = (p: number) => p * p * (3 - 2 * p);
  if (t < TRIP.outMs) return ease(t / TRIP.outMs);
  if (t < TRIP.outMs + TRIP.thereMs) return 1;
  return ease(Math.max(0, 1 - (t - TRIP.outMs - TRIP.thereMs) / TRIP.outMs));
}

/** The old ferry (plan-2.1.md K284): a hull in the reeds, then on the bank a little further mended with each chapter, then afloat by the dock. */
export class FerryView {
  private readonly boat: Phaser.GameObjects.Graphics;
  private readonly glow: Phaser.GameObjects.Graphics;
  private told = 0;
  private at: { x: number; y: number } | null = null;
  private drawn = '';
  /** By the dock and taking people over just now. */
  boarding = false;

  constructor(scene: Phaser.Scene, private depth: { ashore: number; afloat: number; glow: number }) {
    this.boat = scene.add.graphics();
    this.glow = scene.add.graphics().setDepth(depth.glow);
  }

  set(told: number) {
    this.told = told;
  }

  /** The ferry under a click on the street, if it is in the picture. */
  under(x: number, y: number): boolean {
    return this.at !== null && x >= this.at.x - 1 && x <= this.at.x + W + 1 && y >= this.at.y - 13 && y <= this.at.y + 3;
  }

  update(now: number, outside: Outside, period: Period, calm: boolean) {
    const out = riverOut(outside, period);
    const runs = this.told >= FERRY_RUNS && period === 'day' && out.boat && outside.sky !== 'rain' && outside.sky !== 'snow';
    const k = runs && !calm ? over(now) : 0;
    this.boarding = runs && k === 0;
    const afloat = this.told >= AFLOAT;
    const bob = afloat && !calm && out.water !== 'ice' ? Math.round(Math.sin(now / 900) * 0.8) : 0;
    const lit = this.told >= 10 && (period === 'dusk' || period === 'night');
    const stroke = k > 0 && k < 1 ? Math.floor(now / 700) % 2 : 0;
    const home = this.told === 1 ? { x: 640, y: WATER.top + 9 } : afloat ? MOORED : ASHORE;
    const x = RIVER.x + Math.round(home.x - 64 * k);
    const y = Math.round(home.y + (WATER.bottom + 16 - home.y) * k) + bob;
    this.at = this.told ? { x, y } : null;
    const key = `${this.told} ${x} ${y} ${lit} ${stroke} ${k > 0}`;
    if (key === this.drawn) return;
    this.drawn = key;
    this.boat.clear().setDepth(afloat || this.told === 1 ? this.depth.afloat : this.depth.ashore);
    this.glow.clear();
    if (!this.told) return;
    if (this.told === 1) return this.reeds(x, y);
    this.hull(x, y, afloat);
    if (k > 0) this.rower(x, y, stroke);
    if (lit) this.glow.fillStyle(0xffd27a, 0.12).fillCircle(x + 3.5, y - 11, 14).fillStyle(0xffd27a, 0.22).fillCircle(x + 3.5, y - 11, 7).fillStyle(0xffe2a0, 0.9).fillRect(x + 2, y - 12, 3, 2).fillStyle(0xffd27a, 0.25).fillRect(x + 1, y + 3, 5, 1).fillRect(x + 2, y + 6, 3, 1);
  }

  /** The first chapter: the bottom of it among the reeds. */
  private reeds(x: number, y: number) {
    const g = this.boat;
    g.fillStyle(0x3a4438).fillRect(x + 8, y - 4, 14, 1).fillRect(x + 5, y - 3, 20, 1).fillRect(x + 3, y - 2, 24, 2);
    g.fillStyle(0x5d7a4a).fillRect(x + 9, y - 3, 5, 1).fillRect(x + 17, y - 2, 6, 1);
    [1, 4, 7, 24, 27, 30].forEach((dx, i) => g.fillStyle(i % 2 ? 0x8f9a52 : 0x6f7f44).fillRect(x + dx, y - 9 - (i % 3), 1, 10 + (i % 3)));
    g.fillStyle(0x7a5a34).fillRect(x + 4, y - 12, 1, 3).fillRect(x + 27, y - 12, 1, 3);
  }

  private hull(x: number, y: number, afloat: boolean) {
    const n = this.told;
    const g = this.boat;
    const side = n >= 6 ? GREEN : n >= 4 ? OILED : WOOD;
    const trim = n >= 6 ? 0xe9dcb8 : n >= 4 ? 0x4f351e : 0x6a4f36;
    if (!afloat) g.fillStyle(0x5a4632).fillRect(x + 7, y - 1, 1, 5).fillRect(x + 10, y - 1, 1, 5).fillRect(x + 25, y - 1, 1, 5).fillRect(x + 28, y - 1, 1, 5).fillRect(x + 6, y, 6, 1).fillRect(x + 24, y, 6, 1);
    // The two ends turned up, the rail, and the sides drawing in to the bottom.
    g.fillStyle(trim).fillRect(x, y - 8, 3, 1).fillRect(x + W - 3, y - 8, 3, 1).fillRect(x, y - 7, W, 1);
    g.fillStyle(side).fillRect(x + 1, y - 6, W - 2, 2).fillRect(x + 2, y - 4, W - 4, 2).fillRect(x + 4, y - 2, W - 8, 1);
    if (!afloat) g.fillRect(x + 6, y - 1, W - 12, 1);
    if (n === 2) g.fillStyle(0x2a211a).fillRect(x + 8, y - 4, 4, 2).fillRect(x + 16, y - 3, 5, 2).fillRect(x + 26, y - 4, 3, 2);
    if (n === 3) g.fillStyle(0xcfa873).fillRect(x + 8, y - 4, 4, 2).fillRect(x + 16, y - 3, 5, 2).fillRect(x + 26, y - 4, 3, 2);
    if (n === 4 || n === 5) g.fillStyle(0x8f6a42).fillRect(x + 3, y - 4, W - 6, 1);
    if (n >= 5) g.fillStyle(0xf1e3c2).fillRect(x + 5, y - 6, 8, 2).fillStyle(0x3b2a1e).fillRect(x + 6, y - 5, 2, 1).fillRect(x + 10, y - 5, 2, 1);
    // The oar: leaning on the hull ashore, laid along it afloat.
    if (n === 7) g.fillStyle(OAR).fillRect(x + 30, y - 16, 1, 18).fillRect(x + 29, y - 1, 3, 4);
    if (n >= 9) g.fillStyle(OAR).fillRect(x + 14, y - 8, 17, 1).fillRect(x + 30, y - 9, 4, 2);
    if (n === 8) g.fillStyle(0x9aa3a8).fillRect(x + 17, y - 10, 4, 3).fillStyle(0x6f787c).fillRect(x + 17, y - 10, 4, 1);
    if (n >= 10) g.fillStyle(0x3a322c).fillRect(x + 3, y - 10, 1, 3).fillRect(x + 1, y - 13, 5, 1).fillRect(x + 1, y - 10, 5, 1).fillStyle(0xe9c77a).fillRect(x + 2, y - 12, 3, 2);
    if (n >= 11) g.fillStyle(0xa67c45).fillRect(x + 8, y - 10, 5, 3).fillStyle(0x7d5a30).fillRect(x + 8, y - 9, 5, 1);
    if (afloat) g.fillStyle(0x1f3f55, 0.45).fillRect(x + 3, y - 1, W - 6, 1).fillStyle(0xd8ecf2, 0.5).fillRect(x - 2, y, 6, 1).fillRect(x + W - 5, y, 7, 1);
  }

  /** The old man at the oar and whoever is going over. */
  private rower(x: number, y: number, stroke: number) {
    const g = this.boat;
    g.fillStyle(0x3f5560).fillRect(x + 27 - stroke, y - 13, 4, 6).fillStyle(0xdcb08a).fillRect(x + 28 - stroke, y - 16, 2, 3).fillStyle(0x9a7b4a).fillRect(x + 26 - stroke, y - 16, 6, 1).fillRect(x + 28 - stroke, y - 17, 2, 1);
    g.fillStyle(OAR).fillRect(x + 23 - stroke * 2, y - 10, 9, 1).fillRect(x + 32, y - 9 + stroke, 2, 8);
    [[15, 0xb5564a], [19, 0x4f6fa0], [23, 0xc99a3f]].forEach(([dx, c]) => g.fillStyle(c).fillRect(x + dx, y - 10, 3, 3).fillStyle(0xe2b994).fillRect(x + dx, y - 12, 2, 2).fillStyle(0x4a352a).fillRect(x + dx, y - 13, 3, 1));
  }
}

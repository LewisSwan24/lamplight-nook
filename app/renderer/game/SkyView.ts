import Phaser from 'phaser';
import { CONSTELLATIONS, tonight, type ConstellationId } from '../../shared/constellations';
import type { Season } from '../../shared/growth';
import { lit, moonAt } from '../../shared/moon';
import { FALL_MS, GLIMMER_MS, showerOn, starAt } from '../../shared/sights';
import type { Period } from './daytime';
import { RIVER } from './town';
import type { Sky } from './weather';

/** The open sky at the far end of the river street. */
const OPEN = { x: RIVER.x + 520, w: 236, top: 8, h: 30 };
const TAIL = { x: 64, y: 26 };
const BOW = { x: RIVER.x + 640, y: 104, r: 92 };
/** Over the water, where the festival's own moon comes up in autumn. */
const MOON = { x: RIVER.x + 58, y: 25, r: 7 };
/** Where the constellation of the night is, over the trees at the far end. */
const FIGURE = { x: RIVER.x + 588, y: 10, k: 1.1 };
/** The rest of the stars: only for the look of it, clear of the roofs. */
const SMALL = Array.from({ length: 34 }, (_, i) => ({ x: RIVER.x + (i < 9 ? 3 + ((i * 47) % 104) : 500 + ((i * 83) % 280)), y: 3 + ((i * 29) % 58), a: 0.3 + ((i * 7) % 5) * 0.1 }));
const COLOURS = [0xd9604f, 0xe99a4a, 0xf0d060, 0x7fb86a, 0x5a9ac8, 0x8a74b8];

/** What the sky over the river has now and then (plan-2.1.md K161): a falling star on a clear night, a rainbow on the morning after rain. */
export class SkyView {
  private readonly star: Phaser.GameObjects.Graphics;
  private readonly bow: Phaser.GameObjects.Graphics;
  private readonly night: Phaser.GameObjects.Graphics;
  private drawn = '';
  private at: { x: number; y: number; slot: number } | null = null;
  private wished = -1;
  bowUp = false;

  constructor(scene: Phaser.Scene, depth: { behind: number; glow: number }) {
    this.star = scene.add.graphics().setDepth(depth.glow);
    this.night = scene.add.graphics().setDepth(depth.glow - 0.5);
    this.bow = scene.add.graphics().setDepth(depth.behind);
  }

  update(now: number, about: { sky: Sky; period: Period; bow: boolean; /** The festival has a moon of its own. */ moon: boolean; season: Season }, calm: boolean) {
    if (about.bow !== this.bowUp) {
      this.bowUp = about.bow;
      this.bow.clear();
      if (about.bow) COLOURS.forEach((c, i) => {
        const r = BOW.r - i * 2;
        this.bow.fillStyle(c, 0.42);
        const done = new Set<string>();
        for (let a = 0; a <= Math.PI; a += 0.5 / r) {
          const [x, y] = [Math.round(BOW.x + Math.cos(a) * r), Math.round(BOW.y - Math.sin(a) * r)];
          if (done.has(`${x} ${y}`)) continue;
          done.add(`${x} ${y}`);
          this.bow.fillRect(x, y, 1, 2);
        }
      });
    }
    this.drawNight(now, about);
    const s = about.period === 'night' && about.sky === 'clear' ? starAt(now, showerOn(new Date(now - 6 * 3_600_000)) !== null) : null;
    if (!s) { if (this.at) { this.star.clear(); this.at = null; } return; }
    this.star.clear();
    const way = s.left ? -1 : 1;
    const from = { x: OPEN.x + (s.left ? TAIL.x : 0) + s.x * (OPEN.w - TAIL.x), y: OPEN.top + s.y * OPEN.h };
    const end = { x: Math.round(from.x + way * TAIL.x), y: Math.round(from.y + TAIL.y) };
    this.at = { ...end, slot: s.slot };
    if (s.since < FALL_MS || calm) {
      const k = calm ? 1 : s.since / FALL_MS;
      const fade = calm ? Math.max(0, 1 - s.since / (FALL_MS + GLIMMER_MS)) : 1;
      for (let i = 0; i < 22; i++) {
        const t = k - i * 0.02;
        if (t < 0) break;
        this.star.fillStyle(0xfff8dc, (1 - i / 22) * fade).fillRect(Math.round(from.x + way * TAIL.x * t), Math.round(from.y + TAIL.y * t), i < 2 ? 2 : 1, 1);
      }
    }
    if ((s.since < FALL_MS && !calm) || this.wished === s.slot) return;
    // Where it went: a small cross that breathes.
    const a = calm ? 0.9 : 0.55 + 0.45 * Math.sin(s.since / 260);
    this.star.fillStyle(0xfff3c0, a).fillRect(end.x - 2, end.y, 5, 1).fillRect(end.x, end.y - 2, 1, 5);
  }

  /** The moon in its real phase (plan-2.1.md K165), drawn anew when the day or the light changes. */
  private drawNight(now: number, about: { sky: Sky; period: Period; moon: boolean; season: Season }) {
    const up = about.sky === 'clear' && (about.period === 'night' || about.period === 'dusk');
    const key = up ? `${Math.floor(now / 3_600_000)} ${about.period} ${this.shown ?? ''} ${about.season} ${about.moon}` : '';
    if (key === this.drawn) return;
    this.drawn = key;
    this.night.clear();
    this.figure = null;
    if (!up) return;
    if (about.period === 'night') {
      for (const s of SMALL) this.night.fillStyle(0xdfe6ff, s.a).fillRect(s.x, s.y, 1, 1);
      const id = (this.figure = tonight(about.season, new Date(now)));
      const { stars, lines, bright } = CONSTELLATIONS[id];
      const spot = ([x, y]: [number, number]) => [Math.round(FIGURE.x + x * FIGURE.k), Math.round(FIGURE.y + y * FIGURE.k)];
      if (this.shown === id) for (const [a, b] of lines) {
        const [[x1, y1], [x2, y2]] = [spot(stars[a]), spot(stars[b])];
        const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1));
        for (let i = 2; i < n - 1; i += 2) this.night.fillStyle(0xbcd0ff, 0.5).fillRect(Math.round(x1 + ((x2 - x1) * i) / n), Math.round(y1 + ((y2 - y1) * i) / n), 1, 1);
      }
      stars.forEach((at, i) => {
        const [x, y] = spot(at);
        this.night.fillStyle(0xffffff, 0.95).fillRect(x, y, 1, 1);
        this.night.fillStyle(0xdfe6ff, bright.includes(i) ? 0.6 : 0.25).fillRect(x - 1, y, 3, 1).fillRect(x, y - 1, 1, 3);
      });
    }
    if (!about.moon) return;
    const at = moonAt(now);
    const full = 1 - Math.abs(at - 0.5) * 2;
    this.night.fillStyle(0xf6eccb, 0.05 + 0.07 * full).fillCircle(MOON.x, MOON.y, MOON.r + 6).fillCircle(MOON.x, MOON.y, MOON.r + 3);
    for (let dy = -MOON.r; dy <= MOON.r; dy++) for (let dx = -MOON.r; dx <= MOON.r; dx++) {
      if (dx * dx + dy * dy > MOON.r * MOON.r + 3) continue;
      const on = lit(at, MOON.r + 0.4, dx, dy);
      // A few of its own grey patches, always the same ones, since it keeps one face to us.
      const patch = (dx + 2) ** 2 + (dy + 2) ** 2 < 5 || (dx - 2) ** 2 + (dy - 1) ** 2 < 3 || (dx + 1) ** 2 + (dy - 4) ** 2 < 2;
      this.night.fillStyle(on ? (patch ? 0xe0d3ac : 0xfaf2d4) : 0x4a5270, on ? 1 : 0.35).fillRect(MOON.x + dx, MOON.y + dy, 1, 1);
    }
  }

  private figure: ConstellationId | null = null;
  /** The one whose lines are drawn. */
  private shown: ConstellationId | null = null;
  /** The constellation under a click: its lines come out, or go again. */
  hitFigure(x: number, y: number): ConstellationId | null {
    if (!this.figure || !CONSTELLATIONS[this.figure].stars.some(([a, b]) => Math.hypot(FIGURE.x + a * FIGURE.k - x, FIGURE.y + b * FIGURE.k - y) < 7)) return null;
    this.shown = this.shown === this.figure ? null : this.figure;
    return this.figure;
  }

  hitMoon(x: number, y: number): boolean {
    return this.drawn.endsWith('true') && Math.hypot(x - MOON.x, y - MOON.y) < MOON.r + 4;
  }
  /** The star under a click; once wished on, that one is done. */
  hitStar(x: number, y: number): boolean {
    if (!this.at || this.wished === this.at.slot || Math.abs(x - this.at.x) > 14 || Math.abs(y - this.at.y) > 14) return false;
    this.wished = this.at.slot;
    return true;
  }
  hitBow(x: number, y: number): boolean {
    const r = Math.hypot(x - BOW.x, y - BOW.y);
    return this.bowUp && y < 84 && r > BOW.r - 14 && r < BOW.r + 4;
  }
}

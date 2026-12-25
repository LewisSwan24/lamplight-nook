import Phaser from 'phaser';
import type { Period } from './daytime';
import type { Outside } from './streetdecor';
import { RIVER } from './town';

/** On the grass past the last tree, across from the dock; its foot is at the kerb, along the river street's own picture. */
const AT = { x: 725, y: 86, w: 56, h: 48 } as const;
/** The screen between its poles, from AT. */
const SCREEN = { x: 6, y: 3, w: 44, h: 27 } as const;
/** From this chapter on there is something of it to see at each: lines/year5.yaml. */
const HUNG = 5;
const LAMP = 8;
export const CINEMA_OPEN = 12;
const FRAME_MS = 160;
const CHAIRS = [0xb9503f, 0x4f6fa0, 0xc99a3f, 0x5d7a4a, 0x8a5a7a, 0x6b4a2f];

/** The picture show on the bank (plan-2.1.md K376): a box, then a projector, a screen of six sheets and rows of seats; a film every dry evening once it is all there. */
export class CinemaView {
  private readonly g: Phaser.GameObjects.Graphics;
  private readonly glow: Phaser.GameObjects.Graphics;
  private told = 0;
  private drawn = '';
  /** A film is on just now. */
  showing = false;

  constructor(scene: Phaser.Scene, depth: { ground: number; glow: number }) {
    this.g = scene.add.graphics().setDepth(depth.ground);
    this.glow = scene.add.graphics().setDepth(depth.glow);
  }

  set(told: number) {
    this.told = told;
  }

  under(x: number, y: number): boolean {
    if (!this.told) return false;
    const [dx, dy] = [x - RIVER.x - AT.x, y - AT.y];
    return dx >= 0 && dx <= AT.w && dy <= AT.h && dy >= (this.told >= HUNG ? 0 : AT.h - 16);
  }

  update(now: number, outside: Outside, period: Period, calm: boolean) {
    const wet = outside.sky === 'rain' || outside.sky === 'storm' || outside.sky === 'snow';
    const dark = period === 'dusk' || period === 'night';
    this.showing = this.told >= CINEMA_OPEN && dark && !wet;
    const lit = dark && !wet && this.told >= LAMP;
    const frame = lit && !calm ? Math.floor(now / FRAME_MS) % 240 : 0;
    const key = `${this.told} ${lit} ${wet} ${frame}`;
    if (key === this.drawn) return;
    this.drawn = key;
    this.g.clear();
    this.glow.clear();
    if (!this.told) return;
    const box = (c: number, x: number, y: number, w: number, h: number, a = 1) => this.g.fillStyle(c, a).fillRect(RIVER.x + AT.x + x, AT.y + y, w, h);
    const n = this.told;
    if (n >= HUNG) this.screen(box, wet && n >= LAMP);
    if (n === 1) this.chest(box, 24, false);
    else this.projector(box, n);
    if (n >= 3 && n < CINEMA_OPEN) {
      // The poster on its board.
      box(0x5e3b1e, 2, 34, 1, 14); box(0x5e3b1e, 11, 34, 1, 14); box(0xe9dcb8, 1, 33, 12, 9); box(0xb9503f, 2, 34, 10, 2); box(0x4a4038, 3, 37, 8, 1); box(0x4a4038, 3, 39, 6, 1);
    }
    if (n >= 7) this.bicycle(box, lit && n >= CINEMA_OPEN && !calm ? Math.floor(now / 320) % 2 : 0);
    if (n >= 11) this.seats(box);
    if (lit) this.light(frame, n);
  }

  /** Iron, with its corners and its label. */
  private chest(box: (c: number, x: number, y: number, w: number, h: number, a?: number) => void, x: number, open: boolean) {
    box(0x000000, x, 47, 17, 1, 0.22);
    box(0x4c555c, x, open ? 41 : 37, 16, open ? 6 : 10);
    box(0x6c777e, x, open ? 41 : 37, 16, 1);
    box(0x353c42, x, 46, 16, 1); box(0x353c42, x, 41, 1, 5); box(0x353c42, x + 15, 41, 1, 5);
    if (!open) box(0xe9dcb8, x + 4, 40, 8, 3);
  }

  private projector(box: (c: number, x: number, y: number, w: number, h: number, a?: number) => void, n: number) {
    this.chest(box, 38, true);
    box(0x2f3438, 41, 36, 9, 5); box(0x4a5258, 41, 36, 9, 1);
    // Two reels, the second only once there is a film.
    box(0x8d929c, 42, 32, 4, 4); box(0x2f3438, 43, 33, 2, 2);
    if (n >= 9) { box(0xa67c45, 47, 32, 4, 4); box(0x2f3438, 48, 33, 2, 2); }
    // It throws towards the screen: a hole first, then the glass.
    box(n >= 6 ? 0xcfe6ee : 0x14181a, 39, 37, 2, 2);
  }

  /** Six sheets in six kinds of white between two poles; rolled up under a cloth in the wet. */
  private screen(box: (c: number, x: number, y: number, w: number, h: number, a?: number) => void, rolled: boolean) {
    for (const x of [3, 51]) { box(0x6b4a2f, x, 0, 2, 48); box(0x8a6a4a, x, 0, 1, 48); box(0x000000, x - 1, 47, 4, 1, 0.22); }
    box(0x6b4a2f, 3, 1, 50, 1);
    if (rolled) { box(0x5f7a6a, 5, 2, 46, 4); box(0x4a6154, 5, 5, 46, 1); return; }
    [0xf7f3e8, 0xefece4, 0xf3eee0, 0xf0f1f0, 0xf8f4ec, 0xebe7da].forEach((c, i) => box(c, SCREEN.x + (i % 3) * 15 - (i % 3 ? 0 : 0), SCREEN.y + (i > 2 ? 14 : 0), i % 3 === 2 ? 14 : 15, i > 2 ? 13 : 14));
    box(0xd8d2c2, SCREEN.x, SCREEN.y + 14, SCREEN.w, 1, 0.6); box(0xd8d2c2, SCREEN.x + 15, SCREEN.y, 1, SCREEN.h, 0.6); box(0xd8d2c2, SCREEN.x + 30, SCREEN.y, 1, SCREEN.h, 0.6);
    box(0xffffff, SCREEN.x + 20, SCREEN.y + 18, 4, 4, 0.8);
  }

  private bicycle(box: (c: number, x: number, y: number, w: number, h: number, a?: number) => void, turn: number) {
    for (const x of [26, 34]) { box(0x2a2f33, x + 1, 41, 3, 1); box(0x2a2f33, x + 1, 46, 3, 1); box(0x2a2f33, x, 42, 1, 4); box(0x2a2f33, x + 4, 42, 1, 4); box(0x8d929c, turn ? x + 1 : x + 2, turn ? 44 : 42, turn ? 3 : 1, turn ? 1 : 4); }
    box(0x3f6b8a, 28, 40, 8, 1); box(0x3f6b8a, 31, 41, 1, 4); box(0x2a2f33, 29, 38, 4, 1); box(0x3f6b8a, 35, 38, 1, 4); box(0x2a2f33, 34, 37, 3, 1);
  }

  private seats(box: (c: number, x: number, y: number, w: number, h: number, a?: number) => void) {
    for (const y of [36, 43]) { box(0x8a6a4a, 3, y, 21, 2); box(0x5e3b1e, 5, y + 2, 1, 3); box(0x5e3b1e, 21, y + 2, 1, 3); }
    CHAIRS.forEach((c, i) => { const x = 2 + i * 4; box(c, x, 39, 3, 2); box(c, x, 37, 1, 2); });
  }

  /** The light on the sheets, the beam, and what is on: hand shadows before there is a film, the river and the boat after. */
  private light(frame: number, n: number) {
    const g = this.glow;
    const [x0, y0] = [RIVER.x + AT.x + SCREEN.x, AT.y + SCREEN.y];
    const px = (c: number, x: number, y: number, w: number, h: number, a = 1) => {
      const [l, r] = [Math.max(0, x), Math.min(SCREEN.w, x + w)];
      if (r > l) g.fillStyle(c, a).fillRect(x0 + l, y0 + y, r - l, h);
    };
    g.fillStyle(0xfff2cf, 0.1).fillTriangle(x0 + 33, y0 + 35, x0, y0, x0 + SCREEN.w, y0 + SCREEN.h);
    g.fillStyle(0xfff2cf, 0.1).fillRect(x0 - 4, y0 - 3, SCREEN.w + 8, SCREEN.h + 7);
    px(0xf4ead0, 0, 0, SCREEN.w, SCREEN.h, frame % 7 === 3 ? 0.78 : 0.86);
    if (n < 9) {
      // A bird out of two hands, its wings going.
      const up = Math.floor(frame / 3) % 2;
      px(0x4a4038, 19, 12, 6, 3); px(0x4a4038, 24, 11, 3, 2); px(0x4a4038, 13, up ? 7 : 13, 7, 2); px(0x4a4038, 24, up ? 7 : 13, 7, 2); px(0x4a4038, 20, 15, 4, 12);
      return;
    }
    // Sky, far bank and water in the brown of an old film, and the boat going over.
    const at = Math.round((frame / 240) * (SCREEN.w + 16)) - 14;
    px(0xcdb88f, 0, 13, SCREEN.w, 2); px(0xb39c72, 0, 15, SCREEN.w, 12);
    for (let i = 0; i < 6; i++) px(0xd9c8a2, (i * 9 + frame) % SCREEN.w, 17 + ((i * 5) % 9), 4, 1);
    px(0xa08a62, 4, 9, 6, 4); px(0xa08a62, 30, 8, 8, 5); px(0x8a7550, 31, 7, 6, 1);
    px(0x4a4038, at, 18, 13, 1); px(0x4a4038, at + 1, 19, 11, 2); px(0x4a4038, at + 8, 13, 2, 5); px(0x4a4038, at + 7, 12, 4, 1); px(0x4a4038, at + 5, 15, 1, 6); px(0xfff2cf, at + 1, 15, 2, 2);
    if (frame % 41 === 7) px(0x6a5a40, (frame * 7) % SCREEN.w, 0, 1, SCREEN.h, 0.5);
  }
}

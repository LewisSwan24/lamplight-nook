import Phaser from 'phaser';
import { RIVER } from './town';

/** Beside the second street lamp on the river street, its feet where the lamp's are (riverside.ts). */
const AT = { x: 517, y: 116, w: 17, h: 19 } as const;
export type ShelfLook = { /** Something of yours lies on it. */ mine: boolean; /** Something has been left for you since. */ ready: boolean };

export const shelfAt = (x: number, y: number): boolean => x >= RIVER.x + AT.x - 1 && x <= RIVER.x + AT.x + AT.w && y >= AT.y - 3 && y <= AT.y + AT.h;

/** The little shelf under the street lamp (plan-2.1.md K358): two boards and a small roof, what people have left on it, and a slip of paper when one is for you. */
export class SwapShelfView {
  private readonly g: Phaser.GameObjects.Graphics;
  private drawn = '';

  constructor(scene: Phaser.Scene, depth: number) {
    this.g = scene.add.graphics().setDepth(depth);
  }

  /** `day` changes what the others have left on it. */
  update(now: number, look: ShelfLook, day: string, calm: boolean) {
    const up = look.ready && !calm && Math.floor(now / 600) % 2 === 1;
    const key = `${day} ${look.mine} ${look.ready} ${up}`;
    if (key === this.drawn) return;
    this.drawn = key;
    this.g.clear();
    const box = (c: number, x: number, y: number, w: number, h: number, a = 1) => this.g.fillStyle(c, a).fillRect(RIVER.x + AT.x + x, AT.y + y, w, h);
    box(0x000000, 0, AT.h - 1, AT.w + 1, 1, 0.22);
    // Back, sides, two boards, and a roof that keeps the rain off.
    box(0x6b4a2f, 1, 3, AT.w - 2, 12);
    box(0x5e3b1e, 1, 3, 1, AT.h - 4);
    box(0x5e3b1e, AT.w - 2, 3, 1, AT.h - 4);
    box(0xa8743f, 1, 8, AT.w - 2, 1);
    box(0xa8743f, 1, 14, AT.w - 2, 1);
    box(0x3f5f57, 0, 1, AT.w, 2);
    box(0x5b7f74, 1, 0, AT.w - 2, 1);
    // A few things of other people's, different ones from day to day.
    const n = [...day].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
    const colours = [0xc96f5e, 0xe0b75a, 0x7fa3b8, 0x8aa06a, 0xd9c9a8, 0x9a7fa8];
    const thing = (i: number, x: number, floor: number) => { const h = 2 + ((n >> i) % 3); box(colours[(n >> (i * 2)) % colours.length], x, floor - h, 2 + ((n >> (i + 3)) % 2), h); };
    thing(1, 3, 8);
    if (n % 3) thing(2, 7, 8);
    thing(4, 11, 14);
    // Yours, in the middle of the lower board, on a bit of cloth.
    if (look.mine) { box(0xf3ead6, 4, 13, 5, 1); box(0xf0c25c, 5, 10, 3, 3); }
    if (look.ready) { box(0xfdf6e3, 6, up ? -5 : -4, 5, 4); box(0x8f2f22, 7, up ? -4 : -3, 3, 1); }
  }
}

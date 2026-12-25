import Phaser from 'phaser';
import { MARKS, type Front } from '../../shared/front';
import type { SceneId } from '../../shared/scenes';
import { FRONTS, TOWN } from './town';

const SIZE = { w: 21, h: 25 } as const;
/** To the left of the door, in front of the shop window, with its feet on the pavement. */
const placeOf = (home: SceneId) => { const f = FRONTS.find((x) => x.id === home)!; return { x: f.door - 34, y: TOWN.kerb + 14 }; };

/** The blackboard on the pavement outside the shop at home (plan-2.1.md K159). Its words are too small to read out there: a click shows them. */
export class FrontBoard {
  private readonly g: Phaser.GameObjects.Graphics;
  private drawn = '';
  private at = { x: 0, y: 0 };
  private out = false;

  constructor(scene: Phaser.Scene, depth: number) {
    this.g = scene.add.graphics().setDepth(depth);
  }

  update(front: Front, home: SceneId) {
    const key = `${home} ${front.mark} ${front.words}`;
    if (key === this.drawn) return;
    this.drawn = key;
    this.out = front.words !== '';
    this.g.clear();
    if (!this.out) return;
    const { x, y } = (this.at = placeOf(home));
    const [left, top] = [x - Math.floor(SIZE.w / 2), y - SIZE.h];
    const box = (c: number, dx: number, dy: number, w: number, h: number, a = 1) => this.g.fillStyle(c, a).fillRect(left + dx, top + dy, w, h);
    box(0x000000, 0, SIZE.h - 1, SIZE.w + 2, 2, 0.22);
    // Two legs, the frame, the slate, and a lighter edge where the light falls.
    box(0x5e3b1e, 1, SIZE.h - 5, 3, 5);
    box(0x5e3b1e, SIZE.w - 4, SIZE.h - 5, 3, 5);
    box(0x5e3b1e, 0, 0, SIZE.w, SIZE.h - 4);
    box(0xa8743f, 0, 0, SIZE.w, 1);
    box(0x8f5a34, 0, 1, 1, SIZE.h - 5);
    box(0x2f3b36, 2, 2, SIZE.w - 4, SIZE.h - 8);
    MARKS[front.mark].forEach((row, dy) => [...row].forEach((c, dx) => { if (c === '#') box(0xf0c25c, 6 + dx, 3 + dy, 1, 1); }));
    // The words as chalk marks, as many as there are.
    const long = Math.min(26, Math.ceil([...front.words].length * 0.9) + 2);
    for (let i = 0, dx = 4, dy = 12; i < long; i++) {
      if ((i * 5 + long) % 7) box(0xe9e4d4, dx, dy, 1, 1);
      if (++dx > SIZE.w - 5) { dx = 4; dy += 2; }
    }
  }

  hit(x: number, y: number) {
    return this.out && Math.abs(x - this.at.x) <= SIZE.w / 2 + 1 && y <= this.at.y + 1 && y >= this.at.y - SIZE.h - 1;
  }
}

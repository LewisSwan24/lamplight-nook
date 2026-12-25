import Phaser from 'phaser';
import type { Season } from '../../shared/growth';
import type { Period } from './daytime';
import { RIVER } from './town';
import type { Sky } from './weather';

const MANY = 11;
/** Over the grass at the far end of the river street. */
const GRASS = { x: RIVER.x + 505, w: 268, y: 94, h: 34 };
const LIT_MS = 5000;

/** Fireflies over the grass on summer nights (plan-2.1.md K162): each wanders by itself and glows on and off; one touched stays bright for a while. */
export class Fireflies {
  private readonly g: Phaser.GameObjects.Graphics;
  private on = false;
  private lit = new Map<number, number>();
  private seen: { x: number; y: number }[] = [];

  constructor(scene: Phaser.Scene, depth: number) {
    this.g = scene.add.graphics().setDepth(depth);
  }

  update(now: number, about: { season: Season; period: Period; sky: Sky }, calm: boolean) {
    const on = about.season === 'summer' && about.period === 'night' && about.sky === 'clear';
    if (!on) {
      if (this.on) { this.g.clear(); this.seen = []; this.lit.clear(); }
      this.on = false;
      return;
    }
    this.on = true;
    this.g.clear();
    const t = calm ? 0 : now / 1000;
    this.seen = Array.from({ length: MANY }, (_, i) => {
      const x = GRASS.x + ((i + 0.5) / MANY) * GRASS.w + Math.sin(t * (0.21 + (i % 4) * 0.05) + i * 1.7) * 17 + Math.sin(t * 0.53 + i * 2.9) * 5;
      const y = GRASS.y + ((i * 13) % GRASS.h) + Math.sin(t * (0.33 + (i % 3) * 0.07) + i * 2.3) * 7;
      return { x: Math.round(x), y: Math.round(y) };
    });
    this.seen.forEach(({ x, y }, i) => {
      const held = (this.lit.get(i) ?? 0) > now;
      const a = held ? 1 : calm ? 0.7 : Math.max(0, Math.sin(t * (0.9 + (i % 5) * 0.13) + i * 1.3));
      if (a < 0.05) return;
      const c = held ? 0xfff0a0 : 0xd8f07a;
      this.g.fillStyle(c, 0.12 * a).fillRect(x - 3, y - 2, 7, 5).fillRect(x - 2, y - 3, 5, 7);
      if (held) this.g.fillStyle(c, 0.12).fillCircle(x, y, 9);
      this.g.fillStyle(c, 0.3 * a).fillRect(x - 1, y - 1, 3, 3);
      this.g.fillStyle(c, a).fillRect(x, y, 1, 1);
    });
  }

  /** Touch the nearest one within reach: it lights up. How many are alight now, or null when there was none. */
  touch(x: number, y: number, now: number): { lit: number; all: boolean } | null {
    const near = this.seen.map((p, i) => ({ i, d: Math.hypot(p.x - x, p.y - y) })).sort((a, b) => a.d - b.d)[0];
    if (!this.on || !near || near.d > 9) return null;
    this.lit.set(near.i, now + LIT_MS);
    const lit = [...this.lit.values()].filter((until) => until > now).length;
    return { lit, all: lit === MANY };
  }
}

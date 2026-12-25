import Phaser from 'phaser';
import type { FrontLights as Colours } from '../../shared/front';
import type { SceneId } from '../../shared/scenes';
import type { Period } from './daytime';
import { FRONTS } from './town';

const BULBS: Record<Exclude<Colours, 'off'>, readonly number[]> = { warm: [0xffd27a], many: [0xff8a7a, 0xffd27a, 0x9fd68a, 0x8ac6f0, 0xd9a3e6], cool: [0xbfe3ff, 0xffffff] };
/** The cornice between the two floors, and how far the string hangs down between two hooks. */
const TOP = 77;
const SAG = 5;
const HOOKS = 36;
const GAP = 6;

/** A string of lights along the front of the shop at home (plan-2.1.md K160): small glass by day, lit from dusk, a few at a time a little dimmer. */
export class FrontLights {
  private readonly wire: Phaser.GameObjects.Graphics;
  private readonly glow: Phaser.GameObjects.Graphics;
  private drawn = '';

  constructor(scene: Phaser.Scene, depth: { wire: number; glow: number }) {
    this.wire = scene.add.graphics().setDepth(depth.wire);
    this.glow = scene.add.graphics().setDepth(depth.glow);
  }

  update(now: number, colours: Colours, home: SceneId, period: Period, calm: boolean) {
    const lit = period === 'night' || period === 'dusk';
    // Three steps a second and a half long: enough to be alive, too slow to flicker.
    const beat = lit && !calm ? Math.floor(now / 1500) % 3 : -1;
    const key = `${colours} ${home} ${lit} ${beat}`;
    if (key === this.drawn) return;
    this.drawn = key;
    this.wire.clear();
    this.glow.clear();
    if (colours === 'off') return;
    const f = FRONTS.find((x) => x.id === home)!;
    const of = BULBS[colours];
    const [from, wide] = [f.x + 2, f.w - 4];
    const spans = Math.round(wide / HOOKS);
    const drop = (dx: number) => { const k = ((dx / wide) * spans) % 1; return TOP + Math.round(SAG * 4 * k * (1 - k)); };
    this.wire.fillStyle(0x2b2a33);
    for (let dx = 0; dx <= wide; dx++) this.wire.fillRect(from + dx, drop(dx), 1, 1);
    for (let i = 0, dx = 3; dx < wide - 1; i++, dx += GAP) {
      const [x, y, c] = [from + dx, drop(dx) + 1, of[i % of.length]];
      this.wire.fillStyle(c, lit ? 1 : 0.8).fillRect(x, y, 2, 2);
      if (!lit) continue;
      const bright = i % 3 === beat ? 0.55 : 1;
      this.glow.fillStyle(c, 0.16 * bright).fillRect(x - 3, y - 2, 8, 7).fillRect(x - 2, y - 3, 6, 9);
      this.glow.fillStyle(c, bright).fillRect(x, y, 2, 2);
    }
  }
}

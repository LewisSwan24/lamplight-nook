import Phaser from 'phaser';
import type { Period } from './daytime';
import { FIREWORKS, endOf, fireworksOn, round, scheduled, shellAt, type Dot, type Launch } from './fireworks';
import { WATER } from './riverlife';
import type { Outside } from './streetdecor';
import { RIVER } from './town';

/** The longest a shell is out, rising and burst: how far back to look for the town's shells still in the air. */
const LONGEST = FIREWORKS.riseMs + Math.max(...Object.values(FIREWORKS.burstMs));
/** How far either side of a burst the water lights up. */
const GLOW_HALF = 40;

/**
 * Fireworks over the river on New Year's night, drawn (plan-2.0.md J45, fireworks.ts): the town's shells and the rounds
 * set off from the dock, over the shop's light (the shade) like the festival lanterns, so they shine in the dark, and a
 * glow on the water under each burst. Times are the wall clock's, as the sounds in main.ts are.
 */
export class FireworksView {
  on = false;
  private calm = false;
  private readonly sky: Phaser.GameObjects.Graphics;
  private readonly water: Phaser.GameObjects.Graphics;
  private mine: Launch[] = [];
  private last = { shells: 0, sparks: 0, trail: 0, glow: 0, mine: 0 };

  constructor(scene: Phaser.Scene, depth: number) {
    this.water = scene.add.graphics().setDepth(depth - 0.2).setBlendMode(Phaser.BlendModes.ADD);
    this.sky = scene.add.graphics().setDepth(depth);
  }

  /** The day changed: the festival, the hour, or less motion asked for. */
  set(outside: Outside, period: Period, calm: boolean) {
    this.on = fireworksOn(outside.holiday, period);
    this.calm = calm;
    if (!this.on) {
      this.mine = [];
      this.sky.clear();
      this.water.clear();
      this.last = { shells: 0, sparks: 0, trail: 0, glow: 0, mine: 0 };
    }
  }

  /** A round from the dock, starting at `now`; the shells, for their sounds. */
  setOff(now: number, roll: () => number = Math.random): Launch[] {
    const shells = round(now, roll);
    this.mine.push(...shells);
    return shells;
  }

  update(now: number) {
    if (!this.on) return;
    this.sky.clear();
    this.water.clear();
    this.mine = this.mine.filter((l) => endOf(l) > now);
    const last = { shells: 0, sparks: 0, trail: 0, glow: 0, mine: this.mine.length };
    let calmAt: number | null = this.mine[0]?.x ?? null;
    for (const l of [...scheduled(now - LONGEST, now + 1), ...this.mine]) {
      const s = shellAt(l, now, this.calm);
      if (!s) continue;
      last.shells++;
      last.sparks += s.sparks.length;
      last.trail += s.trail.length;
      last.glow = Math.max(last.glow, s.glow);
      for (const d of s.trail) this.dot(d, 1);
      for (const d of s.sparks) this.dot(d, d.alpha > 0.6 ? 2 : 1);
      calmAt ??= l.x;
      if (s.glow > 0 && !this.calm) this.glowAt(l.x, l.y, s.sparks[0]?.colour ?? FIREWORKS.willowColour, s.glow, FIREWORKS.radius[l.kind]);
    }
    // With less motion asked for, one still glow on the water while any shell is out, however many there are.
    if (this.calm && calmAt !== null) this.glowAt(calmAt, null, FIREWORKS.willowColour, FIREWORKS.calmGlow, 0);
    this.last = last;
  }

  /** Bands one inside another on the water, so the light fades out to either side, and a faint halo round a burst. */
  private glowAt(x: number, y: number | null, colour: number, glow: number, radius: number) {
    for (const k of [1, 0.75, 0.5, 0.25]) {
      this.water.fillStyle(colour, glow * 0.3).fillRect(Math.round(RIVER.x + x - GLOW_HALF * k), WATER.top, Math.round(GLOW_HALF * 2 * k), WATER.bottom - WATER.top);
      if (y !== null) this.water.fillStyle(colour, glow * 0.1).fillCircle(RIVER.x + x, y, (radius + 6) * k);
    }
  }

  private dot(d: Dot, size: number) {
    this.sky.fillStyle(d.colour, d.alpha).fillRect(Math.round(RIVER.x + d.x), Math.round(d.y), size, size);
  }

  /** For the scenarios: what was drawn last frame. */
  seen() {
    return { on: this.on, calm: this.calm, ...this.last };
  }
}

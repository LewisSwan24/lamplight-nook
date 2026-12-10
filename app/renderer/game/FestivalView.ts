import Phaser from 'phaser';
import type { Period } from './daytime';
import { MOON, MOONCAKES_AT, momentOf, moonAt, raceAt, RIDDLE_LAMPS, type Boat, type Moment, type RacePlan } from './festivals';
import type { Outside } from './streetdecor';
import { RIVER } from './town';

/** Each boat's picture on river-life.png: the red one is the everyday dragon boat. */
const BOAT_FRAME: Record<Boat, string> = { red: 'dragonboat', yellow: 'raceboat-yellow', blue: 'raceboat-blue' };

/**
 * The festivals' small things on the river street, drawn (plan-2.0.md J25, festivals.ts): the riddle lanterns under the
 * lamps, the dragon boat race on the river, the moon coming up beyond the bridge and the mooncakes on the bench. The
 * lanterns and the moon are drawn over the shop's light, so they glow after dark. Uses river-life.png's frames, which
 * RiverView adds to the texture.
 */
export class FestivalView {
  moment: Moment | null = null;
  private calm = false;
  private readonly riddles: Phaser.GameObjects.Image[];
  private readonly moon: Phaser.GameObjects.Image;
  private readonly cakes: Phaser.GameObjects.Image;
  private readonly boats: Phaser.GameObjects.Image[] = [];
  private moonSince: number | null = null;
  private race: { plan: RacePlan; at: number | null; home: () => void; first: Boat | null } | null = null;
  private now = 0;

  constructor(private scene: Phaser.Scene, private depth: { water: number; glow: number; bench: number }) {
    this.riddles = RIDDLE_LAMPS.map((l) => scene.add.image(RIVER.x + l.x, l.y, 'river-life', 'riddles').setOrigin(0.5, 0).setDepth(depth.glow).setVisible(false));
    this.moon = scene.add.image(RIVER.x + MOON.x, MOON.from, 'river-life', 'moon').setDepth(depth.glow - 0.5).setVisible(false);
    this.cakes = scene.add.image(RIVER.x + MOONCAKES_AT.x, MOONCAKES_AT.y, 'river-life', 'mooncakes').setOrigin(0.5, 1).setDepth(depth.bench).setVisible(false);
  }

  /** The day changed: the festival, the hour, or less motion asked for. */
  set(outside: Outside, period: Period, calm: boolean) {
    const moment = momentOf(outside.holiday, period);
    this.calm = calm;
    if (moment !== this.moment) {
      this.moment = moment;
      this.moonSince = null;
      this.cakes.setVisible(false);
      if (moment !== 'race') this.endRace();
    }
    for (const r of this.riddles) r.setVisible(moment === 'riddles');
    this.moon.setVisible(moment === 'moon');
  }

  update(now: number) {
    this.now = now;
    if (this.moment === 'moon') {
      this.moonSince ??= now;
      const m = moonAt(now - this.moonSince, this.calm);
      this.moon.setPosition(RIVER.x + m.x, m.y).setAlpha(m.alpha);
    }
    if (this.race) this.row(now);
  }

  /** Whether a race is on the water now. */
  get racing() {
    return !!this.race;
  }

  /** Where in the town the boat in front is, for the camera to follow; null with no race on. */
  get leader(): number | null {
    const shown = this.boats.filter((b) => b.visible);
    return this.race && shown.length ? Math.max(...shown.map((b) => b.x)) : null;
  }

  /** Start a race; resolves with the winner once it is home (at once with less motion asked for). */
  startRace(plan: RacePlan): Promise<Boat> {
    this.endRace();
    if (this.calm) return Promise.resolve(plan.winner);
    return new Promise((home) => {
      this.race = { plan, at: null, home: () => home(plan.winner), first: null };
    });
  }

  /** The plate of mooncakes on the bench, until the festival's evening is over. */
  layMooncakes() {
    this.cakes.setVisible(true);
  }

  get mooncakesOut() {
    return this.cakes.visible;
  }

  /** For the scenarios. */
  seen() {
    return {
      moment: this.moment,
      riddles: this.riddles.filter((r) => r.visible).length,
      moon: this.moon.visible ? { x: this.moon.x - RIVER.x, y: this.moon.y, alpha: this.moon.alpha } : null,
      mooncakes: this.cakes.visible,
      race: this.boats.filter((b) => b.visible).map((b) => ({ frame: b.frame.name, x: b.x - RIVER.x, y: b.y })),
    };
  }

  private row(now: number) {
    const race = this.race!;
    race.at ??= now;
    const at = raceAt(race.plan, now - race.at);
    at.boats.forEach((b, i) => {
      const image = (this.boats[i] ??= this.scene.add.image(0, 0, 'river-life', 'dragonboat').setOrigin(0.5, 1));
      image.setTexture('river-life', BOAT_FRAME[b.boat]).setPosition(RIVER.x + b.x, b.y).setDepth(this.depth.water + b.y / 1000).setVisible(true);
    });
    if (at.first && !race.first) {
      race.first = at.first;
      race.home();
    }
    if (at.done) this.endRace();
  }

  private endRace() {
    if (this.race && !this.race.first) this.race.home();
    this.race = null;
    for (const b of this.boats) b.setVisible(false);
  }
}

import Phaser from 'phaser';
import belfryUrl from '../../../assets/sprites/belfry.png';
import belfryData from '../../../assets/sprites/belfry.json';
import { handAngles, type TowerStage } from '../../shared/tower';
import { BELL_SWING_MS, bellHung, type BelfryThing, climb, type Floor, floorScroll, gearFrame, INSIDE_H, insideAt, insideLook, pendulumAngle, scopeAt, viewFloor, works } from './belfry';
import type { Period } from './daytime';
import { CANVAS } from './layout';

const DATA = belfryData as unknown as {
  frames: Record<string, number[]>;
  gears: { id: string; x: number; y: number; dir: 1 | -1 }[];
  pivot: { x: number; y: number };
  yoke: { x: number; y: number };
  face: { x: number; y: number; r: number };
};
/** The hands seen from behind the face: longer than outside, the face is bigger in here. */
const HANDS = { hour: 14, minute: 22, colour: 0x34323a };
/** Up or down a flight of stairs. */
const CLIMB_MS = 900;
/** How far the bell swings each way as it strikes. */
const BELL_DEG = 14;

export type TowerInsideStart = { stage: TowerStage; period: () => Period; calm: boolean; now: () => Date };

/**
 * Inside the clock tower (plan-2.0.md J17), its own scene over the street: the three floors (scripts/art/belfry.py) in
 * the tower's look, the sky through the openings by the hour (it turns while you are inside, too), the gears and
 * pendulum going once the hands are on, the bell up on its yoke and swinging as it strikes, and the hands going round
 * backwards behind the face. You come in at the door and go up and down the stairs a floor at a time; with less motion
 * the view cuts instead of climbing, and the works stand still. `onThing` for a click on something, `onFloor` on coming
 * to a floor.
 */
export class TowerInside extends Phaser.Scene {
  onThing: (id: BelfryThing) => void = () => {};
  onFloor: (floor: Floor) => void = () => {};
  /** The telescope clicked, once the tower is lit (plan-2.0.md J46). */
  onScope: () => void = () => {};
  floor: Floor = 'ground';
  private start!: TowerInsideStart;
  private gears: { img: Phaser.GameObjects.Image; id: string; dir: 1 | -1 }[] = [];
  private pendulum!: Phaser.GameObjects.Image;
  private bell: Phaser.GameObjects.Image | null = null;
  private hands!: Phaser.GameObjects.Graphics;
  private bulbs!: Phaser.GameObjects.Image;
  private sky!: Phaser.GameObjects.Graphics;
  /** The walls and the works, which take the evening's tint. */
  private stone: Phaser.GameObjects.Image[] = [];
  /** The time of day the tower is drawn at. */
  private period: Period = 'day';
  private handsAt = '';
  private strokes = 0;
  private swingFrom = 0;
  private climbing: Phaser.Tweens.Tween | null = null;

  constructor() {
    super('belfry');
  }

  init(start: TowerInsideStart) {
    this.start = start;
    this.floor = 'ground';
    this.gears = [];
    this.stone = [];
    this.bell = null;
    this.handsAt = '';
    this.strokes = 0;
    this.climbing = null;
  }

  preload() {
    if (!this.textures.exists('belfry')) this.load.image('belfry', belfryUrl);
  }

  create() {
    const sheet = this.textures.get('belfry');
    for (const [name, [x, y, w, h]] of Object.entries(DATA.frames)) if (!sheet.has(name)) sheet.add(name, 0, x, y, w, h);
    const { stage } = this.start;
    const going = works(stage);
    const rust = going ? '' : '-rust';

    // The sky through the roof, the louvres, the windows and the door.
    this.sky = this.add.graphics().setDepth(0);
    const shade = (img: Phaser.GameObjects.Image) => {
      this.stone.push(img);
      return img;
    };
    shade(this.add.image(0, 0, 'belfry', stage).setOrigin(0).setDepth(1));
    this.gears = DATA.gears.map((g) => ({ img: shade(this.add.image(g.x, g.y, 'belfry', `gear-${g.id}${rust}-0`).setDepth(2)), id: g.id, dir: g.dir }));
    this.pendulum = shade(this.add.image(DATA.pivot.x, DATA.pivot.y, 'belfry', `pendulum${rust}`).setOrigin(0.5, 0).setDepth(2.1));
    if (bellHung(stage)) this.bell = shade(this.add.image(DATA.yoke.x, DATA.yoke.y, 'belfry', 'bell').setOrigin(0.5, 0).setDepth(2.2));
    this.hands = this.add.graphics().setPosition(DATA.face.x, DATA.face.y).setDepth(2.3);
    this.bulbs = this.add.image(0, 0, 'belfry', 'lights').setOrigin(0).setDepth(3);
    this.light();

    this.cameras.main.setBounds(0, 0, CANVAS.width, INSIDE_H);
    this.cameras.main.scrollY = floorScroll('ground');
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (scopeAt(p.worldX, p.worldY, this.start.stage)) return this.onScope();
      const id = insideAt(p.worldX, p.worldY);
      if (id) this.onThing(id);
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      this.input.setDefaultCursor(scopeAt(p.worldX, p.worldY, this.start.stage) || insideAt(p.worldX, p.worldY) ? 'pointer' : 'default');
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.input.setDefaultCursor('default'));
    this.onFloor('ground');
  }

  /** The sky, the stone and the bulbs at this time of day: on coming in, and again when the hour turns. */
  private light() {
    this.period = this.start.period();
    const { sky, tint, lights } = insideLook(this.start.stage, this.period);
    this.sky.clear().fillGradientStyle(sky.top, sky.top, sky.low, sky.low, 1).fillRect(0, 0, CANVAS.width, INSIDE_H);
    for (const img of this.stone) img.setTint(tint);
    this.bulbs.setVisible(lights);
  }

  /** Up (`1`) or down (`-1`) a flight, if there is one that way. */
  step(way: 1 | -1) {
    const to = climb(this.floor, way);
    if (to === this.floor) return;
    this.floor = to;
    this.climbing?.stop();
    const y = floorScroll(to);
    if (this.start.calm) this.cameras.main.scrollY = y;
    else this.climbing = this.tweens.add({ targets: this.cameras.main, scrollY: y, duration: CLIMB_MS, ease: 'Sine.easeInOut' });
    this.onFloor(to);
  }

  /** The bell swings once for each stroke, from now; it waits on the boards until it is hung. */
  ring(strokes: number) {
    if (!this.bell) return;
    this.strokes = strokes;
    this.swingFrom = this.time.now;
  }

  update(time: number) {
    if (this.start.period() !== this.period) this.light();
    const going = works(this.start.stage) && !this.start.calm;
    for (const g of this.gears) g.img.setFrame(`gear-${g.id}${works(this.start.stage) ? '' : '-rust'}-${gearFrame(time, g.dir, going)}`);
    this.pendulum.setAngle(pendulumAngle(time, going));
    if (this.bell) {
      const t = time - this.swingFrom;
      const swinging = this.strokes > 0 && t < this.strokes * BELL_SWING_MS && !this.start.calm;
      this.bell.setAngle(swinging ? BELL_DEG * Math.sin((t / BELL_SWING_MS) * 2 * Math.PI) * (1 - t / (this.strokes * BELL_SWING_MS * 1.5)) : 0);
      if (!swinging) this.strokes = 0;
    }
    this.drawHands();
  }

  /** The hands from behind the face, going round the other way, drawn afresh when the minute changes. */
  private drawHands() {
    if (!works(this.start.stage)) return;
    const now = this.start.now();
    const at = `${now.getHours()}:${now.getMinutes()}`;
    if (at === this.handsAt) return;
    this.handsAt = at;
    const { hour, minute } = handAngles(now);
    const end = (deg: number, len: number) => ({ x: -Math.sin((deg * Math.PI) / 180) * len, y: -Math.cos((deg * Math.PI) / 180) * len });
    const h = end(hour, HANDS.hour);
    const m = end(minute, HANDS.minute);
    this.hands.clear().lineStyle(1, HANDS.colour).lineBetween(0, 0, m.x, m.y).lineStyle(2, HANDS.colour).lineBetween(0, 0, h.x, h.y);
  }

  /** What is in sight, for the scenarios. */
  state() {
    return {
      floor: this.floor, seen: viewFloor(this.cameras.main.scrollY), scroll: Math.round(this.cameras.main.scrollY), stage: this.start.stage,
      gears: this.gears.map((g) => g.img.frame.name), pendulum: Math.round(this.pendulum.angle * 10) / 10,
      bell: this.bell ? { angle: Math.round(this.bell.angle * 10) / 10, swinging: this.strokes } : null,
      lights: this.bulbs.visible, hands: this.handsAt || null, period: this.period, tint: this.pendulum.tintTopLeft,
    };
  }
}

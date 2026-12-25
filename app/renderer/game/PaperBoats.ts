import Phaser from 'phaser';
import { SAIL_MS, theirs, type BoatColour } from '../../shared/paperboats';
import { WATER } from './riverlife';
import { RIVER, TOWN } from './town';
import type { Sky } from './weather';

const PAPER: Record<BoatColour, [number, number]> = { white: [0xfffdf4, 0xd9d4c4], red: [0xe0675a, 0xb0453c], yellow: [0xf3ca5c, 0xc79a34], blue: [0x7fb2dc, 0x5586b2], news: [0xe8e4d8, 0xa8a498] };

/** The paper boats going down the river (plan-2.1.md K163). They keep to the near side, in front of the ducks. */
export class PaperBoats {
  private readonly g: Phaser.GameObjects.Graphics;
  private mine: { colour: BoatColour; from: number }[] = [];
  private at: { x: number; y: number; line: number; key: number } | null = null;
  private taken = -1;

  constructor(scene: Phaser.Scene, depth: number, private lines: number) {
    this.g = scene.add.graphics().setDepth(depth);
  }

  launch(colour: BoatColour, now: number) {
    this.mine.push({ colour, from: now });
  }

  update(now: number, sky: Sky, calm: boolean) {
    this.g.clear();
    this.at = null;
    // Nobody puts a paper boat out in a storm, and there is ice in the snow; the user's own goes whatever the weather.
    const t = sky === 'storm' || sky === 'snow' ? null : theirs(now, this.lines);
    if (t && t.key !== this.taken) this.at = { ...this.draw(t.colour, t.k, 0, now, calm), line: t.line, key: t.key };
    this.mine = this.mine.filter((m) => now - m.from < SAIL_MS);
    this.mine.forEach((m, i) => this.draw(m.colour, (now - m.from) / SAIL_MS, 1 + (i % 3), now, calm));
  }

  private draw(colour: BoatColour, k: number, lane: number, now: number, calm: boolean) {
    const from = RIVER.x + WATER.left + 6;
    const x = Math.round(from + (TOWN.width - from + 14) * k);
    const y = WATER.top + 14 + lane * 2 + (calm ? 0 : Math.round(Math.sin(now / 700 + lane * 2) * 0.9));
    const [light, dark] = PAPER[colour];
    const row = (c: number, dx: number, dy: number, w: number, a = 1) => this.g.fillStyle(c, a).fillRect(x + dx, y + dy, w, 1);
    // The peak in the middle, the sides turned up at both ends, a shadow and a little wake.
    row(light, 0, -7, 1); row(light, -1, -6, 2); row(dark, 1, -6, 1); row(light, -2, -5, 3); row(dark, 1, -5, 2); row(light, -3, -4, 4); row(dark, 1, -4, 3);
    row(light, -7, -4, 2); row(dark, 6, -4, 2); row(light, -6, -3, 7); row(dark, 1, -3, 6); row(light, -5, -2, 6); row(dark, 1, -2, 5); row(light, -4, -1, 5); row(dark, 1, -1, 4);
    if (colour === 'news') { row(0x77736a, -4, -2, 3); row(0x77736a, 2, -3, 3); }
    row(0x1f3f55, -4, 0, 9, 0.45);
    row(0xd8ecf2, -12, 0, 5, 0.6);
    row(0xd8ecf2, -10, 1, 3, 0.4);
    return { x, y };
  }

  /** The neighbour's boat under a click, taken out of the water: which line is in it. */
  take(x: number, y: number): number | null {
    if (!this.at || Math.abs(x - this.at.x) > 11 || y < this.at.y - 12 || y > this.at.y + 5) return null;
    this.taken = this.at.key;
    return this.at.line;
  }
}

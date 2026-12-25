import Phaser from 'phaser';
import birdsUrl from '../../../assets/sprites/birds.png';
import { BIRD_IDS, visitsAt, type Seed, type Perch, type Visit } from '../../shared/birds';
import river from '../../../assets/sprites/river.json';
import type { Season } from '../../shared/growth';
import type { Period } from './daytime';
import { RIVER, TOWN } from './town';
import type { Sky } from './weather';

const FRAME = { w: 18, h: 16, stand: 0, down: 1, up: 2, wing: 3 } as const;
/** How long a bird takes to come down or fly off, and how far away it starts. */
const FLY_MS = 1500;
const AWAY = { x: 90, y: 100 };
/** It does something new about this often: looks round, pecks, hops along. */
const BEAT_MS = 900;

/** Where birds come down: on the ledges over the shop windows and the hedge, on the pavement, at the water's edge and on the dock. */
const roof = (list: [number, number][]): Perch[] => list.map(([x, y]) => ({ x, y, at: 'roof' as const }));
const ground = (xs: number[], y = TOWN.road - 8): Perch[] => xs.map((x) => ({ x, y, at: 'ground' as const }));
const ON_RIVER_ROOFS: [number, number][] = river.fronts.map((f) => [RIVER.x + f.x + Math.round(f.w * 0.3), f.top]);
export const PERCHES = {
  main: [...roof([[30, 79], [188, 79], [318, 79], [470, 79], [546, 79], [720, 78], [1096, 77]]), ...ground([62, 196, 320, 400, 548, 690, 806, 950])],
  river: [
    ...roof(ON_RIVER_ROOFS),
    ...ground([276, 366, 526, 576, 642, 722].map((x) => RIVER.x + x), TOWN.road - 7),
    ...[230, 344, 486, 616].map((x): Perch => ({ x: RIVER.x + x, y: TOWN.road + 2, at: 'water' })),
    { x: RIVER.x + 726, y: TOWN.road + 2, at: 'dock' } as Perch,
  ],
};
const ALL = [...PERCHES.main, ...PERCHES.river];

export function preloadBirds(load: Phaser.Loader.LoaderPlugin) {
  load.spritesheet('birds', birdsUrl, { frameWidth: FRAME.w, frameHeight: FRAME.h });
}

/**
 * The birds on the two streets (plan-2.1.md K9, shared/birds.ts): each flies down to its perch, looks round, pecks and
 * hops about, and flies off when its minute is up. With less motion asked for they are simply there, and then not.
 */
export class BirdsView {
  private readonly birds = new Map<string, { v: Visit; image: Phaser.GameObjects.Image }>();
  private lookedAt = -Infinity;

  constructor(private scene: Phaser.Scene, private depth: { ground: number; roof: number }) {}

  update(now: number, about: { season: Season; period: Period; sky: Sky; seed?: Seed | null }, calm: boolean) {
    if (Math.abs(now - this.lookedAt) > 500) {
      this.lookedAt = now;
      const here = visitsAt(now, about, PERCHES);
      for (const v of here) {
        if (this.birds.has(v.key)) continue;
        const p = ALL[v.perch];
        this.birds.set(v.key, { v, image: this.scene.add.image(p.x, p.y, 'birds').setOrigin(0.5, 1).setDepth(p.at === 'roof' ? this.depth.roof : this.depth.ground) });
      }
      for (const [key, b] of this.birds) {
        if (here.some((v) => v.key === key)) continue;
        b.image.destroy();
        this.birds.delete(key);
      }
    }
    for (const { v, image } of this.birds.values()) this.move(v, image, now, calm);
  }

  private move(v: Visit, image: Phaser.GameObjects.Image, now: number, calm: boolean) {
    const row = BIRD_IDS.indexOf(v.id) * 4;
    const p = ALL[v.perch];
    const side = v.seed % 2 ? 1 : -1;
    const [t, left] = [now - v.from, v.until - now];
    if (!calm && (t < FLY_MS || left < FLY_MS)) {
      // Down in a curve, off again the other way.
      const k = t < FLY_MS ? 1 - t / FLY_MS : 1 - left / FLY_MS;
      const from = t < FLY_MS ? side : -side;
      image.setFrame(row + (Math.floor(now / 90) % 2 ? FRAME.up : FRAME.wing)).setFlipX(t < FLY_MS ? from > 0 : from < 0)
        .setPosition(Math.round(p.x + from * AWAY.x * k), Math.round(p.y - AWAY.y * k * k)).setAlpha(Math.min(1, (1 - k) * 4));
      return;
    }
    image.setAlpha(1);
    if (calm) {
      image.setFrame(row + FRAME.stand).setFlipX(side > 0).setPosition(p.x, p.y);
      return;
    }
    // A beat at a time, by its own number: still, a peck, a look the other way, a little hop along.
    const beat = Math.floor(t / BEAT_MS);
    const act = (beat * 7 + v.seed + beat * beat) % 6;
    const along = p.at === 'ground' ? (((beat >> 1) + v.seed) % 5) - 2 : 0;
    const into = t % BEAT_MS;
    const pecks = p.at !== 'roof' && (act === 1 || act === 4) && into < 520;
    const hop = act === 3 && p.at !== 'water' && into < 160 ? -2 : 0;
    image.setFrame(row + (pecks ? FRAME.down : FRAME.stand)).setFlipX(((beat >> 2) + v.seed) % 2 === 0).setPosition(p.x + along * 3, p.y + hop);
  }

  /** The bird under a click, sitting still enough to look at. */
  at(x: number, y: number): Visit | null {
    for (const { v, image } of this.birds.values()) if (Math.abs(image.x - x) <= 10 && y <= image.y + 3 && y >= image.y - FRAME.h - 3) return v;
    return null;
  }

  /** For the scenarios. */
  seen() {
    return [...this.birds.values()].map(({ v, image }) => ({ id: v.id, key: v.key, x: image.x, y: image.y }));
  }
}

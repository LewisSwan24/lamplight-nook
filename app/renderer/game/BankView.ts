import Phaser from 'phaser';
import findsUrl from '../../../assets/sprites/finds.png';
import { FIND_IDS, type Lying } from '../../shared/finds';
import { RIVER } from './town';

/** Where each place is along the kerb of the river street, from its left: between the lamps, the bench and the dock. */
const SPOTS = [132, 196, 258, 322, 398, 462, 540, 668, 742];
/** The foot of a thing lying there, and how far round it a click still picks it up. */
const FOOT = 150;
const REACH = 9;
/** A glint passes over one of them now and then, so they can be seen from across the street. */
const GLINT_EVERY_MS = 2600;

export function preloadFinds(load: Phaser.Loader.LoaderPlugin) {
  load.spritesheet('finds', findsUrl, { frameWidth: 12, frameHeight: 12 });
}

/** What the river has left on the bank today (plan-2.1.md K8), under the feet of whoever walks by. */
export class BankView {
  private lying: { at: Lying; image: Phaser.GameObjects.Image }[] = [];
  private glintAt = 0;

  constructor(private scene: Phaser.Scene, private depth: number) {}

  set(list: readonly Lying[]) {
    for (const l of this.lying) l.image.destroy();
    this.lying = list.map((at) => ({ at, image: this.scene.add.image(RIVER.x + SPOTS[at.spot], FOOT, 'finds', FIND_IDS.indexOf(at.id)).setOrigin(0.5, 1).setDepth(this.depth) }));
  }

  /** The thing under a click, if there is one. */
  at(x: number, y: number): Lying | null {
    return this.lying.find((l) => Math.abs(l.image.x - x) <= REACH && y >= FOOT - 14 && y <= FOOT + 4)?.at ?? null;
  }

  /** Picked up: it hops off the ground and is gone. */
  take(spot: number, calm: boolean) {
    const l = this.lying.find((x) => x.at.spot === spot);
    if (!l) return;
    this.lying = this.lying.filter((x) => x !== l);
    if (calm) l.image.destroy();
    else this.scene.tweens.add({ targets: l.image, y: FOOT - 14, alpha: 0, duration: 320, ease: 'Quad.Out', onComplete: () => l.image.destroy() });
  }

  update(now: number, calm: boolean) {
    if (calm || !this.lying.length || now - this.glintAt < GLINT_EVERY_MS) return;
    this.glintAt = now;
    const l = this.lying[Math.floor(Math.random() * this.lying.length)];
    const star = this.scene.add.star(l.image.x + 3, FOOT - 8, 4, 0.6, 3, 0xfffbe8).setDepth(this.depth + 0.001).setScale(0);
    this.scene.tweens.add({ targets: star, scale: 1, angle: 45, duration: 260, yoyo: true, onComplete: () => star.destroy() });
  }

  /** For the scenarios. */
  seen() {
    return this.lying.map((l) => ({ ...l.at, x: l.image.x, y: l.image.y - 4 }));
  }
}

import Phaser from 'phaser';
import snowmanUrl from '../../../assets/sprites/snowman.png';
import sheet from '../../../assets/sprites/snowman.json';
import { build, SNOWMAN_AT, snowmanFrame, standing, type Snowman } from './snowman';
import { RIVER } from './town';
import type { Sky } from './weather';

/** Each step's frame on snowman.png (scripts/art/snowman.py). */
const FRAMES = (sheet as { frames: Record<string, number[]> }).frames;

export function preloadSnowman(load: Phaser.Loader.LoaderPlugin) {
  load.image('snowman', snowmanUrl);
}

/**
 * The snowman on the river street, drawn (plan-2.0.md J43, snowman.ts): each step a new picture on the first wildflowers
 * by the bench, with a little hop as it goes on unless less motion is asked for. Gone once the snow stops or the day
 * changes.
 */
export class SnowmanView {
  private snowman: Snowman | null = null;
  private calm = false;
  private readonly image: Phaser.GameObjects.Image;

  constructor(private scene: Phaser.Scene, depth: number) {
    const texture = scene.textures.get('snowman');
    for (const [name, [x, y, w, h]] of Object.entries(FRAMES)) if (!texture.has(name)) texture.add(name, 0, x, y, w, h);
    this.image = scene.add.image(RIVER.x + SNOWMAN_AT.x, SNOWMAN_AT.y, 'snowman', snowmanFrame(1)).setOrigin(0.5, 1).setDepth(depth).setVisible(false);
  }

  /** Follow the day: the sky, which day it is, and less motion asked for. */
  set(sky: Sky, day: string, calm: boolean) {
    this.calm = calm;
    const now = standing(this.snowman, day, sky);
    if (now === this.snowman) return;
    this.snowman = now;
    this.show();
  }

  /** How many steps it has had; 0 with none standing. */
  get step() {
    return this.snowman?.step ?? 0;
  }

  /** One step more on `day`; returns how many it has had now. */
  add(day: string): number {
    this.snowman = build(this.snowman, day);
    this.show();
    if (!this.calm) {
      this.scene.tweens.killTweensOf(this.image);
      this.image.setScale(1.15, 0.85);
      this.scene.tweens.add({ targets: this.image, scaleX: 1, scaleY: 1, duration: 260, ease: 'Back.Out' });
    }
    return this.snowman.step;
  }

  /** For the scenarios. */
  seen() {
    return { step: this.step, frame: this.image.visible ? this.image.frame.name : null, scale: this.image.scaleX, x: this.image.x - RIVER.x, y: this.image.y };
  }

  private show() {
    this.image.setVisible(!!this.snowman).setScale(1);
    if (this.snowman) this.image.setFrame(snowmanFrame(this.snowman.step));
  }
}

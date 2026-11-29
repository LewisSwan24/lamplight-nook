import Phaser from 'phaser';
import bouquetUrl from '../../../assets/sprites/bouquet.png';
import bouquetData from '../../../assets/sprites/bouquet.json';
import { BOUQUET, BOUQUET_AT, bouquetPieces, type Bouquet } from '../../shared/bouquet';
import type { RoomId } from '../../shared/scenes';
import { overlayDepth } from './pieces';

const FRAMES = (bouquetData as { frames: Record<string, number[]> }).frames;

export const preloadBouquet = (load: Phaser.Loader.LoaderPlugin) => load.image('bouquet', bouquetUrl);

type Hooks = { activate: () => void; hover: (on: boolean) => void };

/**
 * The bouquet from the flower shop on the big table at home (plan-2.0.md J28): its vase and stems, each stem open or
 * wilting as the day has it, drawn beside the season's vase and at its depth. Clicked, someone at home says what it is.
 */
export class HomeBouquet {
  private readonly box: Phaser.GameObjects.Container;
  private readonly zone: Phaser.GameObjects.Zone;
  /** What is on the table now, or null. */
  shown: Bouquet | null = null;

  constructor(private scene: Phaser.Scene, room: RoomId, hooks: Hooks) {
    const sheet = scene.textures.get('bouquet');
    for (const [name, [x, y, w, h]] of Object.entries(FRAMES)) if (!sheet.has(name)) sheet.add(name, 0, x, y, w, h);
    this.box = scene.add.container(BOUQUET_AT.x, BOUQUET_AT.y).setDepth(overlayDepth(room, 'season-spring', 1.5)).setVisible(false);
    this.zone = scene.add.zone(BOUQUET_AT.x + 3, BOUQUET_AT.y, BOUQUET.w - 6, BOUQUET.h).setOrigin(0).setDepth(this.box.depth + 0.01)
      .on('pointerdown', () => hooks.activate())
      .on('pointerover', () => hooks.hover(true))
      .on('pointerout', () => hooks.hover(false));
  }

  /** Put a bouquet on the table as it is on `day`, or take it away. */
  set(b: Bouquet | null, day: string) {
    this.shown = b;
    this.box.removeAll(true);
    this.box.setVisible(!!b);
    if (b) for (const p of bouquetPieces(b, day)) this.box.add(this.scene.add.image(p.x, p.y, 'bouquet', p.frame).setOrigin(0));
    if (b) this.zone.setInteractive({ useHandCursor: true });
    else this.zone.disableInteractive();
  }

  /** The keyboard's and the label's place, while there is one. */
  targets(): { id: 'bouquet'; x: number; y: number; w: number; h: number }[] {
    return this.shown ? [{ id: 'bouquet', x: BOUQUET_AT.x + 3, y: BOUQUET_AT.y, w: BOUQUET.w - 6, h: BOUQUET.h }] : [];
  }

  /** What is drawn, for the acceptance scenarios. */
  state() {
    return { shown: !!this.shown, frames: this.box.list.map((o) => (o as Phaser.GameObjects.Image).frame.name) };
  }
}

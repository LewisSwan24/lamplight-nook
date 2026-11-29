import Phaser from 'phaser';
import bouquetUrl from '../../../assets/sprites/bouquet.png';
import bouquetData from '../../../assets/sprites/bouquet.json';
import { BOUQUET, BOUQUET_AT, bouquetPieces, type Bouquet } from '../../shared/bouquet';
import { GIFT_AT } from './layout';
import type { RoomId } from '../../shared/scenes';
import { counterTop, overlayDepth } from './pieces';

const FRAMES = (bouquetData as { frames: Record<string, number[]> }).frames;

export const preloadBouquet = (load: Phaser.Loader.LoaderPlugin) => load.image('bouquet', bouquetUrl);

type Hooks = { activate: () => void; hover: (on: boolean) => void };

/**
 * The bouquet from the flower shop on the big table at home (plan-2.0.md J28): its vase and stems, each stem open or
 * wilting as the day has it, drawn beside the season's vase and at its depth. Clicked, someone at home says what it is.
 * Since J32 also one sent to a neighbour, on their counter (GIFT_AT), and they say how it is doing.
 */
export class HomeBouquet {
  private readonly box: Phaser.GameObjects.Container;
  private readonly zone: Phaser.GameObjects.Zone;
  /** What is on the table now, or null. */
  shown: Bouquet | null = null;
  /** Where it stands in this room. */
  readonly at: { x: number; y: number };

  constructor(private scene: Phaser.Scene, room: RoomId, hooks: Hooks) {
    const sheet = scene.textures.get('bouquet');
    for (const [name, [x, y, w, h]] of Object.entries(FRAMES)) if (!sheet.has(name)) sheet.add(name, 0, x, y, w, h);
    const gift = GIFT_AT[room as keyof typeof GIFT_AT];
    this.at = gift ?? BOUQUET_AT;
    // On a counter it is drawn over the counter, as the cup is.
    const depth = gift ? counterTop(room) + 0.01 : overlayDepth(room, 'season-spring', 1.5);
    this.box = scene.add.container(this.at.x, this.at.y).setDepth(depth).setVisible(false);
    this.zone = scene.add.zone(this.at.x + 3, this.at.y, BOUQUET.w - 6, BOUQUET.h).setOrigin(0).setDepth(this.box.depth + 0.01)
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
    return this.shown ? [{ id: 'bouquet', x: this.at.x + 3, y: this.at.y, w: BOUQUET.w - 6, h: BOUQUET.h }] : [];
  }

  /** What is drawn, for the acceptance scenarios. */
  state() {
    return { shown: !!this.shown, frames: this.box.list.map((o) => (o as Phaser.GameObjects.Image).frame.name) };
  }
}

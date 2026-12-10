import Phaser from 'phaser';
import marketUrl from '../../../assets/sprites/market.png';
import { STALLS, type MarketBuy } from '../../shared/market';
import { KEEPSAKE, KEEPSAKE_AT, marketFrame } from './market';

export const preloadMarket = (load: Phaser.Loader.LoaderPlugin) => load.image('market', marketUrl);

type Hooks = { activate: () => void; hover: (on: boolean) => void };

/**
 * The thing last taken home from the night market (plan-2.0.md J19) on the cafe's bookcase: a paper lantern, a sugar
 * painting, a little book or a stem in a jar. Its label says where it came from.
 */
export class HomeKeepsake {
  private readonly img: Phaser.GameObjects.Image;
  private readonly zone: Phaser.GameObjects.Zone;
  /** What stands there, and what its label says; null with nothing. */
  shown: MarketBuy | null = null;
  text: string | null = null;

  constructor(scene: Phaser.Scene, depth: number, hooks: Hooks) {
    const sheet = scene.textures.get('market');
    for (const id of STALLS) if (!sheet.has(`${id}-keepsake`)) sheet.add(`${id}-keepsake`, 0, ...marketFrame(id, 'keepsake'));
    this.img = scene.add.image(KEEPSAKE_AT.x, KEEPSAKE_AT.y, 'market', `${STALLS[0]}-keepsake`).setOrigin(0).setDepth(depth).setVisible(false);
    this.zone = scene.add.zone(KEEPSAKE_AT.x, KEEPSAKE_AT.y, KEEPSAKE.w, KEEPSAKE.h).setOrigin(0).setDepth(depth + 0.01)
      .on('pointerdown', () => hooks.activate())
      .on('pointerover', () => hooks.hover(true))
      .on('pointerout', () => hooks.hover(false));
  }

  /** Stand the thing on the shelf with its label, or take it away. */
  set(buy: MarketBuy | null, text: string | null) {
    this.shown = buy;
    this.text = buy ? text : null;
    this.img.setVisible(!!buy);
    if (buy) this.img.setFrame(`${buy.stall}-keepsake`);
    if (buy) this.zone.setInteractive({ useHandCursor: true });
    else this.zone.disableInteractive();
  }

  /** The keyboard's and the label's place, while there is one. */
  targets(): { id: 'keepsake'; x: number; y: number; w: number; h: number }[] {
    return this.shown ? [{ id: 'keepsake', ...KEEPSAKE_AT, ...KEEPSAKE }] : [];
  }
}

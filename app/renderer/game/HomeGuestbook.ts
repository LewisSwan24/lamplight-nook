import Phaser from 'phaser';
import guestbookUrl from '../../../assets/sprites/guestbook.png';
import { GUESTBOOK, GUESTBOOK_AT } from './layout';
import { counterTop } from './pieces';

export const preloadGuestbook = (load: Phaser.Loader.LoaderPlugin) => load.image('guestbook', guestbookUrl);

type Hooks = { activate: () => void; hover: (on: boolean) => void };

/**
 * The guestbook lying open on the home shop's counter (plan-2.0.md J47), drawn over the counter as the cup is. Clicked,
 * it opens to the latest day's lines. Only the home shop puts it out; the other of cafe and study keeps it hidden.
 */
export class HomeGuestbook {
  private readonly img: Phaser.GameObjects.Image;
  private readonly zone: Phaser.GameObjects.Zone;
  readonly at: { x: number; y: number };
  shown = false;

  constructor(scene: Phaser.Scene, room: keyof typeof GUESTBOOK_AT, hooks: Hooks) {
    this.at = GUESTBOOK_AT[room];
    const depth = counterTop(room) + 0.01;
    this.img = scene.add.image(this.at.x, this.at.y, 'guestbook').setOrigin(0).setDepth(depth).setVisible(false);
    this.zone = scene.add.zone(this.at.x, this.at.y, GUESTBOOK.w, GUESTBOOK.h).setOrigin(0).setDepth(depth + 0.01)
      .on('pointerdown', () => hooks.activate())
      .on('pointerover', () => hooks.hover(true))
      .on('pointerout', () => hooks.hover(false));
  }

  /** Put the book out on the counter. */
  show() {
    this.shown = true;
    this.img.setVisible(true);
    this.zone.setInteractive({ useHandCursor: true });
  }

  /** The keyboard's and the label's place, while it is out. */
  targets(): { id: 'guestbook'; x: number; y: number; w: number; h: number }[] {
    return this.shown ? [{ id: 'guestbook', ...this.at, ...GUESTBOOK }] : [];
  }
}

import Phaser from 'phaser';
import oldmapUrl from '../../../assets/sprites/oldmap.png';
import oldmapData from '../../../assets/sprites/oldmap.json';

const FRAMES = (oldmapData as { frames: Record<string, number[]> }).frames;
/** On the bookshop's back wall, between the far window and the door. */
export const OLDMAP_WALL = { x: 254, y: 23, w: FRAMES.wall[2], h: FRAMES.wall[3] } as const;

export const preloadOldMap = (load: Phaser.Loader.LoaderPlugin) => load.image('oldmap', oldmapUrl);

type Hooks = { activate: () => void; hover: (on: boolean) => void };

/**
 * Uncle Page's old map in its frame on the bookshop's wall, once it is put together (plan-2.0.md J29). Clicked, the map
 * opens with what each shop was then.
 */
export class OldMapFrame {
  private readonly img: Phaser.GameObjects.Image;
  private readonly zone: Phaser.GameObjects.Zone;
  shown = false;

  constructor(scene: Phaser.Scene, hooks: Hooks) {
    const sheet = scene.textures.get('oldmap');
    const [x, y, w, h] = FRAMES.wall;
    if (!sheet.has('wall')) sheet.add('wall', 0, x, y, w, h);
    const at = OLDMAP_WALL;
    this.img = scene.add.image(at.x, at.y, 'oldmap', 'wall').setOrigin(0).setDepth(0.6).setVisible(false);
    this.zone = scene.add.zone(at.x, at.y, at.w, at.h).setOrigin(0).setDepth(0.65)
      .on('pointerdown', () => hooks.activate())
      .on('pointerover', () => hooks.hover(true))
      .on('pointerout', () => hooks.hover(false));
  }

  set(on: boolean) {
    this.shown = on;
    this.img.setVisible(on);
    if (on) this.zone.setInteractive({ useHandCursor: true });
    else this.zone.disableInteractive();
  }

  targets(): { id: 'oldmap'; x: number; y: number; w: number; h: number }[] {
    const at = OLDMAP_WALL;
    return this.shown ? [{ id: 'oldmap', x: at.x, y: at.y, w: at.w, h: at.h }] : [];
  }
}

import Phaser from 'phaser';

/** On the home shop's back wall, between the side window and what the shop grows (plan-2.1.md K15). */
export const WALL_PICTURE = { x: 226, y: 19, w: 19, h: 16 } as const;
const FRAME = { ink: '#3e2c22', wood: '#a4703f', light: '#c99a5c', mount: '#f6efdf' };

type Hooks = { activate: () => void; hover: (on: boolean) => void };

/**
 * One of the user's own works or pictures in a frame on the home shop's wall. The frame is drawn here, and the picture in
 * it is the whole thing brought down to a few pixels, cut to fill; a click shows it at its real size.
 */
export class WallPicture {
  private readonly img: Phaser.GameObjects.Image;
  private readonly zone: Phaser.GameObjects.Zone;
  private src: string | null = null;
  shown = false;

  constructor(private scene: Phaser.Scene, hooks: Hooks) {
    const at = WALL_PICTURE;
    if (!scene.textures.exists('wall-picture')) scene.textures.createCanvas('wall-picture', at.w, at.h);
    this.img = scene.add.image(at.x, at.y, 'wall-picture').setOrigin(0).setDepth(0.6).setVisible(false);
    this.zone = scene.add.zone(at.x, at.y, at.w, at.h).setOrigin(0).setDepth(0.65)
      .on('pointerdown', () => hooks.activate())
      .on('pointerover', () => hooks.hover(true))
      .on('pointerout', () => hooks.hover(false));
  }

  /** Hang `src` (a data: address), or leave the wall bare. */
  async set(src: string | null) {
    if (src === this.src) return;
    this.src = src;
    this.shown = src !== null;
    if (src === null) {
      this.img.setVisible(false);
      this.zone.disableInteractive();
      return;
    }
    const picture = new Image();
    picture.src = src;
    await picture.decode();
    if (this.src !== src) return;
    const texture = this.scene.textures.get('wall-picture') as Phaser.Textures.CanvasTexture;
    const g = texture.getContext();
    const { w, h } = WALL_PICTURE;
    g.fillStyle = FRAME.ink;
    g.fillRect(0, 0, w, h);
    g.fillStyle = FRAME.wood;
    g.fillRect(1, 1, w - 2, h - 2);
    g.fillStyle = FRAME.light;
    g.fillRect(1, 1, w - 2, 1);
    g.fillStyle = FRAME.mount;
    g.fillRect(2, 2, w - 4, h - 4);
    // Cut to fill, from the top: a page's first screen says most there. Halved again and again, so nothing is skipped over.
    const [iw, ih] = [w - 4, h - 4];
    const cut = Math.min(picture.width / iw, picture.height / ih);
    let [sw, sh] = [Math.max(1, Math.round(iw * cut)), Math.max(1, Math.round(ih * cut))];
    let step = document.createElement('canvas');
    step.width = sw;
    step.height = sh;
    step.getContext('2d')!.drawImage(picture, (picture.width - sw) / 2, 0, sw, sh, 0, 0, sw, sh);
    while (sw / 2 > iw) {
      const next = document.createElement('canvas');
      [next.width, next.height] = [Math.round(sw / 2), Math.round(sh / 2)];
      next.getContext('2d')!.drawImage(step, 0, 0, next.width, next.height);
      [step, sw, sh] = [next, next.width, next.height];
    }
    g.imageSmoothingEnabled = true;
    g.drawImage(step, 0, 0, sw, sh, 2, 2, iw, ih);
    texture.refresh();
    this.img.setVisible(true);
    this.zone.setInteractive({ useHandCursor: true });
  }

  targets(): { id: 'wallpicture'; x: number; y: number; w: number; h: number }[] {
    return this.shown ? [{ id: 'wallpicture', ...WALL_PICTURE }] : [];
  }
}

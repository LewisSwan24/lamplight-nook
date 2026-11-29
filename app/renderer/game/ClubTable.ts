import Phaser from 'phaser';
import type { GuestId } from '../../shared/types';
import { CLUB_SEATS, SEAT_OF } from './bookclub';
import { GUEST_DOOR, GUEST_SPEED } from './guests';
import { walkBetween } from './layout';
import { animKey, facingTowards } from './sprites';

/**
 * The book club round the bookshop's reading table (plan-2.0.md J39): four stools at its ends, always there, and the
 * evening's readers on them. main.ts says who should be sitting; someone new walks in from the front door and sits,
 * someone no longer wanted gets up and goes out. Coming into the shop mid-evening, they are already seated. Each has a
 * bubble for their line and says it again when clicked.
 */

/** How long a line stays up: two seconds and a bit for each character. */
const sayMs = (text: string) => 2_000 + 150 * [...text].length;

type Reader = {
  id: GuestId; seat: number; sprite: Phaser.GameObjects.Sprite; shadow: Phaser.GameObjects.Ellipse;
  tween?: Phaser.Tweens.Tween; speech?: string; said?: string; hovered?: boolean; seated: boolean; going: boolean;
  timer?: Phaser.Time.TimerEvent;
};

type Hooks = {
  openDoor: () => Promise<void>; closeDoor: () => void;
  /** A reader was clicked. */
  activate: (id: GuestId) => void;
  hover: (id: GuestId, on: boolean) => void;
};

export const readerTarget = (id: GuestId) => `reader-${id}` as const;
export const readerOf = (target: string): GuestId | null => (target.startsWith('reader-') ? (target.slice(7) as GuestId) : null);

export class ClubTable {
  private readers: Reader[] = [];
  private stools: Phaser.GameObjects.Image[];
  /** The first word from main.ts places everyone at once: the evening was already under way. */
  private synced = false;

  constructor(private scene: Phaser.Scene, private hooks: Hooks) {
    // A seated reader's frames bring their own chair, so a stool shows only while nobody sits on it.
    this.stools = CLUB_SEATS.map((s) => scene.add.image(s.x, s.y + 1, 'club-stool').setOrigin(0.5, 1).setDepth(s.y - 2));
  }

  /** Who is in, in the order they came: the first `seated` of `ids`. */
  seat(ids: readonly GuestId[], seated: number) {
    const instant = !this.synced;
    this.synced = true;
    const want = ids.slice(0, seated);
    for (const r of this.readers) if (!r.going && !want.includes(r.id)) void this.out(r);
    want.forEach((id, i) => {
      if (!this.readers.some((r) => r.id === id)) void this.in(id, SEAT_OF[i] ?? i, instant);
    });
  }

  /** A reader says a line: the bubble stays up a while, and the line is kept for saying again. */
  say(id: GuestId, text: string) {
    const r = this.readers.find((x) => x.id === id && !x.going);
    if (!r) return;
    r.said = text;
    this.bubble(r, text);
  }

  /** What a clicked reader says: their last line again, or `hello` if they have not spoken yet. */
  again(id: GuestId, hello: string) {
    const r = this.readers.find((x) => x.id === id && !x.going);
    if (r) this.bubble(r, r.said ?? hello);
  }

  private bubble(r: Reader, text: string) {
    r.speech = text;
    r.timer?.remove();
    r.timer = this.scene.time.delayedCall(sayMs(text), () => {
      if (r.speech === text) r.speech = undefined;
    });
  }

  /** Everyone sitting or on their way, for the acceptance scenarios. */
  state(): { id: GuestId; seat: number; seated: boolean; speech: string | null }[] {
    return this.readers.filter((r) => !r.going).map((r) => ({ id: r.id, seat: r.seat, seated: r.seated, speech: r.speech ?? null }));
  }

  update() {
    this.stools.forEach((stool, i) => stool.setVisible(!this.readers.some((r) => r.seat === i && r.seated)));
    for (const r of this.readers) r.shadow.setPosition(r.sprite.x, r.sprite.y - 1).setDepth(r.sprite.depth - 0.5).setAlpha(0.28 * r.sprite.alpha);
  }

  /** Click boxes over the seated readers. */
  targets(): { id: ReturnType<typeof readerTarget>; x: number; y: number; w: number; h: number }[] {
    return this.readers.filter((r) => r.seated && !r.going).map((r) => ({ id: readerTarget(r.id), x: r.sprite.x - 8, y: r.sprite.y - 28, w: 16, h: 28 }));
  }

  /** Name on hover and the bubbles, placed over each reader's head. */
  labels(hovered: string | null, name: (id: GuestId) => string) {
    return this.readers.filter((r) => !r.going || r.speech).flatMap((r) => {
      const top = r.sprite.y - (r.seated ? 26 : 31);
      return [
        ...(r.hovered || hovered === readerTarget(r.id) ? [{ key: `a-club-${r.id}`, text: name(r.id), x: r.sprite.x, y: top, kind: 'actor' as const }] : []),
        ...(r.speech ? [{ key: `b-club-${r.id}`, text: r.speech, x: r.sprite.x, y: top - 1, kind: 'bubble' as const }] : []),
      ];
    });
  }

  private async in(id: GuestId, seat: number, instant: boolean) {
    const s = CLUB_SEATS[seat];
    const sprite = this.scene.add.sprite(instant ? s.x : GUEST_DOOR.x, instant ? s.y : GUEST_DOOR.y - 8, id).setOrigin(0.5, 1).setDepth(s.y);
    const shadow = this.scene.add.ellipse(sprite.x, sprite.y, 11, 4, 0x3b2a1e, 0.28);
    const r: Reader = { id, seat, sprite, shadow, seated: false, going: false };
    this.readers.push(r);
    sprite.setInteractive({ useHandCursor: true, pixelPerfect: true })
      .on('pointerover', () => { r.hovered = true; this.hooks.hover(id, true); })
      .on('pointerout', () => { r.hovered = false; this.hooks.hover(id, false); })
      .on('pointerdown', () => this.hooks.activate(id));
    if (!instant) {
      sprite.setAlpha(0);
      await this.hooks.openDoor();
      sprite.play(animKey(id, 'walk', 'down'), true);
      await new Promise<void>((done) => this.scene.tweens.add({ targets: sprite, y: GUEST_DOOR.y, alpha: 1, duration: 420, onComplete: () => done() }));
      this.hooks.closeDoor();
      await this.walk(r, walkBetween({ x: sprite.x, y: sprite.y }, s, 'bookshop'));
      if (r.going) return;
      sprite.setPosition(s.x, s.y);
    }
    r.seated = true;
    sprite.setDepth(s.y);
    sprite.play(animKey(id, 'sit', s.facing), true);
  }

  private async out(r: Reader) {
    r.going = true;
    r.seated = false;
    r.tween?.stop();
    await this.walk(r, walkBetween({ x: r.sprite.x, y: r.sprite.y }, GUEST_DOOR, 'bookshop'));
    await this.hooks.openDoor();
    r.sprite.play(animKey(r.id, 'walk', 'up'), true);
    await new Promise<void>((done) => this.scene.tweens.add({ targets: r.sprite, y: GUEST_DOOR.y - 8, alpha: 0, duration: 420, onComplete: () => done() }));
    this.hooks.closeDoor();
    r.timer?.remove();
    r.sprite.destroy();
    r.shadow.destroy();
    this.readers = this.readers.filter((x) => x !== r);
  }

  private walk(r: Reader, points: { x: number; y: number }[]): Promise<void> {
    const going = r.going;
    return points.reduce((done, to) => done.then(() => new Promise<void>((next) => {
      const from = { x: r.sprite.x, y: r.sprite.y };
      const dist = Math.hypot(to.x - from.x, to.y - from.y);
      // Sent home part way in: stop walking to the stool.
      if (dist < 1 || r.going !== going) return next();
      r.sprite.play(animKey(r.id, 'walk', facingTowards(from, to)), true);
      r.tween = this.scene.tweens.add({
        targets: r.sprite, x: to.x, y: to.y, duration: (dist / GUEST_SPEED) * 1000,
        onUpdate: () => r.sprite.setDepth(r.sprite.y), onComplete: () => next(), onStop: () => next(),
      });
    })), Promise.resolve());
  }
}

import Phaser from 'phaser';
import shopDogUrl from '../../../assets/sprites/shop-dog.png';
import pigeonUrl from '../../../assets/sprites/pigeon.png';
import fishbowlUrl from '../../../assets/sprites/fishbowl.png';
import hedgehogUrl from '../../../assets/sprites/hedgehog.png';
import tortoiseUrl from '../../../assets/sprites/tortoise.png';
import type { Season } from '../../shared/growth';
import type { Period } from './daytime';
import {
  BUN_MAT, BURR_DOOR, BURR_SAUCER, BURR_WALK_MS, FOLIO_WALK, PET_FPS, PET_FRAMES, PET_SHEETS, PET_SPOTS, STAMP_FLY_MS, STAMP_SIT_MS, petAt, stampNext,
  type PetId, type PetPose,
} from './shoppets';
import type { Sky } from './weather';

const URLS: Record<PetId, string> = { bun: shopDogUrl, stamp: pigeonUrl, cinnabar: fishbowlUrl, burr: hedgehogUrl, folio: tortoiseUrl };
/** Bun on the floor sorts among the people by its feet; Stamp and the bowl are up on the wall with the windows. */
const WALL_DEPTH = 1.5;

/** Load a pet's sheet into a room that has one. */
export function preloadPet(load: Phaser.Loader.LoaderPlugin, pet: PetId) {
  const s = PET_SHEETS[pet];
  load.spritesheet(s.key, URLS[pet], { frameWidth: s.w, frameHeight: s.h });
}

/**
 * One of the street shops' animals (plan-1.9.md I3), acted out from game/shoppets.ts: Bun by the counter or asleep on
 * the mat, Stamp between the sill and the letter rack, Cinnabar going round the bowl. A click (or Enter) gets a bark,
 * a flight or a dash, never a word.
 */
export class ShopPet {
  readonly sprite: Phaser.GameObjects.Sprite;
  private spot: string;
  private sky: Sky = 'clear';
  private period: Period = 'day';
  private season?: Season;
  /** What Burr or Folio is doing now (J27); Burr comes in and goes out on foot when this changes. */
  private pose: PetPose;
  /** Burr walking in or out, or Folio along the floor. */
  private walk?: Phaser.Tweens.Tween;
  private stroll?: Phaser.Time.TimerEvent;
  /** Told the hour at least once: before that the room is still being built, and Burr is simply where it belongs. */
  private told = false;
  /** Barking, looking up or in the air: what it does next waits. */
  private busy = false;
  private flight?: Phaser.Time.TimerEvent;

  constructor(private scene: Phaser.Scene, readonly pet: PetId, private reduced: () => boolean, onClick: () => void) {
    const s = PET_SHEETS[pet];
    for (const [name, frames] of Object.entries(PET_FRAMES[pet])) {
      const key = this.key(name);
      if (!scene.anims.exists(key)) {
        scene.anims.create({ key, frames: scene.anims.generateFrameNumbers(s.key, { frames: [...frames] }), frameRate: PET_FPS[name as keyof typeof PET_FPS], repeat: -1 });
      }
    }
    if (pet === 'bun') {
      scene.add.rectangle(BUN_MAT.x, BUN_MAT.y, BUN_MAT.w, BUN_MAT.h, 0x9c4a3c).setOrigin(0).setDepth(1.2).setStrokeStyle(1, 0x6e2f28);
    }
    // Fern's saucer by the buckets, there whether Burr is or not.
    if (pet === 'burr') scene.add.ellipse(BURR_SAUCER.x, BURR_SAUCER.y, BURR_SAUCER.w, BURR_SAUCER.h, 0xd9e6ea).setStrokeStyle(1, 0x8aa0a8).setDepth(BURR_SAUCER.y - 1);
    const start = petAt(pet, 'day', 'clear');
    this.spot = start.spot;
    this.pose = start.pose;
    const at = this.place(start.spot);
    this.sprite = scene.add.sprite(at.x, at.y, s.key, 0).setOrigin(0.5, 1);
    this.sprite.setInteractive({ useHandCursor: true, pixelPerfect: true }).on('pointerdown', onClick);
    this.settle();
  }

  private key(anim: string) {
    return `pet-${this.pet}-${anim}`;
  }

  private place(spot: string): { x: number; y: number } {
    return (PET_SPOTS[this.pet] as Record<string, { x: number; y: number }>)[spot];
  }

  /** The hour, the weather or the season changed: where it should be now, at once (Burr walks in or out). */
  setOutdoors(sky: Sky, period: Period, season?: Season) {
    this.sky = sky;
    this.period = period;
    if (season) this.season = season;
    const first = !this.told;
    this.told = true;
    if (this.pet === 'burr' || this.pet === 'folio') return this.riverSettle(first);
    if (this.busy) return;
    const now = petAt(this.pet, period, sky);
    // Stamp may be up on the rack on a dry day; wet or dark, back to the sill.
    if (this.pet !== 'stamp' || stampNext('rack', period, sky) === 'sill' && this.spot !== 'sill') this.spot = now.spot;
    this.settle();
  }

  /** Stand (or lie, or swim) at its spot, playing what fits the moment. */
  private settle() {
    const at = this.place(this.spot);
    if (this.pet === 'burr' || this.pet === 'folio') return this.riverSettle();
    this.sprite.setPosition(at.x, at.y).setDepth(this.pet === 'bun' ? at.y : WALL_DEPTH);
    if (this.pet === 'bun') this.sprite.play(this.key('lie'), true);
    if (this.pet === 'cinnabar') this.sprite.play(this.key('swim'), true);
    if (this.pet === 'stamp') {
      this.sprite.play(this.key(this.spot === 'sill' ? 'sitLeft' : 'sitRight'), true);
      // Asleep on the sill at night: still.
      if (this.period === 'night') this.sprite.anims.pause();
      else this.sprite.anims.resume();
      this.planFlight();
    }
  }

  /** Stamp sits a while, then flies to the other perch, as long as it is dry and light. */
  private planFlight() {
    this.flight?.remove();
    if (stampNext(this.spot as 'sill' | 'rack', this.period, this.sky) === this.spot) return;
    const [lo, hi] = STAMP_SIT_MS;
    this.flight = this.scene.time.delayedCall(lo + Math.random() * (hi - lo), () => this.fly());
  }

  /** Over to the other perch, in an arc. */
  private fly() {
    const to = stampNext(this.spot as 'sill' | 'rack', this.period, this.sky);
    if (to === this.spot || this.busy) return this.planFlight();
    const from = this.place(this.spot);
    const end = this.place(to);
    this.spot = to;
    if (this.reduced()) return this.settle();
    this.busy = true;
    this.sprite.anims.resume();
    this.sprite.play(this.key(end.x < from.x ? 'flyLeft' : 'flyRight'), true);
    const tween = { t: 0 };
    this.scene.tweens.add({
      targets: tween, t: 1, duration: STAMP_FLY_MS, ease: 'Sine.easeInOut',
      onUpdate: () => this.sprite.setPosition(from.x + (end.x - from.x) * tween.t, from.y + (end.y - from.y) * tween.t - Math.sin(tween.t * Math.PI) * 12),
      onComplete: () => { this.busy = false; this.settle(); },
    });
  }

  /**
   * Burr and Folio (plan-2.0.md J27). Burr eats at the saucer from dusk through the night and is not here otherwise;
   * when that changes with the room on screen it walks in from the shop door, or back out to it. Folio walks the floor
   * by day, slowly and with rests, is tucked in at night, and sleeps the winter in its box.
   */
  private riverSettle(first = false) {
    const now = petAt(this.pet, this.period, this.sky, this.season);
    const was = this.pose;
    this.pose = now.pose;
    this.spot = now.spot;
    if (this.pet === 'burr') {
      if (was === now.pose && this.walk) return;
      this.walk?.stop();
      this.walk = undefined;
      const at = this.place('saucer');
      if (now.pose === 'away') {
        if (first || was === 'away' || this.reduced() || !this.sprite.visible) return void this.sprite.setVisible(false);
        return this.walkTo(BURR_DOOR.x, BURR_DOOR.y, BURR_WALK_MS, () => this.sprite.setVisible(false));
      }
      if (!first && was === 'away' && !this.reduced()) {
        this.sprite.setPosition(BURR_DOOR.x, BURR_DOOR.y).setVisible(true);
        return this.walkTo(at.x, at.y, BURR_WALK_MS, () => this.eat());
      }
      this.sprite.setPosition(at.x, at.y).setVisible(true);
      return this.eat();
    }
    // Folio.
    this.stroll?.remove();
    this.walk?.stop();
    this.walk = undefined;
    if (now.pose === 'hibernate') {
      const box = this.place('box');
      this.sprite.setPosition(box.x, box.y).setDepth(box.y).setFlipX(false);
      return void this.sprite.play(this.key('box'), true);
    }
    // Out of the box, it starts from where it rests.
    if (was === 'hibernate' || this.sprite.x < FOLIO_WALK.from) this.sprite.setPosition(FOLIO_WALK.from, FOLIO_WALK.y);
    this.sprite.setDepth(this.sprite.y).play(this.key('tucked'), true);
    if (now.pose === 'stroll') this.planStroll();
  }

  private eat() {
    this.sprite.setFlipX(false).setDepth(this.sprite.y).play(this.key('eat'), true);
  }

  /** Walk on the floor to x, y, facing the way it goes (the pictures face left). */
  private walkTo(x: number, y: number, ms: number, then: () => void) {
    this.sprite.setFlipX(x > this.sprite.x).play(this.key('walk'), true);
    this.walk = this.scene.tweens.add({
      targets: this.sprite, x, y, duration: ms,
      onUpdate: () => this.sprite.setDepth(this.sprite.y),
      onComplete: () => { this.walk = undefined; then(); },
    });
  }

  /** Folio rests a while, then walks to the other end of its stretch of floor. With reduced motion it stays put. */
  private planStroll() {
    if (this.reduced()) return;
    const [lo, hi] = FOLIO_WALK.restMs;
    this.stroll = this.scene.time.delayedCall(lo + Math.random() * (hi - lo), () => this.strollOn());
  }

  /** Over to the other end now (also for the acceptance scenarios, so they need not wait out a rest). */
  strollOn() {
    this.stroll?.remove();
    if (this.busy || this.pose !== 'stroll' || this.walk) return this.planStroll();
    const to = this.sprite.x < (FOLIO_WALK.from + FOLIO_WALK.to) / 2 ? FOLIO_WALK.to : FOLIO_WALK.from;
    this.walkTo(to, FOLIO_WALK.y, FOLIO_WALK.ms, () => {
      this.sprite.play(this.key('tucked'), true);
      this.planStroll();
    });
  }

  /** Burr is out of sight by day and all winter: nothing to click then. */
  get shown() {
    return this.sprite.visible;
  }

  /** Someone came in at the door: Bun lifts its head for a moment. */
  noticeDoor() {
    if (this.pet !== 'bun' || this.busy || this.period === 'night') return;
    this.for(1400, 'look');
  }

  /** Play one animation for a while, then back to the usual. */
  private for(ms: number, anim: string) {
    this.busy = true;
    this.sprite.play(this.key(anim), true);
    this.scene.time.delayedCall(ms, () => {
      this.busy = false;
      if (this.pet === 'burr') return this.eat();
      if (this.pet === 'folio') return this.riverSettle();
      this.settle();
    });
  }

  /**
   * Clicked: Bun barks (or, asleep, looks up), Stamp takes off or flutters, Cinnabar darts round the bowl, Burr curls
   * into a ball and Folio pulls its head in and peeks out again, stopping where it is; asleep in its box, nothing.
   */
  poke() {
    if (this.busy) return;
    if (this.pet === 'burr') return this.sprite.visible && !this.walk ? this.for(1500, 'curl') : undefined;
    if (this.pet === 'folio') {
      if (this.pose === 'hibernate') return;
      this.walk?.stop();
      this.walk = undefined;
      return this.for(1700, 'peek');
    }
    if (this.pet === 'bun') return this.for(1200, this.period === 'night' ? 'look' : 'bark');
    if (this.pet === 'cinnabar') {
      this.sprite.anims.timeScale = 3;
      this.busy = true;
      this.scene.time.delayedCall(1200, () => { this.sprite.anims.timeScale = 1; this.busy = false; });
      return;
    }
    if (stampNext(this.spot as 'sill' | 'rack', this.period, this.sky) !== this.spot) return this.fly();
    // Wet or dark: a flutter where it sits.
    this.busy = true;
    this.sprite.anims.resume();
    this.sprite.play(this.key(this.spot === 'sill' ? 'flyLeft' : 'flyRight'), true);
    const y = this.sprite.y;
    const back = () => { this.busy = false; this.settle(); };
    if (this.reduced()) return void this.scene.time.delayedCall(600, back);
    this.scene.tweens.add({ targets: this.sprite, y: y - 5, duration: 260, yoyo: true, onComplete: back });
  }

  /** Where to click, for the keyboard hotspots. */
  bounds() {
    const b = this.sprite.getBounds();
    return { x: b.x, y: b.y, w: b.width, h: b.height };
  }

  /** What it is doing, for the acceptance scenarios. */
  state() {
    return {
      pet: this.pet, spot: this.spot, anim: this.sprite.anims.currentAnim?.key ?? '', playing: this.sprite.anims.isPlaying, x: this.sprite.x, y: this.sprite.y,
      busy: this.busy, fast: this.sprite.anims.timeScale > 1, pose: this.pose, shown: this.sprite.visible, walking: !!this.walk, flipped: this.sprite.flipX,
    };
  }
}

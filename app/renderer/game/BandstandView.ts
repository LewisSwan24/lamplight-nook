import Phaser from 'phaser';
import standUrl from '../../../assets/sprites/bandstand.png';
import thingsUrl from '../../../assets/sprites/band-things.png';
import data from '../../../assets/sprites/bandstand.json';
import { BAND, type BandLook } from '../../shared/bandstand';
import type { Period } from './daytime';
import { animKey } from './sprites';
import { RIVER } from './town';

const SHEET = data as unknown as { w: number; h: number; stages: string[]; floor: number; things: Record<string, [number, number, number, number]> };
/** Where the stage stands on the river street's own picture: on the grass behind the bench, its foot at the kerb. */
export const BANDSTAND = { x: 584, y: 60, w: SHEET.w, h: SHEET.h } as const;
/** Each player's place on the boards, from the stage's left; what they hold, and where it is from their feet. */
const PLACES: Record<(typeof BAND)[number], { x: number; thing: string; dx: number; dy: number }> = {
  florist: { x: 19, thing: 'accordion', dx: 0, dy: -8 },
  mechanic: { x: 44, thing: 'drums', dx: 0, dy: 1 },
  student: { x: 68, thing: 'harmonica', dx: 0, dy: -12 },
  postman: { x: 82, thing: 'horn', dx: -5, dy: -11 },
};
/** A bob a beat, and how far; the notes that rise from the roof while they play. */
const BOB_MS = 540;
const NOTE_EVERY_MS = 1100;
const NOTE = { rise: 22, ms: 2400, colours: ['#fbf4e6', '#f0c987', '#9cc7b8'] };

export function preloadBandstand(load: Phaser.Loader.LoaderPlugin) {
  load.spritesheet('bandstand', standUrl, { frameWidth: SHEET.w, frameHeight: SHEET.h });
  load.image('band-things', thingsUrl);
}

/**
 * The little stage by the river (plan-2.1.md K6), in the look the second year's story has built it to, its lamps lit
 * after dark; and on a concert evening the four who play, each with their instrument, moving to the beat while a tune
 * lasts. With less motion asked for they stand still and no notes rise.
 */
export class BandstandView {
  private readonly image: Phaser.GameObjects.Image;
  private readonly lights: Phaser.GameObjects.Image;
  private readonly players: { who: (typeof BAND)[number]; person: Phaser.GameObjects.Sprite; thing: Phaser.GameObjects.Image }[];
  private look: BandLook = 'none';
  private noteAt = 0;
  on = false;

  constructor(private scene: Phaser.Scene, private depth: { stand: number; glow: number }) {
    const x = RIVER.x + BANDSTAND.x;
    this.image = scene.add.image(x, BANDSTAND.y, 'bandstand', 0).setOrigin(0).setDepth(depth.stand).setVisible(false);
    this.lights = scene.add.image(x, BANDSTAND.y, 'bandstand', SHEET.stages.indexOf('lights')).setOrigin(0).setDepth(depth.glow).setVisible(false);
    const sheet = scene.textures.get('band-things');
    for (const [name, rect] of Object.entries(SHEET.things)) if (!sheet.has(name)) sheet.add(name, 0, ...rect);
    this.players = BAND.map((who, i) => {
      const at = PLACES[who];
      const y = BANDSTAND.y + SHEET.floor;
      return {
        who,
        person: scene.add.sprite(x + at.x, y, who).setOrigin(0.5, 1).setDepth(depth.stand + 0.001 + i / 10_000).setVisible(false),
        thing: scene.add.image(x + at.x + at.dx, y + at.dy, 'band-things', at.thing).setOrigin(0.5, 1).setDepth(depth.stand + 0.002 + i / 10_000).setVisible(false),
      };
    });
  }

  /** Show the stage built so far, its lamps on if it has them and it is dark. */
  set(look: BandLook, period: Period) {
    this.look = look;
    this.image.setVisible(look !== 'none');
    if (look !== 'none') this.image.setFrame(SHEET.stages.indexOf(look));
    this.lights.setVisible((look === 'lamps' || look === 'open') && (period === 'dusk' || period === 'night'));
  }

  /** The band on the boards or not; `away` are those busy elsewhere on the street, whose place is empty. */
  setBand(on: boolean, away: readonly string[]) {
    this.on = on;
    for (const p of this.players) {
      const here = on && !away.includes(p.who);
      p.person.setVisible(here);
      p.thing.setVisible(here || (on && p.who === 'mechanic'));
      if (here) p.person.play(animKey(p.who, 'idle', 'down'), true);
    }
  }

  /** `playing`: a tune is under way, not the page being turned. */
  update(now: number, playing: boolean, calm: boolean) {
    if (!this.on) return;
    const y = BANDSTAND.y + SHEET.floor;
    const move = playing && !calm;
    for (const [i, p] of this.players.entries()) {
      const at = PLACES[p.who];
      const up = move && Math.floor(now / BOB_MS + i / 2) % 2 ? -1 : 0;
      if (p.who !== 'mechanic') p.thing.setY(y + at.dy + up);
      p.person.setY(y + (p.who === 'mechanic' ? up : 0));
      if (p.who === 'florist') p.thing.setFrame(move && up ? 'accordion-in' : 'accordion');
    }
    if (!move || now - this.noteAt < NOTE_EVERY_MS) return;
    this.noteAt = now;
    const from = this.players[Math.floor(Math.random() * this.players.length)];
    const note = this.scene.add.text(from.person.x + Phaser.Math.Between(-6, 6), BANDSTAND.y + 14, Math.random() < 0.5 ? '\u266A' : '\u266B', { fontSize: '10px', color: NOTE.colours[Phaser.Math.Between(0, NOTE.colours.length - 1)] })
      .setOrigin(0.5, 1).setDepth(this.depth.glow + 1);
    this.scene.tweens.add({ targets: note, y: note.y - NOTE.rise, x: note.x + Phaser.Math.Between(-8, 8), alpha: 0, duration: NOTE.ms, onComplete: () => note.destroy() });
  }

  /** For the scenarios. */
  seen() {
    return { look: this.image.visible ? this.look : null, lights: this.lights.visible, players: this.players.filter((p) => p.person.visible).map((p) => p.who) };
  }
}

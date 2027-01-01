import { describe, expect, it } from 'vitest';
import { objectBoxes } from '../app/renderer/game/objects';
import { DECOR_SHOPS, FULL_ROOMS, roomDecor, roomSeason } from '../app/renderer/game/streetdecor';
import { HOLIDAYS, SEASONS } from '../app/renderer/game/weather';
import { PLACES } from '../app/shared/places';
import type { RoomId } from '../app/shared/scenes';
import { readPng } from './png';

/** Nothing put up for a festival or a season hangs over what one can click in the clinic, the school and the counting house. */
describe('festivals and seasons in the rooms with full walls', () => {
  const sheet = readPng('assets/sprites/rooms-decor.png');
  const whens = [...HOLIDAYS, ...SEASONS];
  /** What the tree and the pumpkins have always stood before, the sign on the door, and the windows for the weather. */
  const FREE = ['frontdoor', 'plant2', 'lamp'];
  const covered = (room: RoomId, alpha: (x: number, y: number) => number, free: readonly string[]) =>
    objectBoxes(room).filter((b) => !free.includes(b.id)).filter((b) => {
      for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) if (alpha(x, y) > 0) return true;
      return false;
    }).map((b) => b.id);

  it.each(FULL_ROOMS)('%s: each festival and each season has its own frame, clear of every thing there', (room) => {
    const row = FULL_ROOMS.indexOf(room);
    whens.forEach((when, col) => {
      const at = (x: number, y: number) => sheet.at(col * 320 + x, row * 180 + y).alpha;
      expect(covered(room, at, FREE), `${room} ${when}`).toEqual([]);
      let drawn = 0;
      for (let y = 0; y < 180; y++) for (let x = 0; x < 320; x++) if (at(x, y)) drawn++;
      expect(drawn, `${room} ${when}`).toBeGreaterThan(100);
    });
    for (const h of HOLIDAYS) expect(roomDecor(room, h)).toEqual({ key: 'rooms-decor', frame: `${room}-${h}` });
    for (const s of SEASONS) expect(roomSeason(room, s)).toEqual({ key: 'rooms-decor', frame: `${room}-${s}` });
    expect(roomSeason('bakery', 'spring')).toEqual({ key: 'season-spring' });
  });

  it.each(FULL_ROOMS)('%s: nor do the weather’s touches cover a thing a tool lives in', (room) => {
    for (const sky of ['rain', 'snow', 'leaves', 'petals', 'fog', 'wind', 'storm']) {
      const touch = readPng(`assets/sprites/weather-${sky}.png`);
      const hit = covered(room, (x, y) => touch.at(x, y).alpha, []);
      expect(hit.filter((id) => id in PLACES[room]), `${room} ${sky}`).toEqual([]);
    }
  });

  const shops = readPng('assets/sprites/shops-decor.png');
  it.each(DECOR_SHOPS)('%s: no festival hangs over the telephone or a thing a tool lives in', (room) => {
    const row = DECOR_SHOPS.indexOf(room);
    HOLIDAYS.forEach((h, col) => {
      const hit = covered(room, (x, y) => shops.at(col * 320 + x, row * 180 + y).alpha, FREE);
      expect(hit.filter((id) => id === 'clock' || id in PLACES[room]), `${room} ${h}`).toEqual([]);
    });
  });
});

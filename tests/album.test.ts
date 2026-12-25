import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MemoryStore } from '../app/main/memory';
import { addPhoto, ALBUM_RECENT_DAYS, photoFile, photosDue, readAlbum, type Photo } from '../app/shared/album';
import { chronicle, CHRONICLE_PARTS, type ChronicleInput } from '../app/shared/chronicle';
import { emptyTown, TOWN_MOVE } from '../app/shared/town';
import en from '../locales/en.json';
import zh from '../locales/zh-CN.json';

// plan-2.0.md J23: the album in the town's record. The day a chapter of the year is told, a festival comes or
// something new grows, a small picture of the street is taken the next time you are out there, kept on this computer,
// and the record has a page of them.

const input = (town = emptyTown(), grown: ChronicleInput['shop']['grown'] = []): ChronicleInput =>
  ({ shop: { done: 0, grown, told: [TOWN_MOVE], town }, postcards: [] });

describe('the album', () => {
  it('owes a picture for each chapter, festival and thing grown in the last few days that has none', () => {
    const town = { ...emptyTown(), year: [{ day: '2027-03-01', done: 0 }, { day: '2027-03-09', done: 4 }], holidays: [{ id: 'lantern' as const, date: '2027-03-08' }] };
    const due = photosDue(chronicle(input(town, [{ id: 'plant', date: '2027-03-10' }])), [], '2027-03-10');
    expect(due.map((d) => d.id).sort()).toEqual(['lantern', 'plant', 'year-2']);
    // Long ago: no picture owed. Taken already: none either.
    expect(due.find((d) => d.id === 'year-1')).toBeUndefined();
    expect(ALBUM_RECENT_DAYS).toBeGreaterThanOrEqual(2);
    const taken: Photo[] = [{ day: '2027-03-10', part: 'year', id: 'year-2' }];
    expect(photosDue(chronicle(input(town, [{ id: 'plant', date: '2027-03-10' }])), taken, '2027-03-10').map((d) => d.id).sort()).toEqual(['lantern', 'plant']);
  });

  it('keeps one picture a thing, and only sound ones', () => {
    const p: Photo = { day: '2027-03-10', part: 'holidays', id: 'lantern' };
    const one = addPhoto([], p)!;
    expect(one).toEqual([p]);
    expect(addPhoto(one, { ...p, day: '2027-03-11' })).toBeNull();
    expect(addPhoto([], { ...p, id: '../evil' })).toBeNull();
    expect(addPhoto([], { ...p, day: 'yesterday' })).toBeNull();
    expect(addPhoto([], { ...p, part: 'fish' as Photo['part'] })).toBeNull();
    expect(readAlbum([p, { day: 1 }, null, { ...p, id: 'a/b' }])).toEqual([p]);
    expect(photoFile(p)).toBe('2027-03-10-holidays-lantern.png');
  });

  it('is a page of the record near the end, before the year in review (J24), newest first', () => {
    expect(CHRONICLE_PARTS.slice(-3)).toEqual(['album', 'concerts', 'review']);
    const album: Photo[] = [{ day: '2027-03-01', part: 'year', id: 'year-1' }, { day: '2027-03-09', part: 'grown', id: 'plant' }];
    const page = chronicle(input({ ...emptyTown(), album })).find((p) => p.id === 'album')!;
    expect(page.entries.map((e) => e.id)).toEqual(['plant', 'year-1']);
    expect(page.entries[0]).toMatchObject({ date: '2027-03-09', who: 'grown' });
  });

  it('saves the picture beside the save file, and lists it', () => {
    const dir = mkdtempSync(join(tmpdir(), 'album-'));
    const store = new MemoryStore(join(dir, 'memory.json'));
    const png = Buffer.from('89504e470d0a1a0a', 'hex');
    const p: Photo = { day: '2027-03-10', part: 'year', id: 'year-2' };
    expect(store.savePhoto(p, png.toString('base64'))).toEqual([p]);
    expect(readFileSync(join(dir, 'album', photoFile(p)))).toEqual(png);
    expect(store.savePhoto(p, png.toString('base64'))).toBeNull();
    expect(store.readPhoto(photoFile(p))).toBe(`data:image/png;base64,${png.toString('base64')}`);
    expect(store.readPhoto('../memory.json')).toBeNull();
    expect(existsSync(join(dir, 'album', 'nothing.png'))).toBe(false);
    expect(new MemoryStore(join(dir, 'memory.json')).shopState().town?.album).toEqual([p]);
  });

  it('has its words in both languages', () => {
    for (const L of [en, zh]) {
      const C = L.ui.chronicle as unknown as { parts: Record<string, string>; hints: Record<string, string>; album: Record<string, string> };
      expect(C.parts.album).toBeTruthy();
      expect(C.hints.album).toBeTruthy();
      for (const k of ['taken', 'year', 'alt']) expect(C.album[k], k).toBeTruthy();
    }
  });
});

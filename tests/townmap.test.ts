import { describe, expect, it } from 'vitest';
import { LOCALES } from '../app/shared/i18n';
import { DOCK_AT } from '../app/renderer/game/riverside';
import { doorOf, RIVER } from '../app/renderer/game/town';
import { townMap, travelMs } from '../app/renderer/game/townmap';
import { TOOL_ICONS } from '../app/renderer/ui/tool-icons';

// plan-2.0.md J16: a map of the town on a card, the two streets with every shop on them in order, who is in each and
// who is out on the street by which door, and where you are. A shop's name takes the view there along the street.

const shop = (map: ReturnType<typeof townMap>, id: string) => map.flatMap((s) => s.shops).find((s) => s.id === id)!;

describe('the town map', () => {
  it('has the two streets, the first above the river street, each shop in its order along it', () => {
    const map = townMap({ inside: {}, out: [], here: { room: 'cafe' } });
    expect(map.map((s) => s.id)).toEqual(['main', 'river']);
    expect(map[0].shops.map((s) => s.id)).toEqual(['cafe', 'study', 'print', 'studio', 'workshop', 'bakery', 'post']);
    expect(map[1].shops.map((s) => s.id)).toEqual(['flowershop', 'bookshop', 'clinic', 'school', 'countinghouse']);
  });

  it('says who is in each shop, and marks where you are', () => {
    const map = townMap({ inside: { cafe: ['adeng', 'cat'], flowershop: ['fangjie'] }, out: [], here: { room: 'cafe' } });
    expect(shop(map, 'cafe').inside).toEqual(['adeng', 'cat']);
    expect(shop(map, 'flowershop').inside).toEqual(['fangjie']);
    expect(shop(map, 'study').inside).toEqual([]);
    expect(map.flatMap((s) => s.shops).filter((s) => s.here).map((s) => s.id)).toEqual(['cafe']);
    // Out on the street, you are at the door nearest the middle of the view.
    const out = townMap({ inside: {}, out: [], here: { x: doorOf('bookshop').x + 5 } });
    expect(out.flatMap((s) => s.shops).filter((s) => s.here).map((s) => s.id)).toEqual(['bookshop']);
  });

  it('puts whoever is out on the street by the nearest door on their street, on the bridge, or on the dock', () => {
    const map = townMap({
      inside: {},
      out: [
        { who: 'xiaoju', x: doorOf('bakery').x + 10 },
        { who: 'granny', x: doorOf('bookshop').x - 30 },
        { who: 'mechanic', x: RIVER.bridge.x + 50 },
        { who: 'angler', x: RIVER.x + DOCK_AT.x + 20 },
      ],
      here: { room: 'cafe' },
    });
    expect(shop(map, 'bakery').door).toEqual(['xiaoju']);
    expect(shop(map, 'bookshop').door).toEqual(['granny']);
    expect(map[0].bridge).toEqual(['mechanic']);
    expect(map[1].dock).toEqual(['angler']);
    expect(map.flatMap((s) => s.shops).flatMap((s) => s.door)).toHaveLength(2);
  });

  it('walks the view along the street quickly when near, at most two seconds when far', () => {
    expect(travelMs(500, 500)).toBe(0);
    expect(travelMs(500, 520)).toBeGreaterThan(0);
    expect(travelMs(0, 2000)).toBe(2000);
    expect(travelMs(0, 200)).toBeLessThan(travelMs(0, 600));
  });

  it('has a button with a map on it, and its words in both languages', () => {
    expect(TOOL_ICONS).toContain('map');
    for (const [lang, S] of Object.entries(LOCALES)) {
      const M = (S.ui as Record<string, unknown>).map as Record<string, unknown>;
      for (const k of ['title', 'button', 'hint', 'here', 'nobody', 'door', 'bridge', 'dock', 'angler']) expect(M?.[k], `${lang} map.${k}`).toBeTruthy();
      expect((M.streets as Record<string, string>).main && (M.streets as Record<string, string>).river, `${lang} map.streets`).toBeTruthy();
    }
  });
});

import { expect, it, vi } from 'vitest';

vi.mock('electron', () => ({ nativeImage: {}, BrowserWindow: class {}, session: {} }));
const { longScale, MOST_HIGH, piecesOf, sizeSaid } = await import('../app/main/print');

it('a long page is in its picture to the last line, in pieces that meet', () => {
  for (const [w, h] of [[540, 900], [540, 13_786], [540, 16_001], [390, 31_234], [1400, MOST_HIGH]]) {
    const scale = longScale(w, h);
    const parts = piecesOf(h, scale);
    expect(parts[0].y).toBe(0);
    parts.forEach((p, i) => {
      expect(p.height * scale).toBeLessThanOrEqual(16_000);
      expect(p.y + p.height).toBe(parts[i + 1]?.y ?? h);
      // Where two meet there is no half of a pixel.
      if (i) expect(Math.abs(p.y * scale - Math.round(p.y * scale))).toBeLessThan(1e-6);
    });
  }
  expect(longScale(540, 900)).toBe(2);
  // An album of forty photos can still be read.
  expect(longScale(540, 18_000)).toBeGreaterThanOrEqual(2);
  expect(longScale(540, 40_000)).toBe(1);
});

it('a page that says it is endless is drawn only so far', () => {
  expect(sizeSaid([540, 1e12], 540)).toEqual([540, MOST_HIGH]);
  for (const odd of [[NaN, -3], ['x', Infinity], null, undefined, {}]) expect(sizeSaid(odd, 540)).toEqual([540, 540]);
  expect(piecesOf(MOST_HIGH, longScale(540, MOST_HIGH)).length).toBeLessThanOrEqual(4);
});

/** A picture printed larger than the paper there is (plan-2.1.md K344): over how many sheets, and what is on each. Millimetres. Pure. */
export const SHEET_SIZES = { a4: [210, 297], a3: [297, 420] } as const satisfies Record<string, readonly [number, number]>;
export type SheetSize = keyof typeof SHEET_SIZES;
/** What a printer leaves white at the edge, and what two sheets have in common to be glued on. */
export const [EDGE, LAP] = [8, 10];
export type Poster = { /** The sheet as it lies. */ w: number; h: number; cols: number; rows: number; /** How large it comes out. */ wide: number; high: number; /** What each sheet shows, from its top left. */ at: { col: number; row: number; x: number; y: number }[] };

/** `across` sheets to the width of a picture that is `ratio` times as wide as it is high, on paper upright or lying, whichever wastes less. */
export function posterOf(ratio: number, across: number, size: SheetSize): Poster {
  const [a, b] = SHEET_SIZES[size];
  const tries = ([[a, b], [b, a]] as const).map(([w, h]) => {
    const [iw, ih] = [w - 2 * EDGE, h - 2 * EDGE];
    const wide = across * (iw - LAP) + LAP;
    const high = wide / ratio;
    const rows = Math.max(1, Math.ceil((high - LAP - 0.5) / (ih - LAP)));
    return { w, h, cols: across, rows, wide, high, waste: (across * rows * iw * ih) / (wide * high), at: Array.from({ length: rows * across }, (_, i) => ({ col: i % across, row: Math.floor(i / across), x: (i % across) * (iw - LAP), y: Math.floor(i / across) * (ih - LAP) })) };
  });
  const { waste: _, ...best } = tries[1].waste < tries[0].waste - 0.01 ? tries[1] : tries[0];
  return best;
}
/** The dots to an inch it will have, going by the picture's own width. */
export const dotsPerInch = (p: Poster, pixels: number): number => Math.round(pixels / (p.wide / 25.4));

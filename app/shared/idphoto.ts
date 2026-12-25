/** Photos for papers and forms (plan-2.1.md K343): the sizes asked for, in millimetres, and how many go on a sheet of photo paper. Pure. */
export const ID_SIZES = { one: [25, 35], smallOne: [22, 32], two: [35, 49], smallTwo: [35, 45], passport: [33, 48], square: [51, 51] } as const satisfies Record<string, readonly [number, number]>;
export type IdSize = keyof typeof ID_SIZES;
export const PAPERS = { six: [152, 102], five: [127, 89], a4: [210, 297] } as const satisfies Record<string, readonly [number, number]>;
export type Paper = keyof typeof PAPERS;
export const DPI = 300;
export const px = (mm: number) => Math.round((mm / 25.4) * DPI);
const [GAP, EDGE] = [2, 4];
export type IdSheet = { w: number; h: number; cols: number; rows: number; left: number; top: number };

/** The way up of the paper that takes the most of them, and where the first one goes so that they sit in the middle; all in millimetres. */
export function idSheet(size: IdSize, paper: Paper): IdSheet {
  const [w, h] = ID_SIZES[size];
  const [a, b] = PAPERS[paper];
  const [one, two] = ([[a, b], [b, a]] as const).map(([pw, ph]) => {
    const fit = (room: number, each: number) => Math.max(0, Math.floor((room - 2 * EDGE + GAP) / (each + GAP)));
    const [cols, rows] = [fit(pw, w), fit(ph, h)];
    return { w: pw, h: ph, cols, rows, left: (pw - cols * (w + GAP) + GAP) / 2, top: (ph - rows * (h + GAP) + GAP) / 2 };
  });
  return two.cols * two.rows > one.cols * one.rows ? two : one;
}
export const idGap = GAP;

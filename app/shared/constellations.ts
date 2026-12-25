/** Eight constellations of the northern evening sky, two to a season (plan-2.1.md K166), drawn by hand on a square of 100 by 60. Pure. */
import type { Season } from './growth';
type Figure = { stars: [number, number][]; lines: [number, number][]; /** The one or two brightest. */ bright: number[] };
export const CONSTELLATIONS = {
  dipper: { stars: [[88, 14], [90, 30], [66, 36], [60, 22], [42, 20], [28, 16], [8, 26]], lines: [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [4, 5], [5, 6]], bright: [0, 4] },
  leo: { stars: [[74, 46], [75, 34], [68, 25], [70, 15], [80, 8], [87, 13], [28, 24], [28, 38], [8, 36]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [2, 6], [6, 8], [8, 7], [7, 0], [6, 7]], bright: [0, 8] },
  scorpius: { stars: [[60, 22], [82, 8], [85, 18], [84, 28], [68, 19], [54, 28], [48, 40], [44, 54], [34, 59], [22, 56], [16, 48], [22, 38]], lines: [[1, 2], [2, 3], [2, 4], [4, 0], [0, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11]], bright: [0, 11] },
  cygnus: { stars: [[18, 10], [36, 20], [58, 34], [82, 50], [50, 4], [28, 42]], lines: [[0, 1], [1, 2], [2, 3], [1, 4], [1, 5]], bright: [0] },
  cassiopeia: { stars: [[8, 12], [28, 34], [48, 20], [68, 40], [92, 22]], lines: [[0, 1], [1, 2], [2, 3], [3, 4]], bright: [2, 3] },
  pegasus: { stars: [[20, 8], [60, 6], [64, 42], [22, 44], [78, 50], [96, 40]], lines: [[0, 1], [1, 2], [2, 3], [3, 0], [2, 4], [4, 5]], bright: [0, 5] },
  orion: { stars: [[28, 8], [64, 12], [40, 32], [46, 30], [52, 28], [34, 56], [70, 52]], lines: [[0, 1], [0, 2], [2, 3], [3, 4], [4, 1], [2, 5], [4, 6], [5, 6]], bright: [0, 6] },
  gemini: { stars: [[34, 6], [20, 14], [50, 22], [72, 36], [36, 28], [50, 36], [64, 48]], lines: [[0, 1], [0, 2], [2, 3], [1, 4], [4, 5], [5, 6]], bright: [0, 1] },
} satisfies Record<string, Figure> as Record<string, Figure> & Record<'dipper' | 'leo' | 'scorpius' | 'cygnus' | 'cassiopeia' | 'pegasus' | 'orion' | 'gemini', Figure>;
export type ConstellationId = 'dipper' | 'leo' | 'scorpius' | 'cygnus' | 'cassiopeia' | 'pegasus' | 'orion' | 'gemini';
export const CONSTELLATION_IDS: readonly ConstellationId[] = ['dipper', 'leo', 'scorpius', 'cygnus', 'cassiopeia', 'pegasus', 'orion', 'gemini'];
const BY_SEASON: Record<Season, [ConstellationId, ConstellationId]> = { spring: ['dipper', 'leo'], summer: ['scorpius', 'cygnus'], autumn: ['cassiopeia', 'pegasus'], winter: ['orion', 'gemini'] };
/** Tonight's: the season's two take turns, a night each. */
export const tonight = (season: Season, now: Date): ConstellationId => BY_SEASON[season][Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000) % 2];
export const seasonFor = (id: ConstellationId): Season => (Object.keys(BY_SEASON) as Season[]).find((s) => BY_SEASON[s].includes(id))!;

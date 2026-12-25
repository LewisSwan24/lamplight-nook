import { KEEPSAKE_SIZE } from '../../shared/staffstories';
import { el } from './dom';

/** The things the staff's fourth chapters leave (plan-2.1.md K296), a letter a pixel. */
const INK: Record<string, string> = { x: '#342c30', w: '#faf8f0', y: '#e8cc70', Y: '#c49634', o: '#a47040', O: '#764e2c', g: '#787c82', s: '#c4c8d0', S: '#8a909c', r: '#c4402e', R: '#962c22', b: '#4a70a8', e: '#eee2be', k: '#3c483c', l: '#f3dfb6' };
const THINGS: Record<string, string[]> = {
  bulb: ['...xxxxx...', '..xyyyyyx..', '.xyywwyyyx.', '.xywwyyyyx.', '.xyyyyyyyx.', '.xyyYxYyyx.', '..xyYxYyx..', '...xyxyx...', '...xsssx...', '...xSSSx...', '...xsssx...', '....xxx....'],
  datestamp: ['....xxxx....', '...xooOx....', '...xooOx....', '....xOx.....', '....xOx.....', '..xxxxxxxx..', '.xoooooooOx.', '.xOOOOOOOOx.', '.xxxxxxxxxx.', '.xrrRrrRrrx.', '..xxxxxxxx..'],
  shaving: ['....xxxx....', '..xxllllxx..', '.xllooooolx.', '.xloxxxxolx.', 'xloxlllxxolx', 'xloxlxxlxolx', 'xloxlxlxxolx', '.xlxxllxolx.', '.xlooxxoolxx', '..xllllllllx', '...xxxxxxxx.'],
  plaster: ['..xxxxx.....', '.xwwwwwxx...', 'xwwwwewwwx..', 'xwwewwwwwwx.', 'xwwwwwwewwwx', '.xwwwewwwwex', '.xwewwwwwwwx', '..xwwwwewwx.', '...xxwwwwx..', '.....xxxx...'],
  pencil: ['..........xx', '.........xrx', '........xrRx', '.......xssx.', '......xyYx..', '.....xyYx...', '....xyYx....', '...xyYx.....', '..xyYx......', '.xllx.......', '.xkx........', 'xx..........'],
  carved: ['.xxxxxxxx.', '.xssssssx.', '.xsxssxsx.', '.xsxxxxsx.', '.xssxxssx.', '.xsxxxxsx.', '.xSSSSSSx.', '.xSSSSSSx.', '.xSSSSSSx.', '.xSSSSSSx.', '.xggggggx.', '.xxxxxxxx.'],
  secondcoin: ['...xxxxxx...', '..xYYYYYYx..', '.xYyyyyyyYx.', 'xYyyyxxyyyYx', 'xYyyxyyxyyYx', 'xYyyyyyxyyYx', 'xYyyyyxyyyYx', 'xYyyyxyyyyYx', 'xYyyxxxxyyYx', '.xYyyyyyyYx.', '..xYYYYYYx..', '...xxxxxx...'],
  gear: ['....xxxx....', '.xx.xSSx.xx.', '.xSxxSSxxSx.', '..xSSssSSx..', 'xxxSsxxsSxxx', 'xSSsx..xsSSx', 'xSSsx..xsSSx', 'xxxSsxxsSxxx', '..xSSssSSx..', '.xSxxSSxxSx.', '.xx.xSSx.xx.', '....xxxx....'],
};

/** One of them at `scale` times its size; null for one that is in keepsakes.png. */
export function drawnKeepsake(id: string, scale: number): HTMLElement | null {
  const rows = THINGS[id];
  if (!rows) return null;
  const canvas = el('canvas', { width: KEEPSAKE_SIZE, height: KEEPSAKE_SIZE }) as HTMLCanvasElement;
  const g = canvas.getContext('2d')!;
  // Standing on the bottom of its frame, in the middle, as the others do.
  const left = Math.floor((KEEPSAKE_SIZE - rows[0].length) / 2);
  rows.forEach((row, y) => [...row].forEach((c, x) => { if (c !== '.') { g.fillStyle = INK[c]; g.fillRect(left + x, KEEPSAKE_SIZE - 1 - rows.length + y, 1, 1); } }));
  const size = KEEPSAKE_SIZE * scale;
  canvas.style.cssText = `display:block;width:${size}px;height:${size}px;image-rendering:pixelated`;
  return el('span.keepsake', { 'data-keepsake': id, style: `width:${size}px;height:${size}px` }, canvas);
}

import type { BirdId } from '../../shared/birds';
import { audio } from './sound';

/**
 * Each bird's call, whistled here out of a plain wave (plan-2.1.md K9), after how it goes and not a recording: a list of
 * notes, each sliding from one pitch to another, in Hz, with how long it lasts and the rest after it in milliseconds.
 */
const CALLS: Record<BirdId, readonly (readonly [number, number, number, number])[]> = {
  sparrow: [[3400, 2900, 70, 90], [3300, 2800, 70, 140], [3500, 2900, 70, 0]],
  magpie: [[1500, 1300, 45, 35], [1500, 1300, 45, 35], [1500, 1300, 45, 35], [1500, 1300, 45, 0]],
  dove: [[520, 560, 190, 90], [560, 540, 190, 90], [600, 470, 420, 0]],
  bulbul: [[2300, 2700, 90, 60], [2700, 2200, 110, 60], [2500, 2900, 140, 0]],
  blackbird: [[1900, 2200, 150, 40], [2300, 1800, 170, 60], [2000, 2600, 130, 40], [3200, 2600, 90, 0]],
  wagtail: [[3600, 3000, 60, 70], [3700, 3100, 60, 0]],
  swallow: [[3000, 3800, 60, 40], [3600, 3000, 60, 40], [3200, 4000, 70, 40], [3400, 2600, 160, 0]],
  egret: [[420, 340, 210, 0]],
  kingfisher: [[5200, 5000, 110, 90], [5200, 4900, 90, 0]],
  tit: [[3900, 3900, 90, 40], [3100, 3100, 110, 70], [3900, 3900, 90, 40], [3100, 3100, 110, 0]],
  hoopoe: [[540, 540, 110, 90], [540, 540, 110, 90], [540, 540, 130, 0]],
  bluetail: [[2800, 3300, 70, 50], [3200, 2700, 90, 0]],
  waxwing: [[6200, 5900, 380, 0]],
  owl: [[430, 470, 240, 380], [430, 460, 240, 0]],
};
const LEVEL = 0.07;

export function sing(id: BirdId, level = 1) {
  const { ctx, state } = audio();
  if (state.muted || state.serious || !state.volume) return;
  let at = ctx.currentTime + 0.02;
  for (const [from, to, ms, rest] of CALLS[id]) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const long = ms / 1000;
    osc.type = id === 'magpie' || id === 'egret' ? 'square' : 'sine';
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.linearRampToValueAtTime(to, at + long);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(LEVEL * level * (state.volume / 100), at + Math.min(0.02, long / 3));
    gain.gain.linearRampToValueAtTime(0, at + long);
    osc.connect(gain).connect(ctx.destination);
    osc.start(at);
    osc.stop(at + long + 0.02);
    at += long + rest / 1000;
  }
}

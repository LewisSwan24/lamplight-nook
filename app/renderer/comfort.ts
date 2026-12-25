import { setRuler } from './ui/ruler';
import { setColourAid } from './coloursight';
import type { Settings } from '../shared/types';

/** The comfort settings as they stand (plan-2.1.md K10), for whatever times a bubble or scales the page. */
let bubbles = 1;
let text = 1;

/** So long, or longer if what is said is asked to stay up. */
export const readFor = (ms: number) => ms * bubbles;
/** How long a line stays up: two seconds and a little for every character. */
export const lineMs = (line: string) => readFor(2000 + 150 * [...line].length);
/** The page's scale with the text size asked for. */
export const withText = (ui: number) => Math.round(ui * text * 100) / 100;

/** The window warmed after dark (plan-2.1.md K45), looked at again every few minutes as the evening comes on. */
let warm: Pick<Settings, 'warmth' | 'warmNight' | 'darkCards' | 'contrast'> = { warmth: 0, warmNight: true, darkCards: 'never', contrast: false };
let glass: HTMLElement | null = null;
const evening = (hour: number) => hour >= 18 || hour < 6;
function setWarmth() {
  // Dark paper (plan-2.1.md K73) by the same clock; high contrast has colours of its own.
  document.documentElement.classList.toggle('dark-cards', !warm.contrast && (warm.darkCards === 'always' || (warm.darkCards === 'evening' && evening(new Date().getHours()))));
  const on = warm.warmth > 0 && (!warm.warmNight || evening(new Date().getHours()));
  if (!on) {
    glass?.remove();
    glass = null;
    return;
  }
  if (!glass) {
    glass = document.createElement('div');
    glass.className = 'warm-glass';
    glass.setAttribute('aria-hidden', 'true');
    document.body.append(glass);
  }
  glass.dataset.warmth = String(warm.warmth);
}
setInterval(setWarmth, 5 * 60_000);

/** Take the settings on; true when the page has to be fitted again. */
export function setComfort(s: Pick<Settings, 'colourAid' | 'textSize' | 'lineRoom' | 'bubbleTime' | 'contrast' | 'plainFont' | 'warmth' | 'warmNight' | 'bigPointer' | 'bigFocus' | 'ruler' | 'lunar' | 'wideLetters' | 'darkCards' | 'paper'>): boolean {
  bubbles = s.bubbleTime;
  document.body.classList.toggle('high-contrast', s.contrast);
  document.documentElement.classList.toggle('plain-font', s.plainFont);
  document.documentElement.classList.toggle('big-pointer', s.bigPointer);
  setRuler(s.ruler);
  document.documentElement.classList.toggle('wide-letters', s.wideLetters);
  document.documentElement.classList.toggle('no-lunar', !s.lunar);
  document.documentElement.classList.toggle('big-focus', s.bigFocus);
  document.documentElement.dataset.paper = s.paper;
  document.documentElement.dataset.lines = String(s.lineRoom);
  setColourAid(s.colourAid);
  warm = s;
  setWarmth();
  const changed = text !== s.textSize;
  text = s.textSize;
  return changed;
}

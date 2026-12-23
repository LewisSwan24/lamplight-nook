import fishUrl from '../../../assets/sprites/fish.png';
import fishData from '../../../assets/sprites/fish.json';
import { BITE_MS, CALM_BITE_MS, castPlan, pickFish, pullAt, type FishId } from '../../shared/fishing';
import type { Season } from '../../shared/growth';
import type { Holiday } from '../../shared/holidays';
import { fill, locale, sentences, strings } from '../../shared/i18n';
import { el } from './dom';
import { closeButton, closePanel, replaceOpen } from './panels';

/**
 * Fishing with the old angler (plan-2.0.md J31): a card with the water and the float. Cast, wait out the nibble, pull
 * when the float goes under (the button or the space bar). Too soon or too late, cast again; caught, the fish is drawn
 * and he says a word about it, and the first of a kind goes into the town record.
 */
const FRAMES = (fishData as { frames: Record<string, number[]> }).frames;
const SHEET_W = Math.max(...Object.values(FRAMES).map(([x, , w]) => x + w));
const SCALE = 4;
/** How long the float stays dipped for a nibble. */
const NIBBLE_MS = 450;

function sprite(frame: string, cls: string): HTMLElement {
  const s = el(`span.${cls}`, {});
  setFrame(s, frame);
  return s;
}
function setFrame(s: HTMLElement, frame: string) {
  const [x, y, w, h] = FRAMES[frame];
  s.dataset.frame = frame;
  s.style.cssText = `image-rendering:pixelated;background-image:url(${fishUrl});background-size:${SHEET_W * SCALE}px auto;background-position:-${x * SCALE}px -${y * SCALE}px;width:${w * SCALE}px;height:${h * SCALE}px`;
}

export type FishingAt = { season: Season; period: 'dawn' | 'day' | 'dusk' | 'night'; holiday: Holiday | null; calm: boolean };
export type FishingState = { phase: 'waiting' | 'nibble' | 'bite' | 'early' | 'late' | 'caught'; plan: { nibble: number | null; bite: number }; fish: FishId | null; first: boolean };

export function showFishing(at: FishingAt, deps: { roll: () => number; keep: (fish: FishId) => Promise<'first' | 'more' | null> }): { state: () => FishingState } {
  const F = strings.ui.fishing;
  const names = F.fish as Record<FishId, { name: string; about: string }>;
  const float = sprite('float-idle', 'fishing-float');
  const caughtFish = el('span.fishing-fish', { hidden: true });
  const water = el(`div.fishing-water${at.calm ? '.calm' : ''}`, { 'data-period': at.period }, float, caughtFish);
  const say = el('p.fishing-say', { 'aria-live': 'polite' });
  const about = el('p.fishing-about', {});
  const pull = el('button.primary.fishing-pull', { type: 'button' }, F.pull) as HTMLButtonElement;
  const again = el('button.fishing-again', { type: 'button', hidden: true }, F.again) as HTMLButtonElement;
  const done = el('button.fishing-done', { type: 'button' }, F.done) as HTMLButtonElement;
  const card = el('div.card.paper.fishing-card', {},
    closeButton(),
    el('div.card-title', {}, F.title),
    water, say, about,
    el('div.fishing-buttons', {}, pull, again, done));

  let state: FishingState = { phase: 'waiting', plan: { nibble: null, bite: 0 }, fish: null, first: false };
  let castAt = 0;
  let timers: number[] = [];
  const later = (ms: number, fn: () => void) => timers.push(window.setTimeout(() => card.isConnected && fn(), ms));
  const stop = () => { timers.forEach((t) => window.clearTimeout(t)); timers = []; };
  const over = (phase: 'early' | 'late') => {
    stop();
    state = { ...state, phase };
    setFrame(float, 'float-idle');
    say.textContent = phase === 'early' ? F.early : F.late;
    pull.disabled = true;
    again.hidden = false;
  };

  const cast = () => {
    stop();
    const plan = castPlan(deps.roll());
    state = { phase: 'waiting', plan, fish: null, first: false };
    castAt = performance.now();
    setFrame(float, 'float-idle');
    float.hidden = false;
    caughtFish.hidden = true;
    say.textContent = F.wait;
    about.textContent = '';
    pull.disabled = false;
    again.hidden = true;
    pull.focus();
    if (plan.nibble !== null) {
      later(plan.nibble, () => { state = { ...state, phase: 'nibble' }; setFrame(float, 'float-nibble'); say.textContent = F.nibble; });
      later(plan.nibble + NIBBLE_MS, () => { state = { ...state, phase: 'waiting' }; setFrame(float, 'float-idle'); });
    }
    later(plan.bite, () => { state = { ...state, phase: 'bite' }; setFrame(float, 'float-bite'); say.textContent = F.bite; });
    // Nobody pulled while it was under: it got away.
    later(plan.bite + (at.calm ? CALM_BITE_MS : BITE_MS) + 1, () => over('late'));
  };

  const doPull = async () => {
    if (pull.disabled) return;
    const result = pullAt(state.plan, performance.now() - castAt, at.calm);
    if (result !== 'caught') return over(result);
    stop();
    pull.disabled = true;
    const fish = pickFish(at.season, at.period, at.holiday, deps.roll());
    const kept = await deps.keep(fish);
    state = { ...state, phase: 'caught', fish, first: kept === 'first' };
    float.hidden = true;
    setFrame(caughtFish, `fish-${fish}`);
    caughtFish.hidden = false;
    // Mid-sentence the name is not a label (English capitalises its labels).
    const name = locale() === 'en' ? names[fish].name.toLowerCase() : names[fish].name;
    say.textContent = sentences(fill(F.caught, { fish: name }), kept === 'first' && F.first);
    about.textContent = names[fish].about;
    again.hidden = false;
  };
  pull.onclick = () => void doPull();
  again.onclick = cast;
  done.onclick = () => { stop(); closePanel(); };
  // The space bar pulls from anywhere on the card; on a button it presses that button, as it always does.
  card.addEventListener('keydown', (e) => {
    if ((e as KeyboardEvent).key !== ' ' || (e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    void doPull();
  });

  replaceOpen(card);
  cast();
  pull.focus();
  return { state: () => state };
}

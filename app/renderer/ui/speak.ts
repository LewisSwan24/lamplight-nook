import { fill, locale, strings } from '../../shared/i18n';
import type { LamplightApi, Settings, Speaker } from '../../shared/types';
import { el } from './dom';

/**
 * Reading aloud (plan-2.1.md K35) with the voices this computer has: what is said in the bubbles as it comes, if asked
 * for in the settings, and a letter or the words in a work when its button is pressed. Only voices that work here on the
 * computer are used, so nothing that is read leaves it.
 */
const V = strings.ui.voice;
export const VOICE_RATES = [0.8, 1, 1.25, 1.5] as const;
/** Bubbles waiting to be read at most: in a busy shop the rest go by, as they do on the screen. */
const WAITING = 2;
/** Each of the staff speaks a little higher or lower than the others. */
const PITCH: Record<string, number> = { adeng: 1, xiaoju: 1.25, laoshi: 0.7, qingdai: 1.05, xiaodou: 1.4, aqian: 0.95, xiaozhe: 1.15, xiaoding: 0.85 };
let how: Pick<Settings, 'readAloud' | 'voice' | 'voiceRate' | 'volume' | 'muted'> | null = null;
let waiting = 0;
/** The button whose text is being read, if one is. */
let reading: HTMLButtonElement | null = null;

const synth = window.speechSynthesis;
export const voicesHere = () => synth.getVoices().filter((v) => v.localService && v.lang.toLowerCase().startsWith(locale().slice(0, 2).toLowerCase()));
export function setVoice(s: Settings) {
  const quiet = how && !how.muted && how.readAloud && (s.muted || !s.readAloud);
  how = s;
  if (quiet && !reading) synth.cancel();
}

function utter(text: string, pitch = 1): SpeechSynthesisUtterance | null {
  const list = voicesHere();
  if (!how || !list.length) return null;
  const u = new SpeechSynthesisUtterance(text);
  u.voice = list.find((v) => v.name === how!.voice) ?? list.find((v) => v.lang === locale()) ?? list[0];
  u.lang = u.voice.lang;
  u.rate = how.voiceRate;
  u.pitch = pitch;
  u.volume = how.volume / 100;
  return u;
}

/** Someone said something in a bubble. */
export function sayLine(who: Speaker, text: string) {
  if (!how?.readAloud || how.muted || reading || waiting >= WAITING) return;
  const u = utter(text, PITCH[who] ?? 1);
  if (!u) return;
  waiting++;
  u.onend = u.onerror = () => { waiting--; };
  synth.speak(u);
}

/** Whether there is a voice here for these words: a Chinese one for Chinese, an English one for the rest (plan-2.1.md K369). */
const voiceFor = (text: string) => { const lang = /[\u3400-\u9fff]/.test(text) ? 'zh' : 'en'; const all = synth.getVoices().filter((v) => v.localService && v.lang.toLowerCase().startsWith(lang)); return all.find((v) => v.name === how?.voice) ?? all.find((v) => /^(zh-cn|en-gb|en-us)$/i.test(v.lang)) ?? all[0] ?? null; };
export const canSay = (text: string): boolean => !!how && !!voiceFor(text);
/** One word read out, a little slower than talk. `done` comes once, also when it was stopped. */
export function sayWord(text: string, done: () => void) {
  stop();
  const voice = voiceFor(text);
  if (!how || !voice) return done();
  const u = new SpeechSynthesisUtterance(text);
  u.voice = voice;
  u.lang = voice.lang;
  u.rate = Math.min(1, how.voiceRate) * 0.85;
  u.volume = how.muted ? 0 : how.volume / 100;
  let told = false;
  u.onend = u.onerror = () => { if (!told) { told = true; done(); } };
  synth.speak(u);
}
export const hushWord = () => synth.cancel();

/** Reads lines out one after the other from `from` on (plan-2.1.md K283), saying which one it has come to; gives back how to stop. Null without a voice. */
export function readLines(lines: readonly string[], from: number, at: (line: number) => void, end: () => void): (() => void) | null {
  if (!voicesHere().length) return null;
  stop();
  let on = true;
  const next = (i: number) => {
    if (!on) return;
    if (i >= lines.length) { on = false; return end(); }
    const parts = lines[i].split(/(?<=[\u3002\uFF01\uFF1F]|[.!?]\s)/).map((p) => p.trim()).filter(Boolean);
    if (!parts.length) return next(i + 1);
    at(i);
    parts.forEach((p, k) => {
      const u = utter(p)!;
      if (k === parts.length - 1) u.onend = () => next(i + 1);
      synth.speak(u);
    });
  };
  next(from);
  return () => { on = false; synth.cancel(); };
}

/** A button that reads some words out, and stops when pressed again or when its card has gone; null without a voice. */
export function readButton(words: () => string): HTMLButtonElement | null {
  if (!voicesHere().length) return null;
  const button = el('button.link.read-aloud', { type: 'button', 'aria-pressed': 'false', onclick: () => {
    const again = reading === button;
    stop();
    if (again) return;
    // A sentence at a time: a long text in one piece breaks off in the middle.
    const parts = words().split(/(?<=[\u3002\uFF01\uFF1F\n]|[.!?]\s)/).map((p) => p.trim()).filter(Boolean);
    if (!parts.length) return;
    reading = button;
    button.textContent = V.stop;
    button.setAttribute('aria-pressed', 'true');
    parts.forEach((p, i) => {
      const u = utter(p)!;
      u.onstart = () => { if (!button.isConnected) stop(); };
      if (i === parts.length - 1) u.onend = () => { if (reading === button) stop(); };
      synth.speak(u);
    });
  } }, V.read) as HTMLButtonElement;
  return button;
}
function stop() {
  synth.cancel();
  waiting = 0;
  if (!reading) return;
  reading.textContent = V.read;
  reading.setAttribute('aria-pressed', 'false');
  reading = null;
}

/** Which voice and how fast, with a line to try it on. */
export function voiceRow(api: LamplightApi, settings: Settings, changed: (s: Settings) => void): HTMLElement {
  const box = el('div.voice-row', {});
  const draw = () => {
    const list = voicesHere();
    if (!list.length) return box.replaceChildren(el('div.hint', {}, V.none));
    const pick = el('select', { 'aria-label': V.which }, ...list.map((v) => el('option', { value: v.name, selected: v.name === settings.voice }, v.name))) as HTMLSelectElement;
    const rate = el('select', { 'aria-label': V.rate }, ...VOICE_RATES.map((r) => el('option', { value: r, selected: r === settings.voiceRate }, fill(V.rateOf, { r: String(r) })))) as HTMLSelectElement;
    const save = async () => changed(await api.saveSettings({ voice: pick.value, voiceRate: Number(rate.value) }));
    pick.addEventListener('change', () => void save());
    rate.addEventListener('change', () => void save());
    box.replaceChildren(pick, rate, el('button', { type: 'button', onclick: () => { stop(); const u = utter(V.sample); if (u) synth.speak(u); } }, V.sampleButton), el('div.hint', {}, V.hint));
  };
  // The list comes a moment after the page does.
  synth.addEventListener('voiceschanged', draw, { once: true });
  draw();
  return box;
}

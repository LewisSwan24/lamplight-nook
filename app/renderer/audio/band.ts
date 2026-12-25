import type { TuneId } from '../../shared/bandstand';
import type { AnyTune } from '../../shared/records';
import { RECORD_TUNES } from './records';
import { bandVolume } from './mix';
import { audio, onMix, setMix } from './sound';
import { hz, score, TUNES, type Played, type Tune, type Voice } from './tunes';

/**
 * The river band heard (plan-2.1.md K6): every instrument made here out of plain waves, no recordings. The notes are set
 * down a little ahead of time, so a slow frame never drops one; muted, or in serious mode, the band goes on unheard.
 */
const AHEAD_S = 1.2;
const LOOK_MS = 400;
/** How long the band takes to come nearer or fade as you walk. */
const FADE_S = 0.8;

let master: GainNode | null = null;
let noise: AudioBuffer | null = null;
let level = 0;
/** What can be playing: a tune the shop knows, or one the user wrote (plan-2.1.md K328). */
export type Playing = AnyTune | `own:${string}`;
let now: { tune: Playing; began: number; notes: Played[]; next: number; voice?: Voice } | null = null;
/** A record is on the shop's player (plan-2.1.md K47), and what ends it. */
let record: { id: Playing; end: ReturnType<typeof setTimeout> } | null = null;
let timer: ReturnType<typeof setInterval> | undefined;

function out(): GainNode {
  const { ctx } = audio();
  if (master) return master;
  master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  noise = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return master;
}
function settle() {
  const { ctx, state } = audio();
  const gain = out().gain;
  gain.cancelScheduledValues(ctx.currentTime);
  gain.setTargetAtTime(now ? bandVolume(level, state) : 0, ctx.currentTime, FADE_S / 3);
}
onMix(() => { if (master) settle(); });

/** While a tune is being written into a file (plan-2.1.md K328), the players play there and not in the room. */
let offline: { ctx: BaseAudioContext; to: AudioNode } | null = null;
const place = () => offline ?? { ctx: audio().ctx as BaseAudioContext, to: out() as AudioNode };

/** A wave through a filter with a swell and a fade: every tuned instrument is one or two of these. */
function tone(type: OscillatorType, note: number, at: number, long: number, loud: number, how: { attack: number; release: number; cut: number; detune?: number; shake?: number }) {
  const { ctx, to } = place();
  const osc = ctx.createOscillator();
  const cut = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = hz(note);
  osc.detune.value = how.detune ?? 0;
  cut.type = 'lowpass';
  cut.frequency.value = how.cut;
  const end = at + long;
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(loud, at + how.attack);
  gain.gain.setValueAtTime(loud, Math.max(at + how.attack, end - how.release));
  gain.gain.linearRampToValueAtTime(0, end + how.release);
  osc.connect(cut).connect(gain).connect(to);
  if (how.shake) {
    const lfo = ctx.createOscillator();
    const depth = ctx.createGain();
    lfo.frequency.value = 5.5;
    depth.gain.value = how.shake;
    lfo.connect(depth).connect(osc.detune);
    lfo.start(at);
    lfo.stop(end + how.release + 0.05);
  }
  osc.start(at);
  osc.stop(end + how.release + 0.05);
}
function hit(big: boolean, at: number) {
  const { ctx, to } = place();
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(big ? 0.5 : 0.14, at);
  gain.gain.exponentialRampToValueAtTime(0.001, at + (big ? 0.28 : 0.12));
  gain.connect(to);
  if (big) {
    const osc = ctx.createOscillator();
    osc.frequency.setValueAtTime(120, at);
    osc.frequency.exponentialRampToValueAtTime(48, at + 0.18);
    osc.connect(gain);
    osc.start(at);
    osc.stop(at + 0.3);
    return;
  }
  const src = ctx.createBufferSource();
  const band = ctx.createBiquadFilter();
  src.buffer = noise;
  band.type = 'bandpass';
  band.frequency.value = 1700;
  src.connect(band).connect(gain);
  src.start(at);
  src.stop(at + 0.15);
}
/** A string or a bar struck and left to ring: the piano, the musical box and the plucked strings of the records (K47). */
const STRUCK: Record<Voice, { loud: number; ring: number; parts: [times: number, loud: number][] }> = {
  piano: { loud: 0.2, ring: 1.7, parts: [[1, 1], [2, 0.32], [3, 0.12], [4, 0.05]] },
  box: { loud: 0.15, ring: 2.4, parts: [[2, 1], [4, 0.22], [10.8, 0.05]] },
  plucked: { loud: 0.2, ring: 0.9, parts: [[1, 1], [2, 0.5], [3, 0.26], [5, 0.08]] },
};
function struck(voice: Voice, note: number, at: number, loud: number) {
  const { ctx, to } = place();
  const how = STRUCK[voice];
  for (const [times, part] of how.parts) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    // The higher parts die away first, as they do on a string.
    const ring = how.ring / Math.sqrt(times);
    osc.frequency.value = hz(note) * times;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(how.loud * loud * part, at + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0002, at + ring);
    osc.connect(gain).connect(to);
    osc.start(at);
    osc.stop(at + ring + 0.02);
  }
}
function play(n: Played, at: number, voice: Voice | null | undefined = now?.voice) {
  if (voice) return n.by === 'lead' ? struck(voice, n.note, at, 1) : n.by === 'bass' ? struck(voice, n.note + 12, at, 0.55) : n.by === 'chord' ? struck(voice, n.note, at, 0.28) : undefined;
  switch (n.by) {
    // Two reeds a hair apart, as an accordion has them.
    case 'lead':
      tone('sawtooth', n.note, at, n.long * 0.92, 0.11, { attack: 0.04, release: 0.05, cut: 2100, detune: -6 });
      tone('sawtooth', n.note, at, n.long * 0.92, 0.11, { attack: 0.04, release: 0.05, cut: 2100, detune: 7 });
      break;
    case 'harmonica': tone('square', n.note, at, n.long * 0.9, 0.05, { attack: 0.06, release: 0.06, cut: 2600, shake: 12 }); break;
    case 'bass': tone('triangle', n.note, at, n.long * 0.8, 0.26, { attack: 0.02, release: 0.08, cut: 700 }); break;
    case 'chord': tone('sawtooth', n.note, at, n.long * 0.7, 0.045, { attack: 0.02, release: 0.05, cut: 1300 }); break;
    case 'horn': tone('sawtooth', n.note, at, n.long, 0.16, { attack: 0.25, release: 0.4, cut: 900, shake: 5 }); break;
    case 'big': hit(true, at); break;
    case 'small': hit(false, at); break;
  }
}
function setDown() {
  const { ctx } = audio();
  if (!now) return;
  while (now.next < now.notes.length && now.began + now.notes[now.next].at < ctx.currentTime + AHEAD_S) {
    const n = now.notes[now.next++];
    const at = now.began + n.at;
    // Notes gone by when you came within hearing are left out.
    if (at >= ctx.currentTime - 0.02) play(n, Math.max(at, ctx.currentTime));
  }
}

/** Hear `tune`, `ms` into it already, at `loud` for how far away it is (0-1). Called over and over: only changes do anything. */
export function hearBand(tune: TuneId | `own:${string}`, ms: number, loud: number, own?: Tune) {
  if (record) takeOffRecord();
  const { ctx } = audio();
  if (now?.tune !== tune || Math.abs(ctx.currentTime - now.began - ms / 1000) > 1) {
    if (ctx.state === 'suspended') void ctx.resume();
    now = { tune, began: ctx.currentTime - ms / 1000, notes: score(own ?? TUNES[tune as TuneId]).notes, next: 0 };
    clearInterval(timer);
    timer = setInterval(setDown, LOOK_MS);
    setDown();
    level = -1;
  }
  if (Math.abs(level - loud) < 0.01) return;
  level = loud;
  if (audio().state.band !== loud > 0) setMix({ band: loud > 0 });
  settle();
}

/** Out of hearing, or the evening is over. */
export function leaveBand() {
  if (!now || record) return;
  now = null;
  level = 0;
  clearInterval(timer);
  setMix({ band: false });
  settle();
}

/** A record put on (plan-2.1.md K47), from its start; `ended` once it has played through and the needle has come back. */
export function putOnRecord(id: Playing, ended: () => void, own?: Tune) {
  if (record) clearTimeout(record.end);
  const { ctx } = audio();
  if (ctx.state === 'suspended') void ctx.resume();
  const tune: Tune = own ?? { ...TUNES, ...RECORD_TUNES }[id as AnyTune];
  const { notes, seconds } = score(tune);
  // What was set down ahead of the last one fades with it.
  if (master) { const old = master; old.gain.setTargetAtTime(0, ctx.currentTime, 0.05); setTimeout(() => old.disconnect(), 400); master = null; }
  now = { tune: id, began: ctx.currentTime + 0.5, notes, next: 0, voice: tune.voice };
  record = { id, end: setTimeout(() => ended(), (seconds + 3) * 1000) };
  clearInterval(timer);
  timer = setInterval(setDown, LOOK_MS);
  setDown();
  level = 1;
  setMix({ band: true });
  settle();
}
/** A tune played into memory, to be kept as a file. */
export async function renderTune(tune: Tune): Promise<AudioBuffer> {
  out();
  const { notes, seconds } = score(tune);
  const ctx = new OfflineAudioContext(1, Math.ceil((seconds + 2.5) * 44_100), 44_100);
  offline = { ctx, to: ctx.destination };
  try { for (const n of notes) play(n, n.at + 0.1, tune.voice ?? null); } finally { offline = null; }
  return ctx.startRendering();
}
export const recordOn = (): Playing | null => record?.id ?? null;
export function takeOffRecord() {
  if (!record) return;
  clearTimeout(record.end);
  record = null;
  leaveBand();
}

/** How long a tune lasts, in milliseconds: after it they turn the page until the next. */
export const tuneMs = (tune: TuneId) => score(TUNES[tune]).seconds * 1000;

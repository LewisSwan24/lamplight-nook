import type { Period } from '../game/daytime';
import { type MixState, SFX, type Sfx, loopVolume, musicVolume, sfxVolume } from './mix';
import { LOOPS, type Loop } from './ambience';

const effectUrls = import.meta.glob<string>('../../../assets/audio/*.ogg', { eager: true, query: '?url', import: 'default' });
/** Background music tracks, played in name order (credits in assets/audio/music/CREDITS.md). */
const musicUrls = Object.values(import.meta.glob<string>('../../../assets/audio/music/*.{ogg,mp3}', { eager: true, query: '?url', import: 'default' }));

/** Some sounds are a few hits in a row (seconds after the first). */
const HITS: Partial<Record<Sfx, number[]>> = { mallet: [0, 0.28, 0.52] };
/** A button click is dropped when the click also opened or closed a card, which has its own sound. */
const CLICK_DELAY_MS = 30;
const MUSIC_FADE_MS = 1500;

const ctx = new AudioContext();
const buffers = new Map<Sfx, AudioBuffer>();
const lastAt = new Map<Sfx, number>();
const state: MixState = { volume: 70, muted: false, serious: false, period: 'day' };
let lastCardSoundAt = -Infinity;

for (const name of SFX) {
  const url = Object.entries(effectUrls).find(([path]) => path.endsWith(`/${name}.ogg`))?.[1];
  if (url) void fetch(url).then((r) => r.arrayBuffer()).then((data) => ctx.decodeAudioData(data)).then((b) => buffers.set(name, b)).catch(() => {});
}

/** The streets' loops (plan-2.0.md J20): their buffers, those playing, and how loud each should be for where you are. */
const loopBuffers = new Map<Loop, AudioBuffer>();
const playing = new Map<Loop, { src: AudioBufferSourceNode; gain: GainNode }>();
const levels: Record<Loop, number> = { water: 0, street: 0, rain: 0, oars: 0 };
/** Seconds a loop takes to swell or die away as you walk. */
const LOOP_FADE_S = 1.2;

for (const name of LOOPS) {
  const url = Object.entries(effectUrls).find(([path]) => path.endsWith(`/${name}.ogg`))?.[1];
  if (url) void fetch(url).then((r) => r.arrayBuffer()).then((data) => ctx.decodeAudioData(data)).then((b) => { loopBuffers.set(name, b); applyLoops(); }).catch(() => {});
}

/** One of the town's loops, for the sound shelf (audio/shelf.ts); undefined until it is loaded. */
export const loopBuffer = (name: Loop) => loopBuffers.get(name);

/** Bring each loop to its level: start it from silence, fade it, or let it die away and stop. */
function applyLoops() {
  const now = ctx.currentTime;
  for (const name of LOOPS) {
    const volume = loopVolume(levels[name], state);
    const buffer = loopBuffers.get(name);
    let p = playing.get(name);
    if (!p && volume > 0 && buffer) {
      if (ctx.state === 'suspended') void ctx.resume();
      const src = ctx.createBufferSource();
      const gain = ctx.createGain();
      src.buffer = buffer;
      src.loop = true;
      gain.gain.value = 0;
      src.connect(gain).connect(ctx.destination);
      // Each starts somewhere along its loop, so two of them never line up the same way.
      src.start(now, Math.random() * buffer.duration);
      p = { src, gain };
      playing.set(name, p);
    }
    if (!p) continue;
    p.gain.gain.cancelScheduledValues(now);
    p.gain.gain.setValueAtTime(p.gain.gain.value, now);
    p.gain.gain.linearRampToValueAtTime(volume, now + LOOP_FADE_S);
    if (volume === 0) {
      p.src.stop(now + LOOP_FADE_S + 0.05);
      playing.delete(name);
    }
  }
}

/** Where you are has changed (audio/ambience.ts): set each loop's level. */
export function setAmbience(next: Record<Loop, number>) {
  if (LOOPS.every((name) => Math.abs(levels[name] - next[name]) < 0.01)) return;
  Object.assign(levels, next);
  applyLoops();
}

/** For the acceptance scenarios: each loop's level for where you are, and the volume it is playing at. */
export const heard = () => ({ levels: { ...levels }, volumes: Object.fromEntries(LOOPS.map((name) => [name, loopVolume(levels[name], state)])) });

/** Play an effect, at `level` for how far away it is; quietly does nothing if muted, not loaded yet, or skipped by the mix rules. */
export function sfx(name: Sfx, level = 1) {
  const now = performance.now();
  if (name === 'open' || name === 'close' || name === 'ask' || name === 'serious') lastCardSoundAt = now;
  const volume = sfxVolume(name, state, now, lastAt.get(name)) * level;
  const buffer = buffers.get(name);
  if (!volume || !buffer) return;
  lastAt.set(name, now);
  if (ctx.state === 'suspended') void ctx.resume();
  for (const offset of HITS[name] ?? [0]) {
    const src = ctx.createBufferSource();
    const gain = ctx.createGain();
    gain.gain.value = volume;
    src.buffer = buffer;
    src.connect(gain).connect(ctx.destination);
    src.start(ctx.currentTime + offset);
  }
}

/** Seconds between the strokes of the clock tower's bell. */
const STROKE_S = 1.8;

/**
 * The clock tower striking the hour (plan-2.0.md J6): so many strokes, at a level for how far away it is
 * (shared/tower.ts chimeLevel). Quiet if muted or in serious mode, as every other sound of the shop.
 */
export function chime(strokes: number, level: number, tower = false) {
  if (tower && state.hush?.includes('tower')) return;
  const volume = sfxVolume('bell', state, performance.now()) * level;
  const buffer = buffers.get('bell');
  if (!volume || !buffer || strokes <= 0) return;
  if (ctx.state === 'suspended') void ctx.resume();
  for (let i = 0; i < strokes; i++) {
    const src = ctx.createBufferSource();
    const gain = ctx.createGain();
    gain.gain.value = volume;
    src.buffer = buffer;
    src.connect(gain).connect(ctx.destination);
    src.start(ctx.currentTime + i * STROKE_S);
  }
}

/** Change what the mix depends on; the music fades to its new level. */
/** Told whenever the mix changes, for what plays its own sound (audio/band.ts). */
const mixed: (() => void)[] = [];
export const onMix = (cb: () => void) => { mixed.push(cb); };
/** The one audio context, and the mix as it stands. */
export const audio = () => ({ ctx, state });

export function setMix(patch: Partial<MixState>) {
  Object.assign(state, patch);
  for (const cb of mixed) cb();
  music.fadeTo(musicVolume(state));
  applyLoops();
}

/** Both ears the same (plan-2.1.md K167): everything mixed down to one before it goes out. */
export const setMono = (on: boolean) => { ctx.destination.channelCount = on ? 1 : Math.min(2, ctx.destination.maxChannelCount); };
export const setSerious = (serious: boolean) => setMix({ serious });
export const setPeriod = (period: Period) => { if (period !== state.period) setMix({ period }); };

/** Every button in the app clicks softly. */
document.addEventListener('click', (e) => {
  if (!(e.target as HTMLElement).closest?.('button')) return;
  const at = performance.now();
  setTimeout(() => { if (lastCardSoundAt < at) sfx('click'); }, CLICK_DELAY_MS);
}, true);

/** The music player: one track after another, fading rather than jumping. */
const music = (() => {
  const audio = new Audio();
  let index = 0;
  let target = 0;
  let timer: ReturnType<typeof setInterval> | undefined;
  audio.volume = 0;
  audio.addEventListener('ended', () => { index = (index + 1) % musicUrls.length; audio.src = musicUrls[index]; void audio.play().catch(() => {}); });
  const fadeTo = (volume: number) => {
    target = volume;
    if (!musicUrls.length) return;
    if (!audio.src) audio.src = musicUrls[0];
    if (target > 0 && audio.paused) void audio.play().catch(() => {});
    clearInterval(timer);
    const from = audio.volume;
    const start = performance.now();
    timer = setInterval(() => {
      const k = Math.min(1, (performance.now() - start) / MUSIC_FADE_MS);
      audio.volume = from + (target - from) * k;
      if (k < 1) return;
      clearInterval(timer);
      if (target === 0) audio.pause();
    }, 50);
  };
  return { fadeTo };
})();

import type { BirdId } from '../../shared/birds';
import { SOUNDS, type Levels, type Sound } from '../../shared/sounds';
import { sing } from './birdsong';
import { shelfVolume } from './mix';
import { audio, loopBuffer, onMix } from './sound';

/**
 * Plays the sound shelf (plan-2.1.md K22). Rain, the river and the street are the town's own loops; the rest is made here
 * out of noise and plain tones, once, the first time it is asked for. Birds are the town's birds, one now and then.
 */
const SECONDS = 12;
/** What is left over at the end is laid over the beginning, so the loop has no seam. */
const SEAM = 0.8;
type Make = (rate: number, n: number) => Float32Array;

const noise = () => Math.random() * 2 - 1;
/** Noise with the top taken off, `soft` from 0 (as it is) towards 1. */
function softNoise(n: number, soft: number): Float32Array {
  const out = new Float32Array(n);
  let last = 0;
  for (let i = 0; i < n; i++) out[i] = last += (noise() - last) * (1 - soft);
  return out;
}
/** As loud as `peak` at its loudest. */
function level(data: Float32Array, peak: number): Float32Array {
  let most = 0;
  for (const v of data) most = Math.max(most, Math.abs(v));
  return most ? data.map((v) => (v / most) * peak) : data;
}
const add = (to: Float32Array, at: number, long: number, f: (i: number) => number) => { for (let i = 0; i < long && at + i < to.length; i++) to[at + i] += f(i); };

const MAKE: Partial<Record<Sound, Make>> = {
  hush: (_, n) => level(softNoise(n, 0.985), 0.8),
  wind: (rate, n) => {
    const out = new Float32Array(n);
    let a = 0;
    let b = 0;
    for (let i = 0; i < n; i++) {
      const t = i / rate;
      const gust = 0.5 + 0.3 * Math.sin((2 * Math.PI * t) / SECONDS) + 0.2 * Math.sin((2 * Math.PI * t * 3) / SECONDS + 1);
      const open = 0.01 + 0.05 * gust;
      a += (noise() - a) * open;
      b += (a - b) * open;
      out[i] = b * gust;
    }
    return level(out, 0.8);
  },
  fire: (rate, n) => {
    const out = level(softNoise(n, 0.99), 0.22);
    for (let t = 0; t < n / rate; t += 0.03 + Math.random() * 0.22) {
      const loud = 0.08 + 0.75 * Math.random() ** 4;
      const long = Math.round(rate * (0.004 + 0.02 * Math.random()));
      add(out, Math.round(t * rate), long, (i) => noise() * loud * Math.exp((-5 * i) / long));
    }
    return level(out, 0.8);
  },
  insects: (rate, n) => {
    const out = new Float32Array(n);
    // Two of them, one higher and further off, each three short trills and a rest.
    for (const { hz, every, from, loud } of [{ hz: 4300, every: 1, from: 0, loud: 0.5 }, { hz: 4850, every: 1.5, from: 0.4, loud: 0.22 }]) {
      for (let t = from; t < n / rate; t += every) for (let k = 0; k < 3; k++) {
        const long = Math.round(rate * 0.055);
        add(out, Math.round((t + k * 0.085) * rate), long, (i) => Math.sin((2 * Math.PI * hz * i) / rate) * Math.sin((Math.PI * i) / long) ** 2 * loud);
      }
    }
    return out;
  },
  clock: (rate, n) => {
    const out = new Float32Array(n);
    for (let s = 0; s < n / rate; s++) {
      const hz = s % 2 ? 1500 : 1950;
      const long = Math.round(rate * 0.035);
      add(out, Math.round(s * rate), long, (i) => (Math.sin((2 * Math.PI * hz * i) / rate) * 0.5 + noise() * 0.25) * Math.exp((-7 * i) / long));
    }
    return out;
  },
  purr: (rate, n) => {
    const low = softNoise(n, 0.97);
    // In for one second and out for a little longer, the throat going at about 25 a second.
    return level(low.map((v, i) => {
      const t = (i / rate) % 2.4;
      const breath = t < 1 ? Math.sin(Math.PI * t) * 0.8 : Math.sin((Math.PI * (t - 1)) / 1.4);
      return v * Math.max(0, breath) * (0.35 + 0.65 * Math.max(0, Math.sin((2 * Math.PI * (t < 1 ? 27 : 24) * i) / rate)));
    }), 0.8);
  },
};
/** The town's own loops, by their names there. */
const TOWN = { rain: 'rain', water: 'water', street: 'street' } as const;
const SINGERS: BirdId[] = ['sparrow', 'dove', 'bulbul', 'blackbird', 'tit', 'swallow', 'wagtail'];
const FADE_S = 1;

const made = new Map<Sound, AudioBuffer>();
function bufferOf(name: Sound): AudioBuffer | undefined {
  if (name in TOWN) return loopBuffer(TOWN[name as keyof typeof TOWN]);
  const make = MAKE[name];
  if (!make) return undefined;
  let buffer = made.get(name);
  if (!buffer) {
    const { ctx } = audio();
    const rate = ctx.sampleRate;
    const n = SECONDS * rate;
    // A clock's ticks and the insects' beat fit the loop as they are; the noises are laid over themselves at the seam.
    const seam = name === 'clock' || name === 'insects' || name === 'purr' ? 0 : Math.round(SEAM * rate);
    const raw = make(rate, n + seam);
    for (let i = 0; i < seam; i++) raw[i] = raw[i] * (i / seam) + raw[n + i] * (1 - i / seam);
    buffer = ctx.createBuffer(1, n, rate);
    buffer.copyToChannel(raw.slice(0, n), 0);
    made.set(name, buffer);
  }
  return buffer;
}

let levels: Levels = {};
const playing = new Map<Sound, { src: AudioBufferSourceNode; gain: GainNode }>();
let bird: ReturnType<typeof setTimeout> | undefined;

function apply() {
  const { ctx, state } = audio();
  const now = ctx.currentTime;
  for (const name of SOUNDS) {
    const volume = shelfVolume((levels[name] ?? 0) / 100, state);
    if (name === 'birds') {
      if (volume > 0 && bird === undefined) nextBird(1500);
      if (volume === 0) { clearTimeout(bird); bird = undefined; }
      continue;
    }
    let p = playing.get(name);
    if (!p && volume > 0) {
      const buffer = bufferOf(name);
      // One of the town's loops still being fetched: tried again shortly.
      if (!buffer) { setTimeout(apply, 1000); continue; }
      if (ctx.state === 'suspended') void ctx.resume();
      const src = ctx.createBufferSource();
      const gain = ctx.createGain();
      src.buffer = buffer;
      src.loop = true;
      gain.gain.value = 0;
      src.connect(gain).connect(ctx.destination);
      src.start(now, name === 'clock' ? 0 : Math.random() * buffer.duration);
      p = { src, gain };
      playing.set(name, p);
    }
    if (!p) continue;
    p.gain.gain.cancelScheduledValues(now);
    p.gain.gain.setValueAtTime(p.gain.gain.value, now);
    p.gain.gain.linearRampToValueAtTime(volume, now + FADE_S);
    if (volume === 0) {
      p.src.stop(now + FADE_S + 0.05);
      playing.delete(name);
    }
  }
}
function nextBird(ms: number) {
  bird = setTimeout(() => {
    sing(SINGERS[Math.floor(Math.random() * SINGERS.length)], (levels.birds ?? 0) / 100);
    nextBird(3500 + Math.random() * 9000);
  }, ms);
}
onMix(apply);

/** What the shelf plays from now on; nothing at all when it is off. */
export function playShelf(next: Levels) {
  if (SOUNDS.every((s) => (levels[s] ?? 0) === (next[s] ?? 0))) return;
  levels = { ...next };
  apply();
}

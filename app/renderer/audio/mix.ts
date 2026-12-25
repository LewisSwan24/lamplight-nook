import type { SoundKind } from '../../shared/comfort';
import type { Period } from '../game/daytime';

/** Sound effects, as built by scripts/audio/sfx.py into assets/audio/<name>.ogg. */
export const SFX = ['click', 'open', 'close', 'ask', 'success', 'fail', 'serious', 'door', 'mallet', 'pencil', 'ding', 'bell', 'quack', 'whistle', 'boom'] as const;
export type Sfx = (typeof SFX)[number];

/** Sounds of the shop itself (not the UI): softer, and never stacked on top of each other. */
const AMBIENT: Partial<Record<Sfx, { level: number; gapMs: number }>> = {
  door: { level: 0.7, gapMs: 1500 },
  mallet: { level: 0.6, gapMs: 6000 },
  pencil: { level: 0.5, gapMs: 8000 },
  // The ducks at the crusts (plan-2.0.md J20), not one on top of another.
  quack: { level: 0.6, gapMs: 2500 },
  // Fireworks over the river on New Year's night (plan-2.0.md J45): a round's shells go up a little apart.
  whistle: { level: 0.3, gapMs: 250 },
  boom: { level: 0.6, gapMs: 250 },
};
/** Music sits well under the effects, and quieter as the evening goes on (design 8). */
const MUSIC_LEVEL = 0.35;
const MUSIC_BY_PERIOD: Record<Period, number> = { dawn: 0.8, day: 1, dusk: 0.85, night: 0.6 };

/** `band`: the river band can be heard (plan-2.1.md K6), and the shop's own music makes way. */
export type MixState = { volume: number; muted: boolean; serious: boolean; period: Period; band?: boolean; /** The music beside the rest, 0-100 (K10). */ music?: number; /** Kinds the user has switched off (K167). */ hush?: readonly SoundKind[] };
/** Which kind a sound is; the bell for a reminder and the one alert are of none, and are always heard. */
const KIND_OF: Partial<Record<Sfx, SoundKind>> = { click: 'cards', open: 'cards', close: 'cards', ask: 'cards', success: 'cards', fail: 'cards', door: 'work', mallet: 'work', pencil: 'work', ding: 'work', quack: 'town', whistle: 'town', boom: 'town' };
const MUSIC_UNDER_BAND = 0.1;

/** Music volume, 0-1. Serious mode stops the music. */
export function musicVolume(s: MixState): number {
  if (s.muted || s.serious) return 0;
  return (s.volume / 100) * MUSIC_LEVEL * MUSIC_BY_PERIOD[s.period] * (s.band ? MUSIC_UNDER_BAND : 1) * ((s.music ?? 100) / 100);
}

/**
 * Volume for one effect, 0-1, or 0 to skip it. During serious mode the only sound is the one alert;
 * shop sounds are skipped if the same one played too recently (lastAt: when it last played).
 */
export function sfxVolume(name: Sfx, s: MixState, now: number, lastAt?: number): number {
  if (s.muted || (s.serious && name !== 'serious')) return 0;
  if (KIND_OF[name] && s.hush?.includes(KIND_OF[name])) return 0;
  const ambient = AMBIENT[name];
  if (ambient && lastAt !== undefined && now - lastAt < ambient.gapMs) return 0;
  return (s.volume / 100) * (ambient?.level ?? 1);
}

/** The band on the stage at `level`, 0-1 (plan-2.1.md K6). */
export const bandVolume = (level: number, s: MixState): number => (s.muted || s.serious ? 0 : (s.volume / 100) * 0.55 * level);

/** A sound off the sound shelf at `level`, 0-1 (plan-2.1.md K22): as loud as the user set it, quiet with the rest. */
export const shelfVolume = (level: number, s: MixState): number => (s.muted || s.serious ? 0 : (s.volume / 100) * 0.7 * level ** 1.5);

/** The streets' loops sit under the effects (plan-2.0.md J20). */
const LOOP_LEVEL = 0.5;

/** Volume for a loop at `level` (audio/ambience.ts), 0-1: none when muted or serious. */
export function loopVolume(level: number, s: MixState): number {
  if (s.muted || s.serious || level <= 0 || s.hush?.includes('town')) return 0;
  return (s.volume / 100) * LOOP_LEVEL * level;
}

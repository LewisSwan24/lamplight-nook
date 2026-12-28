import { intoPlace } from './into-place';
import { DEFAULT_SCENE, cleanScene } from '../shared/scenes';
import { cleanFurnishing, cleanFurnishings } from '../shared/furnish';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { putAside } from './aside';
import { dirname, join } from 'node:path';
import { DEFAULT_AVATAR, cleanAvatar } from '../shared/avatars';
import { strings } from '../shared/i18n';
import { BUDGET_CHOICES, MONTH_CAP_CHOICES, type LanguageChoice, type Settings } from '../shared/types';
import { MONTH_CAP_DEFAULT } from './budget';
import { DEFAULT_TIER, cleanTier } from '../shared/models';
import { DEFAULT_PROVIDER, cleanProvider } from '../shared/providers';
import { cleanBubbleTime, cleanColourAid, cleanLineRoom, cleanMusic, cleanTextSize, COMFORT, HOUR_WISHES, DARK_CARDS, HOURS, LAMP_WISHES, SOUND_KINDS, PAPERS, EYE_RESTS, MORNINGS, SHOP_NAME_CHARS, MINI_CORNERS, MINI_SIZES, SKY_WISHES, WARMTHS } from '../shared/comfort';

/**
 * What Electron's setLoginItemSettings is given for "open in the tray when the computer starts" (road-to-1.2.md B6). The
 * arguments stay the same switched off, so Windows finds the entry it made.
 */
export const loginItem = (on: boolean) => ({ openAtLogin: on, args: ['--tray'] });

/** Default folder for commissions: ~/Documents/<app>/<commissions> (folder names come from the locale). */
export const defaultWorkRoot = (documentsDir: string) => join(documentsDir, ...strings.app.commissionRoot);

const DEFAULT_VOLUME = 70;
/** About the cost of one or two demo-sized commissions. */
const DEFAULT_BUDGET = 3;

const LANGUAGES: readonly LanguageChoice[] = ['system', 'zh-CN', 'en'];
const cleanLanguage = (v: unknown) => (LANGUAGES.includes(v as LanguageChoice) ? (v as LanguageChoice) : undefined);

const cleanBudget = (v: unknown) => (BUDGET_CHOICES as readonly unknown[]).includes(v) ? (v as number) : undefined;
const cleanMonthCap = (v: unknown) => (MONTH_CAP_CHOICES as readonly unknown[]).includes(v) ? (v as number) : undefined;

/** A whole number from 0 to 100, or undefined for anything that isn't a number. */
const cleanVolume = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.min(100, Math.max(0, v))) : undefined);

/** User settings kept as JSON in the app's data folder. Unknown or broken files fall back to defaults. */
export class SettingsStore {
  private data: Settings;
  /** The file could not be read when the shop opened, for the shop to tell the user. */
  damaged = false;
  /** The monthly cap was set above the default this opening, from what the shop spent before it had one: said once. */
  raisedMonthCap = false;

  /** `firstMonthCap` decides the monthly cap for settings saved before there was one (budget.ts startingMonthCap). */
  constructor(private file: string, documentsDir: string, firstMonthCap = () => MONTH_CAP_DEFAULT) {
    const defaults: Settings = { name: '', avatar: DEFAULT_AVATAR, workRoot: defaultWorkRoot(documentsDir), onboarded: false, muted: false, detailed: false, volume: DEFAULT_VOLUME, ...COMFORT, captions: false, reducedMotion: false, powerSaving: false, handInFirst: false, lan: false, lanPort: 0, notify: true, closeToTray: false, openAtLogin: false, sendTo: false, schedulesPaused: false, connectionsPaused: false, mini: true, updates: true, scene: DEFAULT_SCENE, furnish: cleanFurnishings(undefined), modelTier: DEFAULT_TIER, provider: DEFAULT_PROVIDER, budgetUsd: DEFAULT_BUDGET, monthCapUsd: MONTH_CAP_DEFAULT, language: 'system' };
    const saved = this.read();
    this.data = { ...defaults, ...saved };
    if (!this.data.workRoot) this.data.workRoot = defaults.workRoot;
    this.data.volume = cleanVolume(this.data.volume) ?? DEFAULT_VOLUME;
    this.data.textSize = cleanTextSize(this.data.textSize) ?? COMFORT.textSize;
    this.data.bubbleTime = cleanBubbleTime(this.data.bubbleTime) ?? COMFORT.bubbleTime;
    this.data.lineRoom = cleanLineRoom(this.data.lineRoom) ?? COMFORT.lineRoom;
    this.data.colourAid = cleanColourAid(this.data.colourAid) ?? COMFORT.colourAid;
    this.data.music = cleanMusic(this.data.music) ?? COMFORT.music;
    this.data.budgetUsd = cleanBudget(this.data.budgetUsd) ?? DEFAULT_BUDGET;
    this.data.modelTier = cleanTier(this.data.modelTier) ?? DEFAULT_TIER;
    this.data.provider = cleanProvider(this.data.provider) ?? DEFAULT_PROVIDER;
    if (cleanMonthCap(saved.monthCapUsd) === undefined) {
      this.data.monthCapUsd = firstMonthCap();
      this.raisedMonthCap = this.data.monthCapUsd !== MONTH_CAP_DEFAULT;
      // Decided once: what is spent from now on, under the cap, must not decide it again.
      if (existsSync(this.file)) this.write();
    }
    this.data.language = cleanLanguage(this.data.language) ?? 'system';
    this.data.avatar = cleanAvatar(this.data.avatar) ?? DEFAULT_AVATAR;
    this.data.scene = cleanScene(this.data.scene) ?? DEFAULT_SCENE;
    this.data.furnish = cleanFurnishings(this.data.furnish);
  }

  get(): Settings {
    return { ...this.data };
  }

  update(patch: Partial<Settings>): Settings {
    const clean: Partial<Settings> = {};
    if (typeof patch.name === 'string') clean.name = patch.name.trim().slice(0, 20);
    if (typeof patch.workRoot === 'string' && patch.workRoot.trim()) clean.workRoot = patch.workRoot.trim();
    for (const flag of ['onboarded', 'muted', 'detailed', 'captions', 'reducedMotion', 'powerSaving', 'handInFirst', 'notify', 'closeToTray', 'openAtLogin', 'sendTo', 'schedulesPaused', 'connectionsPaused', 'mini', 'updates', 'lan', 'contrast', 'plainFont', 'ruler', 'lunar', 'wideLetters', 'readAloud', 'warmNight', 'bigPointer', 'bigFocus', 'quickNote', 'focusHold', 'mono'] as const) {
      if (typeof patch[flag] === 'boolean') clean[flag] = patch[flag];
    }
    // The home-network port (docs/plan-1.5.md E1): picked once, kept; 0 until then.
    if (Number.isInteger(patch.lanPort) && patch.lanPort! >= 1024 && patch.lanPort! <= 65535) clean.lanPort = patch.lanPort;
    const avatar = cleanAvatar(patch.avatar);
    if (avatar !== undefined) clean.avatar = avatar;
    const volume = cleanVolume(patch.volume);
    if (volume !== undefined) clean.volume = volume;
    const textSize = cleanTextSize(patch.textSize);
    if (textSize !== undefined) clean.textSize = textSize;
    const colourAid = cleanColourAid(patch.colourAid);
    if (colourAid) clean.colourAid = colourAid;
    const lineRoom = cleanLineRoom(patch.lineRoom);
    if (lineRoom !== undefined) clean.lineRoom = lineRoom;
    const bubbleTime = cleanBubbleTime(patch.bubbleTime);
    if (bubbleTime !== undefined) clean.bubbleTime = bubbleTime;
    if (typeof patch.voice === 'string') clean.voice = patch.voice.slice(0, 200);
    if (typeof patch.voiceRate === 'number' && patch.voiceRate >= 0.5 && patch.voiceRate <= 2) clean.voiceRate = patch.voiceRate;
    if (SKY_WISHES.includes(patch.skyWish!)) clean.skyWish = patch.skyWish;
    if (HOUR_WISHES.includes(patch.hourWish!)) clean.hourWish = patch.hourWish;
    if (WARMTHS.includes(patch.warmth as 0)) clean.warmth = patch.warmth;
    if (typeof patch.shopName === 'string') clean.shopName = [...patch.shopName.replace(/\s+/g, ' ').trim()].slice(0, SHOP_NAME_CHARS).join('');
    if (LAMP_WISHES.includes(patch.lampWish!)) clean.lampWish = patch.lampWish;
    if (Array.isArray(patch.hush)) clean.hush = SOUND_KINDS.filter((k) => patch.hush!.includes(k));
    if (PAPERS.includes(patch.paper!)) clean.paper = patch.paper;
    if (EYE_RESTS.includes(patch.eyeRest!)) clean.eyeRest = patch.eyeRest;
    if (MORNINGS.includes(patch.morning!)) clean.morning = patch.morning;
    if (typeof patch.morningTold === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(patch.morningTold)) clean.morningTold = patch.morningTold;
    if (MINI_CORNERS.includes(patch.miniCorner!)) clean.miniCorner = patch.miniCorner;
    if (MINI_SIZES.includes(patch.miniSize!)) clean.miniSize = patch.miniSize;
    if (DARK_CARDS.includes(patch.darkCards!)) clean.darkCards = patch.darkCards;
    if (HOURS.includes(patch.quietFrom!)) clean.quietFrom = patch.quietFrom;
    if (HOURS.includes(patch.quietTo!)) clean.quietTo = patch.quietTo;
    const music = cleanMusic(patch.music);
    if (music !== undefined) clean.music = music;
    const budget = cleanBudget(patch.budgetUsd);
    if (budget !== undefined) clean.budgetUsd = budget;
    const tier = cleanTier(patch.modelTier);
    if (tier) clean.modelTier = tier;
    const provider = cleanProvider(patch.provider);
    if (provider) clean.provider = provider;
    const monthCap = cleanMonthCap(patch.monthCapUsd);
    if (monthCap !== undefined) clean.monthCapUsd = monthCap;
    const scene = cleanScene(patch.scene);
    if (scene) clean.scene = scene;
    // Furnishing is saved one scene at a time; the other scene keeps its own.
    if (patch.furnish && typeof patch.furnish === 'object') {
      const next = { ...this.data.furnish };
      for (const s of ['cafe', 'study'] as const) if (s in patch.furnish) next[s] = cleanFurnishing((patch.furnish as Record<string, unknown>)[s]);
      clean.furnish = next;
    }
    const language = cleanLanguage(patch.language);
    if (language) clean.language = language;
    this.data = { ...this.data, ...clean };
    this.write();
    return this.get();
  }

  private write() {
    mkdirSync(dirname(this.file), { recursive: true });
    // Write then rename so a crash never leaves a half-written file.
    writeFileSync(`${this.file}.tmp`, JSON.stringify(this.data, null, 2));
    intoPlace(`${this.file}.tmp`, this.file);
  }

  private read(): Partial<Settings> {
    if (!existsSync(this.file)) return {};
    try {
      const parsed = JSON.parse(readFileSync(this.file, 'utf8'));
      if (typeof parsed !== 'object' || !parsed || Array.isArray(parsed)) throw new Error('not settings');
      return parsed;
    } catch {
      putAside(this.file);
      this.damaged = true;
      return {};
    }
  }
}

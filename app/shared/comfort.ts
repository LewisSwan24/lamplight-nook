/**
 * How the shop is easiest on the eyes and ears (plan-2.1.md K10): the size of its text, how long what is said stays up,
 * and how loud the music is beside the rest. Pure: what each may be, and what an odd value becomes.
 */
export const TEXT_SIZES = [1, 1.15, 1.3, 1.5] as const;
export const BUBBLE_TIMES = [1, 1.5, 2.5] as const;
/** Room between the lines on a card (plan-2.1.md K282): as drawn, more, a lot more. */
export const LINE_ROOMS = [0, 1, 2] as const;
/** Colours moved to where they are told apart (plan-2.1.md K318): for eyes weak in red, in green or in blue. */
export const COLOUR_AIDS = ['none', 'red', 'green', 'blue'] as const;
export type ColourAid = (typeof COLOUR_AIDS)[number];
export type Comfort = { colourAid: ColourAid; textSize: number; lineRoom: number; bubbleTime: number; music: number; contrast: boolean; plainFont: boolean; /** Bubbles read out, by which voice and how fast (K35). */ readAloud: boolean; voice: string; voiceRate: number; /** The weather and the hour in the shop and on the street (K44): 'real' goes by the day. */ skyWish: SkyWish; hourWish: HourWish; /** The whole window a little warmer (K45), 0 to 3, and whether only after sunset by the clock. */ warmth: number; warmNight: boolean; bigPointer: boolean; bigFocus: boolean; /** Letters further apart on cards (plan-2.1.md K388). */ wideLetters: boolean; /** The lunar day in the calendar, in Chinese (plan-2.1.md K382). */ lunar: boolean; /** A ruler over what is read (plan-2.1.md K371). */ ruler: boolean; /** Ctrl+Alt+N writes a note from anywhere (K48). */ quickNote: boolean; /** What comes due in a stretch of focus is told after it (plan-2.1.md K443). */ focusHold: boolean; /** Quiet hours (K56): from this hour to that one no sound and no notices; the same hour twice is never. */ quietFrom: number; quietTo: number; /** Cards on dark paper (K73): never, after sunset by the clock, or always. */ darkCards: DarkCards; /** What the shop at home is called (K104); empty for its own name. */ shopName: string; /** Told to look up after so many minutes at the computer (K114); 0 for never. */ eyeRest: EyeRest; /** The hour the day is told of, and the day it last was. */ morning: (typeof MORNINGS)[number]; morningTold: string; /** The paper the cards are on (K129). */ paper: PaperTone; /** Sounds switched off by kind, and both ears the same (K167). */ hush: SoundKind[]; mono: boolean; /** The lamps in the shop (K168). */ lampWish: LampWish; /** Where the corner window stands, and how many times its size (K80). */ miniCorner: MiniCorner; miniSize: (typeof MINI_SIZES)[number] };
export const MINI_CORNERS = ['bottomRight', 'bottomLeft', 'topRight', 'topLeft'] as const;
export type MiniCorner = (typeof MINI_CORNERS)[number];
export const MINI_SIZES = [1, 1.25, 1.5, 2] as const;
export const DARK_CARDS = ['never', 'evening', 'always'] as const;
export type DarkCards = (typeof DARK_CARDS)[number];
export const HOURS = Array.from({ length: 24 }, (_, h) => h);
export const isQuiet = (hour: number, { quietFrom: from, quietTo: to }: Pick<Comfort, 'quietFrom' | 'quietTo'>) => (from <= to ? hour >= from && hour < to : hour >= from || hour < to);
export const WARMTHS = [0, 1, 2, 3] as const;
export const SKY_WISHES = ['real', 'clear', 'rain', 'snow', 'fog', 'wind', 'petals', 'leaves'] as const;
export type SkyWish = (typeof SKY_WISHES)[number];
export const HOUR_WISHES = ['real', 'dawn', 'day', 'dusk', 'night'] as const;
export type HourWish = (typeof HOUR_WISHES)[number];
export const COMFORT: Comfort = { colourAid: 'none', textSize: 1, lineRoom: 0, bubbleTime: 1, music: 100, contrast: false, plainFont: false, readAloud: false, voice: '', voiceRate: 1, skyWish: 'real', hourWish: 'real', warmth: 0, warmNight: true, bigPointer: false, bigFocus: false, wideLetters: false, lunar: true, ruler: false, quickNote: false, focusHold: false, quietFrom: 0, quietTo: 0, darkCards: 'never', miniCorner: 'bottomRight', miniSize: 1, shopName: '', eyeRest: 0, morning: 0, morningTold: '', paper: 'cream', hush: [], mono: false, lampWish: 'usual' };
export const SHOP_NAME_CHARS = 12;
export const PAPERS = ['cream', 'white', 'blue', 'green', 'pink'] as const;
export type PaperTone = (typeof PAPERS)[number];
export const SOUND_KINDS = ['cards', 'work', 'town', 'tower'] as const;
export type SoundKind = (typeof SOUND_KINDS)[number];
export const LAMP_WISHES = ['soft', 'usual', 'bright'] as const;
export type LampWish = (typeof LAMP_WISHES)[number];
export const EYE_RESTS = [0, 20, 30, 45, 60] as const;
export type EyeRest = (typeof EYE_RESTS)[number];
/** The hour one word about the day is told at (plan-2.1.md K414); 0 for never. */
export const MORNINGS = [0, 7, 8, 9, 10, 11] as const;

export const cleanTextSize = (v: unknown) => TEXT_SIZES.find((t) => t === v);
export const cleanColourAid = (v: unknown) => COLOUR_AIDS.find((t) => t === v);
export const cleanLineRoom = (v: unknown) => LINE_ROOMS.find((t) => t === v);
export const cleanBubbleTime = (v: unknown) => BUBBLE_TIMES.find((t) => t === v);
export const cleanMusic = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.min(100, Math.max(0, v))) : undefined);

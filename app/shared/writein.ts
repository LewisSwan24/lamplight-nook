/** The language a commission's files are written in, when it is not the shop's own (plan-2.1.md K187): by code, with the name the staff are told. Pure. */
export const WRITE_IN = {
  'zh-Hans': 'Simplified Chinese', 'zh-Hant': 'Traditional Chinese', en: 'English', ja: 'Japanese', ko: 'Korean', fr: 'French', de: 'German', es: 'Spanish', pt: 'Portuguese',
  it: 'Italian', nl: 'Dutch', ru: 'Russian', vi: 'Vietnamese', th: 'Thai', id: 'Indonesian', ms: 'Malay', ar: 'Arabic', hi: 'Hindi',
} as const;
export type WriteIn = keyof typeof WRITE_IN;
export const WRITE_INS = Object.keys(WRITE_IN) as WriteIn[];
export const cleanWriteIn = (v: unknown): WriteIn | undefined => WRITE_INS.find((w) => w === v);

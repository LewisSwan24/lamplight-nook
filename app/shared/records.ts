import { readConcerts, TUNE_IDS, type TuneId } from './bandstand';
import type { ShopState } from './types';

/**
 * The record player (plan-2.1.md K47): the band's tunes once you have sat and heard them by the river, and six quiet ones
 * for the shop, some there from the start and some that come with what you have done. Pure: which records there are.
 */
export const RECORD_IDS = ['kettle', 'rainyday', 'latework', 'chestnut', 'snowfall', 'stargazing'] as const;
export type RecordId = (typeof RECORD_IDS)[number];
export type AnyTune = TuneId | RecordId;
export const SHELF: readonly AnyTune[] = [...RECORD_IDS, ...TUNE_IDS];
const TEN = 10;
const FRIENDLY = 12;

export function recordsHere(s: Pick<ShopState, 'done' | 'town'>): Set<AnyTune> {
  const have = new Set<AnyTune>(['kettle', 'rainyday', 'latework']);
  if ((s.town?.cat?.fond ?? 0) >= FRIENDLY) have.add('chestnut');
  if (s.done >= TEN) have.add('snowfall');
  if (s.town?.stars?.length) have.add('stargazing');
  for (const c of readConcerts(s.town?.concerts)) have.add(c.tune);
  return have;
}

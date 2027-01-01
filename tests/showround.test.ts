import { describe, expect, it } from 'vitest';
import { LOCALES } from '../app/shared/i18n';
import { PLACES } from '../app/shared/places';
import { isShownIn, SHOWN_IN, shownKey, stopsIn } from '../app/shared/showround';

describe('being shown round a shop', () => {
  it('goes to everything with a tool in it and ends at the counter', () => {
    for (const room of SHOWN_IN) expect(stopsIn(room)).toEqual([...Object.keys(PLACES[room]), 'counter']);
    expect(isShownIn('clinic')).toBe(true);
    expect(isShownIn('cafe')).toBe(false);
  });

  it.each(['zh-CN', 'en'] as const)('has one short line for every stop, and none for a thing that is not there (%s)', (lang) => {
    const says = LOCALES[lang].ui.showRound.says as Record<string, Record<string, string>>;
    expect(Object.keys(says).sort()).toEqual([...SHOWN_IN].sort());
    for (const room of SHOWN_IN) {
      expect(Object.keys(says[room])).toEqual(stopsIn(room));
      // One bubble, no longer than any other line of the staff.
      for (const line of Object.values(says[room])) expect(line.length, line).toBeLessThanOrEqual(LOCALES[lang].lineLint.maxBubble);
    }
  });

  it('says nothing at the clinic that only a doctor should', () => {
    for (const lang of ['zh-CN', 'en'] as const) expect(Object.values(LOCALES[lang].ui.showRound.says.clinic).join()).not.toMatch(/停药|减药|剂量|诊断|dose|diagnos|stop taking/i);
  });

  it('is remembered under a name the shop can keep', () => {
    for (const room of SHOWN_IN) expect(shownKey(room)).toMatch(/^[\w-]{1,64}$/);
  });
});

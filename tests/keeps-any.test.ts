import { describe, expect, it } from 'vitest';
import { emptyDesk, readDesk } from '../app/shared/desk';
import { keepsAny, ownParts } from '../app/shared/takeaway';

describe('whether anything of the user is kept', () => {
  it('says no for a new shop, and yes as soon as there is one part to hand over', () => {
    expect(keepsAny(emptyDesk())).toBe(false);
    for (const some of [{ days: { '2026-12-28': 'Snow.' } }, { notes: [{ id: 'n1', text: 'Milk', day: '2026-12-28', color: 0 }] }, { meals: { '2026-12-28': ['Soup', '', ''] } }]) {
      const desk = readDesk({ ...emptyDesk(), ...some });
      expect(ownParts(desk, new Map())).toHaveLength(1);
      expect(keepsAny(desk)).toBe(true);
    }
  });
});

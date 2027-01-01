import { describe, expect, it } from 'vitest';
import { cameBack, handedIn, keepUnsent, unsent } from '../app/shared/unsent';

/** Words for a change are not written twice (D47). */
describe('what was written and did not get in', () => {
  const never = { ok: false, recordingPath: '' };
  it('is kept as it is typed, for its own work only, and gone once it is wiped out', () => {
    keepUnsent('a', '字大一点');
    expect(unsent('a')).toBe('字大一点');
    expect(unsent('b')).toBe('');
    keepUnsent('a', '  ');
    expect(unsent('a')).toBe('');
  });
  it('goes when it is handed in, and comes back when the shop could not begin', () => {
    for (const error of ['held', 'monthCap', 'tooBig', 'place', 'provider', 'cancelled']) {
      keepUnsent('c', '换一套颜色');
      handedIn('c');
      expect(unsent('c')).toBe('');
      expect(cameBack('c', '换一套颜色', { ...never, error }), error).toBe(true);
      expect(unsent('c')).toBe('换一套颜色');
    }
  });
  it('does not come back when the round was under way or done, or the work is gone', () => {
    handedIn('d');
    expect(cameBack('d', 'x', { ok: true, recordingPath: 'r.jsonl' })).toBe(false);
    expect(cameBack('d', 'x', { ok: false, recordingPath: 'r.jsonl', error: 'net' })).toBe(false);
    expect(cameBack('d', 'x', { ...never, error: 'gone' })).toBe(false);
    expect(unsent('d')).toBe('');
  });
  it('leaves alone what was written since', () => {
    handedIn('e');
    keepUnsent('e', '新写的');
    cameBack('e', '早先写的', { ...never, error: 'held' });
    expect(unsent('e')).toBe('新写的');
  });
});

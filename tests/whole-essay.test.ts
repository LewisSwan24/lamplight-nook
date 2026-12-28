import { expect, it } from 'vitest';
import { changeDesk, emptyDesk } from '../app/shared/desk';

it('a slip saved with a whole essay pasted into it keeps the whole essay', () => {
  const essay = `帮我改改这篇：${'夏天的傍晚，我和外婆坐在门口。'.repeat(1200)}完`;
  const kept = changeDesk(emptyDesk(), { do: 'saveSlip', name: '作文', slip: { want: essay } }, '2026-12-28', 1798412400000);
  expect(kept?.slips[0].want).toBe(essay);
});

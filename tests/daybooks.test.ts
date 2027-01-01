import { expect, it } from 'vitest';
import { dayBooks } from '../app/shared/daybooks';
import { changeDesk, emptyDesk, type Desk, type DeskChange } from '../app/shared/desk';

const D = '2026-12-29';
const build = (...cs: DeskChange[]): Desk => cs.reduce((d, c, i) => changeDesk(d, c, D, 100 + i)!, emptyDesk());
it('the printed day has the medicines by the hour, tonight\'s homework and the bag for tomorrow', () => {
  const desk = build({ do: 'keepPill', pill: { name: '降压药', who: '妈妈', dose: '1 片', at: ['08:00', '20:00'], each: 1, taken: [{ day: D, at: '08:00', when: '08:10' }] } }, { do: 'keepPill', pill: { name: '停了的', at: ['09:00'], until: '2026-12-01', each: 1, taken: [] } },
    { do: 'keepBag', text: '水杯', days: [3] }, { do: 'keepBag', text: '画笔', days: [4] },
    { do: 'addHomework', items: [{ subject: '语文', text: '背诵第3课', due: '2026-12-30' }, { subject: '数学', text: '补昨天的', due: '2026-12-28' }, { text: '明天带跳绳', due: '2026-12-30', bring: true }, { subject: '英语', text: '听写', due: '2027-01-05' }] });
  expect(dayBooks(desk, D)).toEqual({
    pills: [{ at: '08:00', name: '妈妈 降压药 1 片', done: true }, { at: '20:00', name: '妈妈 降压药 1 片', done: false }],
    homework: ['语文 背诵第3课', '数学 补昨天的'], bag: ['跳绳', '水杯'],
  });
  expect(dayBooks(emptyDesk(), D)).toEqual({ pills: [], homework: [], bag: [] });
});

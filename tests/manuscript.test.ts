import { describe, expect, it } from 'vitest';
import { changeDesk, emptyDesk, readDesk } from '../app/shared/desk';
import { chaptersOf, doneBy, lookAt, perDay, looked, nameSlips, numberSlips, readManuscripts, writtenOn, type Manuscript } from '../app/shared/manuscript';

const m = (days: [string, number][], more: Partial<Manuscript> = {}): Manuscript => ({ id: 'n1', name: '长稿', file: 'C:\\a.docx', days: days.map(([day, n]) => ({ day, n })), ...more });
const ch = (...titles: string[]) => titles.map((title) => ({ title, n: 1 }));
describe('the chapters', () => {
  it('by the headings of the file, the smaller ones inside', () => {
    expect(chaptersOf('# 书名\n前言一句\n## 第一章 雨\n雨下了一夜。\n### 小节\n又停了\n## 第二章 晴\nHello big world')).toEqual([{ title: '书名', n: 4 }, { title: '第一章 雨', n: 10 }, { title: '第二章 晴', n: 3 }]);
  });
  it('or by lines that say so, but not by a sentence about one', () => {
    expect(chaptersOf('楔子\n风\n第一章\n雨下\n他翻到第二章，读了很久，直到灯灭了，外面的雨还没有停下来的意思，窗子响个不停，他终于合上了书。\nChapter 2\nx').map((c) => c.title)).toEqual(['楔子', '第一章', 'Chapter 2']);
  });
  it('numbered twice or skipped; a new volume begins again', () => {
    expect(numberSlips(ch('第一章', '第二章', '第二章 又', '第五章', '第十二章'))).toEqual([{ kind: 'twice', n: 2 }, { kind: 'skips', from: 2, to: 5 }, { kind: 'skips', from: 5, to: 12 }]);
    expect(numberSlips(ch('第一章', '第二章', '第一章', 'Chapter 2', '尾声'))).toEqual([]);
  });
});
describe('a name written another way', () => {
  it('is found next to the usual one, with where it stands', () => {
    const text = `${'张晓明走进门。'.repeat(8)}那天张小明没有来。${'She saw Catherine again. '.repeat(6)}Then came Katherine home.`;
    expect(nameSlips(text)).toMatchObject([{ usual: '张晓明', odd: '张小明', times: 1 }, { usual: 'Catherine', odd: 'Katherine', times: 1 }]);
    expect(nameSlips(text)[0]).toMatchObject({ near: expect.stringContaining('张小明') });
    // Quoted from its own line, not into the next chapter.
    expect(nameSlips(`${'张晓明来了。'.repeat(8)}\n张小明走了。\n# 第四章`)[0]).toMatchObject({ near: '张小明走了。' });
  });
  it('and two people, a plural or other words are left alone', () => {
    expect(nameSlips(`${'张晓明走进门。'.repeat(8)}${'张晓红也来了。'.repeat(7)}`)).toEqual([]);
    expect(nameSlips(`${'张晓明走进门。'.repeat(8)}张晓的书。`)).toEqual([]);
    expect(nameSlips(`${'They met Martin there. '.repeat(6)}They met the Martins there.`)).toEqual([]);
  });
});
describe('day by day', () => {
  it('what was written today, against the last look before', () => {
    const a = looked(looked(m([['2026-12-20', 1000]]), '2026-12-29', 1500), '2026-12-29', 1800);
    expect(a.days).toHaveLength(2);
    expect([writtenOn(a, '2026-12-29'), writtenOn(a, '2026-12-20'), writtenOn(a, '2026-12-28')]).toEqual([800, null, null]);
  });
  it('when it will be done at this pace, only when there is something to tell by', () => {
    expect(doneBy(m([['2026-12-19', 1000], ['2026-12-29', 2000]], { goal: 3000 }), '2026-12-29')).toBe('2027-01-08');
    expect(doneBy(m([['2026-12-27', 1000], ['2026-12-29', 2000]], { goal: 3000 }), '2026-12-29')).toBeNull();
    expect(doneBy(m([['2026-12-19', 2000], ['2026-12-29', 1900]], { goal: 3000 }), '2026-12-29')).toBeNull();
    expect(doneBy(m([['2026-12-19', 1000], ['2026-12-29', 2000]]), '2026-12-29')).toBeNull();
  });
  it('reads back from a file, and an older desk has none', () => {
    expect(readManuscripts([m([['2026-12-29', 5]]), { ...m([]), id: 'x' }, { ...m([]), name: ' ' }, { ...m([]), id: 'n2', days: [{ day: 'x', n: 1 }], goal: -1 }])).toEqual([m([['2026-12-29', 5]]), m([], { id: 'n2' })]);
    const { manuscripts: _, ...old } = emptyDesk();
    expect(readDesk(old).manuscripts).toEqual([]);
  });
  it('a long one is looked at quickly', () => {
    const text = Array.from({ length: 60 }, (_, i) => `第${i + 1}章\n${'张晓明在河边走了很久，王小雨没有说话。'.repeat(280)}`).join('\n');
    const from = performance.now();
    const look = lookAt('n1', text);
    expect(look.chapters).toHaveLength(60);
    expect(look.slips).toEqual([]);
    expect(performance.now() - from).toBeLessThan(3000);
  });
});
it('the window can set a goal or let go of one, but not name a file', () => {
  const desk = changeDesk(emptyDesk(), { do: 'keepManuscript', file: 'C:\\长稿.docx', name: '长稿', n: 100 }, '2026-12-29', 5)!;
  expect(desk.manuscripts).toEqual([{ id: 'n5', name: '长稿', file: 'C:\\长稿.docx', days: [{ day: '2026-12-29', n: 100 }] }]);
  expect(changeDesk(desk, { do: 'keepManuscript', file: 'C:\\长稿.docx', name: '长稿', n: 150 }, '2026-12-30', 9)!.manuscripts).toMatchObject([{ id: 'n5', days: [{ n: 100 }, { n: 150 }] }]);
  // Moved in from another computer: the days stay, and the place is what the user chooses here.
  const moved = { ...desk, manuscripts: [{ ...desk.manuscripts[0], file: '' }] };
  expect(changeDesk(moved, { do: 'keepManuscript', file: 'D:\\长稿.docx', name: '长稿', n: 150 }, '2026-12-30', 9)!.manuscripts).toMatchObject([{ id: 'n5', file: 'D:\\长稿.docx', days: [{ n: 100 }, { n: 150 }] }]);
  expect(changeDesk(desk, { do: 'manuscriptGoal', id: 'n5', goal: 80000 }, '2026-12-29', 9)!.manuscripts[0].goal).toBe(80000);
  expect(changeDesk(desk, { do: 'dropManuscript', id: 'n5' }, '2026-12-29', 9)!.manuscripts).toEqual([]);
});

describe('to be done by a day', () => {
  const due = '2027-01-07';
  it('says how much a day, today among them, and what is left of today', () => {
    // 10,000 to go over ten days, 400 of them written today.
    expect(perDay(m([['2026-12-28', 70000], ['2026-12-29', 70400]], { goal: 80000, due }), '2026-12-29')).toEqual({ a: 1000, left: 600, days: 10 });
    // Not opened yet today: all of today is to be written.
    expect(perDay(m([['2026-12-28', 70000]], { goal: 80000, due }), '2026-12-29')).toEqual({ a: 1000, left: 1000, days: 10 });
    // The first look is where it starts, and cutting is no reason to write less.
    expect(perDay(m([['2026-12-29', 70000]], { goal: 80000, due }), '2026-12-29')).toEqual({ a: 1000, left: 1000, days: 10 });
    expect(perDay(m([['2026-12-28', 70000], ['2026-12-29', 69000]], { goal: 80000, due }), '2026-12-29')!.left).toBe(1000);
  });
  it('and nothing without a day or a length, after the day, or when it is long enough', () => {
    const days: [string, number][] = [['2026-12-28', 70000]];
    expect(perDay(m(days, { goal: 80000 }), '2026-12-29')).toBeNull();
    expect(perDay(m(days, { due }), '2026-12-29')).toBeNull();
    expect(perDay(m(days, { goal: 80000, due }), '2027-01-08')).toBeNull();
    expect(perDay(m(days, { goal: 60000, due }), '2026-12-29')).toBeNull();
  });
  it('the day is kept, stays when only the length is changed, and goes when taken out', () => {
    let desk = changeDesk(emptyDesk(), { do: 'keepManuscript', file: 'C:\\a.docx', name: 'a', n: 5 }, '2026-12-29', 5)!;
    desk = changeDesk(desk, { do: 'manuscriptGoal', id: 'n5', goal: 80000, due }, '2026-12-29', 6)!;
    desk = changeDesk(desk, { do: 'manuscriptGoal', id: 'n5', goal: 90000 }, '2026-12-29', 7)!;
    expect(readDesk(JSON.parse(JSON.stringify(desk))).manuscripts[0]).toMatchObject({ goal: 90000, due });
    expect(changeDesk(desk, { do: 'manuscriptGoal', id: 'n5', goal: 90000, due: null }, '2026-12-29', 8)!.manuscripts[0].due).toBeUndefined();
    expect(readManuscripts([{ ...m([]), due: 'soon' }])[0].due).toBeUndefined();
  });
});

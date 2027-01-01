import { describe, expect, it } from 'vitest';
import { farView, farWord, type FarEvent } from '../app/shared/farview';
import en from '../locales/en.json';
import zh from '../locales/zh-CN.json';

let t = 0;
const e = (kind: string, tool = '', plain = '', more: Partial<FarEvent> = {}): FarEvent => ({ t: ++t, kind, plain, run: 'r1', title: '记账页', ...(tool ? { tool } : {}), ...more });
const first = [e('session_start', '', '开始接活'), e('plan', '', '列了个计划', { step: { n: 1, total: 3, text: '搭页面' } }), e('tool_start', 'Read', '看 index.html'), e('tool_ok', 'Read', '看 index.html'), e('tool_start', 'Read', '看 style.css'), e('tool_start', 'Bash', '试运行 cat >'), e('tool_ok', 'Bash', '试运行 cat >'), e('tool_start', 'Bash', '试运行 cat >')];

describe('the shop as a phone sees it', () => {
  it('says in one line what is under way, and never in a command', () => {
    const v = farView(first, [{ run: 'r1', title: '记账页' }]);
    expect(v.now).toEqual([{ run: 'r1', title: '记账页', word: 'try', step: { n: 1, total: 3, text: '搭页面' } }]);
    expect(v.done).toEqual([]);
    // What is the same is one line, and what it was exactly stands behind it.
    expect(v.log[0].lines.map((l) => [l.word, l.n, l.more])).toEqual([['make', 4, ['试运行 cat >', '看 style.css', '看 index.html']], ['plan', 1, []], ['start', 1, []]]);
    // Asked and answered is one line.
    const asked = farView([...first, e('ask_user', '', '有事想问你')], []).log[0].lines;
    expect(asked[0]).toMatchObject({ word: 'ask', more: [] });
    const told = farView([...first, e('ask_user', '', '有事想问你'), e('decision', '', '你做了决定'), e('tool_start', 'Edit', '改 index.html')], []).log[0].lines;
    expect(told.map((l) => l.word)).toEqual(['make', 'decided', 'make', 'plan', 'start']);
  });
  it('one that is over is among the done, and the one under way stays by itself', () => {
    const more = [...first, e('done', '', '做完了'), e('session_start', '', '', { run: 'r2', title: '贺卡' }), e('ask_user', '', '有事想问你', { run: 'r2', title: '贺卡' })];
    const v = farView(more, [{ run: 'r1', title: '记账页' }, { run: 'r2', title: '贺卡' }]);
    expect(v.now.map((x) => [x.title, x.word])).toEqual([['贺卡', 'ask']]);
    expect(v.done.map((x) => [x.title, x.how])).toEqual([['记账页', 'done']]);
    expect(v.log.map((x) => x.title)).toEqual(['贺卡', '记账页']);
    // Made again, it is under way again; gone without a word, it is not said to be worked on.
    expect(farView([...more, e('session_start')], [{ run: 'r1', title: '记账页' }]).done).toEqual([]);
    expect(farView(first, []).now).toEqual([]);
  });
  it('a work made twice is told once, as it ended the last time', () => {
    const v = farView([e('done', '', '', { run: 'a' }), e('failed', '', '', { run: 'b' })], []);
    expect(v.done.map((x) => [x.run, x.how])).toEqual([['b', 'failed']]);
  });
  it('a device that only watches learns neither the title nor what is in it', () => {
    expect(JSON.stringify(farView([...first, e('done')], [{ run: 'r1', title: '记账页' }], true))).not.toMatch(/记账页|index|style|cat|搭页面/);
  });
  it('has words for everything, in both languages, without a name of a tool', () => {
    for (const kind of ['session_start', 'plan', 'thinking', 'tool_start', 'tool_ok', 'tool_fail', 'long_wait', 'subagent_start', 'subagent_stop', 'ask_user', 'permission', 'decision', 'done', 'failed', 'net_error', 'net_retry', 'cancelled'])
      for (const tool of ['', 'Read', 'Bash', 'WebFetch', 'mcp__nook__shot']) for (const words of [zh.ui.lan.page.far, en.ui.lan.page.far]) expect((words as Record<string, string>)[farWord({ kind, tool })!], `${kind} ${tool}`).toMatch(/\S/);
    expect(farWord({ kind: 'progress' })).toBeNull();
  });
});

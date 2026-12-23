import { describe, expect, it } from 'vitest';
import { fill, gap, LOCALES, sentences } from '../app/shared/i18n';
import { testsLine } from '../app/shared/repair';

// A line made of several sentences: Chinese marks carry their own space, so nothing goes between; English takes one space.

describe('sentences one after another', () => {
  it('stand close in Chinese and a space apart in English', () => {
    expect(sentences('找到了。', '记下了。', '都找到了。')).toBe('找到了。记下了。都找到了。');
    expect(sentences('Found it.', 'It is written down.')).toBe('Found it. It is written down.');
    expect(sentences('要断开「日历」吗？', '在这里点“断开”。')).toBe('要断开「日历」吗？在这里点“断开”。');
    expect(sentences('他说“好。”', '就走了。')).toBe('他说“好。”就走了。');
    expect(sentences('挑一个颜色', '（在手机上答了）')).toBe('挑一个颜色（在手机上答了）');
    expect(sentences('Pick a colour', '(answered on the phone)')).toBe('Pick a colour (answered on the phone)');
  });

  it('leave out what is not said', () => {
    expect(sentences('找到了。', false, undefined, '', '都找到了。')).toBe('找到了。都找到了。');
    expect(sentences('Found it.', null)).toBe('Found it.');
    expect(sentences()).toBe('');
    expect(gap('等着。')).toBe('');
    expect(gap('Waiting.')).toBe(' ');
  });

  it('read right on every card that builds a line this way', () => {
    for (const [lang, S] of Object.entries(LOCALES)) {
      const U = S.ui;
      const lines = [
        sentences(fill(U.stars.found, { name: U.stars.names.orion }), U.stars.first, U.stars.all),
        sentences(fill(U.fishing.caught, { fish: 'x' }), U.fishing.first),
        sentences(fill(U.materials.tooBig, { name: 'a' }), fill(U.materials.tooMany, { name: 'b' })),
        sentences(fill(U.budgetCap, { cap: '$1' }), fill(U.budgetLeft, { left: '$1', cap: '$5' })),
        sentences(U.budgetNoCap, fill(U.budgetLeft, { left: '$1', cap: '$5' })),
        sentences(fill(U.connections.disconnectAsk, { label: 'x' }), U.connections.kinds.calendar.grant.disconnect),
        sentences(U.setup.claudeStep3, U.setup.claudeWatching),
        sentences(U.scene.cafeAbout, U.scene.here),
        testsLine({ files: [], tests: { ran: true, passed: true, command: 'npm test', note: lang === 'en' ? 'All green.' : '都过了。' }, testsSeen: false } as never, U.repair as never),
      ];
      for (const line of lines) {
        if (lang === 'en') expect(line, line).toMatch(/[.?] \S/);
        else expect(line, line).not.toMatch(/[。！？][”」』）]? | （/);
      }
    }
  });
});

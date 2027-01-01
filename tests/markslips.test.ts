import { expect, it } from 'vitest';
import { setLocale } from '../app/shared/i18n';
import { slipPage } from '../app/shared/markslips';

it('a slip holds the marks of one pupil and nothing of the others', () => {
  setLocale('zh-CN');
  const page = slipPage({ id: 'm1', name: '三<年>二班', full: 100, who: ['小明', '小红'], tests: [{ name: '期中', got: [92, null] }, { name: '期末', got: [78, 95] }] });
  const slips = page.split('<section>').slice(1);
  expect(slips).toHaveLength(2);
  expect(slips[0]).toMatch(/小明.*92.*78.*85/s);
  expect(slips[0]).not.toMatch(/小红|95/);
  expect(slips[1]).toMatch(/小红.*没有分.*95/s);
  expect(slips[1]).not.toMatch(/小明|92|78/);
  expect(page).toContain('三&lt;年&gt;二班');
  // One test alone needs no mean under it.
  expect(slipPage({ id: 'm1', name: 'x', full: 100, who: ['a'], tests: [{ name: 't', got: [50] }] })).not.toContain('class="m"');
});

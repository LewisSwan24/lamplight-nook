import { expect, it } from 'vitest';
import { setLocale } from '../app/shared/i18n';
import { pillSheet } from '../app/shared/pillsheet';
import type { Pill } from '../app/shared/pills';

const T = '2026-12-29';
const p = (more: Partial<Pill>): Pill => ({ id: 'q1', name: '降压药', at: ['08:00'], each: 1, taken: [], ...more });
it('a week to hang up: a sheet for each person, a box for each time, none after the last day', () => {
  setLocale('zh-CN');
  const page = pillSheet([p({ who: '妈妈', dose: '1 片，<饭后>', at: ['20:00', '08:00'].sort() }), p({ id: 'q2', who: '妈妈', name: '感冒药', until: '2026-12-31' }), p({ id: 'q3', name: '维生素', taken: [{ day: T, at: '08:00', when: '08:05' }] }), p({ id: 'q4', name: '停了的', until: '2026-12-01' })], T);
  const sheets = page.split('<section>').slice(1);
  expect(sheets).toHaveLength(2);
  expect(sheets[0]).toContain('妈妈');
  // Twice a day for a week, and once a day for the three days there are left.
  expect(sheets[0].match(/<i>/g)).toHaveLength(7 * 2 + 3);
  expect(sheets[0]).toContain('&lt;饭后&gt;');
  // Two at eight stand under one hour.
  expect(sheets[0].match(/08:00/g)).toHaveLength(1);
  expect(sheets[1]).not.toMatch(/妈妈|降压药/);
  expect(page).not.toMatch(/停了的|08:05/);
});

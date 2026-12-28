import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { afterAll, expect, it } from 'vitest';
import { KEEPS_HERE, portfolioPage } from '../app/main/portfolio';

const dir = mkdtempSync(join(tmpdir(), 'lamplight-book-'));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

it('a work that remembers things works in the book, where nothing can be kept for good', () => {
  const sealed: Record<string, any> = {};
  for (const k of ['localStorage', 'sessionStorage']) Object.defineProperty(sealed, k, { configurable: true, get() { throw new Error('SecurityError'); } });
  sealed.window = sealed;
  runInNewContext(KEEPS_HERE.replace(/<\/?script>/g, ''), sealed);
  sealed.localStorage.setItem('best', 7);
  expect([sealed.localStorage.getItem('best'), sealed.localStorage.length, sealed.localStorage.key(0), sealed.localStorage.getItem('none'), sealed.sessionStorage.length]).toEqual(['7', 1, 'best', null, 0]);
  // Where a page may keep things, it does.
  const own = { localStorage: { length: 0 }, window: {} as Record<string, unknown> };
  own.window = own as never;
  const was = own.localStorage;
  runInNewContext(KEEPS_HERE.replace(/<\/?script>/g, ''), own);
  expect(own.localStorage).toBe(was);
});
it('its forms, its questions and its downloads are let through, and it still cannot reach the page round it', () => {
  writeFileSync(join(dir, 'index.html'), '<!doctype html><html lang="en"><head><title>x</title></head><body>hi</body></html>');
  const page = portfolioPage({ title: 't' } as never, [{ title: 'w', date: '', words: '', folder: dir, main: 'index.html' }], '2026');
  const sandbox = /sandbox="([^"]*)"/.exec(page)![1].split(' ');
  expect(sandbox).toEqual(expect.arrayContaining(['allow-scripts', 'allow-forms', 'allow-modals', 'allow-downloads']));
  expect(sandbox).not.toContain('allow-same-origin');
  // Behind the doctype, or the work would be laid out the old way.
  expect(page).toMatch(/srcdoc="<!doctype html><script>try/);
});

import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, expect, it, vi } from 'vitest';

const made = vi.hoisted(() => ({ prefs: {} as Record<string, unknown>, url: '', muted: false }));
vi.mock('electron', () => ({
  session: { fromPartition: () => ({ setPermissionRequestHandler() {}, setPermissionCheckHandler() {}, webRequest: { onBeforeRequest() {} }, setProxy: async () => {} }) },
  nativeImage: {},
  BrowserWindow: class {
    constructor(o: { webPreferences: Record<string, unknown> }) { made.prefs = o.webPreferences; }
    webContents = { setWebRTCIPHandlingPolicy() {}, setAudioMuted: (m: boolean) => { made.muted = m; }, executeJavaScript: async () => true, printToPDF: async () => Buffer.from('pdf') };
    async loadURL(url: string) { made.url = url; }
    destroy() {}
  },
}));
const { pageToPdf } = await import('../app/main/print');

const home = mkdtempSync(join(tmpdir(), 'nook-hidden-'));
afterAll(() => rmSync(home, { recursive: true, force: true }));

it('a work is opened out of sight by its whole address, and no message box of its own can hold it up', async () => {
  const file = join(home, '50% 折扣 #1.html');
  writeFileSync(file, '<script>alert(1)</script>');
  expect(String(await pageToPdf(home, file))).toBe('pdf');
  expect(made.prefs).toMatchObject({ disableDialogs: true, sandbox: true, nodeIntegration: false });
  expect(made.muted).toBe(true);
  expect(made.url).toMatch(/50%25%20%E6%8A%98%E6%89%A3%20%231\.html$/);
});

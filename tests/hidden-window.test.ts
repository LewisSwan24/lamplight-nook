import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, expect, it, vi } from 'vitest';

const made = vi.hoisted(() => ({ prefs: {} as Record<string, unknown>, url: '', muted: false, did: [] as string[] }));
vi.mock('electron', () => ({
  session: { fromPartition: () => ({ setPermissionRequestHandler() {}, setPermissionCheckHandler() {}, webRequest: { onBeforeRequest() {} }, setProxy: async () => {} }) },
  nativeImage: {},
  BrowserWindow: class {
    constructor(o: { webPreferences: Record<string, unknown> }) { made.prefs = o.webPreferences; }
    webContents = { setWebRTCIPHandlingPolicy() {}, isOffscreen: () => false, mainFrame: { framesInSubtree: [] }, executeJavaScriptInIsolatedWorld: async (_w: number, [{ code }]: { code: string }[]) => { made.did.push(code); return true; }, capturePage: async () => { made.did.push('drawn'); }, setAudioMuted: (m: boolean) => { made.muted = m; }, executeJavaScript: async (code: string) => { if (code.length > 100) await new Promise((done) => setTimeout(done, 120)); made.did.push(code); return true; }, printToPDF: async () => { made.did.push('print'); return Buffer.from('pdf'); } };
    async loadURL(url: string) { made.url = url; }
    destroy() {}
  },
}));
const { pageToPdf, NO_FOLDERS, READ_THROUGH } = await import('../app/main/print');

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

it('a page is read through to its end before it goes on paper, so that what waits for a reader is there', async () => {
  made.did = [];
  await pageToPdf(home, join(home, 'x.html'));
  expect(made.did.slice(-3)).toEqual([READ_THROUGH(true), NO_FOLDERS(home), 'print']);
  // A window that is not shown only draws, and so only sees what comes into view, while it is photographed.
  expect(made.did.slice(0, -3)).toContain('drawn');

  const seen: number[] = [];
  const photo = { loading: 'lazy', complete: true };
  const page = { scrollHeight: 3000, scrollTo: ({ top }: { top: number }) => { seen.push(top); } };
  const document = { scrollingElement: page, scripts: [1], images: [photo], body: { textContent: 'x' }, querySelector: () => photo, querySelectorAll: () => [photo], getAnimations: () => [] };
  const run = (whole: boolean) => new Function('document', 'innerHeight', 'setTimeout', `return ${READ_THROUGH(whole)}`)(document, 1000, (done: () => void) => setTimeout(done, 0)) as Promise<true>;
  expect(await run(true)).toBe(true);
  expect(seen).toEqual([0, 700, 1400, 2100, 2800, 0]);
  expect(photo.loading).toBe('eager');
  // The first screen is only waited for, not scrolled.
  seen.length = 0;
  await run(false);
  expect(seen).toEqual([]);
});

it('a folder of this computer written in a page is not drawn on paper or in a picture', () => {
  const text = (nodeValue: string) => ({ nodeValue });
  const key = `sk-ant-api03-${'x'.repeat(40)}`;
  const el = (tagName: string, attributes: { name: string; value: string }[], more = {}) => ({ tagName, attributes, setAttribute(name: string, value: string) { attributes.find((a) => a.name === name)!.value = value; }, ...more });
  const deep = text('C:/Users/ann b/deep');
  const box = el('INPUT', [], { value: 'C:/Users/ann b/x' }) as { value?: string };
  const photo = el('IMG', [{ name: 'alt', value: `C:/Users/ann b/p ${key}` }, { name: 'src', value: 'file:///C:/Users/ann%20b/p.jpg' }]);
  const inner = { nodes: [deep], querySelectorAll: () => [] };
  const nodes = [text('see C:\\Users\\ann b\\work\\a.csv'), text('nothing here'), text('file:///C:/Users/ann%20b/Music')];
  const left = [...nodes];
  const document = { nodes: left, createTreeWalker: (root: { nodes: unknown[] }) => ({ nextNode: () => root.nodes.shift() ?? null }), querySelectorAll: () => [box, photo, el('DIV', [], { shadowRoot: inner })] };
  new Function('document', `return ${NO_FOLDERS('C:\\Users\\ann b\\work', 'C:\\Users\\ann b')}`)(document);
  expect(nodes.map((n) => n.nodeValue)).toEqual(['see \\a.csv', 'nothing here', '/Music']);
  expect(box.value).toBe('/x');
  expect(deep.nodeValue).toBe('/deep');
  // A picture still has to be found; only what is said about it goes.
  expect(photo.attributes.map((a) => a.value)).toEqual(['/p ', 'file:///C:/Users/ann%20b/p.jpg']);
});

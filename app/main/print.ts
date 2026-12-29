import { randomUUID } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, extname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { BrowserWindow, nativeImage, session, type WebContents } from 'electron';
import { printMayLoad } from './export';
import { quietPdf } from './quiet-pdf';
import { KEYS, written } from './share';
import { uprightFile } from './upright';

/**
 * A work's web page, opened where it can do no harm (road-to-1.1.md A8): loaded from disk in a hidden window, so its
 * pictures and styles beside it come along. The page is the staff's work, not the shop's, and may come from material
 * the user handed over: the window gets no preload and no Node and is sandboxed. Each page gets a session of its own,
 * kept in memory only, so two at once cannot share storage or each other's rules. It may load only what is in `folder`
 * (printMayLoad), so nothing from the network or elsewhere on the computer ends up in a PDF the user passes on or in a
 * thumbnail; a proxy that leads nowhere and no WebRTC outside it back that up. The shop-wide rules (index.ts) also stop
 * it navigating or opening windows. JavaScript stays on, because some pages draw themselves with it. The window goes as
 * soon as `use` is done with it. `offscreen`: drawn without a screen, so a window taller than the screen keeps its size
 * (Windows shrinks a hidden one to fit) and one CSS pixel is one pixel.
 */
async function inIsolatedWindow<T>(folder: string, file: string, size: { width: number; height: number } | undefined, use: (page: WebContents) => Promise<T>, offscreen = false): Promise<T> {
  const own = session.fromPartition(`lamplight-print-${randomUUID()}`);
  own.setPermissionRequestHandler((_wc, _permission, done) => done(false));
  own.setPermissionCheckHandler(() => false);
  own.webRequest.onBeforeRequest((details, done) => done({ cancel: !printMayLoad(folder, details.url) }));
  await own.setProxy({ proxyRules: 'http://0.0.0.0:0' });
  // A page that greets with alert() would wait for an answer in a window nobody sees.
  const win = new BrowserWindow({ show: false, useContentSize: true, ...size, webPreferences: { session: own, nodeIntegration: false, contextIsolation: true, sandbox: true, disableDialogs: true, backgroundThrottling: false, offscreen } });
  win.webContents.setWebRTCIPHandlingPolicy('disable_non_proxied_udp');
  // Nor is it heard: a page may begin its music by itself.
  win.webContents.setAudioMuted(true);
  try {
    // As an address, not a path: loadFile reads a "%25" in a folder's name as "%" and finds nothing.
    await win.loadURL(pathToFileURL(file).href);
    // A page that draws in a web font would otherwise come out in the fallback one.
    await win.webContents.executeJavaScript('document.fonts.ready.then(() => true)');
    return await use(win.webContents);
  } finally {
    win.destroy();
  }
}

/**
 * Run in the page before it goes on paper or into a picture. Nobody scrolls in a window nobody sees: parts that come in as one scrolls to
 * them, and photos that wait until then, would stay away. So it is read from top to bottom once (`whole`), and then left until its photos
 * are there and nothing in it moves any more. It gives up waiting after a few seconds: a clock never stands still.
 */
export const READ_THROUGH = (whole: boolean): string => `(async () => {
  const nap = (ms) => new Promise((done) => setTimeout(done, ms));
  const most = (ms, what) => Promise.race([Promise.allSettled(what), nap(ms)]);
  const page = document.scrollingElement || document.documentElement;
  if (${whole} && (document.scripts.length || document.querySelector('[loading=lazy]'))) {
    for (const i of document.querySelectorAll('[loading=lazy]')) i.loading = 'eager';
    for (let n = 0, at = 0; n < 60 && at < page.scrollHeight; n++, at += Math.max(200, innerHeight * 0.7)) { page.scrollTo({ top: at, behavior: 'instant' }); await nap(40); }
    page.scrollTo({ top: 0, behavior: 'instant' });
  }
  if (document.scripts.length || document.getAnimations().length) {
    await nap(60);
    for (let was = '', n = 0; n < 12 && was !== (was = document.body ? document.body.textContent : ''); n++) await nap(180);
    await most(2000, document.getAnimations().filter((a) => a.effect && Number.isFinite(a.effect.getComputedTiming().endTime)).map((a) => a.finished));
  }
  await most(4000, [...document.images].filter((i) => !i.complete).map((i) => new Promise((done) => { i.addEventListener('load', done); i.addEventListener('error', done); })));
  return true;
})()`;
async function readThrough(page: WebContents, whole = true): Promise<void> {
  // An ordinary window that is not shown draws nothing by itself, and what comes in as it is seen would never come: being photographed makes it draw.
  const draws = page.isOffscreen() ? undefined : setInterval(() => { void page.capturePage({ x: 0, y: 0, width: 1, height: 1 }).catch(() => undefined); }, 30);
  try { await page.executeJavaScript(READ_THROUGH(whole)); } finally { clearInterval(draws); }
}

/** Run in the page before it goes to somebody else as paper or a picture: what it says about the folders of this computer is not drawn. */
export const NO_FOLDERS = (folder: string, home = homedir()): string => `(() => {
  const all = [...${JSON.stringify([folder, home].map((p) => written(p)))}.map((s) => new RegExp(s, 'gi')), ${KEYS}];
  const without = (s) => all.reduce((t, r) => t.replace(r, ''), s);
  const clean = (root) => {
    const words = document.createTreeWalker(root, 4);
    for (let n; (n = words.nextNode());) { const now = without(n.nodeValue); if (now !== n.nodeValue) n.nodeValue = now; }
    for (const e of root.querySelectorAll('*')) {
      // What a style may draw from an attribute, and what a PDF says for those who hear it read.
      for (const a of [...e.attributes]) if (/^(alt|title|placeholder|label|value|aria-|data-)/.test(a.name) && without(a.value) !== a.value) e.setAttribute(a.name, without(a.value));
      if (/^(input|textarea)$/i.test(e.tagName) && without(e.value) !== e.value) e.value = without(e.value);
      if (e.shadowRoot) clean(e.shadowRoot);
    }
  };
  clean(document);
  return true;
})()`;
/** Out of reach of the page's own scripts, which could otherwise change what it works with; in each frame of the page too. */
async function noFolders(page: WebContents, folder: string): Promise<void> {
  const code = NO_FOLDERS(folder);
  await page.executeJavaScriptInIsolatedWorld(ASK_WORLD, [{ code }]);
  for (const frame of page.mainFrame.framesInSubtree) if (frame !== page.mainFrame) await frame.executeJavaScript(code);
}

/**
 * A work's web page as a PDF, as the browser's "Print to PDF" would make it: A4, unless the page sets its own size with
 * @page (a picture book's landscape sheets, plan-1.8.md H4).
 */
export function pageToPdf(folder: string, file: string): Promise<Buffer> {
  return inIsolatedWindow(folder, file, undefined, async (page) => {
    await readThrough(page);
    await noFolders(page, folder);
    return quietPdf(await page.printToPDF({ printBackground: true, pageSize: 'A4', preferCSSPageSize: true }), dirname(file));
  });
}

/** A world of its own beside the page's: the page's scripts cannot change what the asking script works with, nor what it answers (K381). */
const ASK_WORLD = 1001;
/** What a script finds out about a work's page, drawn as on a usual screen (plan-2.1.md K289). */
export function askPage<T>(folder: string, file: string, script: string): Promise<T> {
  return inIsolatedWindow(folder, file, { width: 1280, height: 900 }, async (page) => { await readThrough(page); return page.executeJavaScriptInIsolatedWorld(ASK_WORLD, [{ code: script }]) as Promise<T>; });
}

/** A work's web page sent to a printer (plan-2.1.md K211): Windows shows its own card for which one and how many. False when it was put away. */
export function pageToPrinter(folder: string, file: string): Promise<boolean> {
  return inIsolatedWindow(folder, file, undefined, async (page) => { await readThrough(page); return new Promise((done) => page.print({ silent: false, printBackground: true, pageSize: 'A4' }, (ok) => done(ok))); });
}

/**
 * A work's web page drawn as a PNG exactly `size` big (road-to-1.3.md C2): what shows in a window that size. Windows
 * shrinks a window taller than the screen, so the page is told it is that size through Chromium's own device metrics,
 * at one pixel per CSS pixel, and photographed through the same channel.
 */
export function pageToPng(folder: string, file: string, size: { width: number; height: number }): Promise<Buffer> {
  return pagePicture(folder, file, size, async (page) => { await readThrough(page, false); return { ...size, scale: 1 }; });
}
/** How many pixels wider than a screen of `width` a page is: what someone there would have to scroll sideways for. */
export function pageOver(folder: string, file: string, width: number): Promise<number> {
  return inIsolatedWindow(folder, file, { width, height: Math.round(width * 1.9) }, async (page) => {
    page.debugger.attach('1.3');
    try {
      await page.debugger.sendCommand('Emulation.setDeviceMetricsOverride', { width, height: Math.round(width * 1.9), deviceScaleFactor: 1, mobile: false });
      return Math.max(0, (await page.executeJavaScript('Math.ceil(document.documentElement.scrollWidth)') as number) - width);
    } finally {
      page.debugger.detach();
    }
  }, true);
}
/** The tallest side a picture may have before the drawing gives up: a longer one is taken in pieces and put together. */
const TALLEST = 16_000;
/** A picture taller than this is hard to open on a phone: a page longer still is drawn smaller, never cut short. */
const LONGEST = 40_000;
/** No page is drawn longer than this: far more than anyone reads, and little enough to hold in memory. */
export const MOST_HIGH = 200_000;
/** How wide and high a page says it is, whatever it says. */
export const sizeSaid = (said: unknown, width: number): [number, number] => {
  const [w, h] = Array.isArray(said) ? said : [];
  const whole = (n: unknown, most: number, or: number) => (typeof n === 'number' && Number.isFinite(n) && n > 0 ? Math.min(Math.ceil(n), most) : or);
  return [whole(w, 20_000, width), whole(h, MOST_HIGH, width)];
};
/** The pieces of a tall picture, from the top down, in the page's own pixels. Each but the last ends on a whole pixel of the picture. */
export function piecesOf(height: number, scale: number): { y: number; height: number }[] {
  const each = Math.floor(TALLEST / scale / 100) * 100;
  return Array.from({ length: Math.ceil(height / each) }, (_, i) => ({ y: i * each, height: Math.min(each, height - i * each) }));
}
export const longScale = (width: number, height: number): number => Math.min(2, Math.floor(LONGEST / height * 100) / 100 || 0.01, Math.floor(4096 / width * 100) / 100);
/**
 * The whole of a page from top to bottom as one tall picture (plan-2.1.md K220, K221), laid out as on a screen `width` wide.
 * `grow`: a page made for a wider screen gets the width it needs, rather than being cut off at the side.
 */
export function pageToLong(folder: string, file: string, width: number, grow = false): Promise<Buffer> {
  return pagePicture(folder, file, { width, height: Math.round(width * 1.9) }, async (page, resize) => {
    const measure = async () => sizeSaid(await page.executeJavaScriptInIsolatedWorld(ASK_WORLD, [{ code: '[document.documentElement.scrollWidth, document.documentElement.scrollHeight]' }]), width);
    await readThrough(page);
    await noFolders(page, folder);
    let [w, h] = await measure();
    if (grow && w > width) { await resize({ width: Math.min(w, 1400), height: Math.round(width * 1.9) }); [w, h] = await measure(); }
    const wide = grow ? Math.min(Math.max(w, width), 1400) : width;
    return { width: wide, height: h, scale: longScale(wide, h) };
  });
}
type Size = { width: number; height: number };
function pagePicture(folder: string, file: string, size: Size, cut: (page: WebContents, resize: (to: Size) => Promise<void>) => Promise<Size & { scale: number }>): Promise<Buffer> {
  return inIsolatedWindow(folder, file, size, async (page) => {
    await page.insertCSS('::-webkit-scrollbar { display: none; }');
    page.debugger.attach('1.3');
    try {
      const resize = async (to: Size) => {
        await page.debugger.sendCommand('Emulation.setDeviceMetricsOverride', { ...to, deviceScaleFactor: 1, mobile: false });
        // Two frames, so the layout at the new size is painted before the picture is taken.
        await page.executeJavaScript('new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done(true))))');
      };
      await resize(size);
      const part = await cut(page, resize);
      const shots: Buffer[] = [];
      for (const piece of piecesOf(part.height, part.scale)) {
        const shot = await page.debugger.sendCommand('Page.captureScreenshot', { format: 'png', clip: { ...part, x: 0, ...piece }, ...(part.height > size.height || part.width > size.width ? { captureBeyondViewport: true } : {}) }) as { data: string };
        shots.push(Buffer.from(shot.data, 'base64'));
      }
      if (shots.length === 1) return shots[0];
      const images = shots.map((s) => nativeImage.createFromBuffer(s));
      const wide = Math.min(...images.map((i) => i.getSize().width));
      const rows = images.map((i) => (i.getSize().width === wide ? i : i.crop({ x: 0, y: 0, width: wide, height: i.getSize().height })));
      return nativeImage.createFromBitmap(Buffer.concat(rows.map((i) => i.toBitmap())), { width: wide, height: rows.reduce((n, i) => n + i.getSize().height, 0) }).toPNG();
    } finally {
      page.debugger.detach();
    }
  }, true);
}

/** Pictures handed over are turned into PNGs no bigger than this on their longer side. */
export const MAX_PICTURE_SIDE = 4096;

/**
 * A picture Read can't show Claude (a BMP or an AVIF) saved as a PNG at `to` (road-to-1.3.md C2). Chromium decodes it in
 * the same shut-in window pages get, opened on the picture itself; the bytes go in as a data: address, so the canvas it
 * is drawn on can be read back.
 */
export async function pictureToPng(from: string, to: string): Promise<void> {
  const type = extname(from).toLowerCase() === '.bmp' ? 'image/bmp' : 'image/avif';
  const src = `data:${type};base64,${readFileSync(from).toString('base64')}`;
  const url: string = await inIsolatedWindow(dirname(from), from, undefined, (page) => page.executeJavaScript(`(async () => {
    const img = new Image();
    img.src = ${JSON.stringify(src)};
    await img.decode();
    const k = Math.min(1, ${MAX_PICTURE_SIDE} / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * k));
    c.height = Math.max(1, Math.round(img.naturalHeight * k));
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/png');
  })()`));
  writeFileSync(to, Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'));
}

/** The result card's thumbnail is this wide (road-to-1.3.md C1). */
export const THUMB_WIDTH = 280;
/** And at most this big as a PNG, so the card gets it in one small message. */
export const THUMB_MAX_BYTES = 200 * 1024;

/** A picture framed for the shop's wall is kept this wide (plan-2.1.md K15). */
export const FRAMED_WIDTH = 900;

/** A PNG data: address, THUMB_WIDTH wide or narrower until it fits THUMB_MAX_BYTES; `wide`: as wide as asked, whatever it weighs. */
function thumbPng(image: Electron.NativeImage, wide?: number): string | undefined {
  if (image.isEmpty()) return undefined;
  if (wide) return `data:image/png;base64,${image.resize({ width: Math.min(wide, image.getSize().width), quality: 'best' }).toPNG().toString('base64')}`;
  for (let width = THUMB_WIDTH; width >= 70; width = Math.floor(width * 0.8)) {
    const png = image.resize({ width, quality: 'best' }).toPNG();
    if (png.length <= THUMB_MAX_BYTES) return `data:image/png;base64,${png.toString('base64')}`;
  }
  return undefined;
}

/**
 * The first screen of a page, as the card's thumbnail. `size` is the screen it is opened in. `fit`: a preview page
 * shorter than that screen (a few rows of a sheet, one slide) is taken only as tall as it is, without the empty rest.
 */
export async function pageThumb(folder: string, file: string, size: { width: number; height: number }, fit = false, wide?: number): Promise<string | undefined> {
  return thumbPng(await inIsolatedWindow(folder, file, size, async (page) => {
    // A scroll bar is no part of the picture.
    await page.insertCSS('::-webkit-scrollbar { display: none; }');
    await readThrough(page, false);
    // The preview's margin sits outside its body (it collapses through), so the same again is kept below it.
    const tall = fit ? Number(await page.executeJavaScript('(() => { const r = document.body.getBoundingClientRect(); return Math.ceil(r.bottom + r.top); })()')) : size.height;
    return page.capturePage({ x: 0, y: 0, width: size.width, height: Math.min(tall, size.height) });
  }), wide);
}

/** A picture, shrunk for the card's thumbnail. PNG and JPEG only: what nativeImage reads. */
export const imageThumb = (file: string, wide?: number) => thumbPng(uprightFile(file), wide);

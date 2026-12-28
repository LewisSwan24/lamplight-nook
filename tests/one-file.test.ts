import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';

vi.mock('electron', () => ({ nativeImage: { createFromBuffer: () => ({ isEmpty: () => true }) }, app: { getPath: () => '' }, session: {}, shell: {} }));
import { portfolioPage } from '../app/main/portfolio';
import { shareBytes } from '../app/main/share';

const BOOK = { title: 'Book', by: '', intro: '', works: [] };
const dir = mkdtempSync(join(tmpdir(), 'lamplight-one-file-'));
const put = (name: string, text: string) => writeFileSync(join(dir, name), text);
beforeAll(() => { for (const d of ['photos', 'pages']) mkdirSync(join(dir, d)); });
afterAll(() => rmSync(dir, { recursive: true, force: true }));
const out = async (touched?: string[]) => (await shareBytes({ folder: dir, main: 'index.html', title: 'T', as: 'page', touched })).data.toString('utf8');
/** What the file carries along with its first page. */
const carried = (html: string): { pages: Record<string, string>; pics: Record<string, string> } => {
  const got = /const PAGES=(\{.*\}),PICS=(\{.*\}),MAIN=/.exec(html);
  return got ? { pages: runInNewContext(`(${got[1]})`) as Record<string, string>, pics: runInNewContext(`(${got[2]})`) as Record<string, string> } : { pages: {}, pics: {} };
};

it('a page alone goes out as it is, with nothing added', async () => {
  put('index.html', '<!doctype html><title>x</title><a href="https://example.com/">out</a><a href="gone.html">gone</a><p id="a">a</p>');
  expect(await out()).toBe('<!doctype html><title>x</title><a href="https://example.com/">out</a><a href="gone.html">gone</a><p id="a">a</p>');
});
it('the pages it links to go along, and those they link to in turn', async () => {
  put('index.html', '<!doctype html><html lang="en"><title>Home</title><a href="about.html#team">About</a><button onclick="location.href=\'pages/menu.html?of=tea\'">Menu</button>');
  put('about.html', '<title>About</title><a href="index.html">Home</a><img src="photos/a.jpg"></script>');
  put('pages/menu.html', '<title>Menu</title><a href="../about.html">About</a><a href=wine.html>Wine</a><script>if (a) window.open("../about.html")</script>');
  put('pages/wine.html', '<title>Wine</title>');
  put('left.html', '<title>An old draft nobody links to</title>');
  put('photos/a.jpg', 'PIC');
  const html = await out();
  const { pages } = carried(html);
  expect(Object.keys(pages).sort()).toEqual(['about.html', 'pages/menu.html', 'pages/wine.html']);
  expect(pages['about.html']).toContain(`src="data:image/jpeg;base64,${Buffer.from('PIC').toString('base64')}"`);
  // One that is left by script is found again too.
  expect(html).toContain("location.href='#!pages/menu.html?of=tea'");
  expect(pages['pages/menu.html']).toContain('window.open("#!about.html")');
  // It can be read as utf-8 wherever it is opened, and nothing in a page ends the script that carries it.
  expect(html).toMatch(/^<!doctype html><meta charset="utf-8"><script>/);
  expect(html.indexOf('</script>')).toBeGreaterThan(html.indexOf('MAIN='));
});
it('nothing of the computer goes along in the other pages', async () => {
  put('index.html', '<a href="about.html">About</a>');
  put('about.html', `<title>About</title><p>made in ${dir}\\about.html, sk-ant-abc123</p>`);
  const { pages } = carried(await out());
  expect(pages['about.html']).toContain('made in ');
  expect(pages['about.html']).not.toContain(dir);
  expect(pages['about.html']).not.toContain('sk-ant');
});
it('pictures whose names a script puts together go along', async () => {
  for (const n of [1, 2, 3]) put(`photos/${n}.jpg`, `PIC ${n}`);
  put('photos/note.txt', 'mine'); put('cover.png', 'C');
  for (const script of ["for (let i = 1; i < 4; i++) box.innerHTML += '<img src=\"photos/' + i + '.jpg\">';", 'for (const i of [1, 2, 3]) add(`photos/${i}.jpg`);', "const DIR = 'photos/'; pic.src = DIR + n + '.jpg';"]) {
    put('index.html', `<title>Album</title><script>${script}</script>`);
    const { pics } = carried(await out());
    expect(Object.keys(pics), script).toEqual(expect.arrayContaining(['photos/1.jpg', 'photos/2.jpg', 'photos/3.jpg']));
    expect(Object.keys(pics), script).not.toContain('photos/note.txt');
    expect(pics['photos/2.jpg']).toBe(`data:image/jpeg;base64,${Buffer.from('PIC 2').toString('base64')}`);
  }
  put('index.html', "<title>x</title><script>const p = ['cover']; pic.src = p[0] + '.png'; const say = 'a/b ' + 1;</script>");
  expect(Object.keys(carried(await out()).pics)).toEqual(['cover.png']);
});
it('from a folder that is lent only what the work made goes along that way', async () => {
  put('index.html', "<title>x</title><script>pic.src = 'photos/' + n + '.jpg';</script>");
  expect(Object.keys(carried(await out(['index.html', 'photos/1.jpg'])).pics)).toEqual(['photos/1.jpg']);
});
it('from a folder that is lent another page goes along only when the work made it', async () => {
  put('index.html', '<title>x</title><a href="about.html">About</a><a href="left.html">mine</a>');
  expect(Object.keys(carried(await out(['index.html', 'about.html'])).pages)).toEqual(['about.html']);
  expect(await out(['index.html'])).not.toContain('An old draft');
  expect(await out(['pages\\menu.html', 'index.html'])).not.toContain('An old draft');
});
it('in the book of works, and behind a password, the page that holds it turns its pages', async () => {
  put('index.html', '<title>x</title><a href="about.html">About</a><script>pic.src = `photos/${1}.jpg`; go.onclick = () => { location.href = "about.html"; }; to.onclick = () => window.location.assign("about.html")</script>');
  const book = portfolioPage(BOOK, [{ title: 'T', date: '2026-12-28', words: '', folder: dir, main: 'index.html' }], '2026-12-28');
  expect(book).toContain('PAGES={&quot;about.html&quot;');
  expect(book).toContain('PICS={&quot;photos/1.jpg&quot;');
  expect(book).toContain("startsWith('#!')");
  expect(book).toContain('go.onclick = () =&gt; { parent.postMessage(&quot;#!about.html&quot;,\'*\'); }; to.onclick = () =&gt; parent.postMessage(&quot;#!about.html&quot;,\'*\')'.replaceAll('&gt;', '>'));
  const lent = portfolioPage(BOOK, [{ title: 'T', date: '2026-12-28', words: '', folder: dir, main: 'index.html', touched: ['index.html'] }], '2026-12-28');
  expect(lent).not.toContain('made in');
  expect(lent).not.toContain('PICS={&quot;');
});

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';

vi.mock('electron', () => ({ nativeImage: { createFromBuffer: () => ({ isEmpty: () => true }) }, app: { getPath: () => '' }, session: {}, shell: {} }));
import { fromTheWeb } from '../app/main/bring-home';
import { checkWork } from '../app/main/checkup';
import { cssUrls } from '../app/main/css-urls';
import { singlePage } from '../app/main/share';

const dir = mkdtempSync(join(tmpdir(), 'lamplight-one-page-'));
const PICS = ['a.jpg', 'b.jpg', 'IMG (1).jpg', '猫 猫.jpg'];
beforeAll(() => {
  mkdirSync(join(dir, 'photos'));
  for (const n of PICS) writeFileSync(join(dir, 'photos', n), `PIC ${n}`);
  writeFileSync(join(dir, 'more.css'), '.more { color: red } .p { background: url(photos/b.jpg) }');
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));
const uri = (n: string) => `data:image/jpeg;base64,${Buffer.from(`PIC ${n}`).toString('base64')}`;
const page = (html: string) => { writeFileSync(join(dir, 'index.html'), html); return singlePage(dir, 'index.html'); };

it('a font from the web is left out whole, and what comes after it stays', () => {
  for (const at of ["url('https://fonts.googleapis.com/css2?family=Inter:wght@400;700&display=swap')", 'url(https://fonts.googleapis.com/css2?family=Inter:wght@400;700)', '"https://fonts.googleapis.com/css2?family=Inter:wght@400;700"'])
    expect(page(`<style>@import ${at};\n:root{--ink:#123}</style>`).replace(/\s/g, '')).toBe('<style>:root{--ink:#123}</style>');
});
it('one file of a font that is on the web leaves the others in their place', () => {
  expect(page("<style>@font-face { src: url(photos/a.jpg) format('woff2'), url(https://far.example/f.woff) format('woff') }</style>")).toBe(`<style>@font-face { src: url("${uri('a.jpg')}") format('woff2'), url("data:,") format('woff') }</style>`);
});
it('a style sheet of its own that another asks for goes in too', () => {
  const html = page('<style>@import "more.css"; @import url(more.css) print; p { margin: 0 }</style>');
  expect(html).toContain('.more { color: red }');
  expect(html).toContain(uri('b.jpg'));
  expect(html).toContain('@media print');
  expect(html).not.toContain('@import');
});
it('a picture with brackets or spaces in its name goes along, in a style too', () => {
  expect(page('<style>.h { background: url("photos/IMG (1).jpg") }</style>')).toContain(uri('IMG (1).jpg'));
  expect(page("<div style=\"background: url('photos/IMG (1).jpg')\"></div>")).toContain(uri('IMG (1).jpg'));
  expect(page('<div style="background: url(&quot;photos/猫 猫.jpg&quot;)"></div>')).toContain(uri('猫 猫.jpg'));
  expect(page('<img alt="a > b" src="photos/a.jpg">')).toContain(uri('a.jpg'));
  expect(page('<svg><image href="photos/a.jpg"/><image xlink:href="photos/b.jpg"/><use href="#q"/></svg>')).toMatch(new RegExp(`${uri('a.jpg')}.*${uri('b.jpg')}.*href="#q"`.replace(/\+/g, '\\+')));
});
it('pictures an album names in its script go along, and what the script writes is left as it is', () => {
  const html = page('<script>const P = ["photos/a.jpg", \'photos/猫 猫.jpg\', "photos/none.jpg"]; box.innerHTML = P.map((p) => `<img src="${p}" style="width:${w}%">`).join(""); top.style.background = "url(photos/b.jpg)";</script>');
  expect(html).toContain(`["${uri('a.jpg')}", '${uri('猫 猫.jpg')}', "photos/none.jpg"]`);
  expect(html).toContain('`<img src="${p}" style="width:${w}%">`');
  expect(html).toContain(`"url(${uri('b.jpg')})"`);
  // Nothing written out in it is fetched from the web.
  expect(page('<script>x.innerHTML = \'<img src="https://far.example/pic.png">\'</script>')).not.toContain('far.example');
  expect(page('<img data-src="photos/a.jpg" class="lazy">')).toContain(`data-src="${uri('a.jpg')}"`);
});
it('a file to download goes along with the button for it', () => {
  writeFileSync(join(dir, '名单.csv'), 'a,b');
  expect(page('<a href="名单.csv" download>名单</a><a href="#x">x</a><a href="https://example.com/">out</a>')).toBe(`<a href="data:text/csv;base64,${Buffer.from('a,b').toString('base64')}" download="名单.csv">名单</a><a href="#x">x</a><a href="https://example.com/">out</a>`);
});
it('an address a script puts together is no missing file', () => {
  const at = join(dir, 'index.html');
  writeFileSync(at, `<script>x.innerHTML = '<img src="' + u + '">' + "<img src='" + u + "'>"; y.style.background = 'url(' + u + ')'; z = '<img src="photos/lost.jpg">';</script><script src="gone.js"></script>`);
  expect(checkWork(at).find((c) => c.kind === 'missing')).toMatchObject({ n: 2, some: ['gone.js', 'photos/lost.jpg'] });
});
it('the check of a work and the bringing home read the same addresses', () => {
  expect(cssUrls('a { background: url("x (1).png"), url( \'y.png\' ), url(z.png) } @import "w.css"; @import url(v.css);')).toEqual(['x (1).png', 'y.png', 'z.png', 'v.css', 'w.css']);
  writeFileSync(join(dir, 'index.html'), '<style>.h { background: url("photos/IMG (1).jpg") }</style><div style="background: url(&quot;photos/a.jpg&quot;)"></div><img src="photos/gone.jpg">');
  expect(checkWork(join(dir, 'index.html')).find((c) => c.kind === 'missing')).toMatchObject({ n: 1, some: ['photos/gone.jpg'] });
  writeFileSync(join(dir, 'index.html'), '<div style="background: url(&quot;https://a.example/b(1).jpg&quot;)"></div>');
  expect(fromTheWeb(join(dir, 'index.html'))).toEqual(['https://a.example/b(1).jpg']);
});

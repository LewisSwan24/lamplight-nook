import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { inflateRawSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { saveBytes } from '../app/main/folder-link';
import { placeIn, turnIn } from '../app/shared/photoplace';
import { scrub, shareBytes, shareFormats, singlePage } from '../app/main/share';

// Sharing a work (docs/plan-1.5.md E2): a format that suits the work, a page as one file with nothing from outside,
// and nothing in what goes out that points back at the computer.

const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da63f8ffff3f0005fe02fea7d6a5ff0000000049454e44ae426082', 'hex');
const KEY = 'sk-ant-api03-AbCdEf_123-xyz';

/** The entries of a zip the shop wrote (deflate, no folders). */
function unzip(z: Buffer): { name: string; data: Buffer }[] {
  const out: { name: string; data: Buffer }[] = [];
  for (let at = 0; z.readUInt32LE(at) === 0x04034b50;) {
    const size = z.readUInt32LE(at + 18), nameLen = z.readUInt16LE(at + 26), extra = z.readUInt16LE(at + 28);
    const start = at + 30 + nameLen + extra;
    out.push({ name: z.toString('utf8', at + 30, at + 30 + nameLen), data: inflateRawSync(z.subarray(start, start + size)) });
    at = start + size;
  }
  return out;
}

function work() {
  const root = mkdtempSync(join(tmpdir(), 'lamplight-share-'));
  const folder = join(root, 'work');
  mkdirSync(join(folder, 'look'), { recursive: true });
  writeFileSync(join(root, 'outside.css'), 'h1::before { content: "FROMOUTSIDE"; }');
  writeFileSync(join(folder, 'look', 'look.css'), 'body { background: url(bg.png); } h1::after { content: "FROMSTYLE"; } @import url("https://far.example/x.css");');
  writeFileSync(join(folder, 'look', 'bg.png'), PNG);
  writeFileSync(join(folder, 'logo.png'), PNG);
  writeFileSync(join(folder, 'app.js'), 'window.FROMSCRIPT = 1;');
  writeFileSync(join(folder, 'index.html'), [
    '<!doctype html><html><head>',
    '<link rel="stylesheet" href="look/look.css">',
    `<link rel="stylesheet" href="${pathToFileURL(join(root, 'outside.css')).href}">`,
    '<link rel="stylesheet" href="http://far.example/far.css">',
    '<script src="//cdn.example/lib.js"></script>',
    '<script src="app.js"></script>',
    '</head><body><h1>Hello</h1>',
    '<img src="logo.png" alt="logo"><img src="https://far.example/pic.png" alt="far">',
    '<div style="background: url(\'https://far.example/bg.png\')"></div>',
    `<p>Made in ${folder}</p><a href="https://example.org/">a link</a>`,
    '</body></html>',
  ].join('\n'));
  return { root, folder };
}

describe('the format a work is shared in', () => {
  it('offers the one that suits the work first', () => {
    expect(shareFormats('index.html')).toEqual(['pdf', 'page', 'long', 'zip']);
    expect(shareFormats('report.docx')).toEqual(['file', 'zip']);
    expect(shareFormats('deck.pptx')).toEqual(['file', 'zip']);
    expect(shareFormats('chart.PNG')).toEqual(['file', 'zip']);
    expect(shareFormats('notes.md')).toEqual(['file', 'zip']);
    expect(shareFormats('tool.py')).toEqual(['zip']);
    expect(shareFormats(undefined)).toEqual(['zip']);
  });

  it('shares a small tool whole, though its main file is the note that comes with it', () => {
    expect(shareFormats('说明.md', 'tool')).toEqual(['zip']);
    expect(shareFormats('index.html', 'tool')).toEqual(['zip']);
  });
});

describe('a page as a single file', () => {
  it('carries its own pictures, styles and scripts, and nothing from the network or outside its folder', () => {
    const { folder } = work();
    const page = singlePage(folder, 'index.html');
    expect(page).toContain('FROMSTYLE');
    expect(page).toContain('FROMSCRIPT');
    expect(page).toContain('data:image/png;base64,');
    expect(page).not.toContain('FROMOUTSIDE');
    // Nothing that loads from anywhere: no tag that fetches from the network or a file, no url() or @import to one.
    // Written-in files are base64, which may hold a "//" of its own.
    const without = page.replace(/data:[^"')\s]+/g, '');
    expect(without).not.toMatch(/<(img|script|link|iframe|source|video|audio)\b[^>]*(https?:|\/\/|file:)/i);
    expect(without).not.toMatch(/url\(\s*["']?(https?:|\/\/|file:)/i);
    expect(page).not.toMatch(/@import/i);
    // An ordinary link is part of what the page says.
    expect(page).toContain('href="https://example.org/"');
  });
});

describe('what goes out', () => {
  it('has no folder path, home folder or key in a text file, and leaves every other file as it was', () => {
    const folder = 'C:\\Users\\someone\\Lamplight\\2026-11-22-120000-page';
    const text = Buffer.from(`at ${folder}\\index.html and ${folder.replaceAll('\\', '/')}/x and file:///C:/Users/someone/y with ${KEY}`);
    const out = scrub(text, 'notes.md', folder, 'C:\\Users\\someone').toString();
    expect(out).not.toContain('someone');
    expect(out).not.toContain('sk-ant');
    expect(scrub(PNG, 'logo.png', folder, 'C:\\Users\\someone').equals(PNG)).toBe(true);
    const plain = Buffer.from('nothing to hide');
    expect(scrub(plain, 'a.txt', folder, 'C:\\Users\\someone')).toBe(plain);
  });

  it('a shared page, file or zip carries no folder path or key', async () => {
    const { folder } = work();
    writeFileSync(join(folder, 'notes.md'), `key ${KEY} in ${folder}`);
    const page = await shareBytes({ folder, main: 'index.html', title: 'My page', as: 'page' });
    expect(page.name).toBe('My page.html');
    expect(page.data.toString()).not.toContain(folder);
    const file = await shareBytes({ folder, main: 'notes.md', title: 'Notes', as: 'file' });
    expect(file.name).toBe('Notes.md');
    expect(file.data.toString()).toBe('key  in ');
    const zipped = await shareBytes({ folder, main: 'index.html', title: 'My page', as: 'zip' });
    expect(zipped.name).toBe('My page.zip');
    const entries = unzip(zipped.data);
    expect(entries.map((e) => e.name).sort()).toEqual(['app.js', 'index.html', 'logo.png', 'look/bg.png', 'look/look.css', 'notes.md']);
    for (const e of entries) {
      expect(e.data.toString('latin1')).not.toContain(folder);
      expect(e.data.toString('latin1')).not.toContain('sk-ant');
    }
    expect(entries.find((e) => e.name === 'logo.png')!.data.equals(PNG)).toBe(true);
  });

  it('wipes the folder and keys from a text file written into a page too, where base64 would hide them', async () => {
    const { folder } = work();
    writeFileSync(join(folder, 'mark.svg'), `<svg xmlns="http://www.w3.org/2000/svg"><text>${folder} ${KEY}</text></svg>`);
    writeFileSync(join(folder, 'index.html'), '<!doctype html><html><body><img src="mark.svg" alt=""></body></html>');
    const page = (await shareBytes({ folder, main: 'index.html', title: 'Mark', as: 'page' })).data.toString();
    const svg = Buffer.from(/data:image\/svg\+xml;base64,([^"]+)/.exec(page)![1], 'base64').toString();
    expect(svg).toContain('<text>');
    expect(svg).not.toContain(folder);
    expect(svg).not.toContain('sk-ant');
  });
});

describe('saving into a connected cloud folder', () => {
  it('goes into its own subfolder under a free name, and never replaces anything', () => {
    const root = mkdtempSync(join(tmpdir(), 'lamplight-cloud-'));
    const a = saveBytes(root, 'From the shop', 'My page.pdf', Buffer.from('one'));
    const b = saveBytes(root, 'From the shop', 'My page.pdf', Buffer.from('two'));
    expect(a).not.toBe(b);
    expect(readdirSync(join(root, 'From the shop')).length).toBe(2);
    expect(readFileSync(a, 'utf8')).toBe('one');
  });

  it('refuses a subfolder that leads somewhere else', () => {
    const root = mkdtempSync(join(tmpdir(), 'lamplight-cloud-'));
    const elsewhere = mkdtempSync(join(tmpdir(), 'lamplight-elsewhere-'));
    symlinkSync(elsewhere, join(root, 'From the shop'), 'junction');
    expect(() => saveBytes(root, 'From the shop', 'x.pdf', Buffer.from('x'))).toThrow();
    expect(readdirSync(elsewhere)).toEqual([]);
  });
});

describe('the folders of the computer, however they are written', () => {
  const home = 'C:\\Users\\张 三~1';
  const work = `${home}\\Documents\\#1 [plan]`;
  const out = (text: string, name = 'a.json') => scrub(Buffer.from(text), name, work, home).toString('utf8');
  it('in a script or a data file, where each backslash is written twice', () => {
    expect(out(JSON.stringify({ at: `${work}\\in.csv`, other: `${home}\\Desktop` }))).toBe(JSON.stringify({ at: '\\in.csv', other: '\\Desktop' }));
  });
  it('in a data file that writes everything but English letters as codes', () => {
    expect(out('"C:\\\\Users\\\\\\u5f20 \\u4e09~1\\\\Desktop"')).toBe('"\\\\Desktop"');
  });
  it('as an address, whichever signs were written as codes', () => {
    for (const at of [pathToFileURL(`${work}\\in.csv`).href, 'file:///C:/Users/%e5%bc%a0%20%e4%b8%89~1/Documents/%231%20[plan]/in.csv', 'file:///C%3A/Users/张%20三%7E1/Documents/%231 %5Bplan%5D/in.csv'])
      expect(out(`<a href="${at}">`, 'a.html')).toBe('<a href="/in.csv">');
  });
  it('in the little files that start a tool, and in its settings', () => {
    for (const name of ['config.ini', 'config.toml', '.env', 'run.log', 'page.htm', 'data.jsonl', 'notes.tsv', 'mod.cjs', 'App.vue'])
      expect(out(`cd "${home}\\Desktop"`, name), name).toBe('cd "\\Desktop"');
  });
  it('a script that is started keeps working: there the folder is the one of whoever starts it', () => {
    expect(out(`cd /d "${home}\\Desktop"\r\ncopy "${work}\\in.csv" .`, 'start.cmd')).toBe('cd /d "%USERPROFILE%\\Desktop"\r\ncopy "%~dp0.\\in.csv" .');
    expect(out(`$a = '${home}\\Pictures'\n$b = "${home}\\$name"\n$c = '${work}\\in.csv'`, 'tool.ps1')).toBe('$a = "$HOME\\Pictures"\n$b = "$HOME\\$name"\n$c = "$PSScriptRoot\\in.csv"');
    expect(scrub(Buffer.from("cd '/Users/ann/Music'"), 'run.sh', '/Users/ann/work', '/Users/ann').toString()).toBe('cd "$HOME/Music"');
  });
  it('and the words around it stay as they were written, in whichever alphabet', () => {
    const [a, b] = [Buffer.from([0xc4, 0xe3, 0xba, 0xc3]), 'C:\\Users\\ann'];
    // Chinese as older Windows programs write it, and a file PowerShell wrote itself.
    expect(scrub(Buffer.concat([a, Buffer.from(` ${b}\\x `), a]), 'a.csv', `${b}\\w`, b)).toEqual(Buffer.concat([a, Buffer.from(' \\x '), a]));
    // A name that is Chinese itself, in such a file, and in one with a single damaged letter.
    const [gbk, ann] = [Buffer.from([0xd5, 0xc5, 0xc8, 0xfd]), 'C:\\Users\\张三'];
    expect(scrub(Buffer.concat([a, Buffer.from(' C:\\Users\\'), gbk, Buffer.from('\\x '), a]), 'a.csv', `${ann}\\w`, ann)).toEqual(Buffer.concat([a, Buffer.from(' \\x '), a]));
    expect(scrub(Buffer.concat([Buffer.from(`你好 ${ann}\\x`), Buffer.from([0xff])]), 'a.log', `${ann}\\w`, ann)).toEqual(Buffer.concat([Buffer.from('你好 \\x'), Buffer.from([0xff])]));
    expect(scrub(Buffer.from(`\ufeff你好 ${b}\\x`, 'utf16le'), 'a.txt', `${b}\\w`, b)).toEqual(Buffer.from('\ufeff你好 \\x', 'utf16le'));
  });
  it('and nothing else is touched', () => {
    const text = 'C:\\Users\\someone else, https://example.com/Users/a, 100%25';
    expect(out(text)).toBe(text);
  });
});

/** A phone's photo: which way up, and where it was taken; what follows stands for the picture. */
function phonePhoto(place: boolean): Buffer {
  const u16 = (n: number) => [n >> 8, n & 255], u32 = (n: number) => [0, 0, n >> 8, n & 255];
  const entry = (tag: number, type: number, count: number, value: number[]) => [...u16(tag), ...u16(type), ...u32(count), ...value];
  const turned = entry(0x0112, 3, 1, [0, 6, 0, 0]);
  // The first table at 8 has two entries and ends at 38; the one of the place has four and ends at 92; then its numbers.
  const first = [...u16(place ? 2 : 1), ...turned, ...(place ? entry(0x8825, 4, 1, u32(38)) : []), ...u32(0)];
  const dms = (d: number, m: number, s: number) => [...u32(d), ...u32(1), ...u32(m), ...u32(1), ...u32(s), ...u32(1)];
  const where = [...u16(4), ...entry(1, 2, 2, [0x53, 0, 0, 0]), ...entry(2, 5, 3, u32(92)), ...entry(3, 2, 2, [0x45, 0, 0, 0]), ...entry(4, 5, 3, u32(116)), ...u32(0), ...dms(37, 48, 0), ...dms(144, 57, 0)];
  const tiff = [0x4d, 0x4d, 0, 0x2a, ...u32(8), ...first, ...(place ? where : [])];
  const app1 = [0x45, 0x78, 0x69, 0x66, 0, 0, ...tiff];
  return Buffer.from([0xff, 0xd8, 0xff, 0xe1, ...u16(app1.length + 2), ...app1, 0xff, 0xda, 1, 2, 3, 4, 0xff, 0xd9]);
}
describe('where a photo was taken', () => {
  it('stays at home when the work goes out, and the picture is the same and the right way up', async () => {
    const photo = phonePhoto(true);
    expect(placeIn(photo)).toBe('-37.800, 144.950');
    const folder = mkdtempSync(join(tmpdir(), 'lamplight-place-'));
    try {
      writeFileSync(join(folder, 'IMG_1.JPG'), photo);
      writeFileSync(join(folder, 'index.html'), '<title>x</title><img src="IMG_1.JPG">');
      const zipped = unzip((await shareBytes({ folder, main: 'index.html', title: 'T', as: 'zip' })).data).find((e) => e.name === 'IMG_1.JPG')!.data;
      const page = (await shareBytes({ folder, main: 'index.html', title: 'T', as: 'page' })).data.toString();
      for (const out of [zipped, Buffer.from(/base64,([^"]+)/.exec(page)![1], 'base64')]) {
        expect(placeIn(out)).toBeNull();
        expect(turnIn(out)).toBe(6);
        expect(out.subarray(-8)).toEqual(photo.subarray(-8));
      }
      expect(readFileSync(join(folder, 'IMG_1.JPG'))).toEqual(photo);
    } finally { rmSync(folder, { recursive: true, force: true }); }
  });
  it('nor when it is said some other way: beside the first note, in one that cannot be read, or under another name', () => {
    const said = Buffer.from('http://ns.adobe.com/xap/1.0/\0<x exif:GPSLatitude="37,48S"/>');
    const [plain, broken] = [phonePhoto(false), phonePhoto(true)];
    const note = Buffer.concat([Buffer.from([0xff, 0xe1, 0, said.length + 2]), said]);
    broken[18] = 0xff;
    // A filling byte before a piece is allowed, and some cameras write one.
    for (const photo of [Buffer.concat([plain.subarray(0, 2), note, plain.subarray(2)]), Buffer.concat([plain.subarray(0, 2), Buffer.from([0xff, 0xff]), note, plain.subarray(2)]), broken]) {
      for (const name of ['a.jpg', 'a.jfif', 'a.png']) {
        const out = scrub(photo, name, 'C:\\w', 'C:\\h');
        expect(out.includes('GPS') || placeIn(out) !== null || out.length > 60, name).toBe(false);
        expect(out.subarray(-8)).toEqual(photo.subarray(-8));
      }
    }
  });
  it('one with no notes in it is left as it is', () => {
    const photo = Buffer.from([0xff, 0xd8, 0xff, 0xdb, 0, 4, 1, 2, 0xff, 0xda, 1, 2, 3, 4, 0xff, 0xd9]);
    expect(scrub(photo, 'a.jpg', 'C:\\w', 'C:\\h')).toBe(photo);
  });
});

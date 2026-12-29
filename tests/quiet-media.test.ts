import { crc32 } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { readZip } from '../app/main/office/unzip';
import { quietInside, quietMedia } from '../app/main/quiet-media';
import { scrub } from '../app/main/share';
import { zip } from '../app/main/zip';

/** A note with the turn given and a word that must not go out. */
const note = (turn: number) => Buffer.concat([Buffer.from([0x4d, 0x4d, 0, 0x2a, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, turn, 0, 0, 0, 0, 0, 0]), Buffer.from('HOME-AT-37.77')]);
const u32 = (n: number) => { const b = Buffer.alloc(4); b.writeUInt32BE(n); return b; };
const le = (n: number) => { const b = Buffer.alloc(4); b.writeUInt32LE(n); return b; };
const chunk = (type: string, data: Buffer) => { const body = Buffer.concat([Buffer.from(type), data]); return Buffer.concat([u32(data.length), body, u32(crc32(body))]); };
const png = (turn: number) => Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', Buffer.alloc(13, 1)), chunk('eXIf', note(turn)), chunk('iTXt', Buffer.from('XML:com.adobe.xmp HOME-AT-37.77')), chunk('IDAT', Buffer.from('pixels')), chunk('IEND', Buffer.alloc(0))]);
const riff = (type: string, data: Buffer) => Buffer.concat([Buffer.from(type), le(data.length), data, Buffer.alloc(data.length % 2)]);
const webp = (turn: number) => { const body = Buffer.concat([Buffer.from('WEBP'), riff('VP8X', Buffer.from([0x0c, 0, 0, 0, 1, 0, 0, 1, 0, 0])), riff('VP8 ', Buffer.from('pixels')), riff('EXIF', note(turn)), riff('XMP ', Buffer.from('HOME-AT-37.77'))]); return Buffer.concat([Buffer.from('RIFF'), le(body.length), body]); };
const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe1, 0, 8 + note(1).length]), Buffer.from('Exif\0\0', 'latin1'), note(1), Buffer.from([0xff, 0xda, 0, 2, 1, 2, 3, 0xff, 0xd9])]);
const HOME = 'HOME-AT-37.77';

describe('what a photo or a film says of where it was made', () => {
  it('goes out of a PNG, the pixels and the way up stay, and every piece still adds up', () => {
    const out = quietMedia(png(6), 'a.png');
    expect(out.includes(HOME)).toBe(false);
    expect(out.includes('pixels')).toBe(true);
    const types: string[] = [];
    for (let at = 8; at < out.length;) { const len = out.readUInt32BE(at); types.push(out.toString('latin1', at + 4, at + 8)); expect(out.readUInt32BE(at + 8 + len)).toBe(crc32(out.subarray(at + 4, at + 8 + len))); at += 12 + len; }
    expect(types).toEqual(['IHDR', 'eXIf', 'IDAT', 'IEND']);
    expect(out[out.indexOf('eXIf') + 4 + 19]).toBe(6);
    expect(quietMedia(png(1), 'a.png').includes('eXIf')).toBe(false);
    expect(quietMedia(out, 'a.png').equals(out)).toBe(true);
    const plain = quietMedia(png(1), 'a.png');
    expect(quietMedia(plain, 'a.png')).toBe(plain);
  });
  it('goes out of a WebP, and its first piece no longer speaks of it', () => {
    const out = quietMedia(webp(1), 'a.webp');
    expect([out.includes(HOME), out.includes('pixels'), out.readUInt32LE(4) === out.length - 8, out[20] & 0x0c]).toEqual([false, true, true, 0]);
    const on = quietMedia(webp(8), 'a.webp');
    expect([on.includes(HOME), on.includes('EXIF'), on[20] & 0x0c, on.readUInt32LE(4) === on.length - 8]).toEqual([false, true, 0x08, true]);
  });
  it('goes out of a film, which keeps its length; other numbers in it stay', () => {
    const was = Buffer.concat([Buffer.from([0, 0, 0, 20]), Buffer.from('ftypqt  xx+1.5-2.5 moov\u00A9xyz\0\x1a+37.7749-122.4194+010.000/ mdat', 'latin1')]);
    const out = quietMedia(was, 'a.mov');
    expect(out.length).toBe(was.length);
    expect(out.toString('latin1')).toContain('+00.0000-000.0000+000.000/');
    expect(out.toString('latin1')).toContain('xx+1.5-2.5');
    expect(quietMedia(out, 'a.mov').equals(out)).toBe(true);
  });
  it('goes out of a newer phone\'s picture, which keeps its length and which way up it goes', () => {
    // One entry that turns it, one that leads to where it was: two numbers of eight bytes each, three times.
    const tiff = Buffer.alloc(120);
    tiff.write('MM\0*', 0, 'latin1'); tiff.writeUInt32BE(8, 4); tiff.writeUInt16BE(2, 8);
    [[0x0112, 3, 1, 6 << 16], [0x8825, 4, 1, 40]].forEach(([tag, kind, n, v], i) => { tiff.writeUInt16BE(tag, 10 + i * 12); tiff.writeUInt16BE(kind, 12 + i * 12); tiff.writeUInt32BE(n, 14 + i * 12); tiff.writeUInt32BE(v, 18 + i * 12); });
    tiff.writeUInt16BE(1, 40); tiff.writeUInt16BE(2, 42); tiff.writeUInt16BE(5, 44); tiff.writeUInt32BE(3, 46); tiff.writeUInt32BE(80, 50);
    tiff.write('LATITUDE-IS-37.7749-HERE', 80, 'latin1');
    const was = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from('ftypheic....mdat MM\0* no note', 'latin1'), tiff, Buffer.from('<x:xmpmeta>exif:GPSLatitude 37</x:xmpmeta>pixels')]);
    const out = quietMedia(was, 'a.heic');
    expect([out.length, out.includes('LATITUDE'), out.includes('GPSLatitude'), out.includes('pixels')]).toEqual([was.length, false, false, true]);
    const at = was.indexOf(tiff);
    expect(out.readUInt16BE(at + 18)).toBe(6);
    // A first tag that leads out of the file does not keep the second.
    const bad = Buffer.from(was);
    bad.writeUInt16BE(2, at + 40); bad.writeUInt32BE(0x7fffffff, at + 50);
    bad.writeUInt16BE(4, at + 54); bad.writeUInt16BE(5, at + 56); bad.writeUInt32BE(3, at + 58); bad.writeUInt32BE(80, at + 62);
    expect(quietMedia(bad, 'a.heic').includes('LATITUDE')).toBe(false);
  });
  it('goes out of a PNG that is cut short', () => {
    const whole = png(1);
    for (const cut of [whole.indexOf(HOME) + 5, whole.indexOf('pixels') + 3]) expect(quietMedia(whole.subarray(0, cut), 'a.png').includes('HOME'), String(cut)).toBe(false);
    const plain = quietMedia(whole, 'a.png').subarray(0, 40);
    expect(quietMedia(plain, 'a.png')).toBe(plain);
  });
  it('goes out of the photos in a Word file of the user\'s own; every other part is as it was', () => {
    const own = zip([{ name: '[Content_Types].xml', data: '<Types/>' }, { name: 'word/document.xml', data: '<w>你好</w>' }, { name: 'word/media/image1.jpeg', data: jpeg }]);
    const parts = readZip(quietMedia(own, 'own.docx'));
    expect([...parts.keys()]).toEqual(['[Content_Types].xml', 'word/document.xml', 'word/media/image1.jpeg']);
    expect(parts.get('word/document.xml')!().toString()).toBe('<w>你好</w>');
    expect(parts.get('word/media/image1.jpeg')!().includes(HOME)).toBe(false);
    const none = zip([{ name: 'word/document.xml', data: '<w/>' }]);
    expect(quietMedia(none, 'own.docx')).toBe(none);
    const broken = Buffer.from('PK not a zip');
    expect(quietMedia(broken, 'own.docx')).toBe(broken);
  });
  it('goes out of a photo written into the page itself', () => {
    const page = `<img src="data:image/jpeg;base64,${jpeg.toString('base64')}"><p>data:image/png;base64,</p>`;
    const inside = /base64,([^"]+)"/.exec(quietInside(page))![1];
    expect(Buffer.from(inside, 'base64').includes(HOME)).toBe(false);
    const b64 = jpeg.toString('base64');
    const ways = [`data:image/jpeg;charset=utf-8;base64,${b64}`, `data:image/jpeg;base64,${b64.replace(/(.{20})/g, '$1\n   ')}`, `data:image/jpeg;base64,${encodeURIComponent(b64)}`, `data:image/jpeg;base64,${b64.replaceAll('/', '\\/')}`];
    for (const way of ways) {
      const now = /src="[^"]*base64,([^"]+)" alt="x">/.exec(quietInside(`<img src="${way}" alt="x">`))![1];
      const read = Buffer.from(now, 'base64');
      expect([read[0], read.includes(HOME)], way.slice(0, 40)).toEqual([0xff, false]);
    }
    expect(quietInside('<p>nothing</p>')).toBe('<p>nothing</p>');
  });
  it('all of it by the one way everything goes out', () => {
    for (const [data, name] of [[png(1), 'a.png'], [webp(1), 'b.webp'], [Buffer.from(`<img src="data:image/jpeg;base64,${jpeg.toString('base64')}">`), 'i.html']] as const) {
      const out = scrub(data, name, 'C:\\work', 'C:\\Users\\me');
      const seen = name === 'i.html' ? Buffer.from(/base64,([^"]+)/.exec(out.toString())![1], 'base64') : out;
      expect(seen.includes(HOME), name).toBe(false);
    }
  });
});

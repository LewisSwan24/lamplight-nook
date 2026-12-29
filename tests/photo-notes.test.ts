import { expect, it } from 'vitest';
import { makeDocx } from '../app/main/office/docx';
import { makePptx } from '../app/main/office/pptx';
import { readZip } from '../app/main/office/unzip';
import { unmarked } from '../app/shared/photoplace';

/** A small photo with a note in it about where it was taken. */
const said = Buffer.from('Exif\0\0MM\0*\0\0\0\x08\0\0\0\0\0\0GPSMARKER');
const PHOTO = Buffer.concat([
  Buffer.from([0xff, 0xd8, 0xff, 0xe1, 0, said.length + 2]), said,
  Buffer.from([0xff, 0xc0, 0, 11, 8, 0, 30, 0, 40, 1, 1, 0x11, 0, 0xff, 0xda, 1, 2, 3, 4, 0xff, 0xd9]),
]);
it('a photo put into a Word file or on a slide leaves behind what the phone wrote about it', async () => {
  const files = [
    await makeDocx({ title: 't', blocks: [{ image: 'a.jpg' }] } as never, () => PHOTO),
    await makePptx({ title: 't', slides: [{ title: 's', layout: 'image', image: 'a.jpg' }] } as never, () => PHOTO),
  ];
  for (const file of files) {
    const pictures = [...readZip(file)].filter(([name]) => /\/media\/.*\.jpe?g$/i.test(name)).map(([, read]) => read());
    expect(pictures).toHaveLength(1);
    expect(pictures[0].includes('GPSMARKER')).toBe(false);
    expect(pictures[0].subarray(-6)).toEqual(PHOTO.subarray(-6));
  }
});
it('a second picture a phone hangs on behind the first, and what stands where nothing should, go too', () => {
  const head = Buffer.from([0xff, 0xd8]);
  // Its scan has a doubled 0xff, a restart mark and a second scan in it; none of them is the end.
  const body = Buffer.from([0xff, 0xc0, 0, 11, 8, 0, 30, 0, 40, 1, 1, 0x11, 0, 0xff, 0xda, 0, 3, 1, 9, 0xff, 0, 8, 0xff, 0xd3, 7, 0xff, 0xc4, 0, 4, 0xd9, 0xff, 0xff, 0xda, 0, 3, 1, 6, 0xff, 0xd9]);
  const clean = Buffer.concat([head, body]);
  const index = Buffer.from([0xff, 0xe2, 0, 8, 0x4d, 0x50, 0x46, 0, 1, 2]);
  const note = PHOTO.subarray(2, 4 + said.length + 2);
  expect(unmarked(clean)).toBe(clean);
  expect(unmarked(Buffer.concat([head, index, body, PHOTO]))).toEqual(clean);
  expect(unmarked(Buffer.concat([head, note, body, Buffer.from('ftypmp42 GPSMARKER')]))).toEqual(clean);
  expect(unmarked(Buffer.concat([head, Buffer.from([1, 2, 3]), note, body]))).toEqual(clean);
  // The colours of the picture, and one cut off half way, are kept.
  const colours = Buffer.from([0xff, 0xe2, 0, 6, 0x49, 0x43, 0x43, 0x5f]);
  expect(unmarked(Buffer.concat([head, colours, note, body]))).toEqual(Buffer.concat([head, colours, body]));
  expect(unmarked(clean.subarray(0, -4))).toEqual(clean.subarray(0, -4));
});

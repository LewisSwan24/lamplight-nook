import { expect, it } from 'vitest';
import { quietPdf } from '../app/main/quiet-pdf';

const note = Buffer.from('Exif\0\0MM\0*\0\0\0\x08\0\0\0\0\0\0GPSMARKER');
const PHOTO = Buffer.concat([
  Buffer.from([0xff, 0xd8, 0xff, 0xe1, 0, note.length + 2]), note,
  Buffer.from([0xff, 0xc0, 0, 11, 8, 0, 30, 0, 40, 1, 1, 0x11, 0, 0xff, 0xda, 0, 3, 1, 9, 0xff, 0xd9]), Buffer.from('TAILMARKER'),
]);
const image = (data: Buffer) => Buffer.concat([Buffer.from(`<</Type /XObject\n/Subtype /Image\n/Filter /DCTDecode\n/ColorTransform 0\n/Length ${data.length}>> stream\n`), data, Buffer.from('\nendstream')]);
const link = (to: string) => Buffer.from(`\n<</S /URI\n/URI (${to})>>>>\n`);
const WORK = 'C:\\Users\\张 三~1\\work';
const HERE = 'file:///C:/Users/%E5%BC%A0%20%E4%B8%89%7E1/work';

it('a photo on paper says nothing about where it was taken, and nothing else in the file moves', () => {
  const pdf = Buffer.concat([Buffer.from('%PDF-1.4\n'), image(PHOTO), Buffer.from('\nEND')]);
  const out = quietPdf(pdf, WORK);
  expect(out.length).toBe(pdf.length);
  expect(out.includes('GPSMARKER') || out.includes('TAILMARKER')).toBe(false);
  expect(out.indexOf('endstream')).toBe(pdf.indexOf('endstream'));
  expect(out.includes(Buffer.from([0xff, 0xda, 0, 3, 1, 9, 0xff, 0xd9]))).toBe(true);
  // A photo in which the end of the stream seems to stand is one all the same.
  const odd = Buffer.concat([PHOTO.subarray(0, -10), Buffer.from('endstream GPSMARKER')]);
  expect(quietPdf(image(odd), WORK).includes('GPSMARKER')).toBe(false);
});
it('a link says where it goes and not in which folder of whose computer', () => {
  const pdf = Buffer.concat([link(`${HERE}/more.html`), link(`${HERE}/sub/a%20\\(1\\).html#x`), link('file:///C:/Users/%E5%BC%A0%20%E4%B8%89%7E1/Documents/other.pdf'), link('https://example.org/a'), link(`https://example.org/b?k=sk-ant-api03-${'x'.repeat(40)}`)]);
  const out = quietPdf(pdf, WORK);
  expect(out.length).toBe(pdf.length);
  const said = [...out.toString('latin1').matchAll(/\/URI \(((?:\\.|[^\\()])*)\)( *)>>/g)].map((m) => m[1]);
  expect(said).toEqual(['more.html', 'sub/a%20\\(1\\).html#x', 'other.pdf', 'https://example.org/a', 'https://example.org/b?k=']);
});
it('a file with nothing of the kind is the same one', () => {
  const pdf = Buffer.concat([Buffer.from('%PDF-1.4\n'), link('https://example.org/a')]);
  expect(quietPdf(pdf, WORK)).toBe(pdf);
});

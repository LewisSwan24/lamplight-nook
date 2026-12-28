import { expect, it, vi } from 'vitest';

vi.mock('electron', () => ({ nativeImage: {}, BrowserWindow: class {}, session: {} }));
const { WALK } = await import('../app/main/to-office');

/** As much of a page as the reader asks for: tags, words, and how each is laid out. */
type Node = Record<string, any>;
const INLINE = /^(SPAN|B|STRONG|EM|I|A|BR|SMALL|LABEL)$/;
const text = (data: string): Node => ({ nodeType: 3, data });
function tag(name: string, style: { display?: string; whiteSpace?: string; flexDirection?: string } = {}, ...inside: (Node | string)[]): Node {
  const childNodes = inside.map((x) => (typeof x === 'string' ? text(x) : x));
  const children = childNodes.filter((n) => n.nodeType === 1);
  const all = (): Node[] => children.flatMap((c) => [c, ...c.all()]);
  const me: Node = { nodeType: 1, tagName: name.toUpperCase(), childNodes, children, all, style: { display: INLINE.test(name.toUpperCase()) ? 'inline' : 'block', visibility: 'visible', whiteSpace: 'normal', flexDirection: 'row', ...style },
    querySelector: (s: string) => all().find((n) => s.toUpperCase().split(',').includes(n.tagName)) ?? null };
  for (const c of childNodes) c.parentElement = me;
  return me;
}
const read = (...body: Node[]) => new Function('document', 'getComputedStyle', `return ${WALK}`)({ body: tag('body', {}, ...body) }, (e: Node) => e.style) as unknown[];

it('lines that are broken on the page are lines in Word: a poem, an address, a piece of code', () => {
  expect(read(tag('p', {}, '床前明月光', tag('br'), '疑是', tag('b', {}, '地上霜')))).toEqual([{ p: '床前明月光' }, { p: '疑是**地上霜**' }]);
  expect(read(tag('pre', { whiteSpace: 'pre' }, 'a = 1\n  b = 2\n'))).toEqual([{ p: 'a = 1' }, { p: 'b = 2' }]);
  expect(read(tag('div', { whiteSpace: 'pre-wrap' }, '12 High St\nLeeds'))).toEqual([{ p: '12 High St' }, { p: 'Leeds' }]);
  // A heading stays one line, and so does a line broken only in the file.
  expect(read(tag('h1', {}, 'Big', tag('br'), 'day'), tag('p', {}, 'one\n  two'))).toEqual([{ h: 1, text: 'Big day' }, { p: 'one two' }]);
});
it('what stands under one another stays apart, and a dish keeps its price', () => {
  expect(read(tag('dl', {}, tag('dt', {}, '营业时间'), tag('dd', {}, '9 点到 6 点')))).toEqual([{ p: '营业时间' }, { p: '9 点到 6 点' }]);
  expect(read(tag('div', {}, tag('span', { display: 'block' }, '标题'), tag('span', { display: 'block' }, '副标题')))).toEqual([{ p: '标题' }, { p: '副标题' }]);
  expect(read(tag('div', { display: 'flex' }, tag('span', { display: 'block' }, '宫保鸡丁'), tag('span', { display: 'block' }, '¥38')))).toEqual([{ p: '宫保鸡丁 ¥38' }]);
  expect(read(tag('div', { display: 'flex' }, tag('div', {}, 'Tea'), tag('div', {}, '£3')))).toEqual([{ p: 'Tea £3' }]);
});

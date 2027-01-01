import { describe, expect, it } from 'vitest';
import { masked, privateIn } from '../app/shared/private';

const kinds = (line: string) => privateIn(line).map((b) => b.kind).join();
describe('what a file would give away', () => {
  it.each([
    ['身份证 11010519491231002X', 'id'], ['SSN 123-45-6789', 'id'], ['卡号 4111 1111 1111 1111', 'card'], ['Amex 3782 822463 10005', 'card'], ['手机 13800138000', 'phone'], ['+44 20 7946 0000', 'phone'],
    ['call 020 7946 0000', 'phone'], ['07700 900 123', 'phone'], ['0412 345 678', 'phone'], ['(415) 555-0123', 'phone'], ['010-12345678', 'phone'], ['write to ann@example.com', 'email'],
    [`key ghp_${'a1'.repeat(18)}`, 'key'], [`key github_pat_${'a1'.repeat(20)}`, 'key'], [`sk_live_${'a1'.repeat(12)}`, 'key'], [`xoxb-${'12345678901-'.repeat(2)}abcd`, 'key'],
  ])('%s', (line, kind) => expect(kinds(line)).toBe(kind));
  it.each(['11010519491231002 的校验位不对 110105194912310021', '4111 1111 1111 1112', '订单 2026-12-28-001', '2026-12-28 14:30', 'ISBN 978-7-02-000220-7', '1 200 300 400', '3.1415926535', 'version 1.02.0345', '第 0123 456 号'])('leaves %s', (line) => expect(kinds(line)).toBe(''));
  it('shows enough to tell which one it was, and never the whole', () => {
    expect(masked('13800138000, 123-45-6789, 3782 822463 10005 and ann@example.com')).toBe('138****8000, *****6789, ***********0005 and a***@example.com');
  });
});

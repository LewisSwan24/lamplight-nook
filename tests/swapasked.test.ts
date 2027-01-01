import { describe, expect, it } from 'vitest';
import { swapAsked } from '../app/shared/swapasked';

describe('a change that is only one word for another', () => {
  it.each([
    ['把周三改成周四', '周三', '周四'],
    ['请把“每人 30 元”都改成“每人 35 元”。', '每人 30 元', '每人 35 元'],
    ['麻烦将 张老师 换成 李老师 吧', '张老师', '李老师'],
    ['3月5日改为3月6日', '3月5日', '3月6日'],
    ['把「A，B」换成「B，A」', 'A，B', 'B，A'],
    ['Change Wednesday to Thursday.', 'Wednesday', 'Thursday'],
    ['please replace "Room 4" with "Room 5"', 'Room 4', 'Room 5'],
    ['Swap Mrs Lee for Mr Chan', 'Mrs Lee', 'Mr Chan'],
  ])('%s', (text, find, to) => expect(swapAsked(text)).toEqual({ find, to }));
  it.each([
    '颜色再浅一点', '', '改成', '把周三改成周三', '把周三改成周四，标题也大一点', '把周三改成周四\n字大一点',
    'Make it shorter', 'change it', 'change Wednesday to Thursday, and make the title bigger', '把第一段改成更轻松的语气，短一点',
    `把${'长'.repeat(90)}改成短`,
  ])('leaves the rest to the staff: %s', (text) => expect(swapAsked(text)).toBeNull());
});

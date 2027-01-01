import { describe, expect, it } from 'vitest';
import { isIn } from '../app/shared/purse';
import { statementIn, sumIn } from '../app/shared/statement';
import { numberIn } from '../app/shared/tablechart';
import { fixedLines } from '../app/shared/weekly';

/** What a sheet comes to: the sum, whether it came in, and its words. */
const read = (sheet: string, by = ',') => statementIn(sheet.trim().split('\n').map((r) => r.split(by)), []).map((l) => [l.sum, ['pay', 'income', 'refund'].includes(l.kind) ? 'in' : 'out', l.note]);

describe('payments from banks that write them their own way', () => {
  it('goes by the word beside each payment, whatever the column is called', () => {
    expect(read('Date,Description,Amount,Transaction Type\n12/01/2026,Netflix,15.99,debit\n12/15/2026,Employer,2400.00,credit')).toEqual([[1599, 'out', 'Netflix'], [240000, 'in', 'Employer']]);
    expect(read('Txn Date;Narration;Dr/Cr;Amount\n01/12/2026;Grocer;DR;450.00\n15/12/2026;Rent back;CR;500.00', ';')).toEqual([[45000, 'out', 'Grocer'], [50000, 'in', 'Rent back']]);
  });
  it('takes the name of the shop and not the word for the way', () => {
    expect(read('Details,Posting Date,Description,Amount\nDEBIT,12/01/2026,COFFEE,-4.50\nCREDIT,12/15/2026,ACME,2400.00')).toEqual([[450, 'out', 'COFFEE'], [240000, 'in', 'ACME']]);
  });
  it('knows a card by what paid it off: there a plain sum was spent', () => {
    expect(read('Date,Description,Amount\n12/01/2026,UBER,23.10\n12/03/2026,PAYMENT THANK YOU,-300.00')).toEqual([[2310, 'out', 'UBER'], [30000, 'in', 'PAYMENT THANK YOU']]);
    expect(read('Date,Description,Amount\n12/01/2026,Shop,-23.10\n12/03/2026,Mum,300.00')).toEqual([[2310, 'out', 'Shop'], [30000, 'in', 'Mum']]);
  });
  it('reads cents after a comma, and a mark behind the sum', () => {
    expect(['12,50', '1.234,50 €', '1,234.5', '1,234,567', '45%', '1.2万', '0045'].map(numberIn)).toEqual([12.5, 1234.5, 1234.5, 1234567, 45, 12000, null]);
    expect(['12,50', '-1.234,50', '1,234.50', '1,234', '45.10-', 'US$12.00'].map(sumIn)).toEqual([1250, -123450, 123450, 123400, -4510, 1200]);
    expect(['12,50', '1.234,50 €', '1,234.5', '1,234,567', '45%', '1.2万', '0045'].map(numberIn)).toEqual([12.5, 1234.5, 1234.5, 1234567, 45, 12000, null]);
    expect(read('Date,Description,Amount\n12/01/2026,UBER,23.10\n12/03/2026,Shoe shop,40.00 CR')).toEqual([[2310, 'out', 'UBER'], [4000, 'in', 'Shoe shop']]);
  });
});
describe('hours at night', () => {
  const hours = (line: string) => fixedLines(line).got.map((f) => `${f.at}-${f.to}`);
  it('twelve at night is no noon, and one at night is no afternoon', () => {
    expect(hours('周五 晚上10点到晚上12点 看球')).toEqual(['22:00-23:59']);
    expect(hours('周五 夜里11点到1点 值班')).toEqual(['23:00-23:59', '00:00-01:00']);
    expect(hours('周五 晚上7点到9点 课')).toEqual(['19:00-21:00']);
  });
  it('keeps every other week in the words', () => {
    expect(fixedLines('every other Monday 5-6pm piano').got).toEqual([{ days: [0], at: '17:00', to: '18:00', text: 'piano (every other week)' }]);
  });
});
describe('files people download from their bank and wallet', () => {
  const told = (rows: string[][]) => statementIn(rows, []).map((l) => `${l.day} ${isIn(l.kind) ? '+' : '-'}${l.sum / 100} ${l.kind}${l.own ? ' own' : ''}`);
  it('NatWest says Value, PayPal says Gross and moves money to the bank', () => {
    expect(told([['Date', 'Type', 'Description', 'Value', 'Balance'], ['27 Dec 2026', 'D/D', 'VODAFONE LTD', '-18.00', '1200.40'], ['24 Dec 2026', 'BAC', 'ACME PAYROLL', '1850.00', '1218.40']])).toEqual(['2026-12-27 -18 home', '2026-12-24 +1850 pay']);
    expect(told([['Date', 'Time', 'Name', 'Type', 'Status', 'Currency', 'Gross', 'Fee', 'Net'], ['27/12/2026', '10:11:12', 'Etsy', 'Express Checkout Payment', 'Completed', 'GBP', '-24.50', '0.00', '-24.50'], ['26/12/2026', '10:11:12', '', 'General Withdrawal', 'Completed', 'GBP', '-100.00', '0.00', '-100.00']])).toEqual(['2026-12-27 -24.5 other', '2026-12-26 -100 other own']);
  });
  it('what was bought and given back whole is neither spent nor gained', () => {
    const heads = ['交易时间', '交易分类', '交易对方', '商品说明', '收/支', '金额', '交易状态'];
    expect(told([heads, ['2026-12-23 10:00:00', '日用百货', '某店', '退款-水杯', '不计收支', '30.00', '退款成功'], ['2026-12-22 10:00:00', '日用百货', '某店', '水杯', '支出', '30.00', '交易关闭'], ['2026-12-21 10:00:00', '日用百货', '某店', '退款-杯垫', '不计收支', '5.00', '退款成功'], ['2026-12-20 10:00:00', '日用百货', '某店', '杯垫两个', '支出', '10.00', '交易成功']])).toEqual(['2026-12-21 +5 refund', '2026-12-20 -10 other']);
  });
  it('wages are wages where only the kind of payment says so', () => {
    expect(told([['交易日期', '收入', '支出', '余额', '交易类型', '交易备注'], ['20261215', '12,000.00', '', '2,000.00', '代发工资', '某某公司']])).toEqual(['2026-12-15 +12000 pay']);
  });
});

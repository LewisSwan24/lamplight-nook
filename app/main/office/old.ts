import { closeSync, openSync, readSync } from 'node:fs';

const OFFICE = /\.(?:do[ct]|xl[st]|pp[st]|wps|et|dps|do[ct][xm]|xls[xm]|ppt[xm])$/i;
/**
 * An office file nothing in the shop can open: one from before 2007 (.doc, .xls), one of WPS's own, one with a password
 * on it, which is kept the same way inside, or one of Apple's. What is only called .xls, as banks and schools do with a
 * page or plain text, is not one.
 */
export function oldOffice(file: string): boolean {
  if (/\.(?:pages|numbers|key)$/i.test(file)) return true;
  if (!OFFICE.test(file)) return false;
  try {
    const at = openSync(file, 'r');
    const head = Buffer.alloc(8);
    try { readSync(at, head, 0, 8, 0); } finally { closeSync(at); }
    return head.toString('hex') === 'd0cf11e0a1b11ae1';
  } catch { return false; }
}

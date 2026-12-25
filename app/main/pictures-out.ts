import { readFileSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import type { CommissionMemo } from '../shared/types';
import { readZip } from './office/unzip';
import { workFiles } from './work-files';
import type { ZipEntry } from './zip';

const PICTURE = /\.(png|jpe?g|gif|webp|svg|bmp)$/i;
const ENDING: Record<string, string> = { jpeg: 'jpg', 'svg+xml': 'svg', 'x-icon': 'ico' };

/** Every picture in a finished work (plan-2.1.md K225): files of their own, those set in a page, and those inside a Word, PowerPoint or Excel file. The same one is given once. */
export function picturesIn(memo: CommissionMemo): ZipEntry[] {
  const out: ZipEntry[] = [];
  const seen = new Set<string>();
  const names = new Set<string>();
  const put = (name: string, data: Buffer) => {
    const same = data.toString('base64');
    if (!data.length || seen.has(same)) return;
    seen.add(same);
    const ext = extname(name);
    const stem = basename(name, ext);
    let free = name;
    for (let n = 2; names.has(free.toLowerCase()); n++) free = `${stem}-${n}${ext}`;
    names.add(free.toLowerCase());
    out.push({ name: free, data });
  };
  for (const { name } of workFiles(memo)) {
    const file = join(memo.folder, name);
    const stem = basename(name, extname(name));
    if (PICTURE.test(name)) put(basename(name), readFileSync(file));
    else if (/\.(docx|pptx|xlsx)$/i.test(name)) {
      for (const [entry, read] of readZip(readFileSync(file))) if (/\/media\//.test(entry) && PICTURE.test(entry)) put(`${stem}-${basename(entry)}`, read());
    } else if (/\.(html?|css|svg)$/i.test(name)) {
      let n = 0;
      for (const m of readFileSync(file, 'utf8').matchAll(/data:image\/([a-z+.-]+);base64,([A-Za-z0-9+/=]+)/gi)) put(`${stem}-${++n}.${ENDING[m[1].toLowerCase()] ?? m[1].toLowerCase()}`, Buffer.from(m[2], 'base64'));
    }
  }
  return out;
}

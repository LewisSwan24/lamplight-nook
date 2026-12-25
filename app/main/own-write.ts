import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { decoded, otherwise } from '../shared/decoded';

/**
 * How a work is written when the user changes it by hand (plan-2.1.md K457): a file is whole or it is as it was, and when one of
 * several cannot be written, the ones before it go back. Only within `allOrNothing`; everything here is done at one go.
 */
let written: Map<string, Buffer | null> | null = null;
let before: ((path: string) => void) | undefined;

/** Beside it first and then over it: a file open in another program, or a full disk, leaves it untouched. */
function put(path: string, data: string | Buffer) {
  const beside = `${path}.nook-tmp`;
  try {
    writeFileSync(beside, data);
    renameSync(beside, path);
  } catch (err) {
    rmSync(beside, { force: true });
    throw err;
  }
}

export function overwrite(path: string, data: string | Buffer) {
  const was = existsSync(path) ? readFileSync(path) : null;
  if (was) before?.(path);
  put(path, data);
  if (written && !written.has(path)) written.set(path, was);
}

/** The words of a page or a text whatever it is written in, as UTF-8, and a page then says that it is (plan-2.1.md K489). */
export function textIn(path: string): string {
  const bytes = readFileSync(path);
  return otherwise(bytes) ? decoded(bytes).replace(/^\uFEFF/, '').replace(/(<meta[^>]*charset\s*=\s*["']?|<\?xml[^>]*encoding\s*=\s*["'])(?:gb[\w-]*|utf-16\w*|iso-8859-1|windows-125\d)/gi, '$1utf-8') : bytes.toString('utf8');
}
/** A page or a text of the user's own may be written the older Chinese way (plan-2.1.md K466): it is put into UTF-8 before anything in it is changed, and a page says so. */
export function inUtf8(path: string) {
  if (!/\.(html?|css|txt|md|csv|tsv|srt|vtt|lrc|log|json|xml|svg|ics|vcf)$/i.test(path)) return;
  if (otherwise(readFileSync(path))) overwrite(path, textIn(path));
}

/** `first` is told of each file that is there already, before it changes. Gives what `write` gave, and the files that are new. */
export function allOrNothing(write: () => boolean, first?: (path: string) => void): { ok: boolean; made: string[] } {
  written = new Map();
  before = first;
  const back = () => { for (const [path, was] of written!) if (was) put(path, was); else rmSync(path, { force: true }); };
  try {
    const ok = write();
    if (!ok) back();
    return { ok, made: [...written].flatMap(([path, was]) => (was ? [] : [path])) };
  } catch (err) {
    back();
    throw err;
  } finally {
    written = null;
    before = undefined;
  }
}

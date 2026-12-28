import { renameSync } from 'node:fs';

const TRIES = 12;
const WAIT_MS = 25;
/** A finished file put over the old one. On Windows an antivirus or a backup may hold the old one for a moment, and what was to be kept would be lost: it is tried again for a third of a second. */
export function intoPlace(ready: string, file: string) {
  for (let n = 1; ; n++) {
    try { renameSync(ready, file); return; } catch (err) {
      if (n === TRIES || !/^(?:EPERM|EACCES|EBUSY)$/.test((err as NodeJS.ErrnoException).code ?? '')) throw err;
      for (const until = Date.now() + WAIT_MS; Date.now() < until;);
    }
  }
}

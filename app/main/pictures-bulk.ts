import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/** Pictures made over by the dozen, written one by one into the folder that was picked for them (plan-2.1.md K298). None is written over. */
export class PicturesOut {
  dir: string | null = null;
  /** The name it got, or null when it could not be written. */
  keep(data: string, name: string): string | null {
    const [, kind, bytes] = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(data) ?? [];
    if (!this.dir || !bytes) return null;
    const ext = kind === 'jpeg' ? 'jpg' : kind;
    let file = `${name}.${ext}`;
    for (let n = 2; existsSync(join(this.dir, file)); n++) file = `${name} (${n}).${ext}`;
    try { writeFileSync(join(this.dir, file), Buffer.from(bytes, 'base64')); return file; } catch { return null; }
  }
}

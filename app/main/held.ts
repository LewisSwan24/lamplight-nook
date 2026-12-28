import { closeSync, existsSync, openSync, rmSync } from 'node:fs';

export const isHeld = (err: unknown) => (err as NodeJS.ErrnoException | undefined)?.code === 'EBUSY';
/** Whether another program has one of these files open, so that nothing can be written over it: Word and Excel do that on Windows. One that is not there, or may only be read, is not. */
export const heldElsewhere = (files: (string | null | undefined)[]): boolean => files.some((file) => {
  if (!file) return false;
  try { closeSync(openSync(file, 'r+')); return false; } catch (err) { return isHeld(err); }
});
/** Whether a file can be written there, asked before the work is put together: not over one that is open, nor where the user may not write. What is there stays as it is. */
export function canSaveAt(file: string): boolean {
  const there = existsSync(file);
  try { closeSync(openSync(file, there ? 'r+' : 'wx')); } catch { return false; }
  if (!there) rmSync(file, { force: true });
  return true;
}

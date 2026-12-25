/** Words out of a file's bytes (plan-2.1.md K466): UTF-8 or UTF-16, or the older Chinese way of writing them when that is what they are. Pure. */
export function decoded(bytes: Uint8Array): string {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { /* Something older. */ }
  const han = new TextDecoder('gb18030').decode(bytes);
  // "caf\u00E9" from a Western program comes out of that as one odd character in a word (plan-2.1.md K470).
  const [odd, runs] = [han.match(/(?<=[A-Za-z])[^\x00-\x7F](?=[A-Za-z])|\uFFFD/g)?.length ?? 0, han.match(/[^\x00-\x7F]+/g)?.length ?? 0];
  return odd * 2 > runs ? new TextDecoder('windows-1252').decode(bytes) : han;
}
/** Whether they are something else than UTF-8. */
export function otherwise(bytes: Uint8Array): boolean {
  try { new TextDecoder('utf-8', { fatal: true }).decode(bytes); return false; } catch { return true; }
}
export const wordsIn = async (file: Blob): Promise<string> => decoded(new Uint8Array(await file.arrayBuffer()));

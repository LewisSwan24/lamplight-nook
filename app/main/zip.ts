import { open } from 'node:fs/promises';
import { promisify } from 'node:util';
import { crc32, deflateRaw, deflateRawSync } from 'node:zlib';

export type ZipEntry = { name: string; data: Buffer | string };

const stamp = (when: Date) => ({
  time: ((when.getHours() << 11) | (when.getMinutes() << 5) | (when.getSeconds() >> 1)) & 0xffff,
  date: (((when.getFullYear() - 1980) << 9) | ((when.getMonth() + 1) << 5) | when.getDate()) & 0xffff,
});

/** One entry's own header and its line in the directory, both with the name. */
function headers(entryName: string, raw: Buffer, packed: Buffer, offset: number, { time, date }: { time: number; date: number }): { local: Buffer; central: Buffer } {
  const name = Buffer.from(entryName, 'utf8');
  const crc = crc32(raw);
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(20, 4);
  local.writeUInt16LE(0x0800, 6); // names are UTF-8
  local.writeUInt16LE(8, 8); // deflate
  local.writeUInt16LE(time, 10);
  local.writeUInt16LE(date, 12);
  local.writeUInt32LE(crc, 14);
  local.writeUInt32LE(packed.length, 18);
  local.writeUInt32LE(raw.length, 22);
  local.writeUInt16LE(name.length, 26);
  local.writeUInt16LE(0, 28);
  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50, 0);
  central.writeUInt16LE(20, 4);
  central.writeUInt16LE(20, 6);
  central.writeUInt16LE(0x0800, 8);
  central.writeUInt16LE(8, 10);
  central.writeUInt16LE(time, 12);
  central.writeUInt16LE(date, 14);
  central.writeUInt32LE(crc, 16);
  central.writeUInt32LE(packed.length, 20);
  central.writeUInt32LE(raw.length, 24);
  central.writeUInt16LE(name.length, 28);
  central.writeUInt32LE(offset, 42);
  return { local: Buffer.concat([local, name]), central: Buffer.concat([central, name]) };
}

/** The directory and the end of the file. */
function closing(centrals: Buffer[], offset: number): Buffer {
  const dir = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(centrals.length, 8);
  end.writeUInt16LE(centrals.length, 10);
  end.writeUInt32LE(dir.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([dir, end]);
}

/** A small zip writer (deflate, no folders, no zip64): enough for a diagnostics bundle of text files. */
export function zip(entries: ZipEntry[], when = new Date()): Buffer {
  const at = stamp(when);
  const parts: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;
  for (const entry of entries) {
    const raw = typeof entry.data === 'string' ? Buffer.from(entry.data, 'utf8') : entry.data;
    const packed = deflateRawSync(raw);
    const { local, central } = headers(entry.name, raw, packed, offset, at);
    parts.push(local, packed);
    centrals.push(central);
    offset += local.length + packed.length;
  }
  return Buffer.concat([...parts, closing(centrals, offset)]);
}

/** The same, straight to a file, with one entry in memory at a time (plan-2.1.md K16); the shop goes on meanwhile. */
export async function zipTo(path: string, entries: { name: string; read: () => Buffer }[], when = new Date()): Promise<void> {
  const at = stamp(when);
  const pack = promisify(deflateRaw) as (raw: Buffer) => Promise<Buffer>;
  const file = await open(path, 'w');
  try {
    const centrals: Buffer[] = [];
    let offset = 0;
    for (const entry of entries) {
      const raw = entry.read();
      const packed = await pack(raw);
      const { local, central } = headers(entry.name, raw, packed, offset, at);
      await file.write(local);
      await file.write(packed);
      centrals.push(central);
      offset += local.length + packed.length;
    }
    await file.write(closing(centrals, offset));
  } finally {
    await file.close();
  }
}

import { COMFORT } from '../app/shared/comfort';
import { cleanFurnishings } from '../app/shared/furnish';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { crc32, inflateRawSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { diagnosticsEntries } from '../app/main/diagnostics';
import { Log } from '../app/main/log';
import { zip } from '../app/main/zip';

const KEY = 'sk-ant-api03-' + 'q'.repeat(40);
const dir = () => mkdtempSync(join(tmpdir(), 'diag-'));

describe('the log', () => {
  it('writes one line per event and masks keys', () => {
    const d = dir();
    const log = new Log(d, () => new Date('2026-10-29T08:00:00Z'));
    log.info('run end', { ok: false, detail: `401 for ${KEY}` });
    log.error('boom', new Error('broken\nsecond line'));
    const text = readFileSync(join(d, 'main-2026-10-29.log'), 'utf8');
    expect(text).toContain('INFO run end');
    expect(text).toContain('ERROR boom Error: broken');
    expect(text).not.toContain(KEY);
  });

  it('does not say where a file was, since the folder of a work is named after its title', () => {
    const d = dir();
    const log = new Log(d, () => new Date('2026-10-29T08:00:00Z'));
    log.error('failed to open', Object.assign(new Error("ENOENT: no such file or directory, open 'C:\\Users\\Mei\\Lamplight\\A letter to Sam\\letter.docx'"), { stack: undefined }));
    log.warn('could not copy', { detail: "EPERM: copyfile '/home/mei/Works/Our budget/a.xlsx' -> 'D:\\Kept\\Our budget\\a.xlsx'" });
    const text = readFileSync(join(d, 'main-2026-10-29.log'), 'utf8');
    expect(text).toContain("ENOENT: no such file or directory, open '~.docx'");
    expect(text).toContain("EPERM: copyfile '~.xlsx' -> '~.xlsx'");
    expect(text).not.toMatch(/letter to Sam|Our budget/);
  });

  it('keeps a week', () => {
    const d = dir();
    for (const day of ['2026-10-20', '2026-10-22', '2026-10-23', '2026-10-29']) writeFileSync(join(d, `main-${day}.log`), 'x\n');
    new Log(d, () => new Date('2026-10-29T08:00:00Z')).prune();
    expect(new Log(d).files()).toEqual(['main-2026-10-23.log', 'main-2026-10-29.log']);
  });
});

describe('the diagnostics bundle', () => {
  const build = () => {
    const root = dir();
    const home = join(root, 'Users', 'lewis');
    const logDir = join(root, 'logs');
    const crashDir = join(root, 'Crashpad');
    mkdirSync(join(crashDir, 'completed'), { recursive: true });
    writeFileSync(join(crashDir, 'completed', 'a.dmp'), 'MEMORY ' + KEY);
    const log = new Log(logDir);
    log.error('failed to open', `${home}/Documents/x with ${KEY}`);
    // As a version before this one wrote it: such a line is in the bundle for up to a week after the update.
    writeFileSync(join(logDir, 'main-2000-01-01.log'), "ERROR failed ENOENT: open 'C:\\Users\\lewis\\Lamplight\\A letter to Sam\\letter.docx'\n");
    return diagnosticsEntries({
      app: { version: '0.5.0', packaged: true, electron: '38', chrome: '140', node: '22', locale: 'zh-CN' },
      os: { platform: 'win32', release: '10.0.26100', arch: 'x64' },
      hasClaude: true,
      keySource: 'stored',
      settings: { name: 'Lewis', avatar: 1, workRoot: `${home}/Documents/x`, onboarded: true, muted: false, detailed: false, volume: 70, ...COMFORT, captions: false, reducedMotion: false, powerSaving: false, handInFirst: false, lan: false, lanPort: 0, notify: true, closeToTray: false, openAtLogin: false, sendTo: false, schedulesPaused: false, connectionsPaused: false, mini: true, updates: true, scene: 'cafe', furnish: cleanFurnishings(undefined), modelTier: 'balanced', provider: { kind: 'anthropic' }, budgetUsd: 3, monthCapUsd: 20, language: 'system' },
      defaultWorkRoot: `${home}/Documents/default`,
      logDir,
      crashDir,
      home,
    });
  };

  it('holds logs and a summary, never the key, the name, the home folder or crash memory', () => {
    const entries = build();
    expect(entries.map((e) => e.name)).toEqual(['README.txt', 'system.json', 'logs/main-2000-01-01.log', expect.stringMatching(/^logs\/main-.*\.log$/)]);
    const all = entries.map((e) => String(e.data)).join('\n');
    expect(all).not.toContain(KEY);
    expect(all).not.toContain('Lewis');
    expect(all).not.toContain('/Users/lewis');
    expect(all).not.toContain('MEMORY');
    expect(all).toContain("open '~.docx'");
    expect(all).not.toContain('letter to Sam');
    const system = JSON.parse(String(entries[1].data));
    expect(system.apiKey).toBe('stored');
    expect(system.settings.workRoot).toBe('(custom)');
    expect(system.crashDumps).toEqual([{ name: 'completed/a.dmp', bytes: expect.any(Number) }]);
  });

  // The log writes its details as JSON, where a Windows path has its backslashes doubled; stacks and URLs use slashes.
  it('leaves out a Windows home folder however the log wrote it', () => {
    const root = dir();
    const home = 'C:\\Users\\Mei Lin';
    const log = new Log(join(root, 'logs'));
    log.error('failed to open', `${home}\\Documents\\x.md`);
    log.error('failed to load', new Error(`no such file: ${home}\\a.txt, file:///C:/Users/Mei Lin/b.js, file:///C:/Users/Mei%20Lin/c.js`));
    const entries = diagnosticsEntries({
      app: { version: '2.0.0', packaged: true, electron: '38', chrome: '140', node: '22', locale: 'en' },
      os: { platform: 'win32', release: '10.0.26100', arch: 'x64' },
      hasClaude: true,
      keySource: 'stored',
      settings: { name: '', workRoot: `${home}\\Documents` } as never,
      defaultWorkRoot: `${home}\\Documents`,
      logDir: join(root, 'logs'),
      crashDir: join(root, 'none'),
      home,
    });
    const all = entries.map((e) => String(e.data)).join('\n');
    expect(all).toContain('failed to open');
    expect(all).not.toMatch(/Mei( |%20)Lin/);
  });

  it('is a zip whose entries read back intact', () => {
    const entries = build();
    const buf = zip(entries);
    // Walk the central directory the way an unzip tool does.
    const end = buf.length - 22;
    expect(buf.readUInt32LE(end)).toBe(0x06054b50);
    let at = buf.readUInt32LE(end + 16);
    const names: string[] = [];
    for (let i = 0; i < buf.readUInt16LE(end + 10); i++) {
      expect(buf.readUInt32LE(at)).toBe(0x02014b50);
      const size = buf.readUInt32LE(at + 20);
      const nameLen = buf.readUInt16LE(at + 28);
      const local = buf.readUInt32LE(at + 42);
      const name = buf.subarray(at + 46, at + 46 + nameLen).toString('utf8');
      const start = local + 30 + buf.readUInt16LE(local + 26);
      const data = inflateRawSync(buf.subarray(start, start + size));
      expect(crc32(data)).toBe(buf.readUInt32LE(at + 16));
      expect(data.toString('utf8')).toBe(String(entries[i].data));
      names.push(name);
      at += 46 + nameLen;
    }
    expect(names).toEqual(entries.map((e) => e.name));
  });
});

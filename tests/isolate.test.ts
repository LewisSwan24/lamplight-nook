// tools/sim/isolate.cjs, the preload of every simulated run: a click that would open a file or an address on this
// computer is written down, never handed to the system. A run on 21 Dec 2026 opened a work's summary.md in the real
// VS Code, which then updated itself.
import { createRequire } from 'node:module';
import Module from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

const require = createRequire(import.meta.url);
const ISOLATE = require.resolve('../tools/sim/isolate.cjs');

type Load = (request: string, ...rest: unknown[]) => unknown;
const loader = Module as unknown as { _load: Load };

function fakeElectron() {
  const real = { openPath: vi.fn(async (_path: string) => ''), openExternal: vi.fn(async (_url: string) => {}), showItemInFolder: vi.fn((_path: string) => {}) };
  const electron = {
    app: { setPath: vi.fn(), setLoginItemSettings: vi.fn(), commandLine: { appendSwitch: vi.fn() } },
    dialog: { showErrorBox: vi.fn() },
    shell: { openPath: real.openPath, openExternal: real.openExternal, showItemInFolder: real.showItemInFolder },
    Notification: class { show() {} },
    Tray: class { setContextMenu() {} },
  };
  return { electron, real };
}

let home = '';
const original = loader._load;
afterEach(() => {
  loader._load = original;
  delete require.cache[ISOLATE];
  delete (globalThis as { __sim?: unknown }).__sim;
  if (home) rmSync(home, { recursive: true, force: true });
  vi.unstubAllEnvs();
});

function loadIsolate() {
  home = mkdtempSync(join(tmpdir(), 'isolate-test-'));
  vi.stubEnv('SIM_HOME', home);
  vi.stubEnv('SIM_DATA', join(home, 'data'));
  vi.stubEnv('SIM_OFFSCREEN', '');
  const { electron, real } = fakeElectron();
  loader._load = function load(request: string, ...rest: unknown[]) {
    return request === 'electron' ? electron : original.call(this, request, ...rest);
  };
  require(ISOLATE);
  return { shell: electron.shell, real, sim: (globalThis as unknown as { __sim: { opened?: string[] } }).__sim };
}

describe('isolate.cjs', () => {
  it('writes down a file the app would open, and never opens it', async () => {
    const { shell, real, sim } = loadIsolate();
    expect(await shell.openPath('C:\\works\\summary.md')).toBe('');
    shell.showItemInFolder('C:\\works\\page.html');
    await shell.openExternal('https://example.com/');
    expect(real.openPath).not.toHaveBeenCalled();
    expect(real.showItemInFolder).not.toHaveBeenCalled();
    expect(real.openExternal).not.toHaveBeenCalled();
    expect(sim.opened).toEqual(['C:\\works\\summary.md', 'C:\\works\\page.html', 'https://example.com/']);
  });
});

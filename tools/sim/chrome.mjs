// The installed Chrome, for pages a phone or a customer would open: one fixed profile, kept between runs, since a new one
// downloads tens of megabytes of models and components each time. It reaches this computer's own addresses and nothing else.
// Each context (browser.newContext) starts clean, whatever the profile holds.

import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir, networkInterfaces } from 'node:os';
import { join } from 'node:path';

const CHROME = process.platform === 'win32'
  ? join(process.env.ProgramFiles ?? 'C:\\Program Files', 'Google', 'Chrome', 'Application', 'chrome.exe')
  : process.platform === 'darwin' ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : '/usr/bin/google-chrome';
/** The second is for a run beside another: two Chromes cannot share a profile. */
const PROFILES = ['lamplight-nook', 'lamplight-nook-2'].map((name) => join(homedir(), '.cache', 'chrome-test', name));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const args = (profile) => {
  // The phone page is served on the home network (docs/plan-1.5.md E8), so not only on 127.0.0.1.
  const own = Object.values(networkInterfaces()).flat().filter((a) => a.family === 'IPv4').map((a) => a.address);
  return [
    '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
    `--host-resolver-rules=${['MAP * ~NOTFOUND', ...new Set(['127.0.0.1', 'localhost', ...own])].join(', EXCLUDE ')}`, '--no-proxy-server',
    '--disable-features=OptimizationGuideModelDownloading,OptimizationHintsFetching,OptimizationTargetPrediction,OptimizationHints,MediaRouter,Translate',
    '--disable-sync', '--no-first-run', '--no-default-browser-check',
    '--disable-extensions', '--disable-component-update', '--disable-background-networking', '--disable-default-apps',
    'about:blank',
  ];
};

/** Chrome on the first profile nobody is using; `close` ends it. */
export async function launchChrome() {
  const { chromium } = createRequire(import.meta.url)('playwright');
  for (const end = Date.now() + 60_000; Date.now() < end; await sleep(500)) {
    for (const profile of PROFILES) {
      mkdirSync(profile, { recursive: true });
      // There only while a Chrome has the profile open.
      if (existsSync(join(profile, 'lockfile'))) continue;
      const portFile = join(profile, 'DevToolsActivePort');
      rmSync(portFile, { force: true });
      const proc = spawn(CHROME, args(profile), { stdio: 'ignore' });
      const gone = new Promise((done) => proc.once('exit', done));
      let port = '';
      for (let i = 0; i < 150 && !port && proc.exitCode === null; i++) {
        await sleep(100);
        port = existsSync(portFile) ? readFileSync(portFile, 'utf8').split('\n')[0] : '';
      }
      // Another run took the profile first.
      if (!port) { proc.kill(); continue; }
      const browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`);
      return {
        newContext: (options) => browser.newContext(options),
        close: async () => {
          await (await browser.newBrowserCDPSession()).send('Browser.close').catch(() => {});
          await gone;
        },
      };
    }
  }
  throw new Error('no Chrome profile came free within a minute');
}

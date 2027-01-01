import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { comesBack } from '../app/renderer/ui/dom';

/** A card with its buttons, as far as a click needs one. */
function card(...off: boolean[]) {
  const buttons = off.map((disabled) => ({ disabled }));
  const it = { closest: () => ({ querySelectorAll: () => buttons }) };
  return { buttons, click: { currentTarget: it } as unknown as Event };
}

it('a button switched off for a job that came to an error can be pressed again', async () => {
  const { buttons, click } = card(false, false, true);
  const press = comesBack(async () => { buttons[0].disabled = true; buttons[1].disabled = true; await null; throw new Error('EBUSY'); });
  // The error still goes on to where it is said (main.ts, K467).
  await expect(press(click)).rejects.toThrow('EBUSY');
  // One that was off before the click stays off.
  expect(buttons.map((b) => b.disabled)).toEqual([false, false, true]);
});
it('one that went well leaves the buttons as it put them', async () => {
  const { buttons, click } = card(false);
  await comesBack(async () => { buttons[0].disabled = true; })(click);
  expect(buttons[0].disabled).toBe(true);
  expect(comesBack(() => 'no promise')(click)).toBe('no promise');
});
it('every button of the shop is made that way', () => {
  expect(readFileSync('app/renderer/ui/dom.ts', 'utf8')).toMatch(/k === 'onclick' \? comesBack\(/);
  for (const name of readdirSync('app/renderer/ui')) {
    const by = readFileSync(`app/renderer/ui/${name}`, 'utf8').matchAll(/addEventListener\('(?:click|submit)', async [\s\S]{0,600}/g);
    for (const [said] of by) expect(said.split('addEventListener', 2)[1], name).not.toMatch(/\.disabled = true/);
  }
});

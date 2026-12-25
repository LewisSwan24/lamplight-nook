import { strings } from '../../shared/i18n';
import type { SettingsTab } from './setup';

const S = strings.ui.setup;
const F = strings.ui.finder;
/** Every setting that can be looked for (plan-2.1.md K529): its page, its heading there, and the other words people use for it. */
export const SETTING_WORDS: readonly (readonly [SettingsTab, string, string?])[] = [
  ['basics', S.nameLabel], ['basics', strings.ui.comfort.shopName, F.also.shopName], ['basics', S.lookLabel], ['basics', S.languageLabel, F.also.language], ['furnish', strings.ui.scene.label], ['furnish', S.settingsTabs.furnish],
  ['sight', S.volumeLabel, F.also.sound], ['sight', strings.ui.voice.title, F.also.voice], ['furnish', strings.ui.comfort.wishTitle, F.also.wish], ['sight', strings.ui.comfort.warm, F.also.warm], ['sight', strings.ui.comfort.dark, F.also.dark], ['work', strings.ui.mini.write, F.also.quick], ['remind', strings.ui.comfort.quiet, F.also.quiet], ['sight', strings.ui.access.sectionLabel, F.also.access], ['sight', strings.ui.comfort.text, F.also.textSize], ['sight', strings.ui.comfort.bubble], ['sight', strings.ui.comfort.music], ['work', S.checkLabel, F.also.key], ['work', S.folderLabel],
  ['work', strings.ui.handin.firstLabel], ['work', S.modelLabel], ['work', S.provider.label], ['work', S.spendLabel, F.also.spend], ['work', strings.ui.tray.sectionLabel, F.also.tray], ['remind', strings.ui.reminders.title, F.also.reminders],
  ['work', strings.ui.connections.settingsLabel], ['work', strings.ui.lan.title, F.also.lan], ['about', S.legalLabel], ['about', S.aboutLabel], ['data', strings.ui.moving.title, F.also.moving], ['data', strings.ui.backup.title, F.also.backup], ['data', strings.ui.extraCopy.title, F.also.extraCopy], ['remind', strings.ui.eyes.setting, F.also.eyes], ['remind', strings.ui.morning.setting, F.also.morning], ['sight', strings.ui.comfort.paper, F.also.paper], ['sight', strings.ui.comfort.kinds, F.also.kinds], ['sight', strings.ui.comfort.lamps, F.also.lampWish], ['data', strings.ui.takeaway.title, F.also.takeaway], ['data', strings.ui.room.title, F.also.room], ['about', S.troubleLabel, F.also.trouble],
];

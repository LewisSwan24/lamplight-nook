import { darkRow, paperRow } from './dark';
import { LOCALES, fill, gap, locale, strings } from '../../shared/i18n';
import { monthName } from '../../shared/localday';
import { SUPPORT } from '../../shared/support';
import { formatUsd } from '../../shared/money';
import { MODEL_TIERS, type ModelTier } from '../../shared/models';
import { PRESETS, presetById, type Provider } from '../../shared/providers';
import { BUDGET_CHOICES, MONTH_CAP_CHOICES, type EnvStatus, type LamplightApi, type LanguageChoice, type LanRole, type LanSees, type LanState, type Settings } from '../../shared/types';
import { setMix, sfx } from '../audio/sound';
import { closeButton, closePanel, nameCard, replaceOpen } from './panels';
import { comesBack, el, layer } from './dom';
import { findThings } from '../../shared/find';
import { SETTING_WORDS } from './settingwords';
import { lookPicker, withPortrait } from './portraits';
import { moveTo, scenePicker, sceneRow } from './scenes';
import { FURNISH_CHOICES, FURNISH_PARTS, SWATCHES, type Furnishing } from '../../shared/furnish';
import { keyTextParts } from './key-text';
import { homeScene, type SceneId } from '../../shared/scenes';
import { LAMP_WISHES, SOUND_KINDS, HOUR_WISHES, EYE_RESTS, MORNINGS, SHOP_NAME_CHARS, SKY_WISHES, WARMTHS, BUBBLE_TIMES, COLOUR_AIDS, LINE_ROOMS, TEXT_SIZES } from '../../shared/comfort';
import { openShortcutsCard } from './shortcuts';
import { movingRow, takeawayRow } from './moving';
import { backupRow } from './backup';
import { extraCopyRow } from './extracopy';
import { roomRow } from './storage';
import { voiceRow } from './speak';
import { quietRow } from './quiet';
import { miniPlaceRow } from './miniplace';

const S = strings.ui.setup;
/** Where people write to; the same address as on the website and the store page. */
const SUPPORT_EMAIL = SUPPORT;
const OK = '\u2713';
const MISSING = '\u25CB';

const keyText = (text: string) => keyTextParts(text).map((p) => (p.key ? el('span.key-text', {}, p.text) : p.text));

/** The key row: where the key comes from (masked), or a box to paste one into. Calls back after a change. */
function keyRow(api: LamplightApi, e: EnvStatus, changed: (said?: string) => void): HTMLElement {
  const row = el(`div.env-row.${e.hasApiKey ? 'ok' : 'missing'}`, {}, el('span.mark', {}, e.hasApiKey ? OK : MISSING));
  const status = el('div.key-status', { role: 'status' });
  const pasteBox = () => {
    const input = el('input', { type: 'password', placeholder: S.keyPlaceholder, autocomplete: 'off', spellcheck: 'false', 'aria-label': S.keyPlaceholder }) as HTMLInputElement;
    const save = el('button.sticker', { type: 'submit' }, S.keySave) as HTMLButtonElement;
    const form = el('form.key-form', {}, input, save);
    form.addEventListener('submit', comesBack(async (ev) => {
      ev.preventDefault();
      if (!input.value.trim()) return;
      save.disabled = true;
      status.textContent = S.keyChecking;
      const r = await api.saveApiKey(input.value);
      save.disabled = false;
      if (r.ok) {
        input.value = '';
        changed(r.verified ? S.keySaved : S.keyUnverified);
        return;
      }
      status.replaceChildren(...keyText({ format: S.keyBadFormat, invalid: S.keyInvalid, storage: S.keyNoStorage }[r.reason]));
      input.select();
    }));
    return form;
  };
  const body = el('div.key-body');
  if (e.keySource === 'stored') {
    body.append(...keyText(fill(S.keyStored, { hint: e.keyHint ?? '' })), ' ',
      el('button.link', { onclick: () => body.replaceChildren(pasteBox(), status) }, S.keyReplace), ' ',
      el('button.link', { onclick: async () => { await api.clearApiKey(); changed(); } }, S.keyRemove));
  } else if (e.keySource === 'env') {
    body.append(...keyText(fill(S.keyFromEnv, { hint: e.keyHint ?? '' })));
  } else if (e.keySource === 'subscription') {
    body.append(S.keySubscription);
  } else {
    body.append(S.keyMissing,
      el('ol.key-steps', {},
        el('li', {}, S.keyStep1, ' ', el('button.link', { type: 'button', onclick: () => api.openLink('apiKeys') }, S.keyOpenConsole)),
        el('li', {}, S.keyStep2, ' ', el('button.link', { type: 'button', onclick: () => api.openLink('billing') }, S.keyOpenBilling)),
        el('li', {}, S.keyStep3)),
      pasteBox(), status);
  }
  row.append(body);
  return row;
}

/**
 * Claude Code is missing (or too old): three steps with the official install command and a copy button.
 * The same official installer updates an old copy, so `update` only changes the wording.
 */
function claudeSteps(api: LamplightApi, e: EnvStatus, update = false): HTMLElement {
  const copy = el('button.sticker', { type: 'button' }, S.claudeCopy) as HTMLButtonElement;
  copy.addEventListener('click', async () => {
    await api.copyInstallCommand();
    copy.textContent = S.claudeCopied;
    setTimeout(() => { copy.textContent = S.claudeCopy; }, 2000);
  });
  const manual = el('details.claude-manual', {},
    el('summary', {}, S.claudeManual),
    el('ol.claude-steps', {},
      el('li', {}, e.platform === 'win32' ? S.claudeStep1 : S.claudeStep1Mac),
      el('li', {}, S.claudeStep2, el('div.install-line', {}, el('code', {}, e.installCommand), copy)),
      el('li', {}, S.claudeStep3, gap(S.claudeStep3), el('span.watching', {}, S.claudeWatching))),
    el('button.link', { type: 'button', onclick: () => api.openLink('claudeSetup') }, S.claudeHow)) as HTMLDetailsElement;
  // The Store build never runs the installer itself: the steps are the way, opened.
  if (e.store) {
    manual.open = true;
    return el('div.claude-install', {}, el('div.hint', {}, update ? S.claudeStoreUpdate : S.claudeStoreHint), manual);
  }
  // The easy way first: the app runs the official installer; the card turns green when it lands.
  const status = el('div.hint.install-status', { role: 'status' }, S.claudeInstallHint);
  const install = el('button.sticker', { type: 'button' }, update ? S.claudeUpdate : S.claudeInstall) as HTMLButtonElement;
  install.addEventListener('click', comesBack(async () => {
    install.disabled = true;
    status.textContent = update ? S.claudeUpdating : S.claudeInstalling;
    const ok = await api.installClaude();
    if (ok) return;
    install.disabled = false;
    status.textContent = update ? S.claudeUpdateFailed : S.claudeInstallFailed;
    manual.open = true;
  }));
  return el('div.claude-install', {}, el('div.install-row', {}, install, status), manual);
}

/** How often to look for Claude Code while the user is installing it. */
const WATCH_MS = 3000;

/**
 * Whether Claude Code and the API key are there, with a way to fix what is missing. While Claude Code is
 * missing and the rows are on screen it keeps looking, so the row turns green once the install finishes.
 */
function envRows(api: LamplightApi, env: EnvStatus, onChange?: (e: EnvStatus) => void): HTMLElement {
  const box = el('div.env-rows');
  let watch: ReturnType<typeof setInterval> | undefined;
  const render = (e: EnvStatus, said?: string) => {
    const old = e.hasClaude && e.claudeCompat === 'old';
    const fine = e.hasClaude && !old;
    box.replaceChildren(...[
      el(`div.env-row.${fine ? 'ok' : 'missing'}`, {},
        el('span.mark', {}, fine ? OK : MISSING),
        el('div', {},
          old ? fill(S.claudeOld, { version: e.claudeVersion ?? '?', tested: e.claudeTested ?? '?' }) : e.hasClaude ? S.claudeOk : S.claudeMissing,
          fine && e.claudeVersion ? el('div.hint.claude-version', {}, fill(S.claudeVersion, { version: e.claudeVersion })) : null,
          fine ? null : claudeSteps(api, e, old))),
      keyRow(api, e, async (next) => render(await api.envStatus(), next)),
      said ? el('div.hint.key-said', {}, said) : null,
    ].filter((n): n is HTMLElement => n !== null));
    onChange?.(e);
    // While Claude Code is missing or too old, keep looking: the row turns green once it is installed or updated.
    const needed = (x: EnvStatus) => !x.hasClaude || x.claudeCompat === 'old';
    if (!needed(e) && watch) {
      clearInterval(watch);
      watch = undefined;
      sfx('success');
    } else if (needed(e) && !watch) {
      watch = setInterval(async () => {
        if (!box.isConnected) { clearInterval(watch); watch = undefined; return; }
        const next = await api.envStatus();
        if (!needed(next)) render(next);
      }, WATCH_MS);
    }
  };
  render(env);
  return box;
}

/** The work folder line: path, change, open. Calls back with new settings after a change. */
function folderRow(api: LamplightApi, settings: Settings, changed: (s: Settings) => void): HTMLElement {
  const path = el('div.path', {}, settings.workRoot);
  return el('div.folder-row', {},
    path,
    el('div.actions', {},
      el('button', { onclick: () => void api.openWorkRoot() }, S.open),
      el('button', { onclick: async () => {
        const next = await api.chooseWorkRoot();
        if (next) { path.textContent = next.workRoot; changed(next); }
      } }, S.change),
    ));
}

/** Room for a long first name, short enough for a speech bubble. */
const NAME_LONGEST = 20;

/**
 * First visit: name, what is missing to start working, and where finished work goes.
 * Resolves with the saved settings once the user opens the shop.
 */
export function showWelcome(api: LamplightApi, settings: Settings, env: EnvStatus): Promise<Settings> {
  return new Promise((resolve) => {
    const name = el('input', { type: 'text', maxlength: NAME_LONGEST, placeholder: S.namePlaceholder, value: settings.name, 'aria-label': S.nameLabel }) as HTMLInputElement;
    let look = settings.avatar;
    const looks = lookPicker(look, (n) => { look = n; });
    const card = el('div.card.paper.welcome.must-answer');
    const page = (...children: (Node | null)[]) => {
      card.replaceChildren(...children.filter((c): c is Node => c !== null));
      nameCard(card);
      // Enter goes on to the next page, as it does on the first.
      card.querySelector<HTMLElement>('button.default')?.focus();
    };

    // The system's language is a guess: whoever cannot read this card finds their own on it, named in itself.
    const other = locale() === 'en' ? 'zh-CN' : 'en';
    const speak = el('button.link.welcome-language', { type: 'button', lang: other, onclick: async () => {
      await api.saveSettings({ language: other, ...(name.value.trim() ? { name: name.value.trim() } : {}), avatar: look });
      await api.relaunch();
    } }, LOCALES[other].app.languageName);
    const askName = () => {
      const missing = el('div.hint.warn', { role: 'status' });
      const form = el('form', {},
        withPortrait('adeng', 'calm', el('div.card-title', {}, S.welcomeTitle), el('div', {}, S.welcomeText)),
        name,
        missing,
        el('div.hint.welcome-look', {}, S.welcomeLook),
        looks,
        el('div.actions.welcome-foot', {}, speak, el('button.default', { type: 'submit' }, S.next)));
      form.addEventListener('submit', (e) => { e.preventDefault(); if (name.value.trim()) return check(); missing.textContent = S.nameMissing; name.focus(); });
      page(form);
      name.focus();
    };
    const check = () => {
      const later = el('div.hint', {}, S.laterHint);
      page(
        el('div.card-title', {}, S.checkTitle),
        envRows(api, env, (e) => { later.hidden = e.hasClaude && e.hasApiKey; }),
        later,
        el('div.actions', {}, el('button.default', { onclick: folder }, S.next)),
      );
    };
    let scene: SceneId = homeScene();
    const folder = () => page(
      withPortrait('adeng', 'happy', el('div.card-title', {}, S.folderTitle), el('div', {}, S.folderText)),
      folderRow(api, settings, (s) => { settings = s; }),
      el('div.hint.welcome-look', {}, strings.ui.scene.label),
      scenePicker(scene, (id) => { scene = id; }),
      el('div.hint.legal-line', {}, S.legalLine, ' ', legalLink(api, 'terms'), ' \u00B7 ', legalLink(api, 'privacy')),
      el('div.actions', {}, el('button.default', { onclick: async () => {
        closePanel();
        const saved = await api.saveSettings({ name: name.value.trim(), avatar: look, onboarded: true });
        // Picking the study moves the shop there before it opens (the page reloads into the new room).
        if (scene !== homeScene() && (await moveTo(api, scene))) return;
        resolve(saved);
      } }, S.openShop)),
    );

    replaceOpen(card);
    askName();
  });
}

/**
 * Shown instead of the commission form when something needed to start is missing. With `trial`, it also
 * offers a replay of a recorded demo, so people can see the shop at work before setting anything up.
 */
export function showNotReady(api: LamplightApi, env: EnvStatus, trial?: () => void, start?: () => void, useOld?: () => void) {
  const close = closeButton();
  const card = el('div.card.paper.notice-card');
  // Once both are there, the card says so and leads straight to the commission slip.
  const ready = () => {
    card.replaceChildren(close,
      el('div.card-scroll', {}, withPortrait('adeng', 'happy', el('div.card-title', {}, S.readyTitle), el('div', {}, S.readyText))),
      el('div.actions', {}, el('button.default', { type: 'button', onclick: () => { closePanel(); start?.(); } }, S.readyStart)));
    nameCard(card);
  };
  // Only an old Claude Code in the way: it may still work, so going ahead is the user's call.
  const keepOld = el('div.actions.keep-old', {}, el('button', { type: 'button', onclick: () => { closePanel(); useOld?.(); } }, S.claudeKeepOld));
  const onlyOld = (e: EnvStatus) => e.hasClaude && e.hasApiKey && e.claudeCompat === 'old';
  keepOld.hidden = !useOld || !onlyOld(env);
  card.append(close,
    el('div.card-scroll', {}, withPortrait('adeng', 'unsure', el('div.card-title', {}, onlyOld(env) ? S.oldTitle : S.notReadyTitle),
      envRows(api, env, (e) => {
        keepOld.hidden = !useOld || !onlyOld(e);
        if (e.hasClaude && e.hasApiKey && e.claudeCompat !== 'old' && start) setTimeout(ready, 1200);
      }))),
    keepOld,
    ...(trial ? [el('div.trial-offer', {}, el('span', {}, S.trialOffer),
      el('button.sticker', { type: 'button', onclick: () => { closePanel(); trial(); } }, S.trialButton))] : []));
  replaceOpen(card);
}

/** After the trial replay: what it was, and the way to the real thing. */
export function showTrialEnd(setUp: () => void) {
  replaceOpen(el('div.card.paper.trial-end', {},
    closeButton(),
    withPortrait('adeng', 'happy', el('div.card-title', {}, S.trialEndTitle), el('div', {}, S.trialEndText)),
    el('div.actions', {},
      el('button', { onclick: closePanel }, S.trialDone),
      el('button.default', { onclick: () => { closePanel(); setUp(); } }, S.trialSetUp)),
  ));
}

/** The volume slider: heard while dragging, saved when let go. */
function volumeRow(api: LamplightApi, settings: Settings, changed: (s: Settings) => void): HTMLElement {
  const slider = el('input', { type: 'range', min: 0, max: 100, step: 5, value: settings.volume, 'aria-label': S.volumeLabel }) as HTMLInputElement;
  slider.addEventListener('input', () => setMix({ volume: Number(slider.value) }));
  slider.addEventListener('change', async () => {
    changed(await api.saveSettings({ volume: Number(slider.value) }));
    sfx('ask');
  });
  return el('div.volume-row', {}, slider, el('div.hint', {}, S.volumeHint));
}

type Switch = 'captions' | 'reducedMotion' | 'powerSaving' | 'handInFirst' | 'detailed' | 'notify' | 'closeToTray' | 'openAtLogin' | 'sendTo' | 'mini' | 'updates' | 'connectionsPaused' | 'lan' | 'contrast' | 'plainFont' | 'readAloud' | 'warmNight' | 'ruler' | 'lunar' | 'wideLetters' | 'bigPointer' | 'bigFocus' | 'quickNote' | 'focusHold' | 'mono';

/** A few sizes to pick from, side by side (plan-2.1.md K10), saved and shown at once. */
function pickRow<T extends number | string>(label: string, choices: readonly T[], names: readonly string[], at: T, save: (v: T) => Promise<unknown>): HTMLElement {
  const buttons = choices.map((v, i) => el('button', { type: 'button', 'aria-pressed': String(v === at), onclick: async () => {
    await save(v);
    for (const [j, b] of buttons.entries()) b.setAttribute('aria-pressed', String(j === i));
  } }, names[i]));
  return el('div', {}, el('h4', {}, label), el('div.pick-row', { role: 'group', 'aria-label': label }, ...buttons));
}
/** The weather and the hour as one likes them (plan-2.1.md K44). */
function wishRow(api: LamplightApi, settings: Settings, changed: (s: Settings) => void): HTMLElement {
  const A = strings.ui.comfort;
  const pick = <T extends string>(label: string, list: readonly T[], names: Record<T, string>, at: T, save: (v: T) => Partial<Settings>) => {
    const box = el('select', { 'aria-label': label }, ...list.map((v) => el('option', { value: v, selected: v === at }, names[v]))) as HTMLSelectElement;
    box.addEventListener('change', async () => changed(await api.saveSettings(save(box.value as T))));
    return el('label.wish-row', {}, el('span', {}, label), box);
  };
  return el('div', {}, pick(A.sky, SKY_WISHES, A.skies, settings.skyWish, (skyWish) => ({ skyWish })), pick(A.hour, HOUR_WISHES, A.hours, settings.hourWish, (hourWish) => ({ hourWish })),
    el('div.hint', {}, A.wishHint));
}
/** Sounds by kind, each on or off (plan-2.1.md K167). */
function kindsRow(api: LamplightApi, settings: Settings, changed: (s: Settings) => void): HTMLElement {
  let off = [...settings.hush];
  const names = strings.ui.comfort.soundKinds;
  return el('div.access-rows', {}, ...SOUND_KINDS.map((k) => {
    const box = el('input', { type: 'checkbox' }) as HTMLInputElement;
    box.checked = !off.includes(k);
    box.addEventListener('change', async () => { off = box.checked ? off.filter((o) => o !== k) : [...off, k]; changed(await api.saveSettings({ hush: off })); });
    return el('label.toggle', {}, box, names[k]);
  }));
}
function musicRow(api: LamplightApi, settings: Settings, changed: (s: Settings) => void): HTMLElement {
  const A = strings.ui.comfort;
  const slider = el('input', { type: 'range', min: 0, max: 100, step: 5, value: settings.music, 'aria-label': A.music }) as HTMLInputElement;
  slider.addEventListener('input', () => setMix({ music: Number(slider.value) }));
  slider.addEventListener('change', async () => changed(await api.saveSettings({ music: Number(slider.value) })));
  return el('div.volume-row', {}, slider, el('div.hint', {}, A.musicHint));
}

/** On/off switches, saved as soon as they change. */
function switchRows(api: LamplightApi, settings: Settings, changed: (s: Settings) => void, rows: [Switch, string][]): HTMLElement {
  const toggle = (key: Switch, text: string) => {
    const box = el('input', { type: 'checkbox' }) as HTMLInputElement;
    box.checked = settings[key];
    const said = key === 'quickNote' ? el('div.hint', { role: 'status' }) : null;
    box.addEventListener('change', async () => {
      const wanted = box.checked;
      const next = await api.saveSettings({ [key]: wanted });
      box.checked = next[key];
      if (said) said.textContent = wanted && !next[key] ? strings.ui.mini.keysTaken : '';
      changed(next);
    });
    return said ? el('div', {}, el('label.toggle', {}, box, text), said) : el('label.toggle', {}, box, text);
  };
  return el('div.access-rows', {}, ...rows.map(([key, text]) => toggle(key, text)));
}

/** The kinds offered in settings: the four Claude Code can be pointed at, and one that only explains a gateway. */
type ProviderChoice = Provider['kind'] | 'openai';
const P = S.provider;

/**
 * Where the work goes (plan-1.6.md F7): Anthropic as before, a compatible service (a preset or by hand, with its prices),
 * Bedrock, Vertex, or how to put a gateway in front of a service that only speaks the OpenAI format. Saving checks it and
 * keeps the key apart for each provider; the key box stays empty, showing only the end of a key already kept.
 */
function providerSection(api: LamplightApi, settings: Settings, changed: (s: Settings) => void): HTMLElement {
  let current: Provider = settings.provider;
  const kind = el('select.provider-kind', { 'aria-label': P.label },
    ...(['anthropic', 'compatible', 'bedrock', 'vertex', 'openai'] as const).map((k) => el('option', { value: k, selected: k === current.kind }, P.kinds[k]))) as HTMLSelectElement;
  const body = el('div.provider-body');
  const said = el('div.hint.provider-said', { role: 'status' });
  const field = (label: string, input: HTMLElement) => el('label.provider-field', {}, el('span', {}, label), input);
  const text = (name: string, value = '', type = 'text') => el('input', { type, name, value, spellcheck: false, autocomplete: 'off' }) as HTMLInputElement;
  const save = async (p: Provider, key: string) => {
    said.textContent = P.saving;
    said.classList.remove('warn');
    const r = await api.saveProvider(p, key);
    said.textContent = r.ok ? (r.verified ? P.saved : P.unverified) : P.reasons[r.reason];
    said.classList.toggle('warn', !r.ok);
    if (r.ok) {
      current = r.provider;
      changed(await api.getSettings());
      draw();
    }
  };
  const keyBox = async (p: Provider) => {
    const box = text('key', '', 'password');
    const kept = await api.providerKey(p);
    if (kept) box.placeholder = fill(P.keyKept, { hint: kept });
    return box;
  };
  const draw = async () => {
    const choice = kind.value as ProviderChoice;
    const was = current.kind === choice ? current : undefined;
    if (choice === 'anthropic') {
      body.replaceChildren(el('div.hint', {}, P.anthropicHint),
        ...(current.kind === 'anthropic' ? [] : [el('button.provider-save', { type: 'button', onclick: () => void save({ kind: 'anthropic' }, '') }, P.useAnthropic)]));
      return;
    }
    if (choice === 'openai') {
      body.replaceChildren(el('div.hint.provider-openai', {}, P.openaiText));
      return;
    }
    if (choice === 'compatible') {
      const preset = el('select.provider-preset', { 'aria-label': P.preset }, el('option', { value: '' }, P.presetCustom),
        ...PRESETS.map((p) => el('option', { value: p.id, selected: p.id === was?.preset }, p.name))) as HTMLSelectElement;
      const baseUrl = text('baseUrl', was?.baseUrl);
      const model = text('model', was?.model);
      const fast = text('fastModel', was?.fastModel);
      const input = text('priceInput', was?.prices ? String(was.prices.input) : '', 'number');
      const output = text('priceOutput', was?.prices ? String(was.prices.output) : '', 'number');
      for (const n of [input, output]) { n.min = '0'; n.step = 'any'; }
      const docs = el('div.hint.provider-docs');
      const fromPreset = () => {
        const p = presetById(preset.value);
        docs.textContent = p ? fill(P.presetDocs, { name: p.name }) : '';
        // By hand: the address and model stay to be changed, but a preset's faster model belongs to that preset alone.
        if (!p) { fast.value = ''; return; }
        baseUrl.value = p.baseUrl;
        model.value = p.model;
        fast.value = p.fastModel ?? '';
      };
      preset.addEventListener('change', async () => { fromPreset(); key.replaceWith(key = await keyBox(drafted())); });
      const drafted = (): Provider => ({ kind: 'compatible', preset: preset.value || undefined, baseUrl: baseUrl.value.trim(), model: model.value.trim(), fastModel: fast.value.trim() || undefined,
        prices: input.value && output.value ? { input: Number(input.value), output: Number(output.value) } : undefined });
      let key = await keyBox(was ?? drafted());
      if (!was) fromPreset();
      body.replaceChildren(
        field(P.preset, preset), docs, field(P.baseUrl, baseUrl), field(P.model, model), field(P.fastModel, fast), field(P.key, key),
        field(P.priceInput, input), field(P.priceOutput, output), el('div.hint', {}, P.priceHint),
        el('div.hint.provider-trial', {}, P.trial),
        el('button.provider-save', { type: 'button', onclick: () => void save(drafted(), key.value) }, P.save));
      return;
    }
    const region = text('region', was?.region);
    if (choice === 'bedrock') {
      const key = await keyBox({ kind: 'bedrock' });
      body.replaceChildren(field(P.region, region), field(P.bedrockKey, key),
        el('button.provider-save', { type: 'button', onclick: () => void save({ kind: 'bedrock', region: region.value.trim() || undefined }, key.value) }, P.save));
      return;
    }
    const project = text('project', was?.project);
    const file = text('credentialsFile', was?.credentialsFile);
    body.replaceChildren(field(P.region, region), field(P.project, project), field(P.credentialsFile, file), el('div.hint', {}, P.vertexHint),
      el('button.provider-save', { type: 'button', onclick: () => void save({ kind: 'vertex', region: region.value.trim() || undefined, project: project.value.trim() || undefined, credentialsFile: file.value.trim() || undefined }, '') }, P.save));
  };
  kind.addEventListener('change', () => { said.textContent = ''; void draw(); });
  void draw();
  return el('section.provider', {}, el('h4', {}, P.label), kind, body, said);
}

/** The model names beside the tiers: the same in every language. */
const MODEL_NAME: Record<ModelTier, string> = { best: 'Opus', balanced: 'Sonnet', saver: 'Haiku' };

/** Which model the staff work on (plan-1.6.md F6): three tiers, each with what a commission costs on it. */
function modelRows(api: LamplightApi, settings: Settings, changed: (s: Settings) => void): HTMLElement {
  const costs = new Map<ModelTier, HTMLElement>();
  const rows = MODEL_TIERS.map((tier) => {
    const box = el('input', { type: 'radio', name: 'model-tier', value: tier, checked: tier === settings.modelTier }) as HTMLInputElement;
    box.addEventListener('change', async () => { if (box.checked) changed(await api.saveSettings({ modelTier: tier })); });
    const cost = el('span.model-cost');
    costs.set(tier, cost);
    return el('label.model-row', { 'data-tier': tier }, box, el('span.model-name', {}, `${S.modelTiers[tier]} · ${MODEL_NAME[tier]}`), cost);
  });
  void api.modelCosts().then((all) => {
    for (const tier of MODEL_TIERS) costs.get(tier)!.textContent = fill(all[tier].from === 'ledger' ? S.modelCostLedger : S.modelCostTable, { cost: formatUsd(all[tier].usd) });
  });
  return el('div.model-rows', { role: 'radiogroup', 'aria-label': S.modelLabel }, ...rows, el('div.hint', {}, S.modelHint));
}

/** What this month cost so far, and the most one run may spend. */
function spendRows(api: LamplightApi, settings: Settings, month: number, changed: (s: Settings) => void): HTMLElement {
  const select = el('select', { 'aria-label': S.budgetLabel }, ...BUDGET_CHOICES.map((usd) =>
    el('option', { value: usd, selected: usd === settings.budgetUsd }, usd ? formatUsd(usd) : S.budgetNone))) as HTMLSelectElement;
  select.addEventListener('change', async () => changed(await api.saveSettings({ budgetUsd: Number(select.value) })));
  const monthCap = el('select.month-cap', { 'aria-label': S.monthCapLabel }, ...MONTH_CAP_CHOICES.map((usd) =>
    el('option', { value: usd, selected: usd === settings.monthCapUsd }, usd ? formatUsd(usd) : S.budgetNone))) as HTMLSelectElement;
  monthCap.addEventListener('change', async () => changed(await api.saveSettings({ monthCapUsd: Number(monthCap.value) })));
  const book = el('table.spend-book');
  const months = el('details.spend-months', { ontoggle: async () => {
    if (!months.open) return;
    const list = await api.spendMonths();
    const total = list.reduce((sum, m) => sum + m.usd, 0);
    book.replaceChildren(...list.flatMap((m) => [el('tr', {},
      el('th', { scope: 'row' }, monthName(m.month, locale())),
      el('td', {}, m.commissions === 1 ? S.spendBookOne : fill(S.spendBookCount, { n: String(m.commissions) })),
      el('td', {}, m.estimated ? fill(S.spendBookEstimated, { cost: formatUsd(m.usd), estimated: formatUsd(m.estimated) }) : formatUsd(m.usd))),
      // Who spent it, when someone other than the owner did (E5).
      ...(m.people ?? []).map((p) => el('tr.spend-person', { 'data-who': p.who ?? '' },
        el('td', {}), el('th', { scope: 'row' }, p.who === '' ? S.spendBookOwner : p.who ?? S.spendBookRemoved), el('td', {}, formatUsd(p.usd))))]),
    el('tr.spend-total', {}, el('th', { scope: 'row', colspan: 2 }, S.spendBookTotal), el('td', {}, formatUsd(total))));
    if (!list.length) book.replaceChildren(el('tr', {}, el('th', {}, S.spendBookEmpty)));
  } }, el('summary', {}, S.spendBook), book) as HTMLDetailsElement;
  return el('div.spend-rows', {},
    el('div', {}, fill(S.spendMonth, { cost: formatUsd(month) })),
    months,
    el('label.budget-row', {}, S.budgetLabel, ' ', select),
    el('div.hint', {}, S.budgetHint),
    el('label.budget-row', {}, S.monthCapLabel, ' ', monthCap),
    el('div.hint', {}, S.monthCapHint));
}

type LegalPage = 'privacy' | 'terms' | 'notices';
const LEGAL_LABEL: Record<LegalPage, string> = { privacy: S.privacyLink, terms: S.termsLink, notices: S.noticesLink };

const legalLink = (api: LamplightApi, which: LegalPage) =>
  el('button.link', { type: 'button', onclick: () => void showLegal(api, which) }, LEGAL_LABEL[which]);

/**
 * Privacy note, terms of use or third-party licenses, read on a sheet laid over whatever is open,
 * so closing it goes back there (the welcome card or settings).
 */
export async function showLegal(api: LamplightApi, which: LegalPage) {
  document.getElementById('legal')?.remove();
  let body: HTMLElement;
  let title = LEGAL_LABEL[which];
  if (which === 'notices') {
    const text = await api.legalNotices();
    body = el('pre.notices', {}, text ?? S.noticesMissing);
  } else {
    const paras = strings.legal[which];
    title = paras[0].replace(/^#\s*/, '');
    body = el('div.legal-text', {}, ...paras.slice(1).map((p) => (p.startsWith('#') ? el('h5', {}, p.replace(/^#\s*/, '')) : el('p', {}, p))));
  }
  const close = () => { sheet.remove(); window.removeEventListener('keydown', onKey, true); };
  const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  const back = el('button.default', { type: 'button', onclick: close }, S.legalBack) as HTMLButtonElement;
  const sheet = el('div.legal-backdrop', { id: 'legal' },
    el('div.card.paper.legal', { role: 'dialog', 'aria-label': title },
      closeButton(close),
      el('div.card-title', {}, title),
      el('div.legal-body', {}, body),
      el('div.actions', {}, back)));
  window.addEventListener('keydown', onKey, true);
  layer().append(sheet);
  sfx('open');
  back.focus();
}

/** The app's language. It changes on restart, which waits while a commission is running. */
function languageRow(api: LamplightApi, settings: Settings, changed: (s: Settings) => void): HTMLElement {
  const choices: [LanguageChoice, string][] = [['system', S.languageSystem], ['zh-CN', S.languageZh], ['en', S.languageEn]];
  const select = el('select', { 'aria-label': S.languageLabel }, ...choices.map(([id, label]) =>
    el('option', { value: id, selected: id === settings.language }, label))) as HTMLSelectElement;
  const note = el('div.hint');
  const restart = el('button.sticker', { type: 'button', hidden: true }, S.languageRestartNow) as HTMLButtonElement;
  select.addEventListener('change', async () => {
    changed(await api.saveSettings({ language: select.value as LanguageChoice }));
    note.textContent = S.languageRestart;
    restart.hidden = false;
  });
  restart.addEventListener('click', async () => {
    if (!(await api.relaunch())) note.textContent = S.languageBusy;
  });
  return el('div', {}, select, note, el('div.actions', {}, restart));
}

/** Export a diagnostics zip; says where it went. */
function troubleRow(api: LamplightApi, version: string, platform: string): HTMLElement {
  const said = el('div.hint', { role: 'status' });
  const button = el('button.sticker', { type: 'button' }, S.troubleExport) as HTMLButtonElement;
  button.addEventListener('click', comesBack(async () => {
    button.disabled = true;
    const path = await api.exportDiagnostics();
    button.disabled = false;
    said.textContent = path ? S.troubleDone : '';
  }));
  return el('div', {}, el('div.hint', {}, S.troubleText), el('div.actions', {}, button), said, writeRow(api, version, platform));
}

/**
 * "Write to us": says exactly what the user's mail program will open with, then opens it. The app sends
 * nothing; attaching the diagnostics file and pressing send are the user's own steps.
 */
function writeRow(api: LamplightApi, version: string, platform: string): HTMLElement {
  const os = platform === 'win32' ? 'Windows' : platform === 'darwin' ? 'macOS' : platform === 'linux' ? 'Linux' : platform;
  const footer = fill(S.mailFooter, { version, os, lang: strings.app.languageName });
  const withDiag = el('input', { type: 'checkbox' }) as HTMLInputElement;
  const said = el('div.hint.write-said', { role: 'status' });
  const button = el('button.sticker.write-us', { type: 'button' }, S.writeButton) as HTMLButtonElement;
  button.addEventListener('click', comesBack(async () => {
    button.disabled = true;
    const r = await api.writeToUs({ about: 'problem', diagnostics: withDiag.checked });
    button.disabled = false;
    said.textContent = r.cancelled ? '' : r.opened ? (r.file ? S.writeOpenedDiag : S.writeOpened) : fill(S.writeFailed, { email: SUPPORT_EMAIL });
  }));
  return el('div.write-us-row', {},
    el('div.hint', {}, S.writeText),
    el('ul.write-lines', {},
      el('li', {}, fill(S.writeTo, { email: SUPPORT_EMAIL })),
      el('li', {}, fill(S.writeSubject, { subject: fill(S.mailSubject, { version }) })),
      el('li', {}, fill(S.writeBody, { footer }))),
    el('div.access-rows.write-diag', {}, el('label.toggle', {}, withDiag, S.writeDiag)),
    el('div.actions', {}, button),
    said);
}

export const SETTINGS_TABS = ['basics', 'furnish', 'sight', 'remind', 'work', 'data', 'about'] as const;
export type SettingsTab = (typeof SETTINGS_TABS)[number];
/** The tab settings opened on last time, so a second visit lands where the first one left off. */
let lastTab: SettingsTab = 'basics';

/** Furnishing the scene the shop is in: a row of colour swatches for the walls, the curtains and the rug. */
function furnishRows(api: LamplightApi, settings: Settings, changed: (s: Settings) => void): HTMLElement[] {
  const F = strings.ui.furnish;
  const here = homeScene();
  let mine: Furnishing = { ...settings.furnish[here] };
  return [
    el('div.hint', {}, fill(F.hint, { scene: strings.ui.scene[here] })),
    ...FURNISH_PARTS.map((part) => {
      const names = F.choices[part] as Record<string, string>;
      const buttons = FURNISH_CHOICES[part].map((choice) => el('button.swatch', {
        type: 'button', title: names[choice], 'aria-label': `${F[part]}: ${names[choice]}`,
        style: `--swatch:${SWATCHES[here][part][choice]}`, 'data-choice': choice,
      }) as HTMLButtonElement);
      const name = el('span.swatch-name');
      const show = () => {
        for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.choice === mine[part]));
        name.textContent = names[mine[part]];
      };
      buttons.forEach((b) => b.addEventListener('click', async () => {
        mine = { ...mine, [part]: b.dataset.choice } as Furnishing;
        show();
        const s = await api.saveSettings({ furnish: { ...settings.furnish, [here]: mine } });
        settings = s;
        changed(s);
      }));
      show();
      return el('section', {}, el('h4', {}, F[part]), el('div.swatches', {}, ...buttons, name));
    }),
  ];
}

/** Settings, in the five tabs of docs/information-structure.md: who you are, the shop, sight and sound, working, and about. */
/** `tab`: open on that tab rather than the one last looked at. */
/**
 * Phones and other computers on the home network (docs/plan-1.5.md E1): the switch, where the shop listens, a QR code for
 * pairing a new device and the paired ones, each with a button to remove it. Refreshed every two seconds while shown,
 * so a device that has just scanned the code shows as paired.
 */
/** Its name, to be written over: two phones called by a number are not told apart (D39). */
function deviceName(api: LamplightApi, d: LanState['devices'][number], changed: () => void): HTMLElement {
  const name = el('input.lan-name', { type: 'text', maxlength: 30, value: d.name, 'aria-label': `${strings.ui.lan.nameLabel} \u00B7 ${d.name}`, title: strings.ui.lan.nameLabel, onchange: async () => { await api.lanSetName(d.id, name.value); changed(); } }) as HTMLInputElement;
  return name;
}

/**
 * What a paired device may do, and for one that may hand in commissions, what its person may spend in a month
 * (docs/plan-1.5.md E5). The server holds the device to both; this is only where the owner sets them.
 */
function deviceChoices(api: LamplightApi, d: LanState['devices'][number], pillsOf: readonly string[], changed: () => void): HTMLElement {
  const L = strings.ui.lan;
  const role = el('select.lan-role', { 'aria-label': `${L.roleLabel} \u00B7 ${d.name}` }, ...(['watch', 'approve', 'commission'] as const).map((r) =>
    el('option', { value: r, selected: r === d.role }, L.roles[r]))) as HTMLSelectElement;
  role.addEventListener('change', async () => { await api.lanSetRole(d.id, role.value as LanRole); changed(); });
  // Which finished works it may look at (plan-2.1.md K229): none until the owner picks something else here.
  const sees = el('select.lan-sees', { 'aria-label': `${L.seesLabel} \u00B7 ${d.name}` }, ...(['none', 'own', 'all'] as const).map((s) =>
    el('option', { value: s, selected: s === d.sees }, L.sees[s]))) as HTMLSelectElement;
  sees.addEventListener('change', async () => { await api.lanSetSees(d.id, sees.value as LanSees); changed(); });
  // To keep them as files (D43): what is on the phone afterwards is no longer the shop's to take back.
  const take = el('input', { type: 'checkbox', checked: !!d.take, onchange: async () => { await api.lanSetTake(d.id, take.checked); changed(); } }) as HTMLInputElement;
  const takeToo = d.sees === 'none' ? null : el('label.toggle.lan-take', {}, take, L.takeToo);
  // The notes on the board (plan-2.1.md K312): the owner's own words, so not until asked for.
  const notes = el('input', { type: 'checkbox', checked: !!d.notes, onchange: async () => { await api.lanSetNotes(d.id, notes.checked); changed(); } }) as HTMLInputElement;
  const notesToo = el('label.toggle.lan-notes', {}, notes, L.notesToo);
  // The homework, by itself (D35): it has the children's names in it, and says so before it is switched on.
  const school = el('input', { type: 'checkbox', checked: !!d.school, onchange: async () => { await api.lanSetSchool(d.id, school.checked); changed(); } }) as HTMLInputElement;
  const schoolToo = el('label.toggle.lan-school', {}, school, L.schoolToo);
  // Who comes for what (D37): customers' names, numbers and what they owe.
  const bookings = el('input', { type: 'checkbox', checked: !!d.bookings, onchange: async () => { await api.lanSetBookings(d.id, bookings.checked); changed(); } }) as HTMLInputElement;
  const bookingsToo = el('label.toggle.lan-bookings', {}, bookings, L.bookingsToo);
  // The numbers of the day: blood pressure and weight are nobody else's business.
  const numbers = el('input', { type: 'checkbox', checked: !!d.numbers, disabled: !d.notes, onchange: async () => { await api.lanSetNumbers(d.id, numbers.checked); changed(); } }) as HTMLInputElement;
  const numbersToo = el('label.toggle.lan-numbers', {}, numbers, L.numbersToo);
  // Whose medicines (D39), and a page for somebody who only wants what is theirs.
  const whose = [...new Set([...pillsOf, ...(d.pills === undefined ? [] : [d.pills])])];
  const pills = whose.length ? el('select.lan-pills', { 'aria-label': `${L.pillsLabel} \u00B7 ${d.name}`, onchange: async () => { const i = (pills as HTMLSelectElement).selectedIndex; await api.lanSetPills(d.id, i ? whose[i - 1] : null); changed(); } },
    el('option', { selected: d.pills === undefined }, L.pillsNone), ...whose.map((w) => el('option', { selected: d.pills === w }, w ? fill(L.pillsOf, { who: w }) : L.pillsOwn))) : null;
  const home = el('input', { type: 'checkbox', checked: !!d.home, onchange: async () => { await api.lanSetHome(d.id, home.checked); changed(); } }) as HTMLInputElement;
  const homeToo = el('label.toggle.lan-home', {}, home, L.homeToo);
  if (d.role !== 'commission') return el('span.lan-choices', {}, role, ' ', sees, ' ', takeToo, ' ', pills, homeToo, ' ', notesToo, ' ', numbersToo, ' ', schoolToo, ' ', bookingsToo);
  const cap = el('select.lan-cap', { 'aria-label': `${L.capLabel} \u00B7 ${d.name}` }, ...[0, 1, 2, 5, 10].map((usd) =>
    el('option', { value: usd, selected: usd === d.capUsd }, usd ? fill(L.capEach, { cap: formatUsd(usd) }) : L.capNone))) as HTMLSelectElement;
  cap.addEventListener('change', async () => { await api.lanSetCap(d.id, Number(cap.value)); changed(); });
  return el('span.lan-choices', {}, role, ' ', sees, ' ', takeToo, ' ', cap, ' ', pills, homeToo, ' ', notesToo, ' ', numbersToo, ' ', schoolToo, ' ', bookingsToo);
}

function lanSection(api: LamplightApi, settings: Settings, onChange: (s: Settings) => void): HTMLElement {
  const L = strings.ui.lan;
  const body = el('div.lan-body');
  const qr = el('div.lan-qr', { hidden: true });
  const render = async () => {
    const st = await api.lanState();
    // The code pairs once (E7): when its device has paired there is nothing left to scan.
    const showing = /#d=([^&]+)/.exec(qr.dataset.url ?? '')?.[1];
    if (!st.on || st.devices.some((d) => d.id === showing && d.paired)) qr.hidden = true;
    body.replaceChildren(
      st.on ? el('div.lan-address', {}, fill(L.address, { address: st.addresses.join(', ') })) : el('div.hint', {}, L.off),
      st.on ? el('button.lan-pair', { type: 'button', onclick: async () => {
        const got = await api.lanPair();
        if (!got) return;
        // The SVG is drawn by the main process from the address alone (qrcode-generator), never from anything typed.
        qr.innerHTML = got.svg;
        qr.dataset.url = got.url;
        qr.append(el('div.hint', {}, L.scan));
        qr.hidden = false;
        void render();
      } }, L.pair) : '',
      el('div.lan-devices-label', {}, L.devices),
      st.devices.length
        ? el('ul.lan-devices', {}, ...st.devices.map((d) => el('li', { 'data-device': d.id, 'data-paired': String(d.paired), 'data-role': d.role }, deviceName(api, d, () => void render()), ` \u00B7 ${d.paired ? L.paired : L.waiting} `,
          deviceChoices(api, d, st.pillsOf, () => void render()),
          el('button.link', { type: 'button', onclick: async () => { await api.lanRemove(d.id); void render(); } }, L.remove))))
        : el('div.hint', {}, L.none),
    );
  };
  // Not while the user is choosing in the list: drawing it again would close the open choice.
  const timer = window.setInterval(() => { if (!body.isConnected) window.clearInterval(timer); else if (!body.contains(document.activeElement)) void render(); }, 2000);
  void render();
  // The server starts or stops after the switch is saved.
  const changed = (s: Settings) => { onChange(s); window.setTimeout(() => void render(), 500); };
  return el('section.lan', {}, el('h4', {}, L.title), switchRows(api, settings, changed, [['lan', L.toggle]]), el('div.hint', {}, L.intro), body, qr);
}

/** `at`: the name of the one setting it is opened for, brought into sight and marked for a moment (plan-2.1.md K423). */
export async function showSettings(api: LamplightApi, onChange: (s: Settings) => void, tab?: SettingsTab, at?: string) {
  const [settings, env, version, month] = await Promise.all([api.getSettings(), api.envStatus(), api.appVersion(), api.spendThisMonth()]);
  const name = el('input', { type: 'text', maxlength: NAME_LONGEST, value: settings.name, 'aria-label': S.nameLabel }) as HTMLInputElement;
  name.addEventListener('change', async () => onChange(await api.saveSettings({ name: name.value })));
  const groups: Record<SettingsTab, (HTMLElement | null)[]> = {
    basics: [
      el('section', {}, el('h4', {}, S.nameLabel), name),
      (() => {
        const shop = el('input', { type: 'text', maxlength: SHOP_NAME_CHARS, value: settings.shopName, placeholder: strings.ui.comfort.shopNameHint, 'aria-label': strings.ui.comfort.shopName }) as HTMLInputElement;
        shop.addEventListener('change', async () => onChange(await api.saveSettings({ shopName: shop.value })));
        return el('section', {}, el('h4', {}, strings.ui.comfort.shopName), shop);
      })(),
      el('section', {}, el('h4', {}, S.lookLabel), el('div.hint', {}, S.lookHint),
        lookPicker(settings.avatar, async (avatar) => onChange(await api.saveSettings({ avatar })))),
      el('section', {}, el('h4', {}, S.languageLabel), languageRow(api, settings, onChange)),
    ],
    furnish: [
      el('section', {}, el('h4', {}, strings.ui.scene.label), sceneRow(api)),
      ...furnishRows(api, settings, onChange),
      el('section', {}, el('h4', {}, strings.ui.comfort.wishTitle), wishRow(api, settings, onChange)),
    ],
    sight: [
      el('section', {}, el('h4', {}, S.volumeLabel), volumeRow(api, settings, onChange)),
      el('section', {}, el('h4', {}, strings.ui.comfort.music), musicRow(api, settings, onChange)),
      el('section', {}, el('h4', {}, strings.ui.comfort.kinds), kindsRow(api, settings, onChange), el('div.hint', {}, strings.ui.comfort.kindsHint), switchRows(api, settings, onChange, [['mono', strings.ui.comfort.mono]])),
      el('section', {}, pickRow(strings.ui.comfort.text, TEXT_SIZES, strings.ui.comfort.textSizes, settings.textSize, async (textSize) => onChange(await api.saveSettings({ textSize })))),
      el('section', {}, pickRow(strings.ui.comfort.colours, COLOUR_AIDS, COLOUR_AIDS.map((c) => strings.ui.comfort.colourAids[c]), settings.colourAid, async (colourAid) => onChange(await api.saveSettings({ colourAid }))), el('div.hint', {}, strings.ui.comfort.coloursHint)),
      el('section', {}, pickRow(strings.ui.comfort.lines, LINE_ROOMS, strings.ui.comfort.lineRooms, settings.lineRoom, async (lineRoom) => onChange(await api.saveSettings({ lineRoom })))),
      el('section', {}, pickRow(strings.ui.comfort.bubble, BUBBLE_TIMES, strings.ui.comfort.bubbleTimes, settings.bubbleTime, async (bubbleTime) => onChange(await api.saveSettings({ bubbleTime })))),
      el('section', {}, el('h4', {}, strings.ui.access.sectionLabel),
        switchRows(api, settings, onChange, [['captions', strings.ui.access.captionsToggle], ['reducedMotion', strings.ui.access.reduceMotion], ['powerSaving', strings.ui.access.powerSaving], ['detailed', strings.ui.access.detailedToggle], ['contrast', strings.ui.comfort.contrast], ['plainFont', strings.ui.comfort.plainFont], ['bigPointer', strings.ui.comfort.bigPointer], ['bigFocus', strings.ui.comfort.bigFocus], ['ruler', strings.ui.comfort.ruler], ['wideLetters', strings.ui.comfort.wideLetters], ...(locale() === 'zh-CN' ? [['lunar', strings.ui.comfort.lunar] as [Switch, string]] : [])])),
      paperRow(api, settings, onChange),
      darkRow(api, settings, onChange),
      el('section', {}, pickRow(strings.ui.comfort.lamps, [0, 1, 2], LAMP_WISHES.map((l) => strings.ui.comfort.lampWishes[l]), LAMP_WISHES.indexOf(settings.lampWish), async (i) => onChange(await api.saveSettings({ lampWish: LAMP_WISHES[i] })))),
      el('section', {}, pickRow(strings.ui.comfort.warm, WARMTHS, strings.ui.comfort.warmths, settings.warmth, async (warmth) => onChange(await api.saveSettings({ warmth }))),
        switchRows(api, settings, onChange, [['warmNight', strings.ui.comfort.warmNight]])),
      el('section', {}, el('h4', {}, strings.ui.voice.title), switchRows(api, settings, onChange, [['readAloud', strings.ui.voice.bubbles]]), voiceRow(api, settings, onChange)),
      el('section', {}, el('h4', {}, strings.ui.shortcuts.title), el('button', { type: 'button', onclick: openShortcutsCard }, strings.ui.shortcuts.button)),
    ],
    // Everything that calls out, on one page (plan-2.1.md K445).
    remind: [
      el('section', {}, el('h4', {}, strings.ui.reminders.title), switchRows(api, settings, onChange, [['notify', strings.ui.tray.notifyToggle], ['focusHold', strings.ui.reminders.focus]])),
      quietRow(api, settings, onChange),
      el('section', {}, pickRow(strings.ui.morning.setting, MORNINGS, strings.ui.morning.hours, settings.morning, async (v) => onChange(await api.saveSettings({ morning: v as (typeof MORNINGS)[number] }))), el('div.hint', {}, strings.ui.morning.hint)),
      el('section', {}, pickRow(strings.ui.eyes.setting, EYE_RESTS, strings.ui.eyes.often, settings.eyeRest, async (v) => onChange(await api.saveSettings({ eyeRest: v as (typeof EYE_RESTS)[number] }))), el('div.hint', {}, strings.ui.eyes.hint)),
    ],
    work: [
      el('section', {}, el('h4', {}, S.checkLabel), envRows(api, env)),
      el('section', {}, el('h4', {}, S.folderLabel), folderRow(api, settings, onChange)),
      // Which way of handing in the counter opens first (plan-1.8.md H8, Q-F11): the slip, or the hand-in card.
      el('section.handin-first', {}, el('h4', {}, strings.ui.handin.firstLabel),
        switchRows(api, settings, onChange, [['handInFirst', strings.ui.handin.firstToggle]]), el('div.hint', {}, strings.ui.handin.firstHint)),
      el('section.model', {}, el('h4', {}, S.modelLabel), settings.provider.kind === 'compatible'
        ? el('div.hint.model-set', {}, fill(S.provider.modelSet, { model: settings.provider.model ?? '' })) : modelRows(api, settings, onChange)),
      providerSection(api, settings, onChange),
      el('section', {}, el('h4', {}, S.spendLabel), spendRows(api, settings, month, onChange)),
      el('section', {}, el('h4', {}, strings.ui.tray.sectionLabel),
        // The Store build can't open itself at login this way (road-to-1.2.md B6), so it has no such switch.
        switchRows(api, settings, onChange, [['closeToTray', strings.ui.tray.closeToTrayToggle],
          ...(env.store ? [] : [['openAtLogin', strings.ui.tray.openAtLoginToggle], ['sendTo', strings.ui.fromWindows.toggle]] as [Switch, string][]), ['mini', strings.ui.mini.toggle], ['quickNote', strings.ui.mini.quickNote]])),
      miniPlaceRow(api, settings, onChange),
      // One switch for every connection (road-to-1.3.md C6): off the slip, and refused mid-round at the next call.
      el('section.connections-pause', {}, el('h4', {}, strings.ui.connections.settingsLabel),
        switchRows(api, settings, onChange, [['connectionsPaused', strings.ui.connections.pauseAll]]),
        el('div.hint', {}, strings.ui.connections.pauseAllHint)),
      lanSection(api, settings, onChange),
    ],
    data: [
      el('section', {}, el('h4', {}, strings.ui.moving.title), movingRow(api)),
      el('section', {}, el('h4', {}, strings.ui.takeaway.title), takeawayRow(api)),
      el('section', {}, el('h4', {}, strings.ui.backup.title), backupRow(api)),
      el('section', {}, el('h4', {}, strings.ui.extraCopy.title), extraCopyRow(api)),
      el('section', {}, el('h4', {}, strings.ui.room.title), roomRow(api)),
    ],
    about: [
      el('section', {}, el('h4', {}, S.legalLabel),
        el('div.hint', {}, S.legalText),
        el('div.legal-links', {}, legalLink(api, 'privacy'), legalLink(api, 'terms'), legalLink(api, 'notices'))),
      el('section.about', {},
        el('h4', {}, S.aboutLabel),
        el('div', {}, fill(S.version, { version })),
        // The Store build is kept up to date by the Store, so there is nothing to switch.
        env.store ? null : el('div.updates-row', {}, switchRows(api, settings, onChange, [['updates', S.updatesToggle]]), el('div.hint', {}, S.updatesHint)),
        el('div', {}, S.creditArt, ' ', el('button.link', { onclick: () => api.openLink('limezu') }, S.creditLink)),
        el('div', {}, S.creditFont),
        el('div', {}, S.creditSound),
        el('div', {}, S.creditMusic, ' ', el('button.link', { onclick: () => api.openLink('music') }, S.creditMusicLink))),
      el('section', {}, el('h4', {}, S.troubleLabel), troubleRow(api, version, env.platform)),
    ],
  };
  // Only the inside scrolls, so the paper behind it always covers the whole card.
  const body = el('div.settings-body', { role: 'tabpanel' });
  const tabs = SETTINGS_TABS.map((id) => el('button.tab', { role: 'tab', 'data-tab': id }, S.settingsTabs[id]) as HTMLButtonElement);
  // A word typed looks through every page of it (plan-2.1.md K423), each section under the page it is on.
  const find = el('input.settings-find', { type: 'search', maxlength: 40, placeholder: strings.ui.settingsFind.hint, 'aria-label': strings.ui.settingsFind.hint, oninput: () => {
    const words = find.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return pick(lastTab);
    for (const t of tabs) { t.classList.remove('on'); t.setAttribute('aria-selected', 'false'); }
    // Asked for in a whole question or by another name (plan-2.1.md K529), when no section has the words themselves.
    const all = SETTINGS_TABS.flatMap((id) => groups[id].flatMap((n, i) => (n ? [{ n, id: `${id}-${i}`, kind: 'setting' as const, name: n.querySelector('h4')?.textContent ?? '' }] : [])));
    const plain = all.filter(({ n }) => words.every((w) => (n.textContent ?? '').toLowerCase().includes(w)));
    const hits = new Set((plain.length ? plain : findThings(all.map((x) => ({ ...x, also: SETTING_WORDS.find(([, name]) => name === x.name)?.[2] ?? '' })), find.value)).map((x) => x.n));
    const found = SETTINGS_TABS.flatMap((id) => { const some = groups[id].filter((n): n is HTMLElement => !!n && hits.has(n)); return some.length ? [el('p.hint', {}, S.settingsTabs[id]), ...some] : []; });
    body.replaceChildren(...(found.length ? found : [el('p.hint', {}, strings.ui.settingsFind.none)]));
    body.scrollTop = 0;
  } }) as HTMLInputElement;
  const card = el('div.card.paper.settings', {},
    closeButton(),
    el('div.card-title', {}, S.settingsTitle),
    find,
    el('div.tabs', { role: 'tablist' }, ...tabs),
    body,
  );
  const pick = (id: SettingsTab) => {
    lastTab = id;
    card.dataset.tab = id;
    for (const t of tabs) {
      const on = t.dataset.tab === id;
      t.classList.toggle('on', on);
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    }
    body.replaceChildren(...groups[id].filter((n): n is HTMLElement => !!n));
    body.scrollTop = 0;
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => { find.value = ''; pick(SETTINGS_TABS[i]); });
    // Arrow keys move between tabs, as in any tab list.
    t.addEventListener('keydown', (e) => {
      const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!step) return;
      e.preventDefault();
      const next = (i + step + tabs.length) % tabs.length;
      pick(SETTINGS_TABS[next]);
      tabs[next].focus();
    });
  });
  pick(tab ?? lastTab);
  replaceOpen(card);
  if (!at) return;
  // The smallest thing that has the name: its own row in a long section, or the section itself.
  const named = Array.from(body.querySelectorAll<HTMLElement>('h4, label, .pick-label, span')).find((n) => n.textContent?.trim().startsWith(at));
  const row = named?.closest<HTMLElement>(named.matches('h4') ? 'section' : 'label, section') ?? null;
  if (!row) return;
  row.scrollIntoView({ block: 'center' });
  row.classList.add('sought');
  setTimeout(() => row.classList.remove('sought'), 2500);
  row.querySelector<HTMLElement>('input, select, button')?.focus({ preventScroll: true });
}

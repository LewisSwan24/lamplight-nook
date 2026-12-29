<picture><source media="(max-width: 767px) and (prefers-color-scheme: dark)" srcset=".github/images/hero-phone-dark.webp"><source media="(max-width: 767px)" srcset=".github/images/hero-phone-light.webp"><source media="(prefers-color-scheme: dark)" srcset=".github/images/hero-dark.webp"><img src=".github/images/hero-light.webp" width="880" alt="Lamplight Nook. A pixel-art app for Windows that plays out long Claude tasks as a day in a small shop. Write what you want at the counter, and the staff get to work: Wick plays the main agent and the helpers play its subagents. You need Claude Code and your own Anthropic API key. The screenshot shows the café with the commission slip open on the counter."></picture>

<a href="https://github.com/LewisSwan24/lamplight-nook/releases/latest"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/images/btn-download-dark.webp"><img src=".github/images/btn-download-light.webp" height="44" alt="Download for Windows"></picture></a> <a href="https://github.com/LewisSwan24/lamplight-nook/wiki"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/images/btn-wiki-dark.webp"><img src=".github/images/btn-wiki-light.webp" height="44" alt="Read the wiki"></picture></a> <a href="README.zh-CN.md"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/images/btn-lang-dark.webp"><img src=".github/images/btn-lang-light.webp" height="44" alt="中文"></picture></a>

<picture><source media="(max-width: 767px) and (prefers-color-scheme: dark)" srcset=".github/images/does-phone-dark.webp"><source media="(max-width: 767px)" srcset=".github/images/does-phone-light.webp"><source media="(prefers-color-scheme: dark)" srcset=".github/images/does-dark.webp"><img src=".github/images/does-light.webp" width="880" alt="What happens in the shop. Every move the staff make comes from Claude&#x27;s real events, and the blackboard shows Claude&#x27;s real plan. Six things: real progress on one card, work you keep on the works shelf, files and connections handled on copies, spending limits per round, month and project, a shop and street that grow, and following the shop with other people on your home network."></picture>

<picture><source media="(max-width: 767px) and (prefers-color-scheme: dark)" srcset=".github/images/flow-phone-dark.webp"><source media="(max-width: 767px)" srcset=".github/images/flow-phone-light.webp"><source media="(prefers-color-scheme: dark)" srcset=".github/images/flow-dark.webp"><img src=".github/images/flow-light.webp" width="880" alt="One commission, start to finish. Write it at the counter, Wick plans it on the blackboard and hands parts to the helpers, questions and risky steps wait for you with not now as the default, and the finished piece goes on the works shelf."></picture>

<picture><source media="(max-width: 767px) and (prefers-color-scheme: dark)" srcset=".github/images/privacy-phone-dark.webp"><source media="(max-width: 767px)" srcset=".github/images/privacy-phone-light.webp"><source media="(prefers-color-scheme: dark)" srcset=".github/images/privacy-dark.webp"><img src=".github/images/privacy-light.webp" width="880" alt="What stays on your computer. No analytics, no ads and no servers of ours. Commissions go through Claude Code to the provider you chose, with your own key. Keys are encrypted with Windows&#x27; own protection. The home network is off by default, and only paired devices can connect."></picture>

## Install it

Download `Lamplight-Nook-Setup-<version>.exe` from [the latest release](https://github.com/LewisSwan24/lamplight-nook/releases/latest) and run it. It needs Windows 10 or 11, Claude Code on the computer, and your own Anthropic API key, which you paste in the app. Usage is billed to your key.

The installer is not code-signed yet, so Windows SmartScreen asks first: choose "More info", then "Run anyway". The installed app looks for new versions when it opens and every six hours, and only "Update" downloads one. The [wiki](https://github.com/LewisSwan24/lamplight-nook/wiki/Getting-started) walks through the first commission.

The app speaks English and Simplified Chinese, and follows the system language. You can switch it in Settings.

## Versions

| Line | State | Where |
|---|---|---|
| 2.1.0 | In development, core tests passed, not released yet: one line written anywhere goes where it belongs, a day, a week and a month of your own, accounts, recipes and study cards, over a hundred small tools, 56 more kinds of work, and four more years on the street | `main`; plan in `docs/plan-2.1.md` |
| 2.0.0 | Not released yet: a second street by the river with a flower shop and a bookshop, a year of mending the old clock tower, six new kinds of work, a town map and the town's record | `release-2.0`; plan in `docs/plan-2.0.md` |
| 1.9.0 | Released 27 Nov 2026: the staff's own stories, friendships and memories, Bean growing up, three animals on the street | [Releases](https://github.com/LewisSwan24/lamplight-nook/releases); plan in `docs/plan-1.9.md` |
| 1.8.0 | Released 27 Nov 2026, with everything from 1.1 to 1.8 | [Releases](https://github.com/LewisSwan24/lamplight-nook/releases); plans in `docs/plan-1.5.md` to `docs/plan-1.8.md` |
| 1.0.0 | Released 5 Nov 2026 | [Releases](https://github.com/LewisSwan24/lamplight-nook/releases) |

What changed in each is in `CHANGELOG.md`.

## Art and licenses

Most of the art and the UI sounds come from purchased packs: LimeZu Modern Interiors, Modern Exteriors and
Modern Farm (https://limezu.itch.io/), and Cyberleaf Modern UI SFX. Their licenses forbid redistributing the
files, so **this repository does not contain them, nor the pictures and sounds our scripts build from them.**
Those files are listed in `.gitignore`. LimeZu requires credit, which the app gives in Settings.

What the repository does carry:

- Pictures our scripts draw entirely by hand: the toolbar icons, the works-shelf icons, the back door, the
  holiday lanterns and decorations for New Year, Dragon Boat and Mid-Autumn, the season sprigs, the weather
  touches, the town's shop signs, and the app, tray and Store icons. For 2.0 also the clock tower inside and out,
  the night market, the boat ride, the fish, the bouquets and the snowman.
- Sounds synthesised by `scripts/audio/sfx.py` (door, ding, mallet, pencil), `river.py` (the water, the street, rain,
  oars and a duck) and `fireworks.py`.
- Music by Alex Morgan under CC BY 4.0 (`assets/audio/music/CREDITS.md`).
- The LXGW WenKai Screen handwriting subset under the SIL OFL 1.1 (`assets/fonts/hand-OFL.txt`).

A fresh clone therefore does not build: the renderer imports the scene pictures directly, so `npm run build`
stops at the first missing one (`assets/sprites/cafe.png`). `npm run typecheck` still passes, and so do most tests;
the ones that read the missing pictures fail. The steps to build the app are below.

The code and the repository's own content, including the pictures drawn by hand and the synthesised sounds, are
released under the [MIT License](LICENSE). The music, the font and the purchased packs keep their own licenses, and
`THIRD-PARTY-NOTICES.txt`, generated at build time, lists the packages the app ships. Lamplight Nook is an independent
project and is not affiliated with Anthropic.

<details>
<summary><b>Build it with the art packs</b></summary>
<br>

1. Buy the four packs from their authors.
2. Unpack them into the git-ignored `assets/vendor/` as `docs/art.md` describes (folder names and the
   Windows junction commands are there).
3. Install Pillow and NumPy for Python, and ffmpeg with libvorbis.
4. Run the scripts from the repository root, in this order:

```bash
python scripts/art/characters.py   # staff and guest sheets from the character generator, the shop cat, the player
python scripts/art/portraits.py    # staff portraits and the player's face, cut from those sheets
python scripts/art/emotes.py       # the mood bubble strip
python scripts/art/scene.py        # the cafe background (calls rug.py), the clock, cup and door animations
python scripts/art/study.py        # the study background
python scripts/art/print.py        # the print shop
python scripts/art/studio.py       # the studio
python scripts/art/workshop.py     # the workshop
python scripts/art/bakery.py       # the bakery
python scripts/art/post.py         # the post office
python scripts/art/flowershop.py   # the flower shop
python scripts/art/bookshop.py     # the bookshop
python scripts/art/globe.py        # the bookshop's globe turning
python scripts/art/keepsakes.py    # the keepsakes the staff's stories leave
python scripts/art/furnish.py      # wall, curtain and rug colour choices for each scene
python scripts/art/growth.py       # what the shop gathers, and the works-shelf icons
python scripts/art/garden.py       # the back garden and its crops
python scripts/art/animals.py      # the dog and the hens
python scripts/art/town.py         # the town's street, fronts, props and signs
python scripts/art/river.py        # the river street, its fronts and props
python scripts/art/decor.py        # holiday, season and weather overlays; needs both streets
python scripts/art/pieces.py       # splits the rooms into floor and furniture; run last
python scripts/audio/sfx.py        # the UI sounds
```

`docs/art.md` says which pack each script reads and what it writes.

</details>

<details>
<summary><b>Releases on GitHub</b></summary>
<br>

The release workflow builds from a clean checkout, so it takes the pack-built files from a private repository,
`LewisSwan24/lamplight-nook-assets`, through a read-only deploy key held in this repository's secret
`ASSETS_DEPLOY_KEY`. It stops with an error when the secret is missing, and `scripts/pack-assets.mjs import`
refuses any file this repository does not ignore, so the private copy cannot change code.

After rebuilding or adding art, update the private copy before tagging a release, with that repository cloned
next to this one:

```bash
node scripts/pack-assets.mjs export ../lamplight-nook-assets
```

Then commit and push in `../lamplight-nook-assets`, and put the new commit's number in `ref` in
`.github/workflows/release.yml`: a release is built with that commit and no other. The export also deletes files there
that are no longer built.

The workflow makes a draft. Install it and look at it, then publish it on GitHub. A change to the workflow itself has to be
on `main` before the tag is made.

Character sheets keep the generator layout: 16x32 frames, 56 per row, directional animations in
right/up/left/down order (see `app/renderer/game/sprites.ts`).

</details>

## Work on the code

<details>
<summary><b>Run on Windows</b></summary>
<br>

1. Install [Node.js LTS](https://nodejs.org/).
2. Provide credentials, one of:
   - **Local development with your own subscription**: install and sign in to Claude Code, then set
     `$env:LAMPLIGHT_DEV_SUBSCRIPTION="1"` before running. For your own machine only.
   - **API key** (required for any build given to other people). Environment variable only, never in a file:
     ```powershell
     setx ANTHROPIC_API_KEY "<your key>"
     ```
     Open a new terminal afterwards.
3. In the project folder:
   ```powershell
   npm install
   npm run dev
   ```

Click the counter (or "New commission" in the debug panel) to open the commission form. The pre-filled request runs
the fixed demo commission: research, a real failing check, a color question, a confirmation before deleting drafts,
and a review. Questions open a dialog; risky steps open a plain confirmation card that defaults to "not now".

The debug panel (top right) can also walk characters between anchors, preview the decision cards, replay the bundled
real recording without calling the API, and run two debug tasks. Raw events of each run are written to `%APPDATA%\Lamplight Nook\recordings\`.

</details>

<details>
<summary><b>Where things are</b></summary>
<br>

| Path | What |
|---|---|
| `app/main` | Electron main process: agent runner, event normalizer, risk classifier, recorder |
| `app/renderer` | Phaser scene, translator (rules -> commands), director (pacing), state machine |
| `app/shared` | Types and i18n helpers shared by both processes |
| `rules/` | Event -> character rules and animation fallbacks (YAML, hot-reloaded in dev) |
| `lines/` | Dialogue library per language (YAML, linted by tests) |
| `locales/` | User-facing strings per language |
| `demo/` | The demo commission's check script, and a real anonymized event recording used for replay and tests |

</details>

<details>
<summary><b>Commands</b></summary>
<br>

| Command | What it does |
|---|---|
| `npm run dev` | Run in development mode |
| `npm test` | Unit tests |
| `npm run typecheck` | Type check |
| `npm run packaged` | Build the unpacked app and run one commission in it with the stand-in |
| `npm run content` | Count the kinds of work, shops, people, stories, pictures and lines, and write `docs/content.md` |
| `npm run contrast` / `npm run names` | Check text contrast against WCAG AA, and that every control has an accessible name |
| `npm run smoke` | Build and capture screenshots |
| `npm run record -- <hello\|subagents> <folder>` | Run a debug task headlessly and record its events |
| `npm run accept` | Simulated acceptance run in Chinese and English, against a stand-in for Claude Code (no API calls; see `tools/README.md`) |
| `npm run store-shots` | Store screenshots, website pictures and the trailer (needs ffmpeg) |
| `npm run dist` / `npm run msix` | Build the Windows installer, then the Microsoft Store package |

</details>

<details>
<summary><b>The Windows installer</b></summary>
<br>

`.github/workflows/release.yml` builds the installer on a Windows runner (typecheck, tests, `npm run dist`).

- Run the workflow from the Actions tab, or push a tag such as `v0.1.0`.
- It creates a GitHub release with `Lamplight-Nook-Setup-<version>.exe` and the Store test package attached, tagged with the pushed tag or with the version in `package.json`. Bump the version before each release.
- `latest.yml` and the installer's `.blockmap` go up with it. The installed app reads them to find new versions
  (`electron-updater`, `app/main/updates.ts`): it looks on opening and every six hours, the postman brings a letter, and
  only "Update" downloads. The new version installs silently when the user closes the shop, after the data files are
  copied to `backup/<date>-before-<version>/`. The Store build never looks. A release without `latest.yml` is invisible
  to installed apps.

The build sets Electron's fuses (`build.electronFuses` in `package.json`): the packaged app does not run as plain
Node, ignores `NODE_OPTIONS` and debugger flags, and loads only its own `app.asar`, whose hash is checked on
Windows. Playwright cannot attach to such a build (it needs the debugger flag), so the acceptance scripts drive the
unpackaged app.

The installer is not code-signed yet, so Windows SmartScreen asks for confirmation ("More info", then "Run anyway").
Updates work unsigned: the updater checks a signature only when `app-update.yml` names a publisher, and it names none.
The installer does not include Claude Code. The app uses the copy installed on the machine
(native installer location, `PATH`, or a global npm install; `LAMPLIGHT_CLAUDE_PATH` overrides the lookup)
and shows a notice when none is found. Users paste their own Anthropic API key in the app
(`ANTHROPIC_API_KEY` in the environment also works; `LAMPLIGHT_DEV_SUBSCRIPTION=1` only counts unpackaged).

</details>

<details>
<summary><b>The Microsoft Store package</b></summary>
<br>

`npm run msix` turns `dist/win-unpacked` (left by `npm run dist`) into an unsigned MSIX for the Store;
the Store signs what it publishes. electron-builder only makes MSIX on Windows, so `scripts/msix.mjs`
writes the package itself in the MSIX SDK layout (block map, content types, zip64).

- Set `MSIX_IDENTITY_NAME`, `MSIX_PUBLISHER` (`CN=...`) and `MSIX_PUBLISHER_NAME` from Partner Center's
  Product identity page to get `Lamplight-Nook-<version>.msix` for upload.
- Without them it writes `Lamplight-Nook-<version>-test.msix` with a test publisher. `Add-AppxPackage -AllowUnsigned` refused it on Windows 11
  build 26300 (5 Nov 2026, `0x80073D2B`: an unsigned package cannot hold an executable activation), so this file has
  not been installed; trying it needs a signature from a certificate the machine trusts. The command was: `Add-AppxPackage -AllowUnsigned .\Lamplight-Nook-<version>-test.msix` in PowerShell.
- Tile images are in `assets/store/`, made from `assets/ui/icon.png`.
- The listing text (both languages) is in `store/listing.md`.
- The release workflow attaches the package next to the installer. It reads the three identity values from the
  repository's variables of the same names, and builds the test package while they are unset.
- The Store build keeps its data in `%APPDATA%\Lamplight Nook Store` (Windows holds it in the package's private
  copy), not in the installer build's folder. On its first open it offers to copy the installer build's shop over;
  the original is never changed (`app/main/move-in.ts`, road-to-1.1.md A2).

On Linux the installer can be built too, with Wine on the PATH (electron-builder uses it to stamp the icon and
version into the exe): `npm run build && npx electron-builder --win nsis --publish never`, then `npm run msix`.

</details>

All user-facing text lives in `locales/` (`zh-CN.json`, `en.json`) and `lines/` (Chinese at the top level, English in `lines/en/`).

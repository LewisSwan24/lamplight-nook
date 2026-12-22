# Lamplight Nook

Lamplight Nook is a pixel-art desktop app for Windows that turns long-running Claude agent work into a day in a small
shop. You write what you want at the counter (a document, a spreadsheet, slides, a chart, a small web page, a book
list) and the staff get to work. Wick, behind the counter, is the main agent and the other staff are its subagents.
Every step they take on screen is driven by real Claude Agent SDK events, and the blackboard shows Claude's actual
plan. Anything that cannot be undone waits for your answer, and the default answer is "not now".

As the work piles up, the shop and the town around it grow: shops open along the street, neighbours drop in with
their own stories, and the seasons and festivals come round.

- Runs on Windows 10 and 11, in English and Simplified Chinese (it follows the system language; switch in Settings).
- Uses [Claude Code](https://docs.anthropic.com/en/docs/claude-code) on your computer and your own API key. Usage is
  billed to your key. The app collects nothing and has no servers of its own.
- User guide: the [wiki](https://github.com/LewisSwan24/lamplight-nook/wiki). Release history:
  [CHANGELOG.md](CHANGELOG.md).

## Features

**Commissions with real progress.** A card for the work under way shows how long the round has taken, its spending
limit, every step of the plan and who is doing it. Questions come to you as a card with choices. Risky steps, such as
deleting files, wait for a plain confirmation. Pages and files the staff read count as material, never as
instructions.

**Thirty-two kinds of work, each made in its own shop.** Pick a kind on the order slip or write a free-form request.
The home shop, the print shop, the studio, the workshop, the bakery and the post office make web pages, research
summaries, letters, tables, plans, albums, résumés, reading notes, travel guides, small tools, Word documents, slides,
charts, posters, menus, recipes, cards, newsletters, revision cards, family ledgers, small browser games, comic strips
and picture books, and can edit a Word, Excel, PowerPoint or PDF file you hand over. The workshop can also fix code in
a repository you lend it, on a branch of its own. The flower shop and the bookshop on the river street add flower
cards, bouquet lists, decoration plans, book lists, book club guides and home library lists (2.0, not yet released).

**Work you keep.** Finished work goes on the works shelf, which can be searched and filtered by kind and by shop. Every
work is a project: another round keeps the earlier version, the project board shows a timeline of versions you can go
back to or branch from, and a project can be scheduled to run again.

**Files and connections.** Hand files over on the counter and the staff work on copies. A synced folder, a read-only
calendar and email drafts can be connected. Anything that changes something outside asks first and is logged, and
recent actions can be undone.

**Spending you can see.** Limits per round, per month and per project. Each result card says what the round cost, and
the ledger keeps the totals month by month.

**Providers and models.** Anthropic by default; also a service with an Anthropic-compatible API (with presets for
several providers, or any address), Amazon Bedrock or Google Vertex AI. The model can be set to Opus, Sonnet or Haiku,
for the whole shop or for one commission.

**The shop and the town.** Twelve staff, eight shops you can walk into, neighbours with stories told chapter by
chapter, things that grow with the work, and six festivals through the year. The counts come from the code itself; see
[docs/content.md](docs/content.md), written by `npm run content`.

**With other people.** Pair a phone or another computer on your home network to follow the shop, answer its questions,
or hand in commissions under a monthly limit of their own. Nothing goes through a server. Share a finished work as a
file, or send a postcard of your shop for a friend to walk round.

## Status

| Version | State |
|---|---|
| 1.9.0 | Latest release, 27 Nov 2026 ([Releases](https://github.com/LewisSwan24/lamplight-nook/releases)) |
| 2.0.0 | Not yet released, on the `release-2.0` branch: a river street with a flower shop and a bookshop, the clock tower story, the town's record. Plan in [docs/plan-2.0.md](docs/plan-2.0.md) |

## Install

1. Download `Lamplight-Nook-Setup-<version>.exe` from
   [Releases](https://github.com/LewisSwan24/lamplight-nook/releases) and run it.
2. The installer is not code-signed yet, so Windows SmartScreen asks first: choose "More info", then "Run anyway".
3. Install [Claude Code](https://docs.anthropic.com/en/docs/claude-code) if you don't have it. The app looks for it
   when it opens (native installer location, `PATH` or a global npm install) and shows the steps when it is missing.
4. Paste your API key in the app. It is stored encrypted for your Windows account.

The installed app checks for new versions when it opens and every six hours. Nothing downloads until you press
"Update", and your data is copied to a backup folder before the new version installs.

## Privacy

No analytics, no ads, no servers of ours. Settings, keys and work stay on your computer. Commissions go to your chosen
provider through Claude Code, with your own key. The full note is in the app under Settings → About → Privacy, and in
the [wiki](https://github.com/LewisSwan24/lamplight-nook/wiki/Privacy).

## Development

### Requirements

- Windows, with [Node.js LTS](https://nodejs.org/).
- Claude Code installed and signed in, or an API key.
- The purchased art packs, to build the app (see [Art assets](#art-assets)). Type checking and most tests run without
  them.

### Run

```powershell
npm install
npm run dev
```

For credentials, either sign in to Claude Code and set `$env:LAMPLIGHT_DEV_SUBSCRIPTION="1"` before `npm run dev`
(your own machine only; it is ignored in packaged builds), or set `ANTHROPIC_API_KEY` in the environment, or paste a
key in the app.

The debug panel (top right) can start the demo commission, preview the decision cards, walk characters around, and
replay a bundled real recording without calling the API. Raw events of each run are written to
`%APPDATA%\Lamplight Nook\recordings\`.

### Commands

| Command | What it does |
|---|---|
| `npm run dev` | Run in development mode |
| `npm run typecheck` | Type check |
| `npm test` | Unit tests (Vitest) |
| `npm run accept` | Build, then run the acceptance scenarios in Chinese and English against a stand-in for Claude Code |
| `npm run packaged` | Build the unpacked app and run one commission in it with the stand-in |
| `npm run content` | Count the kinds of work, shops, people, stories, pictures and lines, and write `docs/content.md` |
| `npm run smoke` | Build and capture screenshots |
| `npm run record -- <hello\|subagents> <folder>` | Run a debug task headlessly and record its events |
| `npm run contrast` / `npm run names` | Check text contrast against WCAG AA, and that every control has an accessible name |
| `npm run store-shots` | Store screenshots, website pictures and the trailer (needs ffmpeg) |
| `npm run dist` / `npm run msix` | Build the Windows installer, then the Microsoft Store package |

### Tests and acceptance

Unit tests live in `tests/` and run with Vitest. They also check the dialogue files in both languages against the
writing rules, such as the length of a speech bubble. `npm run content` checks that no line is missing in English.

The acceptance run drives the built app with Playwright. A stand-in for Claude Code (`tools/sim/claude.mjs`) speaks the
Agent SDK's control protocol, plays scripted commissions, writes real files into the commission folder and never
touches the network. The app runs in a throwaway home folder, so your real data and keys are never read. Pick
scenarios with `--only` and a language with `--lang`:

```powershell
npm run build
node tools/sim/accept.mjs --lang en --only demo,board
```

Scenarios cover commissions and templates, budgets, crashes and bad data, updates, the Store build, display scaling,
keyboard use, accessibility and more. [tools/README.md](tools/README.md) lists every scenario and explains the stand-in,
the packaged-app check and the real-Claude check.

### Art assets

Most of the art and the UI sounds come from purchased packs: LimeZu Modern Interiors, Modern Exteriors and Modern Farm
(https://limezu.itch.io/), and Cyberleaf Modern UI SFX. Their licences forbid redistributing the files, so this
repository does not contain them, nor the pictures and sounds the scripts build from them. As a result, a fresh clone
does not build: `npm run build` stops at the first missing picture.

To build the app:

1. Buy the packs from their authors.
2. Unpack them into the git-ignored `assets/vendor/` as [docs/art.md](docs/art.md) describes.
3. Install Python with Pillow and NumPy, and ffmpeg with libvorbis.
4. Run the art and audio scripts in `scripts/art/` and `scripts/audio/` in the order given in
   [docs/art.md](docs/art.md).

Release builds take the pack-built files from a private repository through a read-only deploy key.
`node scripts/pack-assets.mjs export ../lamplight-nook-assets` updates that copy after art changes.

### Releases

`.github/workflows/release.yml` builds on a Windows runner (type check, tests, installer, Store package) when a tag
such as `v1.9.0` is pushed or the workflow is run by hand. It publishes the installer with `latest.yml`, which installed
apps read to find updates (`electron-updater`). The packaged app sets Electron's fuses: it does not run as plain Node,
ignores `NODE_OPTIONS` and debugger flags, and loads only its own integrity-checked `app.asar`.

`npm run msix` turns the unpacked build into an unsigned MSIX for the Microsoft Store; the Store signs what it
publishes. Set `MSIX_IDENTITY_NAME`, `MSIX_PUBLISHER` and `MSIX_PUBLISHER_NAME` from Partner Center to get the upload
package; without them it writes a test package. The listing text is in `store/listing.md`.

## Project layout

| Path | What |
|---|---|
| `app/main/` | Electron main process: agent runner, event normalizer, risk classifier, budgets, projects, connections, updates |
| `app/renderer/` | Phaser scenes, the translator from events to character actions, pacing, and the UI cards |
| `app/preload/` | The bridge between the two processes |
| `app/shared/` | Types and data shared by both processes: kinds of work, shops, stories, the calendar, i18n |
| `rules/` | Event-to-character rules and animation fallbacks (YAML, hot-reloaded in development) |
| `lines/` | Dialogue in Chinese (top level) and English (`lines/en/`) |
| `locales/` | Interface strings (`zh-CN.json`, `en.json`) |
| `demo/` | The demo commission's check script and an anonymized real event recording for replay and tests |
| `scripts/` | Art and audio generation, packaging, notices, the content count |
| `tools/` | The stand-in Claude Code, acceptance scenarios and release checks |
| `tests/` | Unit tests |
| `docs/` | Plans for each version, art sources, privacy notes |

## Licence

The code and the repository's own content are released under the [MIT License](LICENSE). That covers the pictures the
scripts draw by hand (toolbar and shelf icons, festival decorations, shop signs, app icons) and the sounds synthesised
by `scripts/audio/sfx.py`.

Third-party material keeps its own licence:

- Background music by Alex Morgan, CC BY 4.0 ([credits](assets/audio/music/CREDITS.md)).
- LXGW WenKai Screen handwriting font subset, SIL Open Font License 1.1 ([licence](assets/fonts/hand-OFL.txt)).
- The LimeZu and Cyberleaf packs are not in this repository and are used under their paid licences. LimeZu is credited
  in the app's Settings.
- Packages the app ships are listed with their licences in `THIRD-PARTY-NOTICES.txt`, generated at build time by
  `scripts/notices.mjs`.

Lamplight Nook is an independent project and is not affiliated with Anthropic.

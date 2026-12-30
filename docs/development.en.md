# Development guide

[简体中文](development.md) · **English** · [Home](../README.en.md)

## Quick start

Open PowerShell at the repository root after installing the tools listed below. Substitute your own transparent WebP or exported `.huhupet`. Run the seed step only for a new checkout.

```powershell
python -X utf8 build/seed.py "D:\Pets\cat.webp"
python -X utf8 build/release.py --compile-only
.\Huhu-Live.exe
```

## Architecture

- native/src/main.rs owns Tauri windows, tray, dragging and commands. pets.rs resolves the active pet and creation tools. desktop.rs handles reminders and desktop events. Each installation displays one pet at a time.
- native/Store.cs validates packages, edits profiles, moves removed pets to recovery and installs optional tools. Packages have no script entry point. Imports receive a new pet GUID and are validated in staging before being committed. Media paths are allowlisted.
- ui/player.js handles poses, transparent WebM and fallback atlases. pet.js drives behavior. house.js provides Pet Home, generation requests and prompts. studio.js controls the editor. desk.js and planner.js provide the quick panel and organizer.
- Studio writes originals to the current inbox. tools/importer.py uses HUHU_PET and commits the action manifest last. Custom IDs start with x_. Test on copies. External generation is manual. An adapter may consume generationRequest after explicit user action. No API keys or default upload tasks are included.
- ui/i18n.js handles language. Static labels live in *-labels.js and dynamic strings use L(Chinese,English). Keep ui/shots.js aligned with tools/shots.txt and tools/shots.en.txt by number. set_language updates tray and titles. Helpers receive HUHU_LANG. The site uses site/language.js and ?lang=en or ?lang=zh, including the demo frame. Leave user text alone.

## Build and test

Install Rust MSVC for Windows x64, Visual Studio C++ Build Tools, Windows SDK, .NET Framework 4.8, WebView2 and Python 3.10+. Cargo.lock pins dependencies. The first build needs network access or a populated cache.

1. In a clean checkout, run `python -X utf8 build/seed.py "path-to-your-pet.webp"` with a transparent cutout or a local .huhupet package. Keep private data out of Git.
2. Run `python -X utf8 build/release.py --compile-only` and launch Huhu-Live.exe. Supply native/icons/icon.ico if desired. A system placeholder is used when absent.
3. Use Python on PATH for creation. To build offline tools, use clean Windows x64 Python 3.10 with numpy, opencv-python and Pillow. Set HUHU_FFMPEG to ffmpeg.exe and run `python -X utf8 build/creator.py`. Review DLLs and licenses before distribution. The builder writes creator.sha256.
4. Run `python -X utf8 build/release.py` for local candidates or add --package-only to reuse binaries. The default pet is taken from pets/huhu. Setup.cs embeds the portable ZIP. Run the installer with --verify and a new destination to check extraction.
5. Run the Node checks below. With a 31-action fixture run `python -X utf8 tests/store.py`. Extract tools under work/test-creator for tests/creator.py. Desktop tests use playwright-core and psutil. Run `node tests/desktop.cjs` to test a copy under work.

## Quick checks

Use Node.js for the planner, playback and translation checks. The web preview runs at [localhost](http://127.0.0.1:8080/). Restart the preview after editing the site.

```powershell
node tools/test_planner.cjs
node tools/test_playback.cjs
node tests/i18n.cjs
python -X utf8 build/web.py --serve
```

## Pet schema v1

Both formats use ZIP with relative forward-slash paths. manifest.json includes schema, name, species, description, author, license, favorite, behavior, custom and quality. behavior.weights maps IDs to 0–10. Per-action quality overrides quality.default. Custom entries have id, title, seconds, story, route and trigger. Each two-letter route names start and end poses among A, B and C.

poses/A.webp is required. B.webp, C.webp and avatar.webp are optional. Action JSON files under library match the ID and include video, thumb, pages, size, frames, fps, checks, hash and exits. Size describes atlas frames. Use actual video width for master playback. Atlases hold four frames per row and up to sixteen per page. Private projects may include references/ref-*.webp and inbox/*.mp4. Packages exclude executable scripts, absolute paths, reminders and global settings.

## Developing skins

`ui/skins.js` owns presets, validation and icons. The quick panel and clock use `ui/skins.css`. Pet Home and Studio share the same palette variables. System appearance changes are event-driven. Skin preferences are stored with the organizer and shared across pets.

Copy [osmanthus.json](../examples/osmanthus.json). Keep version 1. Use an id beginning with skin- followed by 1–32 lowercase letters, digits or hyphens. Set name and optional nameEn to at most 32 characters. Set base to D for 16-bit Sky or E for Soft Pixel. Use #RRGGBB for paper, ink, pick (selected row), accent (primary button) and onAccent (button text). Ink on paper and pick, and onAccent on accent, require at least 4.5 to 1 contrast. Only declarative palette data is used. The limit is 16 KB per file and 12 imported skins.

With playwright-core and Edge installed on Windows, run `node tests/skins.cjs` and `node tests/forms.cjs`. The former saves rendered panels and clocks in work/skins. Run `node tests/desktop.cjs` for native cross-window tests.

# Huhu on macOS

[简体中文](macos.md) · [Home](../README.en.md)

The Universal build targets macOS 13 and later on Apple silicon and Intel. Desktop playback, timers, tasks, reminders and pet sharing run locally. Only new video imports require creator tools.

## Install

1. Download the matching `.dmg` and `.dmg.sha256` from [Releases](https://github.com/boluo7788/Huhu-Live/releases). If only the Windows ZIP is listed, wait for the Mac preview.
2. Check the download in Terminal. Stop if verification fails.

```bash
cd ~/Downloads
shasum -a 256 -c Huhu-Live-0.2.0-macOS-Universal.dmg.sha256
```

3. Open the disk image, drag **Huhu-Live** into Applications, eject the disk image and open the app from Applications.
4. The preview uses an ad hoc signature and has no Developer ID or Apple notarization. If macOS cannot verify the developer, confirm the origin and integrity first. Only for a trusted copy, look for **Open Anyway** in System Settings → Privacy & Security. Stop if macOS reports malware, damage or an organization restriction. Keep system protections enabled. [Apple’s guidance](https://support.apple.com/en-us/102445)
5. First launch copies the built-in pet. Right-click or tap with two fingers for the quick menu. The menu bar icon opens Pet Home, restores a hidden pet, recenters Huhu or quits the app. Closing Studio keeps Huhu on your desktop.

## Transfer and update

- Share a `.huhupet` from Pet Home for a profile, poses and finished animations. Reference photos and original videos stay out of this file. Review the profile and license before sharing.
- A `.huhuproject` also contains reference photos and videos in the inbox. Keep it private. Pet Home imports both formats as separate pets.
- Quit via the menu bar. Use Go to Folder in Finder to back up the entire directory below, then replace the app. Initialization keeps existing pets, settings and tasks. Use pet packages to migrate from Windows.

```text
~/Library/Application Support/io.github.boluo7788.huhu-live
```

Look in `pets` for profiles, `exports` for exports, `work/removed` for removed pets and `work/startup-error.log` for startup errors. When reporting a bug, include the OS, chip, display scaling and reproduction steps. Redact personal paths from logs.

## Optional creator tools

Skip this section for everyday use. With [Homebrew](https://brew.sh/) installed, run these commands. The final command should list the VP9 encoder.

```bash
brew install python@3.12 ffmpeg
DATA="$HOME/Library/Application Support/io.github.boluo7788.huhu-live"
PY="$(brew --prefix python@3.12)/bin/python3.12"
"$PY" -m venv "$DATA/components/creator"
"$DATA/components/creator/bin/python3" -m pip install numpy opencv-python-headless Pillow
ffmpeg -hide_banner -encoders | grep libvpx-vp9
```

Check the tools in Studio, then select an MP4 matching the required duration. The offline component ZIP is Windows-only. Mac playback uses transparent WebP sheets at their original resolution, including pickup animations.

## Build on Mac

Use an interactive Mac desktop with Xcode Command Line Tools, stable Rust, Python 3.12 and Node.js. Run from the project root. See the [macOS workflow](../.github/workflows/macos.yml).

```bash
bash build/macos.sh
```

The script verifies the public pet archive, combines both binaries, applies an ad hoc signature, mounts the disk image and launches twice with isolated data. Find the outputs in `release/`. Use a new temporary directory for each build. No private photos, developer certificates or signing keys are needed.

## Manual checks

- Pick Huhu up, hold and release on light and dark backgrounds. Check fur, click-through and dragging between displays.
- Test both menus, full-screen apps, wake from sleep, focus countdowns and alerts.
- Change language, create a pet with a transparent pose, switch back and reopen. Confirm pets and tasks persist.
- Export and reimport a pet and scrub through an animation. With creator tools installed, import a clip and roll it back on a test pet.

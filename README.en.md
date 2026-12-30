<p align="center">
  <a href="https://boluo7788.github.io/Huhu-Live/?lang=en"><img src="site/media/A.webp" width="132" alt="Huhu, ready to play"></a>
</p>

<h1 align="center">Huhu-Live</h1>

<p align="center">
  <a href="README.md">简体中文</a> &nbsp;·&nbsp; <strong>English</strong>
</p>

<p align="center">A little cat for your desktop. You focus. Huhu occasionally steps on the keyboard.</p>

<p align="center">
  <a href="https://github.com/boluo7788/Huhu-Live/releases/download/v0.2.0/Huhu-Live-0.2.0-Windows-x64.zip"><strong>Download for Windows x64</strong></a> &nbsp;·&nbsp;
  <a href="https://github.com/boluo7788/Huhu-Live/releases/download/v0.2.0/Huhu-Live-0.2.0-macOS-Universal.dmg"><strong>Download for macOS</strong></a> &nbsp;·&nbsp;
  <a href="https://boluo7788.github.io/Huhu-Live/?lang=en"><strong>Play with Huhu</strong></a> &nbsp;·&nbsp;
  <a href="docs/user-guide.en.md">User guide</a> &nbsp;·&nbsp;
  <a href="docs/development.en.md">Build from source</a>
</p>

Meet Huhu, my favorite cat. Pick Huhu up and watch those front paws keep paddling in midair. Let go and Huhu sits down as if nothing happened.

## Bring Huhu home

On a Mac? See the [macOS preview guide](docs/macos.en.md).

### Windows

1. [Download the Windows ZIP](https://github.com/boluo7788/Huhu-Live/releases/download/v0.2.0/Huhu-Live-0.2.0-Windows-x64.zip) and extract it to a new folder you can write to.
2. Double-click **`Huhu-Live.exe`**. All 31 animations are included. No account required.
3. Right-click Huhu for the quick menu. Open **Pet Home** to switch languages or choose another pet.

The [v0.2.0 preview](https://github.com/boluo7788/Huhu-Live/blob/main/docs/releases/v0.2.0.en.md) requires Windows x64, WebView2 and .NET Framework 4.8. It’s unsigned. Check the [SHA-256 digest](https://github.com/boluo7788/Huhu-Live/releases/download/v0.2.0/SHA256SUMS.txt) before running it. To upgrade, quit from the tray and back up the entire app folder first.

## A focus buddy with five looks

Pick a task and press ▶ to start a focus session. The countdown floats above Huhu. Click it to pause or resume, or set your own focus time, breaks and rounds. A completed session earns you a heart in Arcade mode.

[![Classic timer, Minimal tasks and Arcade reminders](preview/skins-en.png)](https://boluo7788.github.io/Huhu-Live/?lang=en#tools)

[Try the timer](https://boluo7788.github.io/Huhu-Live/?lang=en#tools) · [Add a task](https://boluo7788.github.io/Huhu-Live/?lang=en#tasks) · [Set a reminder](https://boluo7788.github.io/Huhu-Live/?lang=en#reminders)

Pick one of five themes in **Settings**. Try the clouds and blue skies of **16-bit Sky** or the warm white and soft greens of **Soft Pixel**. You can also set separate themes for light and dark mode.

Huhu can remind you to stretch, drink water or rest your eyes. **Focus stats** shows the past seven days and exports today’s log as Markdown.

## Give your own pet a spot

Create a pet from a transparent PNG or WebP. You can keep several pets and choose one at a time. Switch companions mid-session and your timer keeps ticking.

| [Pet Home](https://boluo7788.github.io/Huhu-Live/?lang=en#family) | [Studio](https://boluo7788.github.io/Huhu-Live/?lang=en#maker) |
| :---: | :---: |
| [![Switch between two pets](site/media/collection-en.png)](https://boluo7788.github.io/Huhu-Live/?lang=en#family) | [![Preview the dangling animation](site/media/workshop-en.png)](https://boluo7788.github.io/Huhu-Live/?lang=en#maker) |

Studio exports green-screen keyframes and a prompt. Make a clip in your preferred video tool, then import the MP4. Studio removes the background locally. Check the edges frame by frame before trying the animation on your desktop.

[Add a pet](docs/user-guide.en.md#your-pets) · [Make animations](docs/user-guide.en.md#studio) · [Back up your data](docs/user-guide.en.md#first-run)

## Development and licensing

The app uses Rust, Tauri, JavaScript and C#. Python and FFmpeg handle optional video processing. A clean checkout needs a starter pet. The [developer guide](docs/development.en.md) covers setup, builds, tests and the pet format. [Report an issue](https://github.com/boluo7788/Huhu-Live/issues).

The code uses [Apache-2.0](LICENSE). Huhu’s artwork, animations and previews have [separate terms](ASSETS-LICENSE.md#english) for personal, non-commercial use. For commercial projects, use a character you have rights to.

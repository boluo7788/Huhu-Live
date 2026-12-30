# User guide

[简体中文](user-guide.md) · **English** · [Home](../README.en.md)

Huhu-Live runs locally on Windows x64 with WebView2 and .NET Framework 4.8. The public v0.1.1 preview is a portable ZIP. Extract it fully to a writable folder and run Huhu-Live.exe. Keep Huhu.Store.exe, pets, tools and creator.sha256 beside it.

## First run

- Chinese systems start in Simplified Chinese. Other systems start in English. Press **EN** or **中文** at the top of Pet Home. WebView2 remembers the preference locally. Switching reopens Pet Home while a running timer continues. Names, descriptions and personal entries keep their original text.
- Click the pet to interact. Drag to lift, hold to dangle and release to land. Right-click for Pet Home or use the tray icon. The quick menu includes timers, tasks and reminders. These stay with you across pets.
- Run one instance per folder. Launching it again reopens the existing window. Avoid running separate versions together to prevent duplicate reminders. Right-click the tray icon to quit.
- No private source clips or settings from other versions are included. Exit and back up the entire folder before upgrading. Use a fresh folder for a new installation. Export personal projects before removing the folder and any shortcut.

## Skins

In builds with the new skin system, right-click your pet and open **Settings**. Pick a preview card. Timers, tasks and reminders stay in place. The v0.1.1 download and initial Mac preview include the first three skins only.

- Classic, Minimal and Arcade keep their original styling. **16-bit Sky** adds a cat, clouds and progress bar. **Soft Pixel** pairs a mint selection with an off-white panel and pill timer.
- The two new quick menus pause and resume focus directly. Click the clock above your pet for full controls. Find **Pet Home** at the bottom of Settings. Expand **Recurring alerts** to edit health reminders.
- Open **Manage appearance**, enable **Follow system**, then select light and dark skins separately. Selecting a card or importing a skin returns to manual mode.
- Choose **Import skin** and open a local JSON file, such as the [Osmanthus sample](../examples/osmanthus.json). Colors are saved in organizer.json. Removing a custom skin from **Manage appearance** leaves the original file intact.

## Your pets

In **Pet Home**, choose **Add a pet** with a transparent PNG or WebP. Names may repeat because IDs are unique. Choose any species. **Copy selected settings** carries over behavior, action definitions and output settings. Supply your own artwork.

- Use full-body cutouts for A (default), B (asleep) and C (dangling). Missing poses use this pet’s A. Add multiple angles in **Photos & poses**. Copy the character prompt and upload selected photos yourself if you choose an external service.
- Edit the name, credits, appearance, avatar, personality, size and action weights. Zero disables random playback of an action. Click **Choose this pet** to switch. Huhu remains available. Removed pets are stored in work/removed.
- A .huhupet export contains profile, behavior, action definitions, poses and final clips. Review credits and descriptions before sharing assets you own. A private .huhuproject also includes references and original inbox videos. Keep it private. Find both in exports and import them from Pet Home. Projects omit historical versions, tasks and account information.

## Studio

1. Select an action, click **Export frames** and check the WebView2 download folder. Copy the prompt and supply both frames to your own video tool. Make a silent square MP4 on flat green with no text. Match the duration on the action card. The app does not call external generators.
2. Open **Tools** to check Python, OpenCV, NumPy, Pillow and FFmpeg with VP9 alpha support. If you have a matching Huhu-Creator-Tools.zip, the app verifies it before extraction to components/creator. It is optional and distributed separately when available. Normal playback does not load it.
3. **Quality** sets global defaults and overrides. HD defaults to 640×640 at 24 fps. Original accepts even square sizes from 128 to 1920. Custom controls size, frame rate and compression. Eco adds a 384×384 copy. Drag actions prefer the full clip. Official action 24 is 960×960. Reimport or use **Redo** after changing settings.
4. Pick one MP4 up to 250 MB or use **Open inbox** and name files 01.mp4, 02.mp4 and so on for **Batch import**. Batches skip unchanged originals and continue after individual failures. Actions 30 and 31 play in half a second. Redo requires the corresponding original in the pet’s inbox.
5. Inspect the cutout on light, dark or checkerboard backgrounds. Step through frames, zoom to 2× and move the pointer to check whiskers, paws and fur. Source blur and occlusion may require new footage. **Undo** swaps the current and previous result. See the pet’s work folder for logs.
6. **Custom** creates a new action returning to the default pose. Choose duration, description and random, manual or touch activation. Touch actions take priority on click.

## Troubleshooting

If the app does not open, check folder permissions, WebView2 and work/startup-error.log. Exit before restoring files. Keep the original and test a copy first. The public preview is unsigned. Verify the ZIP against SHA256SUMS.txt from the release.

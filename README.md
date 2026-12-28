# Huhu-Live

[简体中文](#中文) · [English](#english) · [Windows x64 · v0.1.0](https://github.com/boluo7788/Huhu-Live/releases/tag/v0.1.0)

## 中文

### 呼呼，今天也来陪你上班了

这是呼呼，俺最喜欢的猫。圆脸，蓝眼睛，粉鼻头，尾巴尖上有一点灰。

我给它在电脑桌面上也留了个位置。这个小程序叫 **Huhu-Live**。

[![呼呼坐在草地上，点开就能和它玩](preview/cover.png)](https://boluo7788.github.io/Huhu-Live/?lang=zh)

**[点这里摸摸呼呼](https://boluo7788.github.io/Huhu-Live/?lang=zh)**　·　[试用番茄钟](https://boluo7788.github.io/Huhu-Live/?lang=zh#tools)　·　[看看宠物工坊](https://boluo7788.github.io/Huhu-Live/?lang=zh#studio)　·　[把它带回 Windows 桌面](https://github.com/boluo7788/Huhu-Live/releases/tag/v0.1.0)

你可以按住呼呼，把它拎起来。四只脚都离地了，两只前爪还在踩空气。松开手，它又端端正正地坐好了。

平时它就在屏幕一角待着，伸个懒腰，洗洗脸，困了就把自己团起来。偶尔我在写代码，它也会跟着敲两下。

幸好它有自己的键盘。

## 把呼呼带回家

**[下载 Windows 64 位体验版](https://github.com/boluo7788/Huhu-Live/releases/download/v0.1.0/Huhu-Live-0.1.0-Windows-x64.zip)**　·　[版本说明和校验文件](https://github.com/boluo7788/Huhu-Live/releases/tag/v0.1.0)

把 ZIP 完整解压到一个新文件夹，双击 **`Huhu-Live.exe`** 就能见到呼呼了。31 个动作都在里面，不用注册。

首次跟随系统语言，在「宠物之家」顶部点 **EN** 或 **中文** 切换。切换语言会重新打开宠物之家，桌面计时继续。

这是 v0.1.0 公开体验版，程序尚未签名。请从本仓库下载并核对 SHA-256 校验值。

## 陪你干点正事

有时候待办写了十几条，人还在摸猫。那就挑一条，点旁边的 ▶，先做 15 分钟。

番茄钟一开，呼呼头顶就多了个倒计时。点开它，可以暂停，也能继续。想多坐一会儿，可以自己设专注时长、休息时间和轮数。

[![随身面板的三套皮肤，经典 A 的番茄钟、极简 B 的待办、游戏 C 的提醒](preview/skins.png)](https://boluo7788.github.io/Huhu-Live/?lang=zh#tools)

随身面板有三套皮肤。**经典 A** 像小时候的黑白电脑，**极简 B** 把边角磨圆了，**游戏 C** 里藏着一只像素猫，专注完成还会攒爱心。右键呼呼，在「设置」里就能换。

除了提醒你半小时后去拿快递，桌面版还能定时叫你喝水、起身、看看远处。想知道最近七天忙了多久，去「专注统计」瞧瞧，今天的记录也可以导出成 Markdown。

[试试番茄钟和皮肤](https://boluo7788.github.io/Huhu-Live/?lang=zh#tools)　·　[写一条待办](https://boluo7788.github.io/Huhu-Live/?lang=zh#tasks)　·　[设个提醒](https://boluo7788.github.io/Huhu-Live/?lang=zh#reminders)

## 今天谁来陪你？

在「宠物之家」里可以创建好几只宠物，**一次选一只**陪你。想换班就点「让它陪我」，倒计时接着走，待办也还在。

比如下面这两位。呼呼负责陪我上班，午睡的呼呼负责替我午睡。

[![宠物之家里有两个角色，呼呼正在陪伴，午睡的呼呼正在候场](site/media/collection.png)](https://boluo7788.github.io/Huhu-Live/?lang=zh#family)

给你家那只也留个位置吧。一张透明背景的 PNG 或 WebP 就能让它坐上桌面。你可以起名字、调性格、给它配上睡姿和悬空的姿势。狗狗也行，这事我没跟呼呼商量。

### 想让它也会挥爪子？

进「创作中心」，在动作工坊里挑一个动作，或者自己写一个。导出绿幕参考帧，复制提示词，交给你喜欢的视频工具生成 MP4。

[![动作工坊里的第 24 号动作，含首尾帧、提示词、透明预览和导入工具](site/media/workshop.png)](https://boluo7788.github.io/Huhu-Live/?lang=zh#maker)

生成的视频可以单条导入，也能一整批导入。工坊会在本地抠掉绿幕，你可以换个底色、放大、逐帧检查。最后点「在桌面播放」，看看它学会了没。

只想用呼呼的话，这整步都能跳过。想分享自己做的宠物，可以导出 `.huhupet` 角色包，含私人照片和原片的工程包请留在自己电脑上。

[怎么换成自己的宠物](docs/使用说明.md#我的宠物)　·　[怎么制作动作](docs/使用说明.md#创作中心)　·　[有问题或想法，来聊聊](https://github.com/boluo7788/Huhu-Live/issues)

---

<details>
<summary><strong>运行环境、备份和退出</strong></summary>

适用于 Windows x64，需要 WebView2 和 .NET Framework 4.8。请从本仓库的发布页下载，查看签名说明，用 `SHA256SUMS.txt` 核对文件。GitHub 自动提供的 `Source code` 是源码包，不能直接运行。

程序在自身目录里保存设置、待办和宠物资料。请选择可写的目录。要退出时，右键点系统托盘图标。更新前先退出并备份整个旧目录，将新版解压到新目录。

</details>

<details>
<summary><strong>想自己改代码？从这里开始</strong></summary>

呼呼的动画参考了它不同角度的照片，借助 AI 制作成视频，经过抠图处理后在桌面播放。

Huhu-Live 使用 Rust、Tauri、原生 JavaScript、C# 和 Python。准备 Windows x64、Rust MSVC、Visual Studio C++ 构建工具、Windows SDK、.NET Framework 4.8、Python 3.10+ 和 WebView2。在仓库根目录打开 PowerShell，把第二行的路径换成自己的透明全身 WebP 图片。

```powershell
python -X utf8 build/release.py --compile-only
python -X utf8 build/seed.py "D:\Pictures\my-pet.webp"
.\Huhu-Live.exe
```

首次编译需要下载 Rust 依赖。初始化角色只需一次，已有默认宠物时脚本不会覆盖。源码仓库只带网页预览所用的部分媒体，完整动作随桌面版提供。

只想改网页的话，在仓库根目录运行 `python -X utf8 build/web.py --serve`，然后用 Chrome 或 Edge 访问 `http://127.0.0.1:8080`。

[开发指南](docs/开发指南.md)

</details>

程序和网页代码采用 [Apache-2.0](LICENSE)，欢迎拿去做自己的桌宠。呼呼的形象、动画和预览图[单独授权](ASSETS-LICENSE.md)，仅供个人非商业使用。商业项目请换成你有权使用的角色。

---

## English

### Huhu has clocked in

Meet Huhu, my favorite cat. Round face, blue eyes, pink nose. The very tip of that silver tail is gray.

I saved Huhu a spot on my Windows desktop. I call it **Huhu-Live**.

**[Give Huhu a pat](https://boluo7788.github.io/Huhu-Live/?lang=en)** · [Try the timer](https://boluo7788.github.io/Huhu-Live/?lang=en#tools) · [Visit the studio](https://boluo7788.github.io/Huhu-Live/?lang=en#studio) · [Get the app](https://github.com/boluo7788/Huhu-Live/releases/tag/v0.1.0)

Pick Huhu up. All four feet leave the ground, but those front paws keep pedaling. Let go and Huhu sits up straight, as if nothing happened.

Most days Huhu stretches, washes up and curls into a ball in the corner of my screen. Occasionally, while I’m coding, Huhu starts typing too.

Luckily, we have separate keyboards.

### Bring Huhu home

**[Download the Windows x64 preview](https://github.com/boluo7788/Huhu-Live/releases/download/v0.1.0/Huhu-Live-0.1.0-Windows-x64.zip)** · [Release notes and checksum](https://github.com/boluo7788/Huhu-Live/releases/tag/v0.1.0)

Unzip the whole folder somewhere writable, then double-click **`Huhu-Live.exe`**. All 31 actions come with the app. No account needed. It starts in Chinese on Chinese-language systems and English otherwise. Click **EN** or **中文** at the top of Pet Home to switch. The window reopens while your timer keeps running.

This v0.1.0 preview is unsigned. Use this repository’s release and compare the ZIP’s SHA-256 with `SHA256SUMS.txt`.

### A little help getting started

If you have fifteen things on your list and you’re still petting the cat, try picking just one. Click ▶ next to it and give it fifteen minutes.

The countdown appears above Huhu. Click it to pause or resume. Set your own focus time, break length and number of rounds.

[![Three quick panel themes, Classic, Minimal and Arcade](preview/skins-en.png)](https://boluo7788.github.io/Huhu-Live/?lang=en#tools)

Right-click Huhu and open **Settings**. Classic A has a striped monochrome title bar. Minimal B rounds the corners. Arcade C hides a pixel cat in the dark and gives you hearts for finishing a session.

Set a reminder to collect a package or schedule a glass of water, a stretch and a moment to look away from the screen. **Focus stats** shows the last seven days and exports today’s log as Markdown.

[Try the timer and themes](https://boluo7788.github.io/Huhu-Live/?lang=en#tools) · [Add a task](https://boluo7788.github.io/Huhu-Live/?lang=en#tasks) · [Set a reminder](https://boluo7788.github.io/Huhu-Live/?lang=en#reminders)

### Who’s on duty today?

**Pet Home** can hold several pets. Choose one at a time with **Choose this pet**. Tasks stay put and the timer keeps ticking.

Huhu comes to work with me. Sleepy Huhu takes naps on my behalf.

[![Pet Home with Huhu on duty and Sleepy Huhu on standby](site/media/collection-en.png)](https://boluo7788.github.io/Huhu-Live/?lang=en#family)

Give your own pet a spot with one transparent PNG or WebP. Add a name, personality and poses for sleeping and dangling. Dogs are welcome. I haven’t cleared this with Huhu.

### Teach a new trick

Open **Studio**. Pick an action or write your own. Export the green-screen keyframes, copy the prompt and make an MP4 in your preferred video tool.

[![Action 24 in Studio with keyframes, prompt and preview](site/media/workshop-en.png)](https://boluo7788.github.io/Huhu-Live/?lang=en#maker)

Import one clip or a batch. Studio removes the green background locally. Try different backgrounds, zoom in and step through the frames. Click **Play on desktop** for the final audition.

Huhu already knows all 31 tricks, so you can skip this part. Export pets you own as `.huhupet` files. Keep project backups with personal photos and source clips private.

[Add your own pet](docs/使用说明.md#english) · [Make actions](docs/使用说明.md#studio) · [Questions and ideas](https://github.com/boluo7788/Huhu-Live/issues)

<details>
<summary><strong>Requirements, backups and quitting</strong></summary>

Windows x64 with WebView2 and .NET Framework 4.8. The automatic GitHub source archives require a build. For a ready-to-run copy use the Windows ZIP above. Settings, tasks and pets live in the app folder. Right-click the tray icon to quit. Before updating, exit and back up the whole folder, then unzip the new version into a fresh directory.

</details>

<details>
<summary><strong>Build your own</strong></summary>

Huhu’s clips were made with AI using photos from several angles. Background removal prepares them for desktop playback. The app uses Rust, Tauri, vanilla JavaScript, C# and Python. Install Rust MSVC for Windows x64, Visual Studio C++ Build Tools, Windows SDK, .NET Framework 4.8, Python 3.10+ and WebView2. In PowerShell at the repository root, substitute your own full-body WebP cutout.

```powershell
python -X utf8 build/release.py --compile-only
python -X utf8 build/seed.py "D:\Pictures\my-pet.webp"
.\Huhu-Live.exe
```

The first build downloads Rust dependencies. Seed the pet once. The script leaves existing pets alone. The repository contains demo media. The Windows release includes the complete animation library.

To work on the website, run `python -X utf8 build/web.py --serve` and open `http://127.0.0.1:8080` in Chrome or Edge.

[Developer guide](docs/开发指南.md#english)

</details>

The app and site code use [Apache-2.0](LICENSE). Huhu’s likeness, animations and previews have [separate terms](ASSETS-LICENSE.md#english) for personal, non-commercial use. For a commercial project, supply a character you have rights to use.

[回到中文](#中文)

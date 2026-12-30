<p align="center">
  <a href="https://boluo7788.github.io/Huhu-Live/?lang=zh"><img src="site/media/A.webp" width="132" alt="呼呼，点开和它玩"></a>
</p>

<h1 align="center">Huhu-Live</h1>

<p align="center">
  <strong>简体中文</strong> &nbsp;·&nbsp; <a href="README.en.md">English</a>
</p>

<p align="center">住在桌面上的小猫。你负责专注，它负责偶尔踩到键盘。</p>

<p align="center">
  <a href="https://github.com/boluo7788/Huhu-Live/releases/download/v0.2.0/Huhu-Live-0.2.0-Windows-x64.zip"><strong>下载 Windows x64 便携版</strong></a> &nbsp;·&nbsp;
  <a href="https://github.com/boluo7788/Huhu-Live/releases/download/v0.2.0/Huhu-Live-0.2.0-macOS-Universal.dmg"><strong>下载 macOS 通用版</strong></a> &nbsp;·&nbsp;
  <a href="https://boluo7788.github.io/Huhu-Live/?lang=zh"><strong>在线摸摸呼呼</strong></a> &nbsp;·&nbsp;
  <a href="docs/user-guide.md">使用指南</a> &nbsp;·&nbsp;
  <a href="docs/development.md">开发指南</a>
</p>

这是呼呼，俺最喜欢的猫。按住它拎起来，四只脚都离地了，两只前爪还在踩空气。松开手，它又端端正正地坐好了。

## 把呼呼带回家

使用 Mac？请看 [macOS 体验版安装与使用指南](docs/macos.md)。

### Windows

1. [下载 Windows ZIP](https://github.com/boluo7788/Huhu-Live/releases/download/v0.2.0/Huhu-Live-0.2.0-Windows-x64.zip)，完整解压到一个新的可写文件夹。
2. 双击 **`Huhu-Live.exe`**。31 个动作都在里面，不用注册。
3. 右键呼呼打开随身菜单。进入「宠物之家」，可以切换语言，也可以换只宠物来陪你。

[v0.2.0 体验版](https://github.com/boluo7788/Huhu-Live/releases/tag/v0.2.0) 需要 Windows x64、WebView2 和 .NET Framework 4.8。程序尚未签名，运行前请核对 [SHA-256 校验值](https://github.com/boluo7788/Huhu-Live/releases/download/v0.2.0/SHA256SUMS.txt)。升级前从托盘退出并备份整个程序目录。

## 陪你专注，顺便攒颗爱心

待办写了十几条，人还在摸猫？挑一条，点旁边的 ▶，先做 15 分钟。呼呼头顶会出现倒计时，点一下就能暂停或继续。专注时长、休息时间和轮数都能自己调。

[![经典 A 的番茄钟、极简 B 的待办和游戏 C 的提醒](preview/skins.png)](https://boluo7788.github.io/Huhu-Live/?lang=zh#tools)

[试试番茄钟](https://boluo7788.github.io/Huhu-Live/?lang=zh#tools)　·　[写一条待办](https://boluo7788.github.io/Huhu-Live/?lang=zh#tasks)　·　[设个提醒](https://boluo7788.github.io/Huhu-Live/?lang=zh#reminders)

右键打开「设置」就能在五款皮肤间切换。新增的「日系 16-bit」有蓝天和云朵，「极简像素」用淡绿搭配暖白。还可以让呼呼跟随系统明暗自动换肤。

喜欢像素猫的话，选游戏 C，完成专注还能攒爱心。呼呼也会提醒你喝水、起身和看看远处。「专注统计」可以查看近七天的记录，今天的日志还可以导出成 Markdown。

## 今天谁来陪你？

一张透明背景的 PNG 或 WebP 就能让自己的宠物住上桌面。「宠物之家」能养好几只，一次选一只陪你。就算中途换班，番茄钟也接着走。

| [宠物之家](https://boluo7788.github.io/Huhu-Live/?lang=zh#family) | [创作中心](https://boluo7788.github.io/Huhu-Live/?lang=zh#maker) |
| :---: | :---: |
| [![在两只宠物之间换班](site/media/collection.png)](https://boluo7788.github.io/Huhu-Live/?lang=zh#family) | [![检查悬空动作的透明边缘](site/media/workshop.png)](https://boluo7788.github.io/Huhu-Live/?lang=zh#maker) |

想教它新动作，就从「创作中心」导出绿幕首尾帧和提示词，交给你喜欢的视频工具。导入 MP4 后，工坊会在本地抠掉绿幕。放大看看胡须和爪子，满意了再点「在桌面播放」。

[添加宠物](docs/user-guide.md#我的宠物)　·　[制作动作](docs/user-guide.md#创作中心)　·　[备份与升级](docs/user-guide.md#第一次使用)

## 开发与授权

桌面端使用 Rust、Tauri、JavaScript 和 C#，视频处理用到 Python 和 FFmpeg。从源码运行需要先准备一个默认角色。[开发指南](docs/development.md) 里有构建命令、测试步骤和角色格式。遇到问题，欢迎[提交反馈](https://github.com/boluo7788/Huhu-Live/issues)。

程序和网页代码采用 [Apache-2.0](LICENSE)。呼呼的形象、动画和预览图[单独授权](ASSETS-LICENSE.md)，仅供个人非商业使用。商业项目请换成你有权使用的角色。

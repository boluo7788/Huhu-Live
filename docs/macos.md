# 呼呼的 Mac 使用指南

[English](macos.en.md) · [返回首页](../README.md)

目标系统为 macOS 13 及以上。Universal 安装包同时包含 Apple 芯片与 Intel 版本。日常陪伴、番茄钟、待办、提醒、换宠物和分享都在本机运行。仅制作新动作时需要额外工具。

## 第一次见面

1. 从[项目发布页](https://github.com/boluo7788/Huhu-Live/releases)获取同一版本的 `.dmg` 和 `.dmg.sha256`。如果只看到 Windows ZIP，请等待 Mac 体验版，勿改扩展名。
2. 在「终端」中核对文件。默认下载目录下应显示 `OK`，校验失败请停止安装。

```bash
cd ~/Downloads
shasum -a 256 -c Huhu-Live-0.2.0-macOS-Universal.dmg.sha256
```

3. 打开磁盘映像，将 **Huhu-Live** 拖入「应用程序」，推出磁盘映像，从「应用程序」打开呼呼。
4. 体验版采用本地临时签名，未经 Apple 开发者身份签名和公证。若系统提示无法验证开发者，请先确认下载来源与文件完整性。仅在你信任它时前往「系统设置 → 隐私与安全性」查看「仍要打开」。如提示含恶意软件、已损坏或受组织管理，请停止安装。无需关闭系统安全保护。[Apple 的说明](https://support.apple.com/zh-cn/102445)
5. 首次启动会复制内置宠物。猫咪出现后，右键或触控板双指轻点可打开随身菜单。菜单栏里的呼呼图标可以打开宠物之家、显示隐藏的猫咪、移回主屏或退出。关闭工坊窗口会继续保留桌宠。

## 换电脑和升级

- 在宠物之家导出 `.huhupet` 以分享成品。该包包含角色资料、姿态和成片，排除原始视频和参考照片。分享前请检查作者、描述和授权。
- `.huhuproject` 还会带上参考照片和收件箱中的视频，请妥善保管。两类文件都可以在宠物之家导入，新角色会单独保存。
- 升级前从菜单栏退出，用 Finder 的「前往文件夹」打开下方目录，备份整个文件夹，再替换应用程序。已有呼呼、个人宠物、设置和日程不会被首次初始化逻辑覆盖。不要把 Windows 整个程序目录粘贴过来。

```text
~/Library/Application Support/io.github.boluo7788.huhu-live
```

其中 `pets` 保存宠物，`exports` 保存导出文件，`work/removed` 保存移出的角色，`work/startup-error.log` 记录启动异常。反馈问题时请说明 macOS 版本、芯片、显示缩放和复现步骤，先隐去日志里的个人路径。

## 可选的动作工坊环境

普通用户可以跳过这一节。以下命令假定已安装 [Homebrew](https://brew.sh/zh-cn/)，只在本机配置 Python 和视频转码工具。最后一条命令应能找到 VP9 编码器。

```bash
brew install python@3.12 ffmpeg
DATA="$HOME/Library/Application Support/io.github.boluo7788.huhu-live"
PY="$(brew --prefix python@3.12)/bin/python3.12"
"$PY" -m venv "$DATA/components/creator"
"$DATA/components/creator/bin/python3" -m pip install numpy opencv-python-headless Pillow
ffmpeg -hide_banner -encoders | grep libvpx-vp9
```

回到动作工坊，检查制作环境后选择与动作要求时长匹配的 MP4。Windows 的离线组件 ZIP 仅适用于 Windows。Mac 使用带透明通道的 WebP 图集播放，包括原尺寸的提起动作。

## 在 Mac 上开发和打包

使用带图形桌面的 Mac、Xcode 命令行工具、当前稳定版 Rust、Python 3.12 和 Node.js。在项目根目录执行。自动构建见 [macOS 工作流](../.github/workflows/macos.yml)。

```bash
bash build/macos.sh
```

构建脚本会校验公开素材包，合并双架构，使用临时签名，挂载磁盘映像并以隔离目录启动两次。输出在 `release/`。每次打包使用新的临时目录。无需上传个人照片、开发者证书或私钥。

## 实机验收

- 浅色与深色桌面各播放一次提起、悬空和落地。检查毛发边缘、透明区域点击穿透及跨屏拖动。
- 检查菜单栏和右键菜单、全屏切换、休眠唤醒、专注倒计时和到点提醒。
- 切换双语，新增宠物，上传透明姿态，换回呼呼。重新打开后验证宠物与待办保留。
- 导出再导入宠物包，逐帧检查动作。配置创作环境后，用测试宠物验证视频导入与回退。

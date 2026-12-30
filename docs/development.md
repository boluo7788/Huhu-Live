# 开发指南

**简体中文** · [English](development.en.md) · [项目主页](../README.md)

## 快速开始

装好下文列出的依赖后，在仓库根目录打开 PowerShell。将示例路径换成你的透明 WebP 或已导出的 `.huhupet`。只在首次初始化角色时运行第一行。

```powershell
python -X utf8 build/seed.py "D:\Pets\cat.webp"
python -X utf8 build/release.py --compile-only
.\Huhu-Live.exe
```

## 工程结构

- native/src/main.rs 负责 Tauri 窗口、托盘、拖动和命令。pets.rs 按实例当前选择定位角色目录，管理制作组件，desktop.rs 管理提醒和桌面事件。当前每个程序目录只同时显示一只。
- native/Store.cs 处理本地包、导入校验、资料编辑、软移除和离线组件安装。角色包没有脚本入口。导入时生成新的 pet- 加 GUID 作为本机 ID，校验完成后才提交到 pets。路径只允许约定的媒体类型。
- ui/player.js 负责动态姿态、透明 WebM 与图集播放。ui/pet.js 是桌宠状态机。ui/house.js 负责角色面板、手动提示词出口 genPrompt 和创作交互。ui/studio.js 是工坊。ui/desk.js 与 planner.js 负责独立的效率工具。
- 工坊把原片写入当前宠物的 inbox。importer.py 仅读取当前进程传入的 HUHU_PET，在同一角色中生成素材并最后提交动作清单。自定义动作采用 x_ 前缀。脚本首次使用时只应对测试副本操作。
- 可扩展点是结构化角色资料和动作参数。目前手动生成只导出提示词和绿幕图。未来对接生成服务应通过单独的适配器消费相同输入，收到用户明确操作再提交任何照片。没有内置 API 密钥或默认联网任务。

## 语言与内容

ui/i18n.js 管理语言。静态界面使用相邻的 *-labels.js，动态文案使用 L(中文,英文)。ui/shots.js 的两套动作内容按编号对应 tools/shots.txt 和 tools/shots.en.txt。更改编号时一起更新。托盘和窗口标题由 set_language 同步，助手进程读取 HUHU_LANG。网页使用 site/language.js 与 ?lang=zh 或 ?lang=en，面板接收同样的语言参数。用户内容保留原文。

## 源码构建

需安装 Windows x64 Rust MSVC 工具链、Visual Studio C++ 构建工具、Windows SDK、.NET Framework 4.8、Python 3.10+。前端使用本地原生 JS。Rust 依赖用 Cargo.lock 固定。首次构建需要能访问依赖或本机已有 Cargo 缓存。

1. 在 Git 工作区或解压后的源码目录，准备透明 WebP 或已导出的 `.huhupet`。在源码目录运行 python -X utf8 build/seed.py 宠物包路径，也可提供一张自己的透明 WebP。不要将个人资料加入源码库。
2. 运行 python -X utf8 build/release.py --compile-only 生成程序和管理组件。检查 Huhu-Live.exe。公开源码包不含官方图标，首次构建使用系统通用占位图标，可自行提供 native/icons/icon.ico。
3. 制作环境可沿用 PATH 中的本机 Python。打包离线组件时使用干净的 Windows x64 Python 3.10，安装 numpy、opencv-python、Pillow。设置 HUHU_FFMPEG 指向完整 ffmpeg.exe，运行 python -X utf8 build/creator.py。校验值会写到 creator.sha256。Windows DLL 与第三方组件版本应在发行前另行审查。
4. 运行 python -X utf8 build/release.py 构建本地发行候选。仅重新打包已编译程序可用 --package-only。随包角色只读取 pets/huhu 当前清单。build/Setup.cs 通过资源内嵌便携版，用 --verify 新目录 做独立解压验证。
5. 先运行下方的快速检查。备好包含 31 个动作的测试宠物后运行 python -X utf8 tests/store.py。将组件解压到 work/test-creator 后可运行 python -X utf8 tests/creator.py。实际桌面冒烟测试另需 playwright-core、psutil，运行 node tests/desktop.cjs。测试会在 work 新建隔离副本。

## 快速检查

使用 Node.js 运行计时、播放和翻译检查。最后一行启动[本地试玩页](http://127.0.0.1:8080/)，修改网页后需重启预览。

```powershell
node tools/test_planner.cjs
node tools/test_playback.cjs
node tests/i18n.cjs
python -X utf8 build/web.py --serve
```

## 角色数据格式 v1

.huhupet 和 .huhuproject 是 ZIP 容器，使用斜线分隔的相对路径。根目录 manifest.json 有 schema、name、species、description、author、license、favorite、behavior、custom、quality。behavior.weights 是动作标识到 0–10 的映射。quality.default 是全局输出规格，对应动作键可以覆盖。自定义动作包含 id、title、seconds、story、route 和 trigger。标准动作见 tools/shots.txt，路线使用 A、B、C 两个字符分别表示起始和结束姿态。

poses/A.webp 必需，B.webp、C.webp、avatar.webp 可选。library 中每项动作的 JSON 与文件同名，包含 id、video、thumb、pages、size、frames、fps、checks、hash、exits 等。size 是图集每帧的尺寸。播放主片时应读取视频实际宽度。图集按每行四帧、每页最多十六帧排列。项目包另允许 references/ref-*.webp 和 inbox/*.mp4。包内无运行时脚本、绝对路径、个人提醒和全局设置。

## 皮肤开发

`ui/skins.js` 负责皮肤定义、颜色校验与图标。随身面板和计时器使用 `ui/skins.css`，宠物之家与工坊复用同一组颜色变量。系统外观变化通过事件同步。皮肤设置和日程一起保存，切换宠物时共用。

复制 [osmanthus.json](../examples/osmanthus.json) 即可制作配色。保留 version 1，id 使用 skin- 加 1 至 32 位小写英文字母、数字或连字符。name 与可选的 nameEn 最多 32 个字符。base 选 D（日系 16-bit）或 E（极简像素）。在 colors 中用 #RRGGBB 指定 paper 底色、ink 文字、pick 选中行、accent 主按钮和 onAccent 按钮文字。正文对底色、选中行及主按钮文字对按钮的对比度至少为 4.5 比 1。单文件上限 16 KB，可保存 12 个自定义皮肤。仅颜色和名称等声明式数据会生效。

使用安装了 playwright-core 和 Edge 的 Windows 环境运行 `node tests/skins.cjs` 与 `node tests/forms.cjs`。前者将真实渲染的菜单、时钟和设置截图保存在 work/skins。运行 `node tests/desktop.cjs` 验证已编译程序的跨窗口同步。

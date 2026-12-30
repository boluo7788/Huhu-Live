'use strict'
const langURL=new URL(location.href)
const requested=langURL.searchParams.get('lang')
let preferred
try{preferred=localStorage.getItem('huhu-demo-language')}catch{}
const language=[requested,preferred].find(v=>['en','zh'].includes(v)) || (/^zh/i.test(navigator.language)?'zh':'en')
try{localStorage.setItem('huhu-demo-language',language)}catch{}
function L(zh,en){return language==='en'?en:zh}
const picker=document.getElementById('switchLang')
picker.onclick=()=>{
 langURL.hash=location.hash
 langURL.searchParams.set('lang',L('en','zh'))
 location.assign(langURL.href)
}
if(language==='en'){
 document.documentElement.lang='en'
 picker.lang='zh-CN'
 picker.textContent='中文'
 const labels={
  "呼呼的草地 · Huhu-Live": "Huhu’s meadow · Huhu-Live",
  "点一点，把呼呼提起来，或者让它替你敲两行代码。免费开源的 Windows 和 macOS 桌面宠物。": "Meet Huhu, a desktop pet for Windows and macOS. Give the cat a pat, pick it up or get a little help with your code.",
  "项目导航": "Project links",
  "番茄钟与皮肤": "Timer & themes",
  "宠物工坊": "Pet studio",
  "使用说明": "Guide",
  "呼呼互动草地": "Play with Huhu",
  "你好，": "Hi, ",
  "我是": "I’m ",
  "呼呼": "Huhu",
  "住在你桌面上的银白小猫。": "A silver cat for your desktop.",
  "陪你计时、记待办，偶尔踩到键盘。": "I track time, tasks and the occasional stray keystroke.",
  "把呼呼带回桌面": "Get Huhu",
  "Windows x64 / macOS   ·   免费体验   ·   31 个动作": "Windows x64 / macOS   ·   Free preview   ·   31 actions",
  "试试把我拎起来！": "Try picking me up!",
  "摸摸呼呼，也可以按住拖动": "Click to pet Huhu or hold to drag",
  "蓝眼睛、粉鼻头的银白猫呼呼": "Huhu, a silver cat with blue eyes and a pink nose",
  "和呼呼互动": "Play with Huhu",
  "点一下，陪我玩": "Let’s play",
  "摸摸头": "Pet",
  "拎起来": "Pick up",
  "翻肚皮": "Roll over",
  "敲键盘": "Type",
  "打游戏": "Play",
  "随机": "Random",
  "01   /   随身面板": "01   /   Quick panel",
  "陪你专注": "Focus ",
  "一会儿": "with me",
  "挑一件小事，定个时间。计时开始后，点呼呼头顶的倒计时就能打开控制面板。": "Pick a small task and set a timer. Tap the countdown above Huhu for controls.",
  "选择试玩功能": "Choose a demo",
  "番茄钟": "Pomodoro",
  "选时长、休息和轮数": "Set time, breaks and rounds",
  "今日待办": "Today’s tasks",
  "从一条待办开始专注": "Start a timer from a task",
  "提醒我": "Reminders",
  "别忘了喝水，或者喂猫": "Drink water. Feed the cat.",
  "专注统计": "Focus stats",
  "查看近七天，导出今日记录": "See the week and export today",
  "切换面板皮肤": "Choose a theme",
  "经典 A": "Classic A",
  "极简 B": "Minimal B",
  "游戏 C": "Arcade C",
  "日系 16-bit": "16-bit Sky",
  "极简像素": "Soft Pixel",
  "黑白线条、条纹标题，像一台老电脑。": "Monochrome lines and a striped title bar, straight from an early desktop.",
  "试用呼呼的随身面板": "Try Huhu’s quick panel",
  "网页试玩数据在刷新或切换语言时清空。": "Demo data resets when you reload or change language.",
  "桌面版里，右键呼呼就能打开随身菜单。在「设置」里换皮肤，还能定时提醒你喝水、起身和放松眼睛。": "On desktop, right-click Huhu for the quick menu. Open Settings to switch themes and schedule water, stretch and eye breaks.",
  "02   /   桌面版实拍": "02   /   Desktop screenshots",
  "谁来陪你": "Who’s ",
  "值班？": "on duty?",
  "能养好几只，一次来一只。换班时，番茄钟接着走，待办也还在。": "Keep several pets and choose one at a time. Your timer and tasks stay with you.",
  "查看桌面版界面": "Explore the desktop app",
  "宠物之家": "Pet Home",
  "创作中心": "Studio",
  "在新标签页放大宠物之家截图": "Open Pet Home screenshot in a new tab",
  "宠物之家中收藏了呼呼与午睡的呼呼，当前由呼呼陪伴": "Pet Home with Huhu on duty and a sleeping Huhu waiting",
  "一张图，先住进来": "One image to move in",
  "在「宠物之家」新建角色，选一张透明背景的 PNG 或 WebP。": "In Pet Home, add a pet with a transparent PNG or WebP.",
  "起个名，调调性格。睡觉和悬空的姿势可以以后再补。": "Choose a name and personality. Add sleeping and dangling poses later.",
  "选中它，点「让它陪我」，就能换班。": "Select your pet and click Choose this pet to switch.",
  "做好了还可以导出": "Share your own creation as a",
  "分享自己的宠物。带私人原片的工程包留给自己。": "file. Keep project backups with personal originals private.",
  "在新标签页放大动作工坊截图": "Open Studio screenshot in a new tab",
  "创作中心的动作工坊展示悬空晃动的提示词、透明预览和导入选项": "Studio with a dangling pose prompt, a transparent preview and import options",
  "给它添个小动作": "Teach a new trick",
  "在动作工坊选一个动作，或者自己写一个。导出绿幕参考帧，复制提示词。": "Choose an action or write your own. Export the green keyframes and copy the prompt.",
  "用自己的视频工具生成绿幕 MP4，再单条或批量导入。": "Make a green-screen MP4 with your video tool. Import one clip or a batch.",
  "本地抠图后，换底色、放大或逐帧检查。满意了就让它在桌面上动起来。": "Check the local cutout on different backgrounds, zoom in and step through frames. Then play it on your desktop.",
  "制作视频需另备工具。呼呼自带 31 个动作，直接用就好。": "Making new videos requires separate tools. Huhu arrives with 31 actions ready to play.",
  "怎么让呼呼住进桌面？": "How do I bring Huhu home?",
  "Mac 用户请下载通用版 DMG。Windows 用户请在 GitHub 的 Releases 里找到 Windows x64 便携版 ZIP，完整解压到可写的新文件夹，双击": "For Mac, download the Universal DMG. On Windows, download the Windows x64 portable ZIP from GitHub Releases. Extract it to a new writable folder and double-click",
  "。需要 WebView2 和 .NET Framework 4.8。当前为公开体验版，程序尚未签名。请从": ". Requires WebView2 and .NET Framework 4.8. This public preview is unsigned. Use the",
  "官方发布页": "official release page",
  "下载，核对 SHA-256 校验值。": "and verify the SHA-256 checksum.",
  "右键呼呼可打开宠物之家。用透明 PNG 或 WebP 创建自己的宠物，想让它动起来，需要另外制作动作视频。使用桌宠无需注册，数据保存在本机。": "Right-click Huhu to open Pet Home. Add your pet with a transparent PNG or WebP. Animation requires your own clips. No account needed. Desktop data stays local.",
  "程序 Apache-2.0  ·": "Code under Apache-2.0  ·",
  "呼呼素材仅供个人非商业使用": "Huhu assets for personal, non-commercial use"
}
 const walk=document.createTreeWalker(document,NodeFilter.SHOW_TEXT)
 while(walk.nextNode()){
   const n=walk.currentNode,key=n.data.trim()
   if(Object.hasOwn(labels,key))n.data=n.data.replace(key,()=>labels[key])
 }
 for(const el of document.querySelectorAll('[title],[alt],[aria-label],[content]')){
  for(const attr of ['title','alt','aria-label','content']){
   const key=el.getAttribute(attr)
   if(key && Object.hasOwn(labels,key))el.setAttribute(attr,labels[key])
  }
 }
 for(const id of ['collection','workshop']){
  const el=document.querySelector('img[src="media/'+id+'.png"]')
  el.src=el.parentElement.href='media/'+id+'-en.png'
 }
}
const demoFrame=document.getElementById('desk')
demoFrame.src=demoFrame.dataset.src+'?lang='+language

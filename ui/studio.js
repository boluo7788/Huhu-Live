'use strict'
const stage=new Screen($('preview'))
let active=shots[0],lib={},busy=false,shown='first',cfg={},visible=[],follow=0
document.body.classList.toggle('app',native)
const tell=t=>{$('status').textContent=String(t);$('status').classList.remove('problem')}
function reportError(reason){
 tell(reason);$('status').classList.add('problem')
 $('status').scrollIntoView({block:'nearest'})
}
async function checkSource(file,shot){
 // Falling back to the importer also permits codecs the local webview cannot inspect.
 const src=URL.createObjectURL(file), v=document.createElement('video')
 try{
  const duration=await new Promise(resolve=>{
   const timeout=setTimeout(()=>resolve(NaN),4500)
   const done=n=>{clearTimeout(timeout);resolve(n)}
   v.onloadedmetadata=()=>done(v.duration)
   v.onerror=()=>done(NaN)
   v.preload='metadata';v.src=src
  })
  if(Number.isFinite(duration)&&Math.abs(duration-shot.seconds)>1.15)
   throw Error(shot.no+' '+shot.title+L(' 需要 '," needs ")+shot.seconds+L(' 秒，所选视频为 '," seconds. Selected duration ")+duration.toFixed(1)+L(' 秒。请重新选择。原有文件未更改。'," seconds. Choose another video. Existing files are unchanged."))
 }finally{v.removeAttribute('src');v.load();URL.revokeObjectURL(src)}
}
const op=op=>invoke('action',{op}).catch(tell)
const play=async id=>{await op('show');await emit('play',id)}
for(const group of new Set(shots.map(s=>s.group)))$('filter').add(new Option(group))
function list(){
 const query=$('search').value.trim().toLowerCase(),filter=$('filter').value
 visible=shots.filter(s=>(s.title+s.id+s.no+(catalogZH[+s.no-1]?.title||'')+(catalogEN[+s.no-1]?.[0]||'')).toLowerCase().includes(query)&&(filter===L('全部',"All")||s.group===filter||(filter===L('已就绪',"Ready")&&lib[s.id])||(filter===L('待制作',"To make")&&!lib[s.id])))
 const nr=shots.filter(s=>lib[s.id]).length
 $('count').textContent=native?nr+' / '+shots.length:L('31 份任务',"31 actions")
 $('progress').max=shots.length
 $('progress').value=native?nr:31
 $('nav').replaceChildren()
 for(const s of visible){
  const b=document.createElement('button'),ok=!!lib[s.id]
  const i=document.createElement('i'),tag=document.createElement('span')
  i.textContent=s.no;tag.textContent=ok?L('就绪',"Ready"):s.seconds+L(' 秒'," s");tag.className=ok?'ok':''
  b.append(i,document.createTextNode(s.title),tag)
  b.classList.toggle('active',s===active)
  b.onclick=()=>select(s)
  $('nav').append(b)
 }
 if(!visible.length)$('nav').textContent=L('没有匹配的动作',"No matching actions")
 $('prev').disabled=$('next').disabled=visible.length<2
}
function show(which,start=0){
 shown=which
 const s=active,meta=lib[s.id]
 if(which==='video'&&meta){
  $('state').textContent=meta.frames+L(' 帧'," frames")
 $('seek').value=start
  stage.onFrame=i=>{if(shown==='video')$('seek').value=i}
  stage.play(meta,false,()=>{if(shown==='video')show('first')},err=>{show('first');tell(L('预览失败 ',"Preview failed ")+err)},start).then(()=>{
  if(stage.video&&shown==='video'){
   const v=stage.video
   $('state').textContent=v.videoWidth+' px · '+meta.fps+' FPS'
   v.ontimeupdate=()=>{if(!v.paused)$('seek').value=Math.floor(v.currentTime*meta.fps)}
  }
 })
  $('toggle').textContent=L('查看首帧',"First frame")
 }else{
  const n=which==='first'?0:1
  stage.still(s.route[n])
  $('state').textContent=(n?L('尾帧',"Last"):L('首帧',"First"))+L(' · 静态示意'," · Still")
  $('toggle').textContent=meta?L('播放一次',"Play once"):n?L('查看首帧',"First frame"):L('查看尾帧',"Last frame")
 }
}
function select(s){
 if(!s)return
 previewZoom=1;$('zoom').textContent='1×';document.querySelector('.hero').style.setProperty('--zoom',1)
 active=s;list()
 $('tag').textContent='NO. '+s.no+'   /   '+s.group+(+s.no>27&&+s.no<=31?L(' · 配套片段'," · Linked clip"):'')
 $('title').textContent=s.title
 $('spec').innerHTML='<b class="duration">'+Number(s.seconds)+L(' 秒</b>　1:1　·　720p 以上　·　无声'," s</b>　1:1　·　720p+　·　Silent")
 $('prompt').value=promptFor(s)
 $('quality').value=member.profile.quality[s.id]?.mode||''
 $('undo').disabled=!member.rollback.includes(s.id)
 $('redo').disabled=!lib[s.id]
 $('inspect').hidden=!lib[s.id]
 $('seek').max=(lib[s.id]?.frames||1)-1
 $('seek').value=0
 $('target').textContent='inbox/'+s.no+'.mp4'
 for(const [i,key] of ['first','last'].entries()){
  const a=$(key),src=s.route[i]
  a.querySelector('img').src=stills[src].src
  a.querySelector('span').textContent=(i?L('尾帧',"Last"):L('首帧',"First"))+'\n'+pose[src]
  if(!native){a.href='../Seedance/'+s.no+'/'+(i?'2-last':'1-first')+'.png';a.target='_blank'}
  else a.onclick=()=>show(key)
 }
 const meta=lib[s.id]
 $('go').disabled=!meta&&!['sit','hang','curl','sleep','land','lift','wake'].includes(s.id)
 $('go').textContent=meta?L('在桌面播放',"Play on desktop"):L('桌面姿势预览',"Preview pose")
 $('go').textContent=$('go').disabled?L('等待视频',"No video"):$('go').textContent
 $('import').textContent=meta?L('重新导入',"Replace"):L('导入 ',"Import ")+s.seconds+L(' 秒 MP4'," s MP4")
 $('checks').textContent=meta?([meta.fps+' FPS',meta.frames+L(' 帧'," frames"),...meta.checks.map(localCheck)].join(' · ')):L('这里展示抠图效果。提交给 Seedance 时请用',"Preview with background removed. In Seedance use the green frames from folder ")+s.no+L(' 号文件夹中的绿色背景原图。',".")
 show('first')
 if(!busy)tell(native?L('单条导入可直接选原文件，批量导入请用两位数编号。',"Select a file directly or use two-digit filenames for batch imports."):L('点击首帧、尾帧可查看绿幕原图。桌面播放请打开 Huhu-Live.exe。',"Click a frame to see the green original. Run Huhu-Live.exe for desktop playback."))
}
function move(d){if(visible.length){select(visible[(visible.indexOf(active)+visible.length+d)%visible.length]);document.querySelector('nav .active')?.scrollIntoView({block:'nearest'})}}
$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1)
$('search').oninput=$('filter').onchange=()=>{list();if(!visible.includes(active)&&visible.length)select(visible[0])}
$('toggle').onclick=()=>show(lib[active.id]?(shown==='video'?'first':'video'):(shown==='first'?'last':'first'))
$('color').onclick=()=>cycleBackground()
$('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText($('prompt').value)}
 catch{$('prompt').select();if(!document.execCommand('copy'))return tell(L('已选中提示词，按 Ctrl+C 复制',"Prompt selected. Press Ctrl+C to copy."))}
 tell(L('已复制 ',"Copied ")+active.no+' · '+active.title+L(' 的完整提示词'," prompt"))
}
$('jobs').onclick=()=>$('guide').showModal()
$('guide').querySelector('button').onclick=()=>$('guide').close()
$('folder').onclick=()=>guard(exportFrames)
$('inbox').onclick=()=>op('inbox')
$('go').onclick=()=>play(active.id)
$('refresh').onclick=async()=>{await refresh();emit('refresh');tell(L('已重新读取本地动作库',"Library reloaded"))}
$('settings').onclick=async()=>{
 cfg=await invoke('config')
 for(const k of ['size','sleep','interval'])$(k).value=cfg[k]
 for(const k of ['auto','pin','startQuiet','fullscreen'])$(k).checked=cfg[k]
 $('energy').value=cfg.energy||'quality';$('size').oninput();$('options').showModal()
}
$('size').oninput=()=>$('pixels').textContent=$('size').value+' px'
$('save').onclick=async()=>{
 for(const k of ['size','sleep','interval']){
  if(!$(k).reportValidity()||!$(k).value)return
  cfg[k]=Number($(k).value)
 }
 for(const k of ['pin','auto'])cfg[k]=$(k).checked
 cfg.energy=$('energy').value;await invoke('save',{data:cfg});$('options').close();tell(L('已保存到本机',"Saved locally"))
}
$('home').onclick=()=>op('reset');$('hide').onclick=()=>op('hide');$('show').onclick=()=>op('show')
$('import').onclick=()=>$('file').click()
$('file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 e.target.value=''
 if(file.size>250*1024*1024)return tell(L('文件大于 250 MB，请使用 inbox 批量导入',"Over 250 MB. Use a batch import from inbox."))
 await ingest(active.id,file)
}
$('batch').onclick=()=>ingest('all')
async function refresh(){
 lib=await invoke('catalog')||{}
 select(active)
}
async function ingest(id,file){
 if(busy)return
 busy=$('import').disabled=$('batch').disabled=true
 try{
  if(!await needCreator())return
  tell(L('正在读取本地视频…',"Reading local video…"))
  if(file){
   await checkSource(file,find(id))
   await invoke('upload',new Uint8Array(await file.arrayBuffer()),{headers:{'x-action':id}})
  }
  const result=await invoke('process',{id})
  family=await invoke('household');member=family.items.find(v=>v.key===family.active);await refresh();tell(result)
 }catch(err){reportError(err.message||err)}
 finally{busy=$('import').disabled=$('batch').disabled=false}
}
if(native){
 const sync=s=>{
   Skins.apply(document.body,Skins.current(s,false))
   $('timer').textContent=s.timer?(s.timer.paused?L('继续计时',"Resume"):s.timer.phase==='break'?L('休息中',"On break"):L('专注中',"Focusing")):L('开始专注',"Focus")
 }
 $('timer').onclick=()=>op('focus')
 $('daily').onclick=()=>op('menu')
 $('looks').onclick=()=>{$('options').close();op('options')}
 listen('advanced',()=>{if(!$('options').open)$('settings').click()})
 listen('agenda-update',sync)
 emit('agenda-request',true)
 const stopPreview=()=>{if(shown==='video')show('first')}
 listen('workshop-hidden',stopPreview)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopPreview()})
 $('mode').textContent=L('仅本机',"Offline")
 listen('pet-error',reason=>reportError(L('呼呼启动异常，',"Could not start Huhu. ")+reason))
 listen('progress',tell)
 listen('refresh',()=>{if(!busy)refresh()})
 window.addEventListener('focus',async()=>{
  if(member&&!editing&&!busy&&!document.body.classList.contains("atHome")){const newer=await invoke('catalog');if(JSON.stringify(lib)!==JSON.stringify(newer)){lib=newer;select(active);emit('refresh')}}
 })
}
init.then(startHome).catch(err=>notify(String(err)))

if($('cancel-settings'))$('cancel-settings').onclick=()=>$('options').close()

$('language').onclick=()=>{
 if(busy||editing)return tell(L('请等待当前操作完成','Please wait for the current operation.'))
 Locale.switchLanguage()
}
if(native)invoke('set_language',{english:Locale.english}).catch(reportError)
function localCheck(msg){
 if(!Locale.english)return String(msg)
  .replace(/Touches edge in (\d+) frames/,'触边 $1 帧')
  .replace('Keyframes differ from reference positions','首尾与参考图位置偏差较大')
  .replace('Very little motion detected','动作幅度很小，请检查')
  .replace(/Source (\d+×\d+)\. Try 720p or higher\./,'原视频仅 $1，建议使用 720p 以上素材')
 return String(msg).replace(/触边 (\d+) 帧/,'Touches edge in $1 frames')
  .replace('首尾与参考图位置偏差较大','Keyframes differ from reference positions')
  .replace('动作幅度很小，请检查','Very little motion detected')
  .replace(/原视频仅 (\d+×\d+)，建议使用 720p 以上素材/,'Source $1. Try 720p or higher.')
}

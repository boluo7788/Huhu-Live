function localId(){
 if(crypto.randomUUID)return crypto.randomUUID()
 return Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
}
'use strict'
let selected='',noticeTimer,avatars=[],houseEpoch=0,previewZoom=1,editing=false
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const button=(action,title,cls='')=>'<button type="button" class="'+cls+'" data-do="'+action+'">'+title+'</button>'
const input=(id,title,value='',limit=32)=>'<label>'+title+'<input id="'+id+'" maxlength="'+limit+'" value="'+esc(value)+'"></label>'
function notify(msg){
 const out=$('toast');out.hidden=false;out.textContent=String(msg);clearTimeout(noticeTimer)
 noticeTimer=setTimeout(()=>out.hidden=true,5500)
}
async function guard(fn){try{await fn()}catch(e){if($('edit').open&&$('modalError'))$('modalError').textContent=String(e);else notify(e)}}
function modal(title,body,action,ok=L('保存',"Save")){
 const el=$('edit');if(el.open)el.close()
 el.innerHTML='<div class="between"><h2>'+title+L('</h2><button id="dismiss" aria-label="关闭">×</button></div><div class="fields">',"</h2><button id=\"dismiss\" aria-label=\"Close\">×</button></div><div class=\"fields\">")+body+'</div><div id="modalError" role="alert"></div>'+(action?'<button class="accent" id="confirm">'+ok+'</button>':'')
 $('dismiss').onclick=()=>el.close()
 if(action)$('confirm').onclick=()=>guard(async()=>{
  const b=$('confirm');b.disabled=true
  try{await action();if($('confirm')===b)el.close()}finally{b.disabled=false}
 })
 el.showModal()
}
function publicProfile(m){
 if(!Locale.english || m.author!=='Huhu-Live') return m
 return {...m,name:m.name==='呼呼'?'Huhu':m.name,species:m.species==='猫'?'Cat':m.species,
 description:m.description==='蓝眼银白短毛猫，圆脸、粉色小鼻、浅银额纹和灰尾尖'?'A round-faced silver-white shorthair with blue eyes, a small pink nose, faint silver forehead stripes and a gray tail tip.':m.description}
}
const genPrompt=(profile,s)=>{
 const m=publicProfile(profile)
 if(Locale.english)return ['Fixed camera, single shot, square format, evenly lit solid green background. No shadows, text or watermark. Same subject throughout ('+m.species+').',m.description,'Keep face, colors, proportions and limbs consistent.',s.story,'Keep the full body in frame with space around ears and tail. Duration '+s.seconds+' seconds. Match the first and last poses precisely, from '+pose[s.route[0]]+' to '+pose[s.route[1]]+'. Silent.'].join(' ')
 return ['固定机位，单镜头，正方形，均匀纯绿背景，无阴影、文字和水印。主体是同一只'+m.species+'。',m.description,'保持脸部特征、颜色、身体比例和四肢一致。',s.story,'全身留白，耳朵和尾部不出画。总时长 '+s.seconds+' 秒。从'+pose[s.route[0]]+'过渡到'+pose[s.route[1]]+'，首尾姿势精准对齐，无声。'].join('')
}
// External generators can consume this local request without reading user files.
const generationRequest=(profile,shot)=>({version:1,kind:'image-to-video',seconds:Number(shot.seconds),poses:[...shot.route],aspect:'1:1',prompt:genPrompt(profile,shot)})
const promptFor=s=>generationRequest(member.profile,s).prompt
function current(){return family.items.find(p=>p.key===selected)||member}
async function syncActor(){
 stage.stop();stage.cache.clear();init=loadActor();await init
 lib=await invoke('catalog')||{}
 active=find(active.id)||shots[0]
 $('filter').options.length=3
 for(const g of new Set(shots.map(s=>s.group)))$('filter').add(new Option(g))
 select(active)
}
async function managePet(op,data={},refresh=true){
 if(busy||editing)throw Error(L('请等待当前操作完成',"Wait for this operation to finish."))
 editing=true
 try{
  const msg=await invoke('manage',{op,data})
  if(msg==='取消')return
  if(refresh){
   await syncActor()
   if(['select','create','remove'].includes(op))selected=family.active
   if(document.body.classList.contains('atHome'))await drawHome()
  }
  if(msg)notify(msg)
  return msg
 }finally{editing=false}
}
function goHome(){
 document.body.classList.add('atHome');$('house').hidden=false;stage.stop()
 selected=family.active;return drawHome()
}
async function workshop(){
 if(current().key!==family.active)await managePet('select',{key:selected})
 $('house').hidden=true;document.body.classList.remove('atHome')
 $('search').value='';$('filter').value=L('全部',"All");select(active)
}
async function drawHome(){
 const n=++houseEpoch
 avatars.forEach(url=>URL.revokeObjectURL(url));avatars=[]
 const p=current(),m=publicProfile(p.profile),isActive=p.key===family.active
 const list=[...family.items].sort((a,b)=>Number(!!b.profile.favorite)-Number(!!a.profile.favorite)||a.profile.name.localeCompare(b.profile.name))
 $('house').innerHTML=L('<div class="roster"><div class="between"><h2>我的宠物</h2><small>',"<div class=\"roster\"><div class=\"between\"><h2>My pets</h2><small>")+list.length+L(' 位</small></div>'," pets</small></div>")+
 list.map(v=>'<button data-do="view:'+v.key+'" class="petCard '+(p.key===v.key?'chosen':'')+'"><img data-avatar="'+v.key+'"><span>'+esc(publicProfile(v.profile).name)+'<small>'+(v.key===family.active?L('● 陪伴中',"● Active"):v.count+L(' 个动作'," actions"))+'</small></span>'+(v.profile.favorite?'★':'')+'</button>').join('')+
 button('new',L('＋ 创建宠物',"＋ Add a pet"),'addPet')+button('template',L('从选中角色复制配置',"Copy selected settings"))+button('import',L('导入宠物包 / 工程',"Import pet / project"))+'</div>'+
 '<div class="detail"><div class="between"><small>COMPANIONS  /  '+(p.key==='huhu'?L('01  ·  默认伙伴',"01  ·  Default pet"):L('LOCAL  ·  本机伙伴',"LOCAL  ·  Local pet"))+'</small>'+button('star',m.favorite?L('★ 已收藏',"★ Favorite"):L('☆ 收藏',"☆ Favorite"))+'</div>'+
 '<div class="showcase"><div class="portrait"><img data-avatar="'+p.key+'" data-pose="A"></div><div class="identity"><small>'+esc(m.species)+' &nbsp; / &nbsp; '+(isActive?L('正在陪伴你',"Active"):L('可以切换',"Available"))+'</small><h1>'+esc(m.name)+'</h1><p>'+esc(m.description||L('还没有填写外观特征',"No description yet"))+'</p><div class="meter"><b>'+p.count+'</b> / '+(31+m.custom.length)+L(' 个动作 · '," actions · ")+p.poses.filter(s=>/^[ABC]/.test(s)).length+L(' 个姿态</div><progress max="'," poses</div><progress max=\"")+(31+m.custom.length)+'" value="'+p.count+'"></progress><div class="bar">'+(isActive?button('interact',L('随机互动',"Random action"),'accent'):button('select',L('让它陪我',"Choose this pet"),'accent'))+button('profile',L('编辑资料',"Edit profile"))+'</div></div></div>'+
 '<div class="bar primary">'+button('behavior',L('性格与动作',"Behavior"))+button('photos',L('参考与姿态',"Photos & poses"))+button('work',L('进入创作中心 →',"Open Studio →"))+'</div>'+
 '<div class="bar foot">'+button('share',L('导出宠物包',"Export pet"))+button('project',L('备份工程',"Back up project"))+button('out',L('导出目录 ↗',"Exports ↗"))+'<div class="grow"></div>'+(p.key!=='huhu'?button('remove',L('移除',"Remove")):button('select',L('回到呼呼',"Choose Huhu")))+'</div></div>'
 await Promise.all([...$('house').querySelectorAll('img')].map(async el=>{
  const key=el.dataset.avatar,item=list.find(v=>v.key===key)
  const url=await portrait(key,!el.dataset.pose&&item.poses.includes('avatar.webp')?'avatar.webp':'A.webp')
  if(n!==houseEpoch){URL.revokeObjectURL(url);return}
  avatars.push(url);el.src=url
 }))
}
async function webp(file,transparent=false){
 if(!file||!/^image\/(png|jpeg|webp)$/.test(file.type)||file.size>20*1024*1024)throw Error(L('请选择 20 MB 以内的 PNG、JPG 或 WebP',"Choose a PNG, JPG or WebP up to 20 MB."))
 const img=await createImageBitmap(file)
 const c=document.createElement('canvas'),side=Math.min(1536,Math.max(img.width,img.height))
 c.width=c.height=side
 const g=c.getContext('2d'),scale=side/Math.max(img.width,img.height),w=img.width*scale,h=img.height*scale
 g.drawImage(img,(side-w)/2,(side-h)/2,w,h);img.close()
 if(transparent){
  const a=g.getImageData(0,0,side,side).data
  let empty=0,full=0
  for(let i=3;i<a.length;i+=4){if(a[i]<10)empty++;if(a[i]>100)full++}
  if(empty<side*side*.01||full<100)throw Error(L('请使用已去背景、有透明区域的角色图',"Use a cutout with a transparent background."))
 }
 return c.toDataURL('image/webp',.98).split(',')[1]
}
function role(create,template=false){
 const p=current(),old=p.profile,display=publicProfile(old)
 const m=create?{schema:1,name:'',species:template?display.species:L('猫',"Cat"),description:'',author:'',license:'',custom:template?old.custom:[],behavior:template?old.behavior:{weights:{},activity:'normal',interaction:'normal'},quality:template?old.quality:{},favorite:false}:structuredClone(display)
 modal(create?L('创建宠物',"Add a pet"):L('编辑资料',"Edit profile"),input('petName',L('昵称',"Name"),m.name)+input('species',L('物种',"Species"),m.species)+
 L('<label>外观特征<textarea id="identity" maxlength="1200" placeholder="毛色、眼睛、花纹、体型">',"<label>Appearance<textarea id=\"identity\" maxlength=\"1200\" placeholder=\"Coat, eyes, markings and build\">")+esc(m.description)+'</textarea></label>'+
 input('author',L('作者',"Creator"),m.author,100)+input('license',L('素材授权说明',"Asset terms"),m.license,500)+
 (create?L('<label>透明角色图 A<input id="portrait" type="file" accept="image/png,image/webp"></label><small>先用一张透明图开始。未制作的姿态沿用这张图，之后可在参考与姿态里补全。</small>',"<label>Transparent pose A<input id=\"portrait\" type=\"file\" accept=\"image/png,image/webp\"></label><small>Start with one transparent image. It fills in for missing poses until you add more in Photos & poses.</small>"):''),async()=>{
  m.name=$('petName').value.trim();m.species=$('species').value.trim();m.description=$('identity').value.trim();m.author=$('author').value.trim();m.license=$('license').value.trim()
  if(!m.name||!m.species)throw Error(L('请填写昵称和物种',"Enter a name and species."))
  if(create){const image=await webp($('portrait').files[0],true);await managePet('create',{profile:m,image});notify(L('已创建。可在「参考与姿态」补充照片，再进入创作中心制作动作。',"Pet added. Add references in Photos & poses, then make actions in Studio."))}
  else {
   for(const k of ['name','species','description'])if(m[k]===display[k])m[k]=old[k]
   await managePet('edit',{key:p.key,profile:m})
  }
 },create?L('创建并陪伴',"Add and select"):L('保存',"Save"))
}
function options(values,selected){return Object.entries(values).map(([k,v])=>'<option value="'+esc(k)+'" '+(selected===k?'selected':'')+'>'+esc(v)+'</option>').join('')}
function behaviorEditor(){
 const p=current(),m=structuredClone(p.profile),b=m.behavior
 modal(L('性格与动作',"Behavior"),L('<label>活跃程度<select id="activity">',"<label>Activity<select id=\"activity\">")+options({normal:L('日常',"Everyday"),calm:L('安静 · 间隔加倍',"Calm · double interval"),active:L('活泼 · 间隔缩短',"Lively · shorter interval")},b.activity)+L('</select></label><label>点击反应<select id="touch">',"</select></label><label>On click<select id=\"touch\">")+options({normal:L('依位置互动',"React to click location"),quiet:L('只显示爱心',"Heart only"),friendly:L('优先亲近动作',"Prefer affectionate actions")},b.interaction)+L('</select></label><small>自主动作权重 0 到 10。0 表示不随机选择，仍可手动点播。</small>',"</select></label><small>Autoplay weights range from 0 to 10. Set 0 for manual playback only.</small>")+
 defaults.concat(m.custom).filter(s=>s.route==='AA'&&s.id!=='sit').map(s=>'<label>'+esc(s.title)+'<input type="number" min="0" max="10" data-weight="'+esc(s.id)+'" value="'+Number(b.weights[s.id]??3)+'"></label>').join(''),async()=>{
  b.activity=$('activity').value;b.interaction=$('touch').value
  for(const e of document.querySelectorAll('[data-weight]')){if(!e.checkValidity())throw Error(L('请填写 0 至 10 的整数',"Enter an integer from 0 to 10."));b.weights[e.dataset.weight]=+e.value}
  await managePet('edit',{key:p.key,profile:m})
 })
}
function photoEditor(){
 const p=current(),m=p.profile,urls=[]
 modal(L('参考与姿态',"Photos & poses"),L('<label>上传类型<select id="kind">',"<label>Image type<select id=\"kind\">")+options({ref:L('多角度参考照片',"Reference photos"),avatar:L('头像',"Avatar"),A:L('A · 端坐透明图',"A · Sitting cutout"),B:L('B · 睡眠透明图',"B · Sleeping cutout"),C:L('C · 悬空透明图',"C · Dangling cutout")},'ref')+L('</select></label><input id="pics" type="file" multiple accept="image/png,image/jpeg,image/webp"><small>参考图仅留在创作工程。选择外部 AI 工具时，请自行上传多个视角，按下方提示生成透明姿态图，再分别导入。</small><div id="gallery"></div><textarea readonly id="character">',"</select></label><input id=\"pics\" type=\"file\" multiple accept=\"image/png,image/jpeg,image/webp\"><small>References stay in your project. If using an external AI tool, upload several angles yourself, use the prompt below and import each pose separately.</small><div id=\"gallery\"></div><textarea readonly id=\"character\">")+esc(characterPrompt(m))+'</textarea>'+button('copyRole',L('复制角色提示词',"Copy character prompt")),async()=>{
  const files=[...$('pics').files],kind=$('kind').value
  if(!files.length)throw Error(L('请先选择图片',"Select images first."))
  if(kind!=='ref'&&files.length!==1)throw Error(L('每个姿态只选择一张',"Select one image per pose."))
  for(const file of files)await managePet('photo',{key:p.key,name:kind==='ref'?'ref-'+localId():kind,image:await webp(file,['A','B','C'].includes(kind))},false)
  await syncActor();await drawHome()
 },L('保存图片',"Save images"))
 $('edit').onclose=()=>urls.forEach(url=>URL.revokeObjectURL(url))
 for(const name of p.poses.concat(p.refs).filter(s=>s.endsWith('.webp'))){
  const img=document.createElement('img');img.title=name
  portrait(p.key,name).then(url=>{urls.push(url);img.src=url})
  const box=document.createElement('div');box.append(img)
  if(name.startsWith('ref-')){
   const b=document.createElement('button');b.textContent=L('移出',"Remove")
   b.onclick=()=>guard(async()=>{await managePet('forget',{key:p.key,name});box.remove()});box.append(b)
  }else box.append(name.replace('.webp',''))
  $('gallery').append(box)
 }
}
function newAction(){
 const p=member
 modal(L('自定义动作',"Custom action"),input('actName',L('名称',"Name"))+L('<label>时长（秒）<input id="seconds" type="number" min="1" max="30" value="5"></label><label>触发<select id="trigger"><option value="auto">随机与手动</option><option value="touch">点击宠物</option><option value="manual">仅手动</option></select></label><label>动作描述<textarea id="story" maxlength="1200"></textarea></label>',"<label>Seconds<input id=\"seconds\" type=\"number\" min=\"1\" max=\"30\" value=\"5\"></label><label>Trigger<select id=\"trigger\"><option value=\"auto\">Random and manual</option><option value=\"touch\">Click pet</option><option value=\"manual\">Manual only</option></select></label><label>Action description<textarea id=\"story\" maxlength=\"1200\"></textarea></label>"),async()=>{
  const m=structuredClone(p.profile),id='x_'+localId().slice(0,8)
  const a={id,title:$('actName').value.trim(),trigger:$('trigger').value,seconds:Number($('seconds').value),route:'AA',story:$('story').value.trim()}
  if(!a.title||!a.story||!$('seconds').checkValidity())throw Error(L('请填写完整名称、时长和动作描述',"Enter a name, duration and description."))
  if(a.trigger==='touch')for(const c of m.custom)if(c.trigger==='touch')c.trigger='manual'
  m.custom.push(a);m.behavior.weights[id]=a.trigger==='auto'?3:0
  await managePet('edit',{key:p.key,profile:m})
  if(!$('filter').querySelector(L('[value="自定义"]',"[value=\"Custom\"]")))$('filter').add(new Option(L('自定义',"Custom"),L('自定义',"Custom")))
  $('filter').value=L('全部',"All");$('search').value='';select(find(id));document.querySelector('nav .active')?.scrollIntoView()
 })
}
function qualityDialog(){
 const p=member,q=p.profile.quality[active.id]||{},global=p.profile.quality.default||{}
 const modes={hd:L('高清 640 · 24 FPS',"HD 640 · 24 fps"),native:L('原画 · 原尺寸',"Original dimensions"),eco:L('高清主片 + 节能副本',"HD + Eco copy"),custom:L('自定义',"Custom")}
 modal(L('导入与转码',"Import and encoding"),L('<label>全局默认<select id="defaultMode">',"<label>Default<select id=\"defaultMode\">")+options(modes,global.mode||'hd')+L('</select></label><label>当前动作<select id="clipMode">',"</select></label><label>This action<select id=\"clipMode\">")+options({'':L('跟随全局',"Use default"),...modes},$('quality').value)+L('</select></label><small>自定义参数只应用于选为自定义的项。原画模式保留正方形原片（最大 1920）。修改设置后重新导入或点重做才会更新成片。</small><label>边长<select id="px">',"</select></label><small>Custom settings affect Custom clips only. Original keeps square video up to 1920 px. Import again or use Redo to apply changes.</small><label>Side length<select id=\"px\">")+options({'384':'384','640':'640','720':'720','960':'960','1280':'1280'},String(q.size||global.size||640))+L('</select></label><label>帧率<select id="fps">',"</select></label><label>Frame rate<select id=\"fps\">")+options({'12':'12','24':'24','30':'30'},String(q.fps||global.fps||24))+L('</select></label><label>编码质量<select id="crf">',"</select></label><label>Quality<select id=\"crf\">")+options({'12':L('精细',"Fine"),'16':L('均衡',"Balanced"),'24':L('小文件',"Compact")},String(q.crf||global.crf||16))+'</select></label>',async()=>{
  const m=structuredClone(p.profile)
  const value=mode=>mode==='custom'?{mode,size:+$('px').value,fps:+$('fps').value,crf:+$('crf').value}:{mode}
  m.quality.default=value($('defaultMode').value)
  if($('clipMode').value)m.quality[active.id]=value($('clipMode').value)
  else delete m.quality[active.id]
  await managePet('edit',{key:p.key,profile:m})
 })
}
async function needCreator(show=false){
 const info=await invoke('environment')
 if(info.mac){
  if(show||!info.ready)modal(L('制作环境','Creation tools'),info.ready?
   L('本机 Python、OpenCV 和 FFmpeg 已就绪。','Python, OpenCV and FFmpeg are ready.'):
   L('日常使用无需安装组件。导入视频需要安装 Mac 创作环境，请参阅项目里的《macOS 使用指南》。','Only video imports require extra tools. See the macOS guide in the repository to set up Python and FFmpeg.'),null)
  return info.ready
 }
 if(show||!info.ready)modal(L('制作环境',"Tools"),'<p>'+(info.ready?(info.offline?L('已启用离线创作组件',"Offline tools enabled"):L('本机已有可用的 Python、OpenCV 和 FFmpeg',"Python, OpenCV and FFmpeg are available")):L('暂未检测到可用的制作环境',"Creation tools not detected"))+L('</p><p>日常陪伴、切换和分享宠物无需安装。转码时可选择同版本的 Huhu-Creator-Tools.zip。</p>',"</p><p>No extra tools are needed to use, switch or share pets. For encoding, select the matching Huhu-Creator-Tools.zip if available.</p>"),info.offline?null:async()=>{await managePet('install',{},false)},L('选择离线组件',"Choose offline tools"))
 return info.ready
}
function cycleBackground(){
 const box=document.querySelector('.hero')
 const i=(Number(box.dataset.bg||0)+1)%3;box.dataset.bg=i
}
async function exportFrames(){
 for(const [i,k] of [...active.route].entries()){
  const c=document.createElement('canvas'),img=stills[k]
  c.width=c.height=img.naturalWidth;const g=c.getContext('2d')
  g.fillStyle='#00cc30';g.fillRect(0,0,c.width,c.height);g.drawImage(img,0,0)
  const a=document.createElement('a');a.href=c.toDataURL();a.download=active.no+(i?'-last.png':'-first.png');a.click();await wait(400)
 }
 tell(L('已请求保存两张绿幕参考图，请检查下载目录。',"Check Downloads for two green keyframes."))
}
async function seekBy(offset){
 const m=lib[active.id];if(!m)return
 const i=Math.min(m.frames-1,Math.max(0,Number($('seek').value)+offset))
 if(!stage.video&&!macDesktop){shown='video';await stage.play(m,false,()=>show('first'),tell)}
 if(stage.video){stage.video.pause();stage.video.currentTime=(i+.3)/m.fps}
 else{
  stage.stop()
  const s=await stage.sheet(m.pages[i>>4])
  stage.paint(s,i%4*m.size,Math.floor(i/4)%4*m.size,m.size,m.size)
 }
 $('seek').value=i;$('state').textContent=(i+1)+' / '+m.frames
 $('toggle').textContent=L('继续',"Resume");shown='paused'
}
async function homeAction(action){
 const [opName,arg]=action.split(':'),p=current(),key=p.key
 switch(opName){
  case 'view':selected=arg;return drawHome()
  case 'new':return role(true)
  case 'template':return role(true,true)
  case 'profile':return role(false)
  case 'star':return managePet('edit',{key,profile:{...p.profile,favorite:!p.profile.favorite}})
  case 'photos':return photoEditor()
  case 'copyRole':await navigator.clipboard.writeText($('character').value);$('modalError').textContent=L('已复制',"Copied");return
  case 'behavior':return behaviorEditor()
  case 'work':return workshop()
  case 'interact':return play('random')
  case 'out':return op('out')
  case 'remove':return modal(L('移除 ',"Remove ")+esc(publicProfile(p.profile).name),L('角色将移到本机回收目录。个人待办和提醒会保留。',"This pet will move to the local recovery folder. Tasks and reminders will stay."),()=>managePet('remove',{key}),L('确认移除',"Remove pet"))
  case 'project':case 'share':return modal(opName==='project'?L('私人创作工程',"Private project"):L('分享成品',"Share pet"),'<p>'+(opName==='project'?L('包含参考照片、原片和成品，仅供私人备份。',"Includes reference photos, originals and finished clips. Keep this backup private."):L('包含角色资料、署名、说明、动作与成品。不包含参考照片、收件箱和个人数据。',"Includes the profile, credits, terms and finished actions. Excludes references, inbox and personal organizer data."))+L('</p><p>文件保存在 exports 目录。</p>',"</p><p>Files are saved in exports.</p>"),async()=>{await managePet(opName,{key},false);await op('out')},L('确认导出',"Export"))
  case 'select':case 'import':return managePet(opName,{key})
 }
}
async function startHome(){
 lib=await invoke('catalog');select(active)
 document.addEventListener('click',e=>{const b=e.target.closest('button[data-do]');if(b)guard(()=>homeAction(b.dataset.do))})
 $('houseBtn').onclick=()=>guard(goHome);$('workBtn').onclick=()=>guard(workshop)
 $('custom').onclick=newAction;$('env').onclick=()=>guard(()=>needCreator(true))
 $('qualityApply').onclick=qualityDialog
 $('redo').onclick=()=>ingest(active.id)
 $('undo').onclick=()=>guard(()=>managePet('rollback',{id:active.id,key:member.key}))
 $('stepNext').onclick=()=>guard(()=>seekBy(1));$('stepBack').onclick=()=>guard(()=>seekBy(-1));$('seek').oninput=()=>guard(()=>seekBy(0))
 $('zoom').onclick=()=>{
  previewZoom=previewZoom===1?2:1
  document.querySelector('.hero').style.setProperty('--zoom',previewZoom)
  $('zoom').textContent=previewZoom+'×'
 }
 const hero=document.querySelector('.hero')
 hero.onpointermove=e=>{const r=hero.getBoundingClientRect();hero.style.setProperty('--center',((e.clientX-r.x)/r.width*100)+'% '+((e.clientY-r.y)/r.height*100)+'%')}
 $('toggle').onclick=()=>{if(shown==='paused'&&macDesktop){show('video',Number($('seek').value))}else if(shown==='paused'&&stage.video){shown='video';stage.video.play();$('toggle').textContent=L('查看首帧',"First frame")}else show(lib[active.id]?(shown==='video'?'first':'video'):(shown==='first'?'last':'first'))}
 await listen('navigate',v=>guard(v==='studio'?workshop:goHome))
 await goHome()
}

function characterPrompt(profile){
 const m=publicProfile(profile)
 return L('参考同一只'+m.species+'的多张照片，统一外观特征。'+m.description+'。输出三张正方形透明背景的全身独立图片，姿势依次为端坐、蜷睡、悬空。保持头部大小、花纹、毛色一致，身体完整，四周留白。',
 'Use several photos of the same '+m.species+' as references. '+m.description+' Create three separate square, transparent, full-body images showing sitting, curled asleep and dangling poses. Keep head size, markings and coat consistent. Leave space on all sides.')
}

'use strict'
const {invoke}=window.__TAURI__.core
const {listen,emit}=window.__TAURI__.event
const $=id=>document.getElementById(id), P=Planner
const panel=$('panel')
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
let s,page='',draft='',task='',pref=0,rest=0,rounds=1,delay=30,ticker=0,visible=true,selected='',rev=0,busy=false
const op=name=>invoke('action',{op:name})
let huhuActive=true
const systemDark=matchMedia('(prefers-color-scheme: dark)')
const activeSkin=()=>Skins.current(s,systemDark.matches)
let skin,picking=false
const icon=(n,w=21)=>Skins.spriteFor(skin,n,w)
function skinPicker(){
 const all=Skins.list(s)
 const choices=(name,id)=>'<select id="'+name+'">'+all.map(v=>'<option value="'+v.id+'" '+(id===v.id?'selected':'')+'>'+esc(Skins.label(v))+'</option>').join('')+'</select>'
 const card=v=>{
  const name=esc(Skins.label(v)),{paper,ink,pick,accent}=v.colors
  const active=skin.id===v.id
  const sample='<i class="sample" data-base="'+v.base+'" aria-hidden="true" style="--paper:'+paper+';--text:'+ink+';--pick:'+pick+';--mark:'+accent+'">'+
    (v.base==='D'?Skins.sky():'')+'<i>'+Skins.spriteFor(v,v.base==='C'?'kitty':'tomato',12)+'<b></b></i><i><b></b></i></i>'
  return '<button type="button" class="skin-card" data-a="theme:'+v.id+'" aria-pressed="'+active+'" title="'+name+'">'+sample+'<span>'+name+'</span></button>'
 }
 const custom=all.filter(v=>v.version)
 return '<div class="skin-grid">'+all.map(card).join('')+
  btn('importSkin','<i aria-hidden="true">＋</i><span>'+L('导入皮肤','Import skin')+'</span>','skin-card import-card')+'</div>'+
  '<details id="moreSkins"><summary>'+L('外观与皮肤管理','Manage appearance')+(s.followSystem?' · '+L('自动','Auto'):'')+'</summary>'+
  '<label class="form">'+L('跟随系统外观','Follow system')+'<input id="follow" type="checkbox" '+(s.followSystem?'checked':'')+'></label>'+
  (s.followSystem?'<label class="form">'+L('浅色模式','Light mode')+choices('lightTheme',s.lightTheme)+'</label><label class="form">'+L('深色模式','Dark mode')+choices('darkTheme',s.darkTheme)+'</label>':'')+
  '<p class="hint">'+L('点选上方皮肤即改为手动模式。导入本地 JSON 配色，最多 12 款。','Choose a card for manual mode. Import up to 12 local JSON palettes.')+'</p>'+
  (custom.length?'<label class="form">'+L('移除自定义','Remove custom')+'<select id="userSkin">'+custom.map(v=>'<option value="'+v.id+'">'+esc(Skins.label(v))+'</option>').join('')+'</select></label>'+btn('deleteSkin',L('移除所选皮肤','Remove selected skin'),'big'):'')+
  '</details><div id="skinStatus" role="status"></div><hr>'
}
function refreshSkin(){
 skin=activeSkin()
 Skins.apply(document.body,skin)
 if(!page)return
 if(page!=='options'){
  if(['focus','tasks','reminders'].includes(page)){
   panel.querySelector('header').outerHTML=title()
   return position()
  }
  return render()
 }
 // Do not rebuild the reminder fields or lose edits while switching styles.
 const area=panel.querySelector('section'),top=area.scrollTop
 const more=$('moreSkins').open
 const target=document.activeElement
 const action=target?.dataset.a,id=target?.id
 panel.querySelector('header').outerHTML=title()
 $('skinPicker').innerHTML=skinPicker()
 $('moreSkins').open=more
 const next=id?$(id):action?panel.querySelector('[data-a="'+action+'"]'):null
 if(next&&next!==target)next.focus({preventScroll:true})
 area.scrollTop=top
 return position()
}
async function chooseSkin(a,id){
 const all=Skins.list(s)
 const has=key=>all.some(v=>v.id===key)
 if(a==='theme'&&has(id)){s.theme=id;s.followSystem=false}
 else if(a==='follow'){
  s.theme=skin.id
  s.followSystem=$('follow').checked
  if(!has(s.lightTheme))s.lightTheme='E'
  if(!has(s.darkTheme))s.darkTheme='C'
 }else if((a==='lightTheme'||a==='darkTheme')&&has(id))s[a]=id
 else if(a==='deleteSkin'){
  const remove=$('userSkin').value
  if(!all.some(v=>v.version&&v.id===remove))return
  s.skins=all.filter(v=>v.version&&v.id!==remove)
  if(s.theme===remove)s.theme='E'
  if(s.lightTheme===remove)s.lightTheme='E'
  if(s.darkTheme===remove)s.darkTheme='C'
 }else return
 try{await save()}finally{await refreshSkin()}
}
async function addSkin(file){
 if(busy||!file||page!=='options')return
 busy=true
 try{
  if(file.size>16384)throw Error(L('请选择 16 KB 以内的 JSON 文件。','Choose a JSON file up to 16 KB.'))
  let value
  try{value=JSON.parse((await file.text()).replace(/^\uFEFF/,''))}
  catch{throw Error(L('无法读取 JSON 文件。','Cannot read JSON file.'))}
  const item=Skins.parse(value),custom=Skins.list(s).filter(v=>v.version)
  if(custom.some(v=>v.id===item.id))throw Error(L('该皮肤已存在，请先移除或更改编号。','ID already in use. Remove it or use a different ID.'))
  if(custom.length>=12)throw Error(L('已达 12 款上限，请先移除一款。','Remove a skin first. The limit is 12.'))
  s.skins=[...custom,item];s.theme=item.id;s.followSystem=false
  await save()
  await refreshSkin()
  if(page==='options')panel.querySelector('[data-a="theme:'+item.id+'"]')?.scrollIntoView({block:'nearest'})
 }catch(e){
  const el=$('skinStatus')
  if(el){el.textContent=e.message||String(e);await position();el.scrollIntoView({block:'nearest'})}
 }finally{busy=false;if(P.next(s)&&P.next(s)<=Date.now())check()}
}
function importSkin(){
 const input=document.createElement('input')
 input.type='file';input.accept='.json,application/json'
 picking=true
 const finish=()=>{picking=false;window.removeEventListener('focus',restore)}
 const restore=()=>setTimeout(finish,250)
 input.onchange=()=>{finish();addSkin(input.files[0])}
 input.oncancel=finish
 window.addEventListener('focus',restore)
 try{input.click()}catch(e){finish();throw e}
}
systemDark.addEventListener('change',()=>{
 if(s?.followSystem){refreshSkin();announce()}
})
panel.addEventListener('change',e=>{
 if(['follow','lightTheme','darkTheme'].includes(e.target.id))click(e.target.id+':'+e.target.value)
})
panel.addEventListener('toggle',e=>{if(['moreSkins','reminderSettings'].includes(e.target.id))position()},true)
const btn=(a,t,c='',label='')=>'<button type="button" data-a="'+a+'" class="'+c+'" '+(label?'aria-label="'+label+'" title="'+label+'"':'')+'>'+t+'</button>'
const big=(a,t)=>btn(a,t,'primary big')
const field=(caption,id,val,min,max)=>'<label class="form">'+caption+'<input id="'+id+'" type="number" value="'+val+'" min="'+min+'" max="'+max+'" required></label>'
const pair=(a,b)=>'<div class="pair">'+a+b+'</div>'
const quick=(items,n,prefix,unit=L(' 分'," min"))=>'<div class="quick">'+items.map(v=>btn(prefix+v,v+unit,v===n?'on':'')).join('')+'</div>'
const row=(a,n,t,count)=>btn(a,icon(n,skin.base==='E'?16:skin.base==='D'?19:skin.base==='B'?18:22)+'<span>'+t+'</span>'+(count!==undefined?'<small>'+count+'</small>':'<em>›</em>'),'row')
const line=(v,k)=>'<div class="line"><span>'+v+'</span><b>'+k+'</b></div>'
const meter=(now,total)=>'<div class="meter"><i style="--val:'+Math.min(100,100*now/Math.max(1,total))+'%"></i>'+now+' / '+total+'</div>'
const titleFor=()=>({menu:L('随身菜单',"Quick menu"),focus:s.timer?L('专注控制',"Focus controls"):L('专注时长',"Focus time"),tasks:L('今日待办',"Today’s tasks"),reminders:L('提醒我',"Reminders"),options:L('主题与提醒',"Themes & alerts"),moves:L('互动动作',"Actions"),stats:L('专注统计',"Focus stats"),alert:L('桌宠提醒',"Pet reminder")}[page]||L('呼呼',"Huhu"))
function title(){
 if(page==='menu'&&skin.base==='D')return '<header>'+Skins.sky()+'</header>'
 const c=skin.base==='C',n=P.stats(s).count
 const prefix=c?sprite('kitty',26,false).replace('class="sprite"','class="cat"'):''
 const hearts=c?L('<div class="hud" title="今日完成 ',"<div class=\"hud\" title=\"Today ")+n+L(' 次专注">'," sessions\">")+[1,2,3].map(i=>sprite('heart',15,true,i<=n?{r:'#fff',s:'#fff',w:'#fff'}:{})).join('')+'</div>':''
 return '<header>'+(page==='menu'||page==='alert'?prefix:btn('menu','‹','',L('返回菜单',"Back to menu"))+prefix)+'<b>'+(c&&page==='menu'?'HUHU':titleFor())+'</b>'+hearts+btn('close','×','',L('收起',"Close"))+'</header>'
}
function content(){
 const t=s.timer, a=s.alerts[0]
 if(page==='menu'){
  const compact=skin.base==='D'||skin.base==='E'
  const direct=compact&&t?.phase==='focus'
  const focus=direct?(t.paused?L('继续专注','Resume focus'):L('暂停专注','Pause focus')):t?(t.paused?L('继续计时','Resume'):t.phase==='break'?L('休息中','On break'):L('专注控制','Focus controls')):L('开始专注','Focus')
  return (a?row('alert','bell',L('待确认提醒',"Pending alerts"),s.alerts.length)+'<hr>':'')+row(direct?'pause':'focus','tomato',focus)+row('reminders','bell',L('提醒我',"Reminders"),s.reminders.length||undefined)+row('tasks','list',L('今日待办',"Today’s tasks"),s.tasks.filter(v=>!v.completed).length)+'<hr>'+row('moves','paw',compact?(huhuActive?L('和呼呼互动','Play with Huhu'):L('互动动作','Actions')):L('互动动作','Actions'))+row('options','gear',L('设置',"Settings"))+(compact?'':row('house','cat',L('宠物之家','Pet Home')))
 }
 if(page==='focus'){
  const name=s.tasks.find(v=>v.id===(t?t.task:task))?.title
  const linked=name?'<p>· '+esc(name)+'</p>':''
  if(t)return linked+'<div class="ticker" id="readout"></div><small>'+(t.paused?L('已暂停 · ',"Paused · "):'')+(t.phase==='break'?L('休息',"Break"):L('专注',"Focus"))+'　'+t.round+' / '+s.rounds+'</small>'+pair(btn('stop',L('结束计时',"End")),btn('pause',t.paused?L('继续',"Resume"):L('暂停',"Pause"),'primary'))+(t.phase==='break'?btn('skip',L('跳过休息',"Skip break"),'big'):'')
  return linked+'<div class="set">'+btn('less','−','',L('减少五分钟',"Subtract five minutes"))+L('<label><input id="duration" aria-label="专注时长" type="number" min="1" max="180" required value="',"<label><input id=\"duration\" aria-label=\"Focus time\" type=\"number\" min=\"1\" max=\"180\" required value=\"")+pref+L('">分钟</label>',"\"> min</label>")+btn('more','＋','',L('增加五分钟',"Add five minutes"))+'</div>'+quick([15,25,45,60],pref,'min:')+field(L('休息分钟 · 0 关闭',"Break (min, 0 off)"),'rest',rest,0,60)+field(L('专注轮数',"Rounds"),'rounds',rounds,1,12)+big('start',L('开始专注',"Focus"))
 }
 if(page==='tasks'){
  const tasks=P.today(s).sort((a,b)=>!!a.completed-!!b.completed)
  return meter(tasks.filter(t=>t.completed).length,tasks.length)+
   (tasks.length?tasks.map(v=>'<div class="task">'+btn('tick:'+v.id,v.completed?'✓':'','',v.completed?L('恢复',"Restore"):L('完成',"Complete"))+'<span class="'+(v.completed?'done':'')+'">'+esc(v.title)+'</span>'+(!v.completed?btn('work:'+v.id,'▶','text',L('开始专注',"Focus")):'')+btn('remove:'+v.id,'×','remove',L('删除',"Delete"))+'</div>').join(''):L('<p class="mute">今天想完成什么？</p>',"<p class=\"mute\">What would you like to do?</p>"))+L('<hr><input aria-label="待办内容" id="entry" type="text" maxlength="80" placeholder="写下一件小事" value="',"<hr><input aria-label=\"Task\" id=\"entry\" type=\"text\" maxlength=\"80\" placeholder=\"One little task\" value=\"")+esc(draft)+'">'+pair(btn('stats',L('统计',"Stats")),btn('add',L('＋ 添加待办',"＋ Add task"),'primary'))
 }
 if(page==='reminders'){
  const at=Date.now()+delay*60000
  return L('<input id="entry" type="text" maxlength="80" aria-label="提醒内容" placeholder="提醒我做什么？" value="',"<input id=\"entry\" type=\"text\" maxlength=\"80\" aria-label=\"Reminder\" placeholder=\"Remind me to…\" value=\"")+esc(draft)+'">'+quick([10,30,60],delay,'delay:')+'<p class="mute">'+(delay?L('预计 ',"Due ")+P.day(at)+' '+P.clock(at):L('指定日期和时间',"Choose a date and time"))+'</p>'+btn('custom',delay?L('自定义日期和时间',"Choose date and time"):L('使用相对时间',"Use a delay"),'text')+(delay?'':L('<input id="date" type="datetime-local" aria-label="提醒时间" value="',"<input id=\"date\" type=\"datetime-local\" aria-label=\"Reminder time\" value=\"")+esc(selected)+'">')+big('add',L('设置提醒',"Set reminder"))+
   (s.reminders.length?L('<hr><small>即将提醒</small>',"<hr><small>Upcoming</small>")+[...s.reminders].sort((a,b)=>a.at-b.at).map(v=>'<div class="task"><span>'+esc(v.title)+'<br><small>'+P.day(v.at)+' '+P.clock(v.at)+'</small></span>'+btn('cancel:'+v.id,'×','remove',L('取消提醒',"Cancel reminder"))+'</div>').join(''):'')
 }
 if(page==='alert'&&a){
  return '<div class="msg">'+icon(a.kind==='water'?'drop':a.kind==='focus'?'tomato':'bell',26)+'<span>'+esc(a.title)+'</span></div>'+pair(btn('later',L('5 分钟后',"In 5 min")),btn('ack',L('好呀',"OK"),'primary'))+(s.alerts.length>1?L('<p>还有 ',"<p>Plus ")+(s.alerts.length-1)+L(' 条提醒</p>'," more</p>"):'')
 }
 if(page==='options'){
  const h=s.health
  return '<div id="skinPicker">'+skinPicker()+'</div><details id="reminderSettings"><summary>'+L('定时提醒','Recurring alerts')+'</summary>'+L('<p class="mute">定时提醒，以分钟为单位，0 关闭。</p>',"<p class=\"mute\">Intervals in minutes. Set 0 to turn off.</p>")+field(L('喝水',"Water"),'water',h.water,0,720)+field(L('起身活动',"Move"),'move',h.move,0,720)+field(L('放松眼睛',"Rest eyes"),'eyes',h.eyes,0,720)+
   L('<label class="form">开始提醒<input type="time" id="from" required value="',"<label class=\"form\">Start<input type=\"time\" id=\"from\" required value=\"")+esc(h.start)+L('"></label><label class="form">结束提醒<input type="time" id="to" required value="',"\"></label><label class=\"form\">End<input type=\"time\" id=\"to\" required value=\"")+esc(h.end)+L('"></label><label class="form">仅周一至周五<input type="checkbox" id="week" ',"\"></label><label class=\"form\">Weekdays only<input type=\"checkbox\" id=\"week\" ")+(h.weekday?'checked':'')+'></label>'+big('save',L('保存提醒设置',"Save reminders"))+'</details><hr>'+pair(btn('stats',L('统计与导出',"Stats & export")),btn('advanced',L('桌宠设置',"Pet settings")))+btn('house',L('宠物之家','Pet Home'),'big')
 }
 if(page==='moves')return '<div id="moves"></div>'
 if(page==='stats'){
  const v=P.stats(s)
  let result=line(L('今日专注',"Focus today"),v.minutes+L(' 分钟',"  min"))+line(L('专注次数',"Sessions"),v.count)+line(L('完成待办',"Tasks done"),v.checked)+'<hr>'
  for(let i=0;i<7;i++){
   const d=new Date();d.setDate(d.getDate()-i);const key=P.day(d)
   result+=line(key,P.stats(s,key).minutes+L(' 分钟',"  min"))
  }
  return result+big('export',L('导出今日 Markdown',"Export today as Markdown"))+btn('exports',L('打开导出目录',"Open exports"),'big')
 }
 return ''
}
function position(focus=false){
 return invoke('position_panel',{width:page?panel.offsetWidth+14:0,height:page?panel.offsetHeight+14:0,focus})
}
function status(text){
 const msg=$('err')
 if(msg){msg.textContent=String(text);position();msg.scrollIntoView({block:'nearest'})}
}
function updateReadout(){
 clearTimeout(ticker)
 const t=s.timer
 if(page!=='focus'||!t||!$('readout'))return
 const secs=Math.max(0,Math.ceil((t.paused?t.left:t.until-Date.now())/1000))
 $('readout').textContent=String(Math.floor(secs/60)).padStart(2,'0')+':'+String(secs%60).padStart(2,'0')
 if(!t.paused&&secs>0)ticker=setTimeout(updateReadout,1000)
}
async function render(focus=false){
 const stamp=++rev
 clearTimeout(ticker)
 if(!page){panel.replaceChildren();return position()}
 if(page==='alert'&&!s.alerts.length)return closePanel()
 skin=activeSkin()
 Skins.apply(document.body,skin)
 panel.className=page
 panel.innerHTML=title()+'<section>'+content()+'<div id="err" role="status"></div></section>'
 if(page==='moves'){
   const pets=await invoke('household')
   shots=defaults.concat(pets.items.find(i=>i.key===pets.active)?.profile.custom||[])
   const lib=await invoke('catalog')
   if(rev!==stamp)return
   $('moves').innerHTML=row('play:random','paw',L('随机一招',"Surprise me"))+shots.filter(v=>lib[v.id]&&['AA','BB'].includes(v.route)).map(v=>row('play:'+v.id,'cat',esc(v.title))).join('')+row('play:sleep','cat',L('蜷起来',"Curl up"))
 }
 updateReadout()
 await position(focus)
 if(focus&&stamp===rev)$('entry')?.focus()
}
function closePanel(){page='';return render()}
function openPanel(where,focus=true){
 page=where
 draft='';task='';delay=30
 pref=s.minutes;rest=s.rest;rounds=s.rounds
 return render(focus)
}
function announce(){
 const v=activeSkin()
 emit('agenda-update',{timer:s.timer,theme:v.id,skins:v.version?[v]:[]})
}
let persisted
async function save(){
 const data=JSON.stringify(s)
 try{await invoke('commit',{data:JSON.parse(data)})}
 catch(e){s=JSON.parse(persisted);throw e}
 persisted=data
 localStorage.removeItem('focusEnd')
 announce()
 await invoke('alarm',{at:P.next(s)})
}
async function check(){
 if(!s||busy)return
 busy=true
 try{
 const prev=s.alerts.length
 if(P.advance(s)){
   await save()
   if(s.alerts.length>prev){
    const a=s.alerts[prev]
    emit('notice',({water:'wave',move:'stretch',eyes:'blink',focus:'stretch'})[a.kind]||'reply')
    if(visible&&(!page||['focus','menu','alert'].includes(page))&&document.activeElement?.tagName!=='INPUT')await openPanel('alert',false)
    else if(page&&page!=='alert')status(L('有新提醒，请返回菜单查看',"New alert in the menu"))
   }else if(page==='focus'&&!s.timer)await render()
 }else await invoke('alarm',{at:P.next(s)})
 }catch(e){console.error(e);status(e);await invoke('alarm',{at:Date.now()+30000})}
 finally{busy=false}
}
function readNum(id){
 const el=$(id)
 if(!el.checkValidity())throw Error(L('请填写 ',"Enter ")+el.min+L(' 到 '," to ")+el.max+L(' 的整数'," as a whole number"))
 return Number(el.value)
}
async function act(key){
 const [a,id]=key.split(':')
 if(['menu','tasks','reminders','options','alert','moves','stats','focus'].includes(a))return openPanel(a)
 if(a==='close')return closePanel()
 if(a==='house'||a==='studio'||a==='advanced'||a==='exports'){
  await closePanel()
  await op(a==='advanced'?'studio':a)
  if(a==='advanced')await emit('advanced',true)
  return
 }
 if(a==='play'){await closePanel();return emit('play',id)}
 if(a==='export'){await invoke('export_day',{date:P.day(),markdown:P.markdown(s)});return status(L('已保存至 exports 文件夹',"Saved to exports"))}
 if(page==='focus'&&!s.timer){
   rest=readNum('rest');rounds=readNum('rounds')
   pref=a==='min'?+id:readNum('duration')
 }
 if($('entry'))draft=$('entry').value
 if(['min','less','more'].includes(a)){
   pref=Math.max(1,Math.min(180,pref+(a==='min'?0:a==='less'?-5:5)));return render()
 }
 if(a==='delay'||a==='custom'){
   delay=a==='delay'?Number(id):delay?0:30
   if(!delay){const at=Date.now()+1800000;selected=P.day(at)+'T'+P.clock(at)}
   return render()
 }
 if(a==='work'){
  if(s.timer)throw Error(L('请先完成当前计时',"Finish the current timer first."))
  task=id;page='focus';pref=s.minutes;rest=s.rest;rounds=s.rounds
  return render()
 }
 if(['theme','follow','lightTheme','darkTheme','deleteSkin'].includes(a))return chooseSkin(a,id)
 if(a==='importSkin')return importSkin()
 if(a==='save'){
  const h={water:readNum('water'),move:readNum('move'),eyes:readNum('eyes'),start:$('from').value,end:$('to').value,weekday:$('week').checked}
  if(!h.start||!h.end)throw Error(L('请填写提醒时间范围',"Set the reminder hours."))
  s.health=h
  for(const key of Object.keys(P.health))s.next[key]=Date.now()+h[key]*P.minute
 }else if(a==='start')P.start(s,pref,rest,rounds,task)
 else if(a==='pause')P.pause(s)
 else if(a==='skip'&&s.timer?.phase==='break')P.finish(s,Date.now(),true)
 else if(a==='stop')s.timer=null
 else if(a==='add'){
  P.add(s,draft,page==='tasks'?null:delay?Date.now()+delay*P.minute:new Date($('date').value).getTime())
  draft=''
 }else if(a==='cancel')s.reminders=s.reminders.filter(v=>v.id!==id)
 else if(a==='remove')s.tasks=s.tasks.filter(v=>v.id!==id)
 else if(a==='tick'){
   const item=s.tasks.find(v=>v.id===id)
   item.completed=item.completed?null:Date.now()
   if(item.completed)emit('notice','wiggle')
 }else if(a==='later'||a==='ack')P.dismiss(s,s.alerts[0].id,a==='later')
 else return
 await save()
 if((a==='pause'&&page==='menu')||['start','stop','skip'].includes(a)||(a==='pause'&&!s.timer?.paused))return closePanel()
 await render()
 if(a==='add')$('entry')?.focus()
 if(a==='save')status(L('提醒设置已保存',"Reminders saved"))
}
async function click(a){
 if(busy||!s)return
 busy=true
 try{await act(a)}catch(e){status(e.message||e)}
 finally{busy=false;if(P.next(s)&&P.next(s)<=Date.now())check()}
}
document.addEventListener('click',e=>{const b=e.target.closest('button[data-a]');if(b)click(b.dataset.a)})
document.oncontextmenu=e=>e.preventDefault()
document.onkeydown=e=>{
 if(e.key==='Escape')closePanel()
 if(e.key==='Enter'&&!e.isComposing&&e.target.tagName==='INPUT')click(page==='focus'?'start':page==='options'?'save':'add')
}
window.addEventListener('blur',()=>{if(!picking&&page&&page!=='alert')closePanel()})
async function startPanel(){
 const old=Number(localStorage.getItem('focusEnd'))
 s=P.init(await invoke('agenda'),old)
 persisted=JSON.stringify(s)
 await Promise.all([
 listen('open-desk',e=>openPanel(e.payload)),
 listen('agenda-request',announce),
 listen('pet-update',e=>{huhuActive=e.payload==='huhu';if(page==='menu')render()}),
 listen('alarm',check),
 listen('dismiss',()=>{page='';clearTimeout(ticker)}),
 listen('pet-visible',e=>{visible=e.payload;if(!visible)closePanel();else if(!page&&s.alerts.length)openPanel('alert',false)})
 ])
 invoke('household').then(info=>{if(info)huhuActive=info.active==='huhu'}).catch(()=>{})
 if(old)await save()
 announce()
 await check()
 if(s.alerts.length&&!page)await openPanel('alert',false)
}
startPanel().catch(err=>{
 console.error(err)
 page='error';panel.textContent=L('提醒模块未启动。',"Could not start reminders. ")+String(err)
 position(true)
})

addEventListener('huhu-language',()=>{if(s&&page)render()})

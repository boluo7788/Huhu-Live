'use strict'
const screenPet=new Screen($('cat')), canvas=$('cat')
let lib={},cfg={},state='A',playing='',grip=null,ignore=false,turn=0,attention=0
let panelState={},shownPet=true,clockTick=0,swing=0,lastCursor=null
const clock=$('clock')
const focused=()=>panelState.timer?.phase==='focus'&&!panelState.timer?.paused
function displayClock(){
 clearTimeout(clockTick)
 const t=panelState.timer
 if(!t||!shownPet){clock.style.display='none';if(lastCursor&&!grip)cursor(lastCursor);return}
 const secs=Math.max(0,Math.ceil((t.paused?t.left:t.until-Date.now())/1000))
 const label=String(Math.floor(secs/60)).padStart(2,'0')+':'+String(secs%60).padStart(2,'0')
 const skin=Skins.current(panelState,false),brk=t.phase==='break'
 if(clock.dataset.skin!==skin.id)Skins.apply(clock,skin);clock.style.display='flex'
 clock.style.setProperty('--digits',label.length*6-4)
 clock.dataset.paused=String(t.paused);clock.dataset.break=String(brk)
 clock.style.setProperty('--progress',Math.max(0,100-secs/Math.max(1,t.duration)*100000)+'%')
 clock.title=(brk?L('休息',"Break"):L('专注',"Focus"))+(t.paused?L(' · 暂停'," · Pause"):'')+' '+label+L(' · 点击控制'," · Click for controls")
 clock.setAttribute('aria-label',clock.title)
 clock.innerHTML=Skins.timer(skin,label,t.paused,brk)
 if(!t.paused&&secs>0)clockTick=setTimeout(displayClock,Math.max(50,Math.min(1010,t.until-Date.now()-(secs-1)*1000+8)))
 if(lastCursor&&!grip)cursor(lastCursor)
}
const desk=page=>invoke('action',{op:page})
clock.onclick=()=>desk('focus')
clock.oncontextmenu=e=>{e.preventDefault();desk('menu')}
let deferred=0
let due=Infinity,asleep=false,holdUntil=0,queue=[],lastChoice='',angle=0,velocity=0
const loops={A:'sit',B:'sleep',C:'hang'}
const behavior=()=>member?.profile.behavior||{}
const interval=()=>(cfg.interval||90)*({calm:2,active:.55}[behavior().activity]||1)
function rest(p=state){
 state=p;playing=loops[p]
 due=Date.now()+1000*interval()*(.8+Math.random()*.4)
 if(!shownPet)return screenPet.still(p)
 if(p!=='C'&&(cfg.energy!=='smooth'||focused()))return screenPet.still(p)
 if(lib[playing])screenPet.play(lib[playing],true,null,()=>screenPet.still(p))
 else screenPet.still(p)
}
function say(t){
 $('note').textContent=t;clearTimeout(attention);attention=setTimeout(()=>$('note').textContent='',1900)
}
function playPath(path){
 const token=++turn
 queue=path.slice()
 function next(){
  if(token!==turn)return
  if(!queue.length){rest();return}
  let id=queue.shift(),item=find(id)
  if(!item)return next()
  playing=id
  const done=()=>{if(token===turn){state=item.route[1];next()}}
  if(lib[id])screenPet.play(lib[id],false,done,()=>{if(token===turn){say(L('素材读取失败',"Cannot load clip"));done()}})
  else{
   screenPet.still(item.route[1])
   setTimeout(done,100)
  }
 }
 next()
}
function perform(id,manual=true){
 if(grip||!shownPet)return
 clearTimeout(deferred)
 const item=find(id)
 if(!item)return
 if(manual){holdUntil=Date.now()+30000;asleep=false}
 if(!lib[id]&&!['sleep','sit','hang','curl','wake','land','lift'].includes(id)){say(L('请先导入这段动作',"Import this action first"));return}
 // Leave a breathing loop near the closest neutral frame. Never delay a drag.
 if(playing==='sit'&&screenPet.video&&lib.sit?.exits&&id!=='sit'&&manual){
  const frame=screenPet.video.currentTime*lib.sit.fps
  const gap=lib.sit.exits.find(i=>i>=frame)-frame
  if(gap>1&&gap<12){deferred=setTimeout(()=>perform(id,false),gap*1000/lib.sit.fps);return}
 }
 const path=[]
 if(state==='B'&&item.route[0]!=='B')path.push('wake')
 if(state==='C'&&item.route[0]!=='C')path.push('land')
 if(state!==item.route[0]&&item.route[0]==='B')path.push('curl')
 if(state!==item.route[0]&&item.route[0]==='C')path.push('lift')
 if(!Object.values(loops).includes(id)||(manual&&cfg.energy!=='smooth'&&['sit','sleep'].includes(id)&&lib[id]))path.push(id)
 if(item.route[1]==='C'){
  playPath(path);const keep=turn
  setTimeout(()=>{if(turn===keep&&!grip)playPath(['land'])},3500)
 }else playPath(path)
}
function random(group){
 const choices=shots.filter(s=>s.route==='AA'&&s.id!=='sit'&&(!s.trigger||s.trigger==='auto')&&lib[s.id]&&(!group||s.group===group))
 const weighted=choices.flatMap(s=>Array(Math.min(10,Math.max(0,Number(behavior().weights?.[s.id]??3)))).fill(s))
 let avail=weighted.filter(s=>s.id!==lastChoice)
 if(!avail.length)avail=weighted
 return avail[Math.floor(Math.random()*avail.length)]?.id
}
function pass(yes){
 if(ignore!==yes){ignore=yes;invoke('passthrough',{ignore:yes})}
}
function cursor([x,y,pressed]){
 lastCursor=[x,y,pressed]
 if(grip){
  if(!pressed)return release()
  const dx=x-grip.x,dy=y-grip.y
  if(!grip.moved&&Math.hypot(dx,dy)>4){
   grip.moved=true;asleep=false
   playPath(state==='B'?['wake','lift']:['lift'])
  }
  if(grip.moved){
   invoke('drag',{dx:grip.x,dy:grip.y})
   if(!swing)swing=requestAnimationFrame(spring)
   velocity=Math.max(-2.5,Math.min(2.5,velocity+dx*.028))
  }
  return
 }
 let inside=x>=0&&y>=0&&x<innerWidth&&y<innerHeight
 if(inside){
  if(clock.style.display==='flex'){
   const r=clock.getBoundingClientRect()
   if(x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom)return pass(false)
  }
  inside=screenPet.hit(x/innerWidth,y/innerHeight)
 }
 pass(!inside)
}
function release(){
 const g=grip;if(!g)return
 grip=null;holdUntil=Date.now()+30000
 if(g.moved){
  playPath(['land']);invoke('save',{data:cfg})
 }else{
  $('heart').getAnimations().forEach(a=>a.cancel())
  $('heart').animate([{transform:'translateY(8px) scale(.5)',opacity:0},{opacity:1,offset:.3},{transform:'translateY(-24px) scale(1.15)',opacity:0}],{duration:950})
  let id=state==='B'?'wake':g.y/innerHeight<.45&&lib.blink?'blink':g.x/innerWidth>.64&&lib.wiggle?'wiggle':random(L('亲近',"Affection"))||random()
  if(behavior().interaction==='quiet')return
  const touch=shots.find(s=>s.trigger==='touch'&&lib[s.id])
  if(touch)id=touch.id
  else if(behavior().interaction==='friendly')id=random(L('亲近',"Affection"))||id
  if(id)perform(id)
 }
}
canvas.onpointerdown=e=>{
 if(e.button!==0||grip)return
 clearTimeout(deferred)
 grip={x:e.clientX,y:e.clientY,moved:false}
 canvas.setPointerCapture(e.pointerId)
}
canvas.onpointerup=e=>{if(!e.button)release()}
canvas.onpointercancel=release
canvas.oncontextmenu=e=>{e.preventDefault();desk('menu')}
canvas.ondblclick=()=>perform(lib.pounce?'pounce':random())
function spring(){
 if(Math.abs(velocity)+Math.abs(angle)>.008){
  velocity=velocity*.83-angle*.085
  angle=Math.max(-9,Math.min(9,angle+velocity))
  document.body.style.setProperty('--swing','rotate('+angle+'deg)')
  swing=requestAnimationFrame(spring)
 }else{velocity=angle=swing=0;document.body.style.removeProperty('--swing')}
}
async function boot(){
 await init
 // Render even if the initial video stalls or the WebView has not presented a frame yet.
 screenPet.paint(stills.A)
 await invoke('ready')
 lib=await invoke('catalog')||{};cfg=await invoke('config')||{}
 rest('A')
 const setAgenda=data=>{const was=focused();panelState=data||{};Skins.apply(clock,Skins.current(panelState,false));displayClock()
 if(was!==focused()&&!grip&&playing===loops[state])rest(state)}
 await listen('agenda-update',setAgenda)
 await listen('pet-visible',on=>{
  if(on===shownPet)return
  shownPet=on;displayClock()
  if(!on){turn++;clearTimeout(deferred);grip=null;screenPet.stop();state=state==='C'?'A':state;pass(true)}
  else{rest(state);pass(false)}
 })
 await listen('notice',id=>{if(shownPet&&!grip&&state==='A'&&playing==='sit'&&lib[id])perform(id,false)})
 emit('agenda-request',true)
 await listen('prefs',v=>{const changed=cfg.energy!==v.energy;cfg=v;due=Date.now()+interval()*1000;if(changed&&playing===loops[state]&&!grip)rest(state);displayClock()})
 await listen('pet-update',async()=>{
  const token=++turn
  clearTimeout(deferred);grip=null;queue=[];asleep=false;lastChoice=''
  screenPet.stop();screenPet.cache.clear();playing=''
  init=loadActor();await init
  const [m,prefs]=await Promise.all([invoke('catalog'),invoke('config')])
  if(token!==turn)return
  lib=m;cfg=prefs;rest('A')
 })
 await listen('refresh',async()=>{lib=await invoke('catalog');if(!grip)perform('sit',false)})
 await listen('cursor',cursor)
 await listen('play',id=>{if(id==='random'){const s=random();if(s)perform(s);else say(L('尚无已导入的动作',"No imported actions"))}else perform(id)})
 setInterval(async()=>{
  if(grip||!shownPet||playing!==loops[state]||!cfg.auto||document.hidden)return
  const idle=cfg.sleep?await invoke('idle'):0
  if(cfg.sleep&&idle>=cfg.sleep*60&&Date.now()>holdUntil&&state==='A'){asleep=true;return perform('curl',false)}
  if(asleep&&state==='B'&&idle<5){asleep=false;return perform('wake',false)}
  if(!focused()&&Date.now()>due&&state==='A'){
   const id=random();if(id){lastChoice=id;perform(id,false)}else due=Date.now()+60000
  }
 },2000)
}
boot().catch(e=>{say(String(e)); emit('pet-error',String(e));invoke('action',{op:'studio'})})

addEventListener('huhu-language',displayClock)

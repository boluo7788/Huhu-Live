'use strict'
// Millisecond deadlines survive suspension and restart. Only this model changes the agenda.
const Planner=(()=>{
 const L=globalThis.L || (zh=>zh)
 const minute=60000, health=()=>({water:L('喝口水，歇一会儿吧',"Take a sip of water."),move:L('起来伸个懒腰吧',"Time to stretch!"),eyes:L('看看远处，放松眼睛',"Look into the distance for a moment.")})
 const pad=n=>String(n).padStart(2,'0')
 function day(t=Date.now()){const d=new Date(t);return [d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-')}
 function clock(t){const d=new Date(t);return pad(d.getHours())+':'+pad(d.getMinutes())}
 function init(prev,legacy=0,now=Date.now()){
  if(prev&&prev.version!==1)throw Error(L('不支持的提醒数据版本',"Unsupported reminder data version"))
  const s={version:1,theme:'A',tasks:[],reminders:[],done:[],timer:null,rounds:1,minutes:25,rest:5,goal:3,alerts:[],...prev}
  s.health={water:0,move:0,eyes:0,weekday:false,start:'09:00',end:'22:00',...s.health}
  s.next={...s.next}
  if(!prev&&legacy>now)s.timer={phase:'focus',until:legacy,duration:25*minute,paused:false,round:1,task:''}
  for(const key of Object.keys(health()))if(s.health[key]&&!s.next[key])s.next[key]=now+s.health[key]*minute
  return s
 }
 function id(){return Date.now().toString(36)+Math.random().toString(36).slice(2,9)}
 function add(s,text,at){
  const title=text.trim().slice(0,80)
  if(!title)throw Error(L('请填写内容',"Enter some text."))
  const row={id:id(),title}
  if(at!=null){
   if(!Number.isFinite(at)||at<=Date.now())throw Error(L('请选择将来的时间',"Choose a future time."))
   s.reminders.push({...row,at})
  }else s.tasks.unshift({...row,created:Date.now(),completed:null})
 }
 function start(s,minutes,rest,rounds,task='',now=Date.now()){
  if(s.timer)throw Error(L('已有计时，请先结束',"End the current timer first."))
  if(![[minutes,1,180],[rest,0,60],[rounds,1,12]].every(([v,l,h])=>Number.isInteger(v)&&v>=l&&v<=h))throw Error(L('时长或轮数超出范围',"Duration or rounds out of range"))
  Object.assign(s,{minutes,rest,rounds})
  s.timer={phase:'focus',duration:minutes*minute,until:now+minutes*minute,paused:false,round:1,task}
 }
 function pause(s,now=Date.now()){
  const t=s.timer
  if(!t)return
  if(t.paused){t.until=now+t.left;t.paused=false;delete t.left}
  else if(t.until>now){t.left=t.until-now;t.paused=true}
 }
 function notify(s,text,kind){
  s.alerts.push({id:id(),title:text,kind})
 }
 function finish(s,now,skip=false){
  const t=s.timer
  if(!t)return
  const work=t.phase==='focus',end=skip?now:t.until
  if(work&&!skip)s.done.push({at:end,minutes:s.minutes,task:t.task})
  // After a long absence, never give credit for unobserved future rounds.
  const late=now-end>Math.max(s.rest*minute,minute)
  const more=t.round<s.rounds&&!late
  const rest=work&&s.rest>0&&!late
  s.timer=null
  if(rest||more){
   const duration=(rest?s.rest:s.minutes)*minute
   s.timer={phase:rest?'break':'focus',duration,until:now+duration,paused:false,round:t.round+(rest?0:1),task:t.task}
  }
  if(!skip)notify(s,work?(rest?L('专注完成，休息 ',"Focus complete. Take a break for ")+s.rest+L(' 分钟吧'," minutes."):more?L('新一轮专注开始了',"Starting another round."):L('专注完成，伸个懒腰吧',"Focus complete. Time to stretch!")):more?L('休息结束，继续专注吧',"Break over. Back to focus!"):L('休息结束啦',"Break over!"),'focus')
 }
 function allowed(h,now){
  const d=new Date(now),v=clock(now)
  if(h.weekday&&[0,6].includes(d.getDay()))return false
  return h.start===h.end||(h.start<h.end?v>=h.start&&v<h.end:v>=h.start||v<h.end)
 }
 function advance(s,now=Date.now()){
  let changed=false
  if(s.timer&&!s.timer.paused&&s.timer.until<=now){finish(s,now);changed=true}
  const due=s.reminders.filter(v=>v.at<=now).sort((a,b)=>a.at-b.at)
  if(due.length){
   s.reminders=s.reminders.filter(v=>v.at>now)
   for(const r of due)notify(s,r.title,r.kind||'custom')
   changed=true
  }
  let active=false
  for(const [key,text] of Object.entries(health())){
   if(!s.health[key]||s.next[key]>now)continue
   if(!active&&allowed(s.health,now)&&!s.alerts.some(a=>a.kind===key)){
    notify(s,text,key);active=true
   }
   s.next[key]=now+s.health[key]*minute;changed=true
  }
  return changed
 }
 function next(s){
  let at=s.timer&&!s.timer.paused?s.timer.until:Infinity
  for(const key in health())if(s.health[key])at=Math.min(at,s.next[key])
  for(const r of s.reminders)at=Math.min(at,r.at)
  return isFinite(at)?at:0
 }
 function dismiss(s,i,later=false,now=Date.now()){
  const a=s.alerts.find(v=>v.id===i)
  if(!a)return
  s.alerts=s.alerts.filter(v=>v!==a)
  if(later)s.reminders.push({...a,at:now+5*minute})
 }
 function stats(s,date=day()){
  const sessions=s.done.filter(v=>day(v.at)===date)
  return {count:sessions.length,minutes:sessions.reduce((n,v)=>n+v.minutes,0),checked:s.tasks.filter(v=>v.completed&&day(v.completed)===date).length}
 }
 function today(s){return s.tasks.filter(t=>!t.completed||day(t.completed)===day())}
 function markdown(s){
  const v=stats(s)
  return ['# '+day()+L(' 专注记录'," Focus log"),'',v.count+L(' 次专注，共 '," sessions, ")+v.minutes+L(' 分钟，完成 '," min, ")+v.checked+L(' 项待办。'," tasks done."),'',L('## 今日待办',"## Today’s tasks"),'',...today(s).map(t=>'- ['+(t.completed?'x':' ')+'] '+t.title.replace(/[<>]/g,c=>c==='<'?'＜':'＞')),''].join('\n')
 }
 return {day,clock,init,add,start,pause,finish,next,advance,dismiss,stats,today,markdown,get health(){return health()},minute}
})()
if(typeof module!=='undefined')module.exports=Planner

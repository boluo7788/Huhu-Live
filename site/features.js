'use strict'
;(()=>{
 const get = id => document.getElementById(id)
 const frame=get('desk'),clock=get('petTime'),note=get('demoStatus')
 const send=payload=>frame.contentWindow.postMessage({from:'huhu-demo',...payload},location.protocol==='file:'?'*':location.origin)
 const skins={A:L('黑白线条、条纹标题，像一台老电脑。',"Monochrome lines and a striped title bar, straight from an early desktop."),B:L('细边框、圆角和暖白底，安安静静地待在一旁。',"Fine lines, rounded corners and warm white."),C:L('黑底像素猫，完成专注就能攒爱心。',"A pixel cat on black. Earn hearts with each focus session."),D:L('一小片蓝天，配上像素风的暖黄按钮。',"Blue skies and sunny pixel highlights."),E:L('暖白底色，配一点薄荷绿。',"A hint of mint on warm white.")}
 const initial=note.textContent
 let timer=null, alert='', timeout, pending={}
 function updateClock(){
   clearTimeout(timeout)
   clock.hidden=!timer&&!alert
   get('field').classList.toggle('timing',!clock.hidden)
   if(clock.hidden)return
   if(alert){clock.textContent=L('有新提醒 · 查看',"New alert · View");return}
   const left=Math.max(0,Math.ceil((timer.paused?timer.left:timer.until-Date.now())/1000))
   const two=n=>String(n).padStart(2,'0')
   const time=two(Math.floor(left/60))+':'+two(left%60)
   clock.textContent=(timer.paused?L('已暂停',"Paused"):timer.phase==='break'?L('休息',"Break"):L('专注',"Focus"))+' '+time
   clock.setAttribute('aria-label',clock.textContent+L('，打开控制面板',", open controls"))
   if(!timer.paused&&left>0)timeout=setTimeout(updateClock,Math.min(1000,timer.until-Date.now()-(left-1)*1000+10))
 }
 const press=(key,value)=>document.querySelectorAll('[data-'+key+']').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset[key]===value)))
 function request(data){Object.assign(pending,data);send(data)}
 for(const btn of document.querySelectorAll('[data-view]'))btn.onclick=()=>request({view:btn.dataset.view})
 for(const btn of document.querySelectorAll('[data-theme]'))btn.onclick=()=>request({skin:btn.dataset.theme})
 clock.addEventListener('click',()=>request(alert?{alert:true}:{view:'focus'}))
 window.addEventListener('message',e=>{
   if(e.source!==frame.contentWindow||(location.protocol!=='file:' && e.origin!==location.origin)||e.data?.from!=='huhu-panel')return
   const m=e.data
   if(m.ready){send(pending);return}
   if(!Object.hasOwn(skins,m.skin))return
   press('theme',m.skin);press('view',m.view)
   get('skinNote').textContent=skins[m.skin]
   if(m.height)frame.style.height=Math.min(560,m.height)+'px'
   timer=m.timer;alert=m.alert
   clock.dataset.skin=m.skin
   clock.removeAttribute('aria-label')
   updateClock()
   note.replaceChildren()
   if(alert||timer){
     const button=document.createElement(alert?'button':'a')
     if(alert){
       button.textContent=alert+L(' · 查看'," · View")
       button.onclick=()=>request({alert:true})
     }else{
       button.href='#hero'
       button.textContent=L('去看看呼呼头顶的倒计时 ↑',"See the timer above Huhu ↑")
     }
     note.append(button)
   }else note.textContent=initial
 })
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)updateClock()})
 function slide(id){
   press('slide',id)
   for(const div of document.querySelectorAll('.tour')) div.hidden=div.id!==id
 }
 for(const btn of document.querySelectorAll('[data-slide]'))btn.onclick=()=>slide(btn.dataset.slide)
 function navigate(){
   const key=location.hash.slice(1)
   if(['tasks','focus','reminders','stats'].includes(key)){
     request({view:key})
     get('tools').scrollIntoView()
   }
   if(key==='maker'||key==='family'){
     slide(key);get('studio').scrollIntoView()
   }
 }
 window.addEventListener('hashchange',navigate)
 navigate()
})()

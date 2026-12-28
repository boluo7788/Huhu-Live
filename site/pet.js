'use strict';
const $=s=>document.querySelector(s);
const sky=$('#land'), field=$('#field'),cat=$('#cat'),say=$('#talk'),still=$('#still'),video=$('video');
function draw(){
 const w=sky.width=Math.ceil(sky.clientWidth/(innerWidth<=750?3:4)),h=sky.height=Math.ceil(sky.clientHeight/(innerWidth<=750?3:4)),ctx=sky.getContext('2d'),small=innerWidth<=750;
 const box=(c,x,y,a,b)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),a,b)};
 let seed=251;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const gr=ctx.createLinearGradient(0,0,0,h*.8);gr.addColorStop(0,'#a2d9fc');gr.addColorStop(.73,'#d3f4ff');gr.addColorStop(1,'#fffbd6');box(gr,0,0,w,h)
 function cloud(x,y,s){
   for(const [color,off] of [['#d8f6ff',2],['#fffdf3',0]]){
    for(const [l,t,a] of [[-17,0,34],[-15,-2,29],[-11,-4,18],[-8,-6,12],[-6,-8,8],[6,-4,6],[7,-5,3]]){
     box(color,x+l*s,y+t*s+off,a*s,2*s)
    }
   }
   box('#fffdf3',x+20*s,y,4*s,s);box('#fffdf3',x-10*s,y+5*s,18*s,s)
 }
 if(small){cloud(1,32,1);cloud(w-2,11,1);cloud(10,h*.62,1);cloud(w-7,h*.51,1)}
 else{cloud(5,h*.30,2);cloud(w*.44,h*.14,1);cloud(w*.96,h*.24,2);cloud(w*.51,h*.55,1);cloud(w*.86,h*.49,1)}
 function star(x,y,c){box(c,x-1,y,3,1);box(c,x,y-2,1,5)}
 for(let i=0;i<13;i++){const x=rand()*w;if(x>w*.43 || small && x<w*.13)star(x,4+rand()*.53*h,'#ffffff')}
 function ridge(c,light,level,amp,j,k){
  for(let x=0;x<w;x+=2){
   const y=Math.floor((h*level+amp*(Math.sin(x*.055+j)+.47*Math.cos(x*.118+j)+.22*Math.sin(x*.22+k)))/2)*2;
   box(c,x,y,2,h-y);box(light,x,y,2,2)
  }
 }
 ridge('#95ccbf','#b3e0c0',small?.855:.78,small?4:8,5,1);
 ridge('#7bb49a','#a0d59e',small?.89:.81,5,1,2);
 function pine(x,y,r){
   box('#558475',x-1,y-4,3,7);
   for(let n=0;n<3;n++)for(let a=0;a<=n+2;a++){
    const z=y-(12-3*n)*r+a*r;
    box('#458681',x-a*r,z,(a*2+1)*r,r);box('#67ab89',x-a*r,z,(a+1)*r,r);
   }
 }
 const ground=Math.round(h*(small?.89:.81));
 for(let i=0;i<Math.floor(w/9);i++){
  const x=rand()*w;if(x<w*.1||x>w*.87||(!small&&x>w*.45&&x<w*.57))pine(x,ground+(rand()*5|0),rand()<.3?2:1)
 }
 for(let x=0;x<w;x++){
  const y=ground+Math.round(Math.sin(x*.05)*1.5);box('#c3e88a',x,y,1,h-y);box('#ecf8ac',x,y,1,2);
 }
 ridge('#98d778','#acdf7e',.92,2,1,2);
 for(let i=0;i<w*.75;i++){
  const x=Math.floor(rand()*w),y=ground+3+rand()*(h-ground-3);
  box(i%2?'#77bf71':'#e3f7a3',x,y,1+Math.floor(rand()*3),1)
 }
 for(let i=0;i<w/11;i++){
  const x=Math.round(rand()*w),y=Math.round(ground+6+rand()*(h-ground-6));
  if(small&&x>w*.31&&x<w*.69)continue;
  box('#529569',x,y-2,1,4);box('#529569',x+1,y-1,1,1);
  const c=['#fffef1','#fffef1','#fb967e'][i%3];box(c,x-1,y-3,3,1);box(c,x,y-4,1,3);box('#ffbf43',x,y-3,1,1)
 }
}
new ResizeObserver(draw).observe($('#hero'));draw();
const icons={
 rub:'M1 3h2V1h4v2h2V1h4v2h2v6h-2v2h-2v2H9v2H7v-2H5v-2H3V9H1Z',
 hang:'M7 1h2v2h2v2h2v2H9v6H7V7H3V5h2V3h2ZM2 13h2v1h8v-1h2v3H2Z',
 belly:'M1 4h3v4H1zm4-3h2v4H5zm4 0h2v4H9zm3 3h3v4h-3zM5 7h6v2h2v5h-3v-1H6v1H3V9h2Z',
 type:'M0 3h16v10H0Zm2 2v2h2V5zm4 0v2h2V5zm4 0v2h4V5zm-8 4v2h2V9zm4 0v2h8V9Z',
 game:'M2 4h12v2h2v7h-4v-2H4v2H0V6h2Zm1 2v1H2v1h1v1h1V8h1V7H4V6zm7 1v2h2V7zm3-1v1h1V6Z',
 random:'M1 1h14v14H1zm2 2v2h2V3zm8 0v2h2V3zM7 7v2h2V7zm-4 4v2h2v-2zm8 0v2h2v-2z'
};
const keys=Array.from(document.querySelectorAll('[data-action]'));
for(const btn of keys){
 const id=btn.dataset.action;
 btn.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 16 16"><path fill-rule="evenodd" fill="'+({rub:'#db485d',hang:'#4d43bf',belly:'#ae5c41'}[id]||'#242943')+'" d="'+icons[id]+'"/></svg>');
 btn.addEventListener('click',()=>act(id))
}
const clips={rub:L('再来一下，就一下。',"One more pat. Just one."),wave:L('你好，人类！',"Hello, human!"),belly:L('肚皮限时开放。',"Belly rubs for a limited time."),type:L('这行代码我踩过了。',"I stepped on that line of code."),game:L('等我打完这一局。',"One more round!"),tilt:L('你说，今天不加班？',"Wait, we get to leave on time?"),yawn:L('困意正在传染。',"Yawns are contagious."),lift:L('起飞！',"Liftoff!"),hang:L('好高！',"So high!"),land:L('安全着陆。',"Landed safely.")};
const promptText=say.textContent;
let active='',timer=0,grip=null,up=false,sequence=0,hits=0;
const webm=!!video.canPlayType('video/webm; codecs="vp9"')&&!/iPhone|iPad|iPod|Version\/.+Safari/.test(navigator.userAgent);
const stills={A:'media/A.webp',C:'media/C.webp'};
function posture(hanging){
 still.src=hanging?stills.C:stills.A;still.hidden=false;video.hidden=true
}
function reset(){
 sequence++;clearTimeout(timer);up=false;grip=null;field.classList.remove('up');cat.classList.remove('moving');cat.style.translate='';active='';cat.dataset.playing='sit';video.pause();posture(false);say.textContent=promptText;
 for(const b of keys){b.removeAttribute('aria-pressed');if(b.dataset.action==='hang')b.lastChild.nodeValue=L('拎起来',"Pick up")}
}
function play(id,loop=false){
 const mine=++sequence;
 active=id;say.textContent=clips[id];cat.dataset.playing=id;
 clearTimeout(timer);video.pause();posture(up);
 const done=()=>{if(sequence!==mine)return;if(id==='lift'&&up){play('hang',true);return}if(!up){reset();cat.dataset.playing='sit'}};
 const fallback=()=>{if(mine!==sequence)return;posture(up);if(!up)say.textContent=L('浏览器暂不支持此动作，试试拎起来。',"This clip is unavailable here. Try picking me up.");if(!loop)timer=setTimeout(done,id==='lift'?200:2300)};
 if(!webm){fallback();return}
 video.loop=loop;video.onended=done;video.onerror=fallback;
 video.onplaying=()=>{if(mine===sequence){video.hidden=false;still.hidden=true}};
 video.src='media/'+id+'.webm';video.play().catch(e=>{if(e.name!=='AbortError')fallback()});
}
function mark(key){
 for(const b of keys){const on=b.dataset.action===key;b.setAttribute('aria-pressed',String(on));if(b.dataset.action==='hang')b.lastChild.nodeValue=up?L('放下来',"Put down"):L('拎起来',"Pick up")}
}
function lift(){up=true;field.classList.add('up');mark('hang');play('lift')}
function drop(){up=false;cat.style.translate='';field.classList.remove('up');cat.classList.remove('moving');mark('');play('land')}
function act(id){
 if(grip)return;
 if(id==='hang'){if(up){drop();return}lift();cat.style.translate='0 -9%';return}
 if(up)reset();
 const options=['wave','tilt','yawn','rub','type','game','belly'].filter(v=>v!==active);
 mark(id);play(id==='random'?options[Math.floor(Math.random()*options.length)]:id)
}
cat.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0||grip)return;
 cat.setPointerCapture(e.pointerId);grip={x:e.clientX,y:e.clientY,id:e.pointerId,drag:false,box:cat.getBoundingClientRect()};
};
cat.onpointermove=e=>{
 if(!grip||grip.id!==e.pointerId)return;
 const dx=e.clientX-grip.x,dy=e.clientY-grip.y;
 if(!grip.drag&&Math.hypot(dx,dy)<5)return;
 if(!grip.drag){grip.drag=true;if(!up)lift();cat.classList.add('moving')}
 const f=$('#hero').getBoundingClientRect(),r=grip.box,clamp=(a,v,b)=>Math.max(a,Math.min(v,b));
 const x=clamp(f.left-r.left-r.width*.17,dx,f.right-r.right+r.width*.17),y=clamp(f.top-r.top,dy,f.bottom-r.bottom);
 cat.style.translate=x+'px '+y+'px'
};
function finish(e){
 if(!grip||grip.id!==e.pointerId)return;
 const moved=grip.drag;grip=null;
 if(moved||up)drop();else if(e.type==='pointerup')act(['rub','wave','tilt'][hits++%3])
}
cat.onpointerup=cat.onpointercancel=cat.onlostpointercapture=finish;
cat.onclick=e=>{if(e.detail===0){if(up)drop();else act('rub')}};
addEventListener('keydown',e=>{if(e.key==='Escape')reset()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()});
const remote=location.hostname.endsWith('.github.io')?location.hostname.split('.')[0]+'/'+location.pathname.split('/')[1]:'';
if(remote){
 const repo='https://github.com/'+remote;
 $('#repo').href=repo;$('#get').href=repo+'/releases/tag/v0.1.0';$('#terms').href=repo+'/blob/main/ASSETS-LICENSE.md'
}else{
 $('#get').onclick=()=>{$('#guide').open=true};
 $('#repo').title=L('本地查看项目 README',"Read the local README")
}
$('.links a[href*=guide]').onclick=()=>{$('#guide').open=true}

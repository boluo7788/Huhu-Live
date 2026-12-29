'use strict'
const macDesktop=/Mac/.test(window.navigator?.platform||'')
const native=!!window.__TAURI__
const invoke=(cmd,data,opts)=>native?window.__TAURI__.core.invoke(cmd,data,opts):Promise.resolve(null)
const listen=(event,cb)=>native&&window.__TAURI__.event.listen(event,e=>cb(e.payload))
const emit=(event,data)=>native&&window.__TAURI__.event.emit(event,data)
const $=id=>document.getElementById(id)
const find=id=>shots.find(a=>a.id===id)
const pose={A:L('端坐',"Sitting"),B:L('蜷睡',"Sleeping"),C:L('悬空',"Dangling")}
const blob=async file=>URL.createObjectURL(new Blob([await invoke('asset',{file})],{type:file.endsWith('.webm')?'video/webm':'image/webp'}))
let family,member,stills={},generation=0
const portrait=async(key,name)=>URL.createObjectURL(new Blob([await invoke('picture',{key,name})],{type:'image/webp'}))
async function loadActor(){
 const serial=++generation
 const next=await invoke('household')
 const current=next.items.find(v=>v.key===next.active)
 if(!current)throw Error(L('没有可用的宠物。请在宠物之家添加。',"No pets available. Add one in Pet Home."))
 const sprites={}
 for(const k of ['A','B','C']){
  if(!current.poses.includes(k+'.webp')){sprites[k]=sprites.A;continue}
  const im=new Image()
  im.src=await portrait(current.key,k+'.webp')
  try{await im.decode();sprites[k]=im}catch(e){URL.revokeObjectURL(im.src);if(k==='A')throw e;sprites[k]=sprites.A}
 }
 if(generation!==serial){Object.values(sprites).forEach(i=>URL.revokeObjectURL(i.src));return}
 Object.values(stills).forEach(i=>URL.revokeObjectURL(i.src))
 family=next;member=current;stills=sprites
 shots=defaults.concat((member.profile.custom||[]).map((a,i)=>({...a,no:String(32+i),group:L('自定义',"Custom")})))
}
let init=loadActor()
const wait=ms=>new Promise(r=>setTimeout(r,ms))
class Screen{
 constructor(canvas){
  this.el=canvas;this.ctx=canvas.getContext('2d')
  const mask=document.createElement('canvas'); mask.width=mask.height=1
  this.mask=mask.getContext('2d',{willReadFrequently:true})
  this.serial=0;this.cache=new Map();this.video=null;this.timer=0
 }
 hit(x,y){
  const v=this.video
  const src=v?.isConnected && v.readyState>=2?v:this.el
  const ctx=this.mask
  ctx.clearRect(0,0,1,1)
  ctx.drawImage(src,Math.floor(x*(src.videoWidth||src.width)),Math.floor(y*(src.videoHeight||src.height)),1,1,0,0,1,1)
  return ctx.getImageData(0,0,1,1).data[3]>35
 }
 async sheet(name){
  if(!this.cache.has(name)){
   const pending=blob(name).then(async url=>{
    try{const im=new Image();im.src=url;await im.decode();return im}
    finally{URL.revokeObjectURL(url)}
   })
   pending.catch(()=>this.cache.delete(name));this.cache.set(name,pending)
   if(this.cache.size>2)this.cache.delete(this.cache.keys().next().value)
  }
  return this.cache.get(name)
 }
 paint(src,x=0,y=0,w=src.videoWidth||src.width,h=src.videoHeight||src.height){
  const c=this.ctx
  const size=w===h?Math.max(640,w):640;if(this.el.width!==size)this.el.width=this.el.height=size;c.clearRect(0,0,size,size);c.drawImage(src,x,y,w,h,0,0,size,size)
 }
 stop(freeze=false){
  this.serial++;clearTimeout(this.timer)
  if(this.video){
   const v=this.video
   // Hold the last decoded pose while the next clip loads, without per-frame readback.
   if(freeze&&v.isConnected&&v.readyState>=2)this.paint(v)
   v.onerror=v.onended=null;v.pause();v.remove();this.el.style.opacity="";URL.revokeObjectURL(v.src);v.removeAttribute('src');v.load();this.video=null
  }
 }
 async still(key){this.stop();const token=this.serial;await init;if(token===this.serial)this.paint(stills[key])}
 async play(meta,loop,end,fail,start=0){
  this.stop(true)
  const token=this.serial,alive=()=>this.serial===token
  const bad=err=>{if(alive()){this.stop();fail?.(err)}}
  const sprites=async()=>{
   let i=start,deadline=0
   const size=meta.size,period=1000/meta.fps
   const frame=async()=>{
    if(!alive())return
    try{
     const sheet=await this.sheet(meta.pages[i>>4])
     if(!alive())return
     this.paint(sheet,i%4*size,Math.floor(i/4)%4*size,size,size)
     this.frame=i
     this.onFrame?.(i)
     if(!deadline)deadline=performance.now()
     deadline=Math.max(performance.now(),deadline+period)
     if(i%16===6&&meta.pages[(i>>4)+1])this.sheet(meta.pages[(i>>4)+1]).catch(()=>{})
     if(++i>=meta.frames){if(!loop){this.timer=setTimeout(()=>alive()&&end?.(),1000/meta.fps);return}i=0}
     this.timer=setTimeout(frame,Math.max(0,deadline-performance.now()))
    }catch(e){bad(e)}
   }
   await frame()
  }
  // Use the original RGBA sheets on WebKit, including 960 px pickup clips.
  if(macDesktop)return sprites()
  const dragClip=['lift','hang','land'].includes(meta.id)
  // Test real decoded pixels. Some video backends claim VP9 but discard alpha.
  try{
   // Never enlarge the 384px proxy. Account for Windows display scaling.
   const pixels=Math.ceil(Math.max(innerWidth,innerHeight)*window.devicePixelRatio)
   const low=!dragClip&&this.el.id==='cat'&&cfg.energy==='eco'&&pixels<=384
   const url=low?await blob(meta.video.replace(/\.webm$/,'-eco.webm')).catch(()=>blob(meta.video)):await blob(meta.video)
   if(!alive()){URL.revokeObjectURL(url);return}
   const v=document.createElement('video')
   this.video=v;v.muted=true;v.playsInline=true;v.loop=loop;v.src=url
   await Promise.race([v.play(),wait(3000).then(()=>{throw Error('timeout')})])
   if(!alive())return
   const probe=document.createElement('canvas').getContext('2d')
   probe.drawImage(v,0,0,4,4,0,0,4,4)
   if(probe.getImageData(0,0,1,1).data[3]>10)throw Error('opaque')
   // Let WebView2 composite VP9 directly. Keep the canvas for stills and atlas fallback.
   v.setAttribute('aria-hidden','true')
   v.className='clip'
   this.el.after(v)
   this.el.style.opacity='0'
   v.onended=()=>{if(alive()&&!loop)end?.()}
   v.onerror=()=>{if(alive())bad(Error(L('视频损坏',"Damaged video")))}
  }catch(e){
   if(!alive())return
   if(this.video){this.video.pause();this.video.remove();this.el.style.opacity="";URL.revokeObjectURL(this.video.src);this.video=null}
   return sprites()
  }
 }
}

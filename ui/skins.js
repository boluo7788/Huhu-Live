'use strict'
// Only data crosses the webview boundary. Imported files cannot supply markup, CSS or URLs.
const Skins=(()=>{
 const keys=['paper','ink','pick','accent','onAccent']
 const palette=(paper,ink,pick,accent,onAccent)=>({paper,ink,pick,accent,onAccent})
 const builtins=[
  ['A','经典','Classic',palette('#ffffff','#141414','#141414','#141414','#ffffff')],
  ['B','极简','Minimal',palette('#fffefa','#141414','#f1ede5','#141414','#ffffff')],
  ['C','游戏','Arcade',palette('#141414','#fafafa','#fafafa','#fafafa','#141414')],
  ['D','日系 16-bit','16-bit Sky',palette('#faf8e6','#20385b','#ffe298','#325fa1','#ffffff')],
  ['E','极简像素','Soft Pixel',palette('#fbfbf7','#213d38','#e4eee7','#12635b','#ffffff')]
 ].map(([id,zh,en,colors])=>({id,base:id,zh,en,colors}))
 const colorIcons={k:'#213650',g:'#55a673',e:'#31815b',w:'#ffffff',r:'#ff7966',s:'#d94846',
  p:'#ff9fb0',y:'#ffda62',o:'#ffb65a',a:'#d58a37',b:'#67acfa'}
 function spriteFor(skin,key,size=20){
  if(skin.base==='D')return sprite(key,size,false,colorIcons)
  if(skin.base==='E')return sprite(key,size,false,{...colorIcons,k:'#364b44',b:'#82c4af',p:'#f8ac97',r:'#f7795f',s:'#de644e'})
  return sprite(key,size,skin.base==='C')
 }
 function sky(){
  return '<div aria-hidden="true" class="sky">'+spriteFor(builtins[3],'cloud',37)+spriteFor(builtins[3],'star',14)+spriteFor(builtins[3],'cat',27)+spriteFor(builtins[3],'cloud',27)+'</div>'
 }
 function luminance(hex){
  const linear=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4)
  return linear[0]*.2126+linear[1]*.7152+linear[2]*.0722
 }
 function contrast(a,b){
  const x=luminance(a),y=luminance(b)
  return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)
 }
 function parse(input){
  const invalid=()=>{throw Error(L('皮肤格式有误，请使用 v1 JSON 模板。','Invalid skin. Use a v1 JSON template.'))}
  if(input?.version!==1||!['D','E'].includes(input.base)||!/^skin-[a-z0-9-]{1,32}$/.test(String(input.id))||typeof input.id!=='string')invalid()
  const {id,base,colors}=input
  for(const v of [input.name,input.nameEn??input.name]){
   if(typeof v!=='string'||!v.trim()||v.length>32||/[<>\x00-\x1f]/.test(v))invalid()
  }
  const safe={}
  for(const key of keys){
   if(typeof colors?.[key]!=='string'||!/^#[0-9a-f]{6}$/i.test(colors[key]))invalid()
   safe[key]=colors[key]
  }
  for(const [a,b] of [['ink','paper'],['ink','pick'],['accent','onAccent']]){
   if(contrast(safe[a],safe[b])<4.5)throw Error(L('皮肤文字对比度不足，至少需要 4.5:1。','Skin text needs at least 4.5:1 contrast.'))
  }
  return {version:1,id,base,name:input.name.trim(),nameEn:(input.nameEn??input.name).trim(),colors:safe}
 }
 function list(state){
  const all=[...builtins]
  if(Array.isArray(state.skins))for(const value of state.skins.slice(0,12)){
   try{
    const skin=parse(value)
    if(!all.some(item=>item.id===skin.id))all.push(skin)
   }catch{} // A damaged optional palette must not block timers or built-in themes.
  }
  return all
 }
 const label=v=>L(v.zh??v.name,v.en??v.nameEn)
 function current(state,dark){
  const all=list(state)
  const id=state.followSystem?(dark?state.darkTheme:state.lightTheme):state.theme
  return all.find(v=>v.id===id)??all.find(v=>v.id===state.theme)??builtins[0]
 }
 function apply(el,skin){
  if(el.classList.contains('app')){
   el.dataset.skin=skin.base
   el.dataset.skinId=skin.id
  }else{
   el.className=skin.base
   el.dataset.skin=skin.id
  }
  for(const key of keys)el.style.setProperty('--skin-'+key,skin.colors[key])
  el.style.colorScheme=luminance(skin.colors.paper)<.2?'dark':'light'
 }
 function timer(skin,label,paused,rest){
  const compact=skin.base==='E'
  const badge=paused?'Ⅱ':rest?L('休','B'):skin.base==='C'?sprite('kitty',20,false):spriteFor(skin,'tomato',compact||skin.base==='B'?16:20)
  return badge+(compact?'<b>'+label+'</b>':pixels(innerWidth>=350?2.5:2,label))
 }
 return {list,current,parse,label,apply,spriteFor,sky,timer}
})()

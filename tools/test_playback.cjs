// Exercise the actual player with a minimal video backend. No desktop or user library required.
const {readFileSync}=require('node:fs')
const {join}=require('node:path')
const vm=require('node:vm')
const assert=require('node:assert/strict')
const code=readFileSync(join(__dirname,'../ui/player.js'),'utf8')
const requests=[]
const context={clearRect(){},drawImage(){},getImageData:()=>({data:[0,0,0,0]})}
const makeElement=()=>({getContext:()=>context,play:async()=>{},setAttribute(){},style:{},after(){}})
const globals={
 L:(zh,en)=>en,
 window:{devicePixelRatio:1,__TAURI__:{core:{invoke:async(name,{file}={})=>{
  if(name==='household')return {items:[{key:'sample',profile:{custom:[]},poses:[]}],active:'sample'}
  requests.push(file)
  if(file==='missing-eco.webm')throw Error('no proxy')
  return new Uint8Array()
 }}}},
 Blob,URL:{createObjectURL:()=>'',revokeObjectURL(){}},Image:class{async decode(){}},
 defaults:[],shots:[],document:{createElement:makeElement},cfg:{},clearTimeout,setTimeout(){}
}
const Screen=vm.runInNewContext(code+'\nScreen',globals)
async function check(mode,size,dpr,expected,id='cat',name='cat'){
 Object.assign(globals,{cfg:{energy:mode},innerWidth:size,innerHeight:size})
 globals.window.devicePixelRatio=dpr
 requests.length=0
 const player=new Screen({...makeElement(),id})
 await player.play({video:name+'.webm',id:name},false)
 assert.deepEqual(requests,expected.map(x=>x+'.webm'))
 assert(player.video)
}
;(async()=>{
 await check(undefined,540,1,['cat'])
 await check(undefined,260,1,['cat'])
 await check('quality',240,1,['cat'])
 await check('smooth',240,1,['cat'])
 await check('eco',540,1,['cat'])
 await check('eco',320,1.25,['cat'])
 await check('eco',256,1.5,['cat-eco'])
 await check('eco',257,1.5,['cat'])
 await check('eco',300,1,['cat'],'preview')
 await check('eco',300,1,['missing-eco','missing'],'cat','missing')
 globals.window.navigator={platform:'MacIntel'}
 globals.performance=performance
 const MacScreen=vm.runInNewContext(code+'\nScreen',{...globals})
 requests.length=0
 const player=new MacScreen({...makeElement(),id:'cat'})
 const clip={video:'hang.webm',id:'hang',frames:32,fps:24,size:960,pages:['a.webp','b.webp']}
 await player.play(clip,false,null,err=>{throw err},17)
 assert.deepEqual(requests,['b.webp'])
 assert.equal(player.el.width,960)
 assert.equal(player.frame,17)
 assert.equal(player.video,null)
 console.log('OK: 10 Windows playback checks and Mac native-size atlas seeking')
})().catch(err=>{console.error(err);process.exitCode=1})

// Offline browser regression for the real panel and clock, using public artwork only.
const {chromium}=require('playwright-core')
const fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const root=path.resolve(__dirname,'..')
const output=path.join(root,'work','skins')
const source=n=>pathToFileURL(path.join(root,'ui',n)).href
const pic=fs.readFileSync(path.join(root,'site/media/A.webp')).toString('base64')
const preset=require('../examples/osmanthus.json')
// A pointer crossing a gap must never manufacture a first-row selection.
async function checkMenuPointer(desk,locale){
 const failures=[]
 for(const id of ['A','B','C','D','E']){
  await desk.mouse.move(328,570)
  await desk.evaluate(async id=>{
   s=Planner.init(null);s.theme=id
   await openPanel('menu',false)
  },id)
  const menu=desk.locator('#panel.menu')
  const first=menu.locator('[data-a="focus"]')
  const moves=menu.locator('[data-a="moves"]')
  const bounds=await moves.boundingBox()
  const firstBox=await first.boundingBox()
  const hr=await menu.locator('hr').boundingBox()
  const frame=await menu.boundingBox()
  const x=bounds.x+bounds.width/2
  const snapshot=async(label,action='')=>{
   const actual=await desk.evaluate(()=>{
    const rows=Array.from(panel.querySelectorAll('.row'))
    const neutral=getComputedStyle(rows.find(r=>!r.matches(':hover')&&r.dataset.a!=='focus'))
    return {
     page,started:!!s.timer,
     hover:rows.filter(r=>r.matches(':hover')).map(r=>r.dataset.a).join(','),
     lit:rows.filter(r=>{
      const cs=getComputedStyle(r)
      return cs.backgroundColor!==neutral.backgroundColor||cs.color!==neutral.color||cs.fontWeight!==neutral.fontWeight
     }).map(r=>r.dataset.a).join(','),
     selected:document.activeElement?.dataset.a||''
    }
   })
   if(actual.page!=='menu'||actual.started||actual.hover!==action||actual.lit!==action)
    failures.push([id,label,actual.hover,actual.lit,actual.page,actual.selected])
  }
  await snapshot('open')
  for(const row of await menu.locator('.row').all()){
   await row.hover()
   await snapshot('each row',await row.getAttribute('data-a'))
  }
  await desk.mouse.move(x,bounds.y+10)
  await snapshot('moves','moves')
  await desk.mouse.move(x,bounds.y-2)
  await snapshot('margin')
  await desk.mouse.move(x,hr.y+.5)
  await snapshot('divider')
  await desk.mouse.click(x,hr.y+.5)
  await snapshot('divider click')
  await desk.mouse.move(x,firstBox.y-3)
  await snapshot('above first')
  await desk.mouse.move(x,frame.y+6)
  await snapshot('top')
  await desk.mouse.move(328,570)
  await snapshot('outside')
  await desk.keyboard.press('Tab')
  for(let i=0;i<4&&!(await desk.evaluate(()=>document.activeElement?.matches('.row')));i++)await desk.keyboard.press('Tab')
  assert(await desk.evaluate(()=>document.activeElement.matches('.row:focus-visible')&&getComputedStyle(document.activeElement).outlineStyle!=='none'))
  await desk.mouse.move(x,bounds.y+12)
  await snapshot('switch keyboard to mouse','moves')
  if(id==='D'){
   await desk.mouse.move(bounds.x+1,bounds.y+1)
   await snapshot('pixel corner','moves')
  }
  await desk.mouse.move(x,bounds.y+1)
  await desk.mouse.down()
  assert.deepEqual(await moves.boundingBox(),bounds,'Pressing a menu row must not move it')
  await desk.mouse.up()
  await desk.waitForFunction(()=>page==='moves')
  await desk.evaluate(()=>openPanel('menu',false))
  await desk.mouse.move(328,570)
  await first.focus()
  await desk.keyboard.press('Enter')
  await desk.waitForFunction(()=>page==='focus')
 }
 console.log(locale,'pointer checks',failures.length,'unexpected transitions',JSON.stringify(failures.slice(0,9)))
 assert.equal(failures.length,0)
 await desk.evaluate(()=>{s=Planner.init(null)})
}
async function exercise(browser,locale){
 const ctx=await browser.newContext({locale,viewport:{width:340,height:600},colorScheme:'light'})
 const issues=[]
 await ctx.addInitScript(data=>{
  const listeners={}
  window.events=listeners
  window.__TAURI__={core:{invoke:async(name,args)=>{
   if(name==='agenda')return JSON.parse(localStorage.getItem('testOrganizer')||'null')
   if(name==='commit'){
    if(window.rejectSave)throw Error('test failed write')
    localStorage.setItem('testOrganizer',JSON.stringify(args.data))
   }
   if(name==='household')return {active:'huhu',items:[{key:'huhu',profile:{},poses:['A.webp']}]}
   if(name==='picture')return Uint8Array.from(atob(data),v=>v.charCodeAt(0))
   if(name==='catalog'||name==='config')return {}
   if(name==='position_panel')window.lastPosition=args
  }},event:{listen:async(n,fn)=>{listeners[n]=fn},emit:async(n,payload)=>{
   if(n==='agenda-update')window.sent=payload
  }}}
 },pic)
 const desk=await ctx.newPage(),pet=await ctx.newPage()
 for(const p of [desk,pet]){
  p.setDefaultTimeout(5000)
  p.on('pageerror',e=>issues.push(e.message))
 }
 await desk.goto(source('desk.html'))
 await desk.waitForFunction(()=>!!window.sent)
 await checkMenuPointer(desk,locale)
 await pet.goto(source('index.html'))
 await pet.waitForFunction(()=>!!window.events['agenda-update'])
 await desk.evaluate(async()=>{
  Planner.add(s,'1',null);Planner.add(s,'2',null)
  Planner.start(s,25,5,1,'')
  await openPanel('options',false)
  $('water').value='42'
 })
 for(const id of ['D','E','B','C','A']){
  await desk.evaluate(id=>click('theme:'+id),id)
  assert.equal(await desk.inputValue('#water'),'42')
  assert.equal(await desk.locator('[aria-pressed=true]').count(),1)
  assert.equal(await desk.evaluate(()=>sent.theme),id)
 }
 for(const id of ['D','E']){
  await desk.evaluate(async id=>{
   await openPanel('options',false)
   await click('theme:'+id)
  },id)
  if(locale==='zh-CN')await desk.screenshot({path:path.join(output,id+'-settings.png'),omitBackground:true})
  await desk.evaluate(()=>openPanel('menu',false))
  assert.equal(await desk.locator('.row').count(),5)
  const state=await desk.evaluate(()=>window.sent)
  assert.equal(state.theme,id)
  for(const width of [160,185,186,225,226,250,251,300,350,540]){
   await pet.setViewportSize({width,height:width})
   const metrics=await pet.evaluate(({state,width})=>{
    state.timer.until=Date.now()+1115600
    events['agenda-update']({payload:state})
    const r=clock.getBoundingClientRect()
    return [r.left,r.right,r.top,r.bottom,clock.className,clock.scrollWidth-clock.clientWidth]
   },{state,width})
   assert(metrics[0]>=0&&metrics[1]<=width&&metrics[2]>=0&&metrics[3]<=width*.215&&metrics[4]===id&&metrics[5]<=1,JSON.stringify(metrics))
   if(width===300&&locale==='zh-CN'){
    await pet.screenshot({path:path.join(output,id+'-clock.png'),omitBackground:true})
    await desk.screenshot({path:path.join(output,id+'-menu.png'),omitBackground:true,clip:{x:0,y:0,...await desk.evaluate(()=>({width:lastPosition.width,height:lastPosition.height}))}})
   }
  }
  await desk.evaluate(()=>click('pause'))
  assert.equal(await desk.evaluate(()=>s.timer.paused),true)
  await desk.evaluate(async()=>{await openPanel('menu',false);await click('pause')})
  assert.equal(await desk.evaluate(()=>s.timer.paused),false)
  await desk.reload()
  await desk.waitForFunction(()=>!!window.sent)
  assert.equal(await desk.evaluate(()=>sent.theme),id)
  await desk.evaluate(async()=>{await openPanel('options',false);$('water').value='42'})
 }
 await desk.locator('#moreSkins summary').click()
 await desk.check('#follow')
 await desk.waitForFunction(()=>s.followSystem)
 await desk.emulateMedia({colorScheme:'dark'})
 await desk.waitForFunction(()=>sent.theme==='C')
 assert.equal(await desk.inputValue('#water'),'42')
 await desk.selectOption('#darkTheme','D')
 await desk.waitForFunction(()=>sent.theme==='D')
 await desk.emulateMedia({colorScheme:'light'})
 await desk.waitForFunction(()=>sent.theme==='E')
 const [chooser]=await Promise.all([
  desk.waitForEvent('filechooser'),desk.click('[data-a="importSkin"]')
 ])
 await chooser.setFiles(path.join(root,'examples','osmanthus.json'))
 await desk.waitForFunction(id=>sent.theme===id,preset.id)
 assert.equal(await desk.evaluate(()=>sent.theme),preset.id)
 assert.equal(await desk.evaluate(()=>s.followSystem),false)
 assert.equal(await desk.evaluate(()=>getComputedStyle(panel).backgroundColor),'rgb(22, 63, 67)')
 const imported=await desk.evaluate(()=>sent)
 await pet.evaluate(state=>events['agenda-update']({payload:state}),imported)
 assert.equal(await pet.evaluate(()=>getComputedStyle(clock).backgroundColor),'rgb(22, 63, 67)')
 const errors=await desk.evaluate(async p=>{
  const rejected=[]
  for(const bad of [{...p,id:'A'},{...p,name:'<svg onload=alert()>'},{...p,colors:{...p.colors,paper:'url(https://invalid)'}},{...p,colors:{...p.colors,paper:p.colors.ink}}]){
   try{Skins.parse(bad);rejected.push(false)}catch{rejected.push(true)}
  }
  return rejected
 },preset)
 assert(errors.every(Boolean))
 await desk.evaluate(()=>click('deleteSkin'))
 assert.equal(await desk.evaluate(()=>sent.theme),'E')
 await desk.evaluate(async()=>{window.rejectSave=true;await click('theme:D')})
 assert.equal(await desk.evaluate(()=>document.body.dataset.skin),'E')
 if(locale==='zh-CN')await capturePair(ctx)
 assert.deepEqual(issues,[])
 await ctx.close()
}
// Capture both real webviews on a neutral backdrop for visual review.
async function capturePair(ctx){
 const page=await ctx.newPage()
 await page.setViewportSize({width:1030,height:405})
 await page.goto(source('desk.html'))
 await page.evaluate(()=>{
  document.body.replaceChildren()
  document.body.style.cssText='margin:0;padding:0;background:#f8f7f2;display:flex;gap:10px'
  for(const [id,title] of [['D','日系 16-bit'],['E','极简像素']]){
   const sample=document.createElement('div')
   sample.style.cssText='width:510px;height:405px;position:relative;background:linear-gradient(#fbdfc6 5%,#f9dcc1 22%,#cedee1 53%,#b5cfd7 85%,#edd5c7)'
   const heading=document.createElement('div')
   heading.style.cssText='font:600 17px/44px "Microsoft YaHei UI",sans-serif;color:#1c383e;background:#f8f7f2;padding:0 20px'
   heading.textContent=title
   sample.append(heading)
   for(const view of ['pet','desk']){
    const f=document.createElement('iframe')
    f.name=view+id;f.src=view==='desk'?'desk.html':'index.html'
    f.style.cssText='position:absolute;border:0;'+(view==='pet'?'left:185px;top:68px;width:342px;height:342px':'left:32px;top:126px;width:226px;height:270px')
    sample.append(f)
   }
   document.body.append(sample)
  }
 })
 for(const name of ['deskD','deskE','petD','petE']){
  const iframe=await page.locator('iframe[name="'+name+'"]').elementHandle()
  const frame=await iframe.contentFrame()
  await frame.waitForURL(name.startsWith('desk')?'**/desk.html':'**/index.html')
 }
 for(const id of ['D','E']){
  const desk=page.frame({name:'desk'+id}),pet=page.frame({name:'pet'+id})
  await desk.waitForFunction(()=>!!window.sent)
  await pet.waitForFunction(()=>!!window.events?.['agenda-update'])
  await desk.evaluate(async id=>{
   s=Planner.init(null);s.theme=id
   Planner.add(s,'1',null);Planner.add(s,'2',null)
   Planner.start(s,25,5,1,'')
   await openPanel('menu',false)
  },id)
 }
 for(const id of ['D','E'])await page.frame({name:'pet'+id}).evaluate(id=>{
  events['agenda-update']({payload:{theme:id,timer:{phase:'focus',until:Date.now()+1115950,duration:1500000}}})
 },id)
 await page.screenshot({path:path.join(output,'pixel-pair.png')})
}
;(async()=>{
 fs.mkdirSync(output,{recursive:true})
 const browser=await chromium.launch({channel:'msedge',headless:true})
 try{for(const locale of ['zh-CN','en-US'])await exercise(browser,locale)}
 finally{await browser.close()}
 console.log('PASS · themes, clocks, sizes, switching, persistence, imports, fallback, appearance and unsaved settings')
})().catch(e=>{console.error(e);process.exitCode=1})

// Exercise the actual dialog renderer in Edge without touching a user's pet library.
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const path=require('node:path')
const fs=require('node:fs')
const root=path.resolve(__dirname,'..')
const ui=name=>path.join(root,'ui',name)
const out=path.join(root,'work','forms')
const sizes=[[1060,750,1],[800,560,1.25],[800,502,1.5],[440,540,2]]
const installChecks=()=>{
 window.checkFields=(scope,skin)=>{
  const errors=[]
  const expected=skin==='D'?'rgb(32, 56, 91)':skin==='E'?'rgb(33, 61, 56)':skin==='C'?'rgb(250, 250, 250)':'rgb(20, 20, 20)'
  for(const el of scope.querySelectorAll('input,select,textarea')){
   if(!el.getClientRects().length)continue
   const scroller=el.closest('section,.fields')
   const start=scroller?.scrollTop||0
   const before=el.getBoundingClientRect()
   el.focus({preventScroll:true})
   const after=el.getBoundingClientRect(),css=getComputedStyle(el)
   if(document.activeElement!==el||css.outlineColor!==expected||css.outlineWidth!=='2px'||css.outlineStyle!=='solid')
    errors.push(el.id+' focus '+css.outline)
   if(before.x!==after.x||before.width!==after.width||before.y+start!==after.y+(scroller?.scrollTop||0)||before.height!==after.height)
    errors.push(el.id+' shifted')
  }
  return errors
 }
}
async function exercise(browser,locale,[width,height,deviceScaleFactor]){
 const page=await browser.newPage({locale,viewport:{width,height},deviceScaleFactor})
 try{
  if(process.env.HUHU_FORM_SHOTS)fs.mkdirSync(out,{recursive:true})
  const html=fs.readFileSync(ui('studio.html'),'utf8').split('<script')[0].replace(/<link[^>]+>/g,'')
  await page.setContent(html)
  await page.evaluate(installChecks)
  await page.evaluate(()=>document.body.className='app')
  for(const name of ['studio.css','house.css'])await page.addStyleTag({path:ui(name)})
  for(const name of ['i18n.js','studio-labels.js','skins.js','shots.js','house.js'])await page.addScriptTag({path:ui(name)})
  await page.evaluate(()=>{
   window.$=id=>document.getElementById(id)
   const profile={name:L('呼呼','Huhu'),species:L('猫','Cat'),
    description:L('蓝眼银白短毛猫，圆脸、粉色小鼻、浅银额纹和灰尾尖','A silver-white shorthair with blue eyes, a small pink nose and a grey tail tip.'),
    author:'Huhu-Live',license:L('角色素材单独授权，未附加开放许可。','Separate terms apply to the artwork.'),
    behavior:{weights:{}},quality:{},custom:[]}
   window.member={key:'huhu',profile,poses:[],refs:[]}
   window.family={items:[member]}
   window.active=shots[0]
  })
  for(const skin of ['A','B','C','D','E']){
   const errors=await page.evaluate(skin=>{
    Skins.apply(document.body,Skins.current({theme:skin},false))
    const errors=checkFields(document.querySelector('main'),skin)
    if($('search').offsetHeight!==$('filter').offsetHeight)errors.push('search row')
    if($('quality').offsetHeight!==$('qualityApply').offsetHeight)errors.push('quality row')
    const dialog=$('options')
    dialog.showModal()
    errors.push(...checkFields(dialog,skin))
    const fields=['interval','sleep','energy'].map(id=>$(id).getBoundingClientRect())
    if(fields.some(r=>r.left!==fields[0].left||r.right!==fields[0].right))errors.push('settings columns')
    if(dialog.scrollWidth>dialog.clientWidth)errors.push('settings overflow')
    if(innerWidth>=800&&$('sleep').parentNode.offsetHeight>40)errors.push('wrapped settings label')
    dialog.close()
    return errors
   },skin)
   assert.deepEqual(errors,[],locale+' '+skin+' '+width+': '+errors.join(', '))
   if(process.env.HUHU_FORM_SHOTS&&width===1060&&skin==='B'){
    await page.evaluate(()=>$('options').showModal())
    await page.locator('#options').screenshot({path:path.join(out,locale+'-settings.png')})
    await page.evaluate(()=>$('options').close())
   }
  }
  for(const skin of ['A','B','C','D','E'])for(const kind of ['edit','create','action','quality','behavior','photos']){
   const result=await page.evaluate(({kind,skin})=>{
    Skins.apply(document.body,Skins.current({theme:skin},false))
    const open={edit:()=>role(false),create:()=>role(true),action:newAction,
     quality:qualityDialog,behavior:behaviorEditor,photos:photoEditor}
    open[kind]()
    const form=$('edit'),area=form.querySelector('.fields')
    const rect=el=>el.getBoundingClientRect()
    const inputs=[...area.querySelectorAll('label > :is(input,textarea,select):not([data-weight])')]
    const first=rect(inputs[0]),box=rect(form),scroll=rect(area)
    const errors=checkFields(form,skin)
    for(const input of inputs){
     input.focus({preventScroll:true})
     const r=rect(input)
     if(Math.abs(first.x-r.x)>.1 || Math.abs(first.right-r.right)>.1)errors.push(input.id+' misaligned')
     if(r.right>scroll.right || r.x<scroll.x)errors.push(input.id+' outside')
     if(input.tagName!=='TEXTAREA' && r.height!==40)errors.push(input.id+' height '+r.height)
    }
    if(box.top<0 || box.bottom>innerHeight || area.scrollWidth>area.clientWidth || form.scrollWidth>form.clientWidth)errors.push('overflow')
    if(rect($('confirm')).top<scroll.bottom+12 || rect($('confirm')).bottom>box.bottom || rect($('dismiss')).bottom>scroll.top+.1)errors.push('buttons')
    if(kind==='edit' && innerWidth>=800 && area.scrollHeight>area.clientHeight)errors.push('profile scroll')
    const last=area.lastElementChild
    area.scrollTop=area.scrollHeight
    if(rect(last).bottom>scroll.bottom+1)errors.push('last row clipped')
    area.scrollTop=0
    if(kind==='edit')$('identity').focus()
    return {errors,language:document.documentElement.lang,count:inputs.length,x:first.x,right:first.right}
   },{kind,skin})
   assert.equal(result.language,locale==='en-US'?'en':'zh-CN')
   assert.deepEqual(result.errors,[],JSON.stringify({locale,width,height,kind,skin,result}))
   if(kind==='edit' && skin==='B'){
    console.log(locale,width,height,deviceScaleFactor,result)
    if(process.env.HUHU_FORM_SHOTS){
     await page.locator('#edit').screenshot({path:path.join(out,locale+'-'+height+'.png')})
    }
   }
   if(kind==='edit'&&width===1060){
    // Tabbing from a single-line field must not bring back a browser focus color.
    await page.locator('#species').click()
    const ring=()=>page.evaluate(()=>getComputedStyle(document.activeElement).outline)
    const single=await ring()
    if(process.env.HUHU_FORM_SHOTS)await page.locator('#edit').screenshot({path:path.join(out,locale+'-'+skin+'-input.png')})
    await page.keyboard.press('Tab')
    assert.equal(await page.evaluate(()=>document.activeElement.id),'identity')
    assert.equal(await ring(),single)
   }
   if(process.env.HUHU_FORM_SHOTS&&width===1060&&skin==='B'&&kind!=='edit'){
    await page.locator('#edit').screenshot({path:path.join(out,locale+'-'+kind+'.png')})
   }
   await page.evaluate(()=>$('edit').close())
  }
  if(width===1060){
   await page.goto("about:blank")
   await page.evaluate(installChecks)
   await page.setViewportSize({width:324,height:600})
   await page.setContent('<!doctype html><body><main id="panel"></main></body>')
   await page.addStyleTag({path:ui('desk.css')})
   await page.addStyleTag({path:ui('skins.css')})
   await page.evaluate(()=>{
    document.documentElement.lang=navigator.language
    Object.defineProperty(window,'localStorage',{value:{getItem:()=>null,removeItem:()=>{}}})
    window.__TAURI__={event:{listen:async()=>{},emit:async()=>{}},core:{invoke:async()=>null}}
   })
   for(const file of ['i18n.js','planner.js','pixels.js','skins.js','desk.js'])await page.addScriptTag({path:ui(file)})
   for(const skin of ['A','B','C','D','E'])for(const view of ['focus','tasks','reminders','options']){
    const errors=await page.evaluate(async({skin,view})=>{
     s.theme=skin
     await openPanel(view,false)
     if(view==='reminders')await click('custom')
     if(view==='options'){$('moreSkins').open=true;$('reminderSettings').open=true}
     const errors=checkFields(panel,skin)
     if(!panel.querySelector('input'))errors.push('missing controls')
     const inputs=[...panel.querySelectorAll('.form input:not([type=checkbox]),#entry,#date')].map(el=>el.getBoundingClientRect())
     if(inputs.some(r=>r.left!==inputs[0].left||r.right!==inputs[0].right||r.height!==inputs[0].height))errors.push('field alignment')
     const section=panel.querySelector('section')
     if(section.scrollWidth>section.clientWidth)errors.push('panel overflow')
     return errors
    },{skin,view})
    assert.deepEqual(errors,[],locale+' '+skin+' '+view+': '+errors.join(', '))
    if(process.env.HUHU_FORM_SHOTS&&skin==='B')await page.locator('#panel').screenshot({path:path.join(out,locale+'-'+view+'.png')})
   }
  }
 }finally{await page.close()}
}
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true})
 try{
  for(const locale of ['zh-CN','en-US'])for(const size of sizes)await exercise(browser,locale,size)
  console.log('PASS 240 dialog layouts, 40 studio/settings layouts, 40 quick panels and field focus')
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})

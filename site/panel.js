const panelEnglish=new URLSearchParams(location.search).get('lang')==='en'
function L(zh,en){return panelEnglish?en:zh}
document.documentElement.lang=L('zh-CN','en')
document.title=L('呼呼的随身面板 · 网页试玩','Huhu quick panel · Demo')
;// The iframe runs the desktop panel with an in-memory adapter. No native APIs.
(async function () {
  const publicRoot = location.protocol === 'file:' ? '../ui/' : 'desktop/'
  const parentOrigin = location.protocol === 'file:' ? '*' : location.origin
  const send = data => parent!==window && parent.postMessage({from: 'huhu-panel', ...data},parentOrigin)
  const allowed = ['focus','tasks','reminders','stats']
  const listeners = {}
  let current = 'focus', alarm, ready = false
  const frame = document.querySelector('#panel')
  // Keep the old desktop timer migration isolated from browser storage.
  Object.defineProperty(window,'localStorage',{value:{getItem:()=>null,removeItem:()=>{}}})
  addEventListener('blur', e => e.stopImmediatePropagation())
  function changed() {
    if (!ready) return
    if (allowed.includes(page)) current = page
    const t = s.timer
    const info = t ? {until:t.until,paused:t.paused,left:t.left,phase:t.phase} : null
    send({view:current,skin:s.theme,timer:info,alert:s.alerts[0]?.title||'',
      height:Math.ceil(frame.offsetHeight+22)})
  }
  function exportMarkdown({markdown,date}) {
    const url=URL.createObjectURL(new Blob([markdown],{type:'text/markdown;charset=utf-8'}))
    const link=document.createElement('a')
    link.download='Huhu-'+date+'.md'
    link.href=url
    link.click()
    setTimeout(()=>URL.revokeObjectURL(url),30000)
  }
  window.__TAURI__ = {
    event: {
      listen:async (key,fn)=>{listeners[key]=fn},
      emit:async key=>{if(key==='agenda-update')changed()}
    },
    core: {invoke:async function (cmd,args) {
      if(cmd==='agenda'){
        const initial=Planner.init()
        for(const title of [L('给呼呼换水',"Fresh water for Huhu"),L('整理今天的笔记',"Sort today’s notes"),L('起来伸个懒腰',"Stand up and stretch")])Planner.add(initial,title)
        initial.tasks[2].completed=Date.now()
        return initial
      }
      if(cmd==='commit')return
      if(cmd==='alarm'){
        clearTimeout(alarm)
        if(args.at)alarm=setTimeout(()=>listeners.alarm?.(),Math.max(5,Math.min(2147483000,args.at-Date.now())))
        return
      }
      if(cmd==='position_panel'){
        if(!page && ready) return openPanel(current,false)
        changed()
        return
      }
      if(cmd==='export_day'){exportMarkdown(args);return}
      throw Error(L('这个操作需要桌面版',"Available on desktop"))
    }}
  }
  function load(name) {
    return new Promise((resolve,reject)=>{
      const style=name.endsWith('.css')
      const node=document.createElement(style?'link':'script')
      if(style){node.rel='stylesheet';node.href=publicRoot+name}
      else node.src=publicRoot+name
      node.onload=resolve
      node.onerror=reject
      document.head.append(node)
    })
  }
  await Promise.all(['desk.css','skins.css','planner.js','pixels.js','skins.js'].map(load))
  const overrides=document.createElement('style')
  overrides.textContent=`
    body,body.C{padding:7px 8px;background:transparent}
    #panel,#panel.alert{width:100%;max-width:324px;margin:auto}
    header button,[data-a=exports]{display:none}
    header b{text-align:center;justify-content:center}
    .quick button,.pair button,button.big,.set button{min-height:44px}
    .set button{width:44px}.task button{height:34px;width:34px}
    section{max-height:440px}
    .form input{min-height:36px}input[type=text]{font-size:16px}
    @media(max-width:306px){section{padding:8px}.quick button{font-size:13px}.form input{width:76px}.C header .hud{display:none}}
  `
  document.head.append(overrides)
  await load('desk.js')
  ready=true
  await openPanel('focus',false)
  new ResizeObserver(changed).observe(frame)
  addEventListener('message',async event=>{
    if(event.source!==parent || (location.protocol!=='file:' && event.origin!==location.origin))return
    const msg=event.data
    if(!msg || msg.from!=='huhu-demo')return
    if(['A','B','C','D','E'].includes(msg.skin))await click('theme:'+msg.skin)
    if(allowed.includes(msg.view) && msg.view!==page)await openPanel(msg.view,false)
    if(msg.alert && s.alerts.length)await openPanel('alert',false)
    changed()
  })
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()})
  frame.addEventListener('click',e=>{
    if(e.target.closest('[data-a=export]'))setTimeout(()=>status(L('今日记录已生成，请查看浏览器下载。',"Your log is in Downloads.")),0)
  })
  send({ready:true})
  changed()
})().catch(e=>{
  console.error(e)
  document.querySelector('#panel').textContent=L('请通过项目的网页预览服务打开面板。',"Open this panel through the demo server.")
})

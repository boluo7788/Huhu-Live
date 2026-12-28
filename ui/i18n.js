'use strict'
// Only translate authored UI strings. Never scan user-generated DOM or stored profiles.
const Locale = (() => {
  const key = 'huhu.language'
  let code
  try { code = localStorage.getItem(key) } catch {}
  if (!['zh','en'].includes(code)) code = /^zh/i.test(navigator.language) ? 'zh' : 'en'
  function apply(next) {
    code = next
    document.documentElement.lang = code === 'zh' ? 'zh-CN' : 'en'
  }
  apply(code)
  addEventListener('storage', event => {
    if (event.key !== key || !['zh','en'].includes(event.newValue)) return
    apply(event.newValue)
    dispatchEvent(new Event('huhu-language'))
  })
  function translate(labels) {
    if (code !== 'en') return
    const walker = document.createTreeWalker(document, NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) {
      const node = walker.currentNode
      const value = node.data.trim()
      if (Object.hasOwn(labels,value)) node.data = node.data.replace(value,()=>labels[value])
    }
    for (const el of document.querySelectorAll('[title],[placeholder],[aria-label],[alt],[content]')) {
      for (const attr of ['title','placeholder','aria-label','alt','content']) {
        const value = el.getAttribute(attr)
        if (value && Object.hasOwn(labels,value)) el.setAttribute(attr,labels[value])
      }
    }
  }
  return {get english(){return code === 'en'}, translate, switchLanguage(){
    localStorage.setItem(key, code === 'en' ? 'zh' : 'en')
    location.reload()
  }}
})()
function L(zh,en) { return Locale.english ? en : zh }

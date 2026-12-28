// Exercise real dictionaries and generated prompts without accessing any user data.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const read=file=>fs.readFileSync(require('node:path').join(__dirname,'..',file),'utf8')
for(const english of [false,true]){
 const ctx=vm.createContext({L:(zh,en)=>english?en:zh,Locale:{english},pose:{A:'A',B:'B',C:'C'}})
 vm.runInContext(read('ui/shots.js')+'\n'+read('ui/house.js').split('async function startHome')[0],ctx)
 const clips=vm.runInContext('defaults.map(s=>[s.no,s.id,s.title,s.group,s.seconds,s.route,s.story,genPrompt({species:"Pet",description:"私人文字"},s)])',ctx)
 const data=read(english?'tools/shots.en.txt':'tools/shots.txt').trim().split(/\r?\n/)
 assert.equal(clips.length,31)
 for(const [i,c] of clips.entries()){
  const row=data[i].split('|')
  assert.equal(c.slice(0,6).join('|'),row.slice(0,6).join('|'))
  assert(c[7].includes('私人文字'))
  if(english){
   assert.equal(c[6],row[6])
   assert(!/[一-龥]/.test(c[7].replace('私人文字','')))
  }
 }
 vm.runInContext(read('ui/planner.js'),ctx)
 const log=vm.runInContext('Planner.markdown(Planner.init())',ctx)
 assert(log.includes(english?'Focus log':'专注记录'))
}
console.log('31 bilingual actions, prompts and Markdown PASS')

// Disposable Windows launcher and browser isolation. --live uses installed local Ollama.
import assert from 'node:assert/strict'
import {execFile} from 'node:child_process'
import {once} from 'node:events'
import {copyFileSync,existsSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs'
import http from 'node:http'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {promisify} from 'node:util'
import axe from 'axe-core'
import {chromium} from 'playwright-core'
const root=mkdtempSync(join(tmpdir(),'law-preview-test-'))
const live=process.argv.includes('--live')
const home=join(root,'LAW-Preview'),installed=join(root,'ForgeDesk')
const base='http://127.0.0.1:17594'
const cmd=async action=>{
 const {stdout}=await promisify(execFile)('cmd.exe',['/d','/c','call "LAW Preview.cmd" '+action],{cwd:root,env:{...process.env,LOCALAPPDATA:root},windowsHide:true,windowsVerbatimArguments:true,timeout:20000})
 return stdout
}
async function request(path,body,headers={}){
 return fetch(base+'/'+path,{headers:{'X-Forge':'1',...headers},...(body?{method:'POST',body:JSON.stringify(body)}:{})})
}
const version=async()=> (await request('version')).json()
let posts=0,browser,running=false
const other=http.createServer((req,res)=>res.end('<title>Storage fixture</title>'))
let modelsAvailable=true,finishStream
const stream=new Promise(resolve=>{finishStream=resolve})
let release
const heldResponse=new Promise(resolve=>{release=resolve})
const model=http.createServer(async(req,res)=>{
 if(req.url==='/api/tags')return res.end(JSON.stringify({models:modelsAvailable?[{name:'fixture',size:2e9}]:[]}))
 if(req.url==='/api/show')return res.end(JSON.stringify({capabilities:['completion']}))
 if(req.url==='/api/chat'){
  let input=''
  for await(const chunk of req)input+=chunk
  const {messages}=JSON.parse(input),prompt=messages.at(-1).content
  if(prompt==='Compact question\nline two'){
   res.write(JSON.stringify({message:{content:'<img src=x>\n'+'Example line\n'.repeat(42)}})+'\n')
   await stream
   return res.end(JSON.stringify({done:true,message:{content:'End of stream'}})+'\n')
  }
  if(prompt==='Cancel compact'){
   res.write(JSON.stringify({message:{content:'Partial'}})+'\n')
   return
  }
  if(prompt==='Continue compact'){
   const ok=messages.length===4&&messages[1].content==='Compact question\nline two'&&messages[2].content.endsWith('End of stream')
   return res.end(JSON.stringify({done:true,message:{content:ok?'Context received':'Context missing'}})+'\n')
  }
  await heldResponse
  return res.end(JSON.stringify({done:true,message:{content:'Complete'}})+'\n')
 }
 res.writeHead(404);res.end()
})
const foreign=http.createServer((req,res)=>{
 if(req.method==='POST')posts++
 res.end(JSON.stringify({app:'Local Agent Workshop',version:'0.5.0-rc.1',pid:process.pid}))
})
async function checkCompact(page){
 const popup=page.waitForEvent('popup')
 await page.focus('#popChat')
 await page.keyboard.press('Enter')
 const chat=await popup
 chat.on('pageerror',e=>{throw e})
 await chat.waitForURL(base+'/#chat')
 await chat.setViewportSize({width:380,height:640})
 await chat.waitForSelector('#chatHealth.ready')
 assert.match(await chat.innerText('#chatHealth'),/Worker · Idle · 1 local model/)
 assert.equal(await chat.evaluate(()=>document.activeElement.id),'chatInput')
 assert.equal(await chat.inputValue('#chatInput'),'')
 const fit=async()=>{
  assert.ok(await chat.evaluate(()=>{
   const send=document.querySelector('#chatSend').getBoundingClientRect()
   return document.body.scrollWidth<=innerWidth&&send.right<=innerWidth&&send.bottom<=innerHeight
  }))
 }
 await fit()
 await chat.selectOption('#chatModel','fixture')
 await chat.fill('#chatInput','Compact question')
 await chat.press('#chatInput','Enter')
 assert.equal(await chat.inputValue('#chatInput'),'Compact question\n')
 await chat.keyboard.type('line two')
 await chat.press('#chatInput','Control+Enter')
 await chat.waitForSelector('#chatAnswer:not(:empty)')
 assert.match(await chat.innerText('#chatPhase'),/Streaming/)
 assert.match(await chat.innerText('#chatAuthor'),/fixture/)
 assert.equal(await chat.locator('#chatAnswer img').count(),0)
 assert.equal(await chat.isVisible('#chatCancel'),true)
 await chat.fill('#chatInput','Continue compact')
 assert.ok(await chat.isDisabled('#chatSend'))
 await chat.focus('#chatLog')
 await chat.keyboard.press('Home')
 await chat.waitForSelector('#chatLatest')
 finishStream()
 await chat.waitForFunction(()=>document.querySelector('#chatPhase').textContent.includes('Reply ready'))
 assert.ok(await chat.evaluate(()=>document.querySelector('#chatLog').scrollTop<10))
 await chat.press('#chatLatest','Enter')
 assert.equal(await chat.isVisible('#chatLatest'),false)
 const first=chat.url()
 await chat.reload()
 await chat.waitForSelector('#chatHealth.ready')
 assert.equal(await chat.inputValue('#chatInput'),'Continue compact')
 assert.equal(await chat.inputValue('#chatModel'),'fixture')
 await chat.press('#chatInput','Control+Enter')
 await chat.waitForURL(url=>url.href!==first)
 await chat.waitForFunction(()=>document.querySelector('#chatAnswer')?.textContent==='Context received')
 assert.equal(await chat.locator('#chatTurns article').count(),2)
 await chat.fill('#chatInput','Keep this draft')
 await chat.setViewportSize({width:320,height:480})
 await fit()
 await chat.waitForFunction(()=>{
  const log=document.getElementById('chatLog')
  return log.scrollHeight-log.clientHeight-log.scrollTop<4
 })
 await chat.evaluate(axe.source)
 const violations=await chat.evaluate(async()=>(await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(v=>[v.id,v.nodes.map(n=>n.target)]))
 assert.deepEqual(violations,[])
 const second=chat.url()
 await chat.press('#freshChat','Enter')
 await chat.waitForURL(base+'/#chat')
 await chat.waitForSelector('#chatWelcome')
 assert.equal(await chat.inputValue('#chatInput'),'')
 await chat.selectOption('#chatHistory',second.split('-').at(-1))
 await chat.waitForURL(second)
 await chat.waitForSelector('#chatAnswer')
 assert.equal(await chat.inputValue('#chatInput'),'Keep this draft')
 modelsAvailable=false
 await chat.waitForFunction(()=>document.querySelector('#chatHealth').textContent.includes('No local models'))
 assert.equal(await chat.inputValue('#chatModel'),'')
 assert.ok(await chat.isDisabled('#chatSend'))
 modelsAvailable=true
 await chat.waitForSelector('#chatHealth.ready')
 assert.equal(await chat.inputValue('#chatModel'),'fixture')
 let blocked=true
 await chat.route(url=>url.pathname==='/state',route=>blocked?route.abort():route.continue())
 await chat.waitForFunction(()=>document.querySelector('#chatHealth').textContent.includes('disconnected'))
 assert.ok(await chat.isDisabled('#chatSend'))
 blocked=false
 await chat.waitForSelector('#chatHealth.ready')
 assert.equal(await chat.inputValue('#chatInput'),'Keep this draft')
 await chat.press('#expandChat','Enter')
 await chat.waitForSelector('#reply')
 assert.match(await chat.innerText('#result'),/Context received/)
 // Simulate Chrome blocking a second popup. Stay on the same saved turn.
 await chat.evaluate(()=>{window.open=()=>null})
 await chat.press('#popChat','Enter')
 await chat.waitForURL(second)
 await chat.waitForSelector('#chatAnswer')
 assert.equal(await chat.inputValue('#chatInput'),'Keep this draft')
 assert.equal(await chat.innerText('#chatAnswer'),'Context received')
 await chat.press('#freshChat','Enter')
 await chat.waitForSelector('#chatWelcome')
 await chat.fill('#chatInput','Cancel compact')
 await chat.press('#chatInput','Control+Enter')
 await chat.waitForFunction(()=>document.querySelector('#chatAnswer')?.textContent==='Partial')
 chat.once('dialog',dialog=>dialog.accept())
 await chat.press('#chatCancel','Enter')
 await chat.waitForFunction(()=>document.querySelector('#chatPhase').textContent.includes('Cancelled'))
 assert.equal(await chat.innerText('#chatAnswer'),'')
 await chat.close()
 assert.equal(await page.inputValue('#prompt'),'Private draft')
 console.log('Compact chat popup, keyboard, streaming, scrollback, drafts, context, reconnect and axe passed')
}
try{
 mkdirSync(installed)
 writeFileSync(join(installed,'jobs.sqlite'),'untouched sentinel')
 for(const name of ['LAW Preview.cmd','package.json','app.js','index.html','icons.js','mark.svg','workshop.css','studio.html','studio.js','scope.mjs','operator.mjs','evidence.mjs','trials.mjs','phone.mjs','delivery.mjs','regressions.json','continuity.mjs','project.mjs','repository.mjs','router.mjs'])copyFileSync(name,join(root,name))
 writeFileSync(join(root,'preview.mjs'),readFileSync('preview.mjs','utf8').replaceAll('17462','17594'))
 writeFileSync(join(root,'server.mjs'),readFileSync('server.mjs','utf8').replaceAll('11434',live?'11434':'17596'))
 foreign.listen(17594,'127.0.0.1')
 await once(foreign,'listening')
 await assert.rejects(cmd('start'),/already in use/)
 await assert.rejects(cmd('stop'),/Different listener/)
 assert.equal(posts,0)
 assert.equal(existsSync(home),false)
 await new Promise(resolve=>foreign.close(resolve))
 if(!live){model.listen(17596,'127.0.0.1');await once(model,'listening')}
 await cmd('start')
 running=true
 const info=await version()
 assert.equal(info.preview,true)
 assert.match(await cmd('status'),new RegExp('PID '+info.pid))
 await assert.rejects(cmd('start'),/already in use/)
 assert.equal((await version()).pid,info.pid)
 assert.equal((await request('preview-stop',{session:'stale'})).status,409)
 assert.equal((await request('state',null,{Origin:'http://127.0.0.1:17461'})).status,403)
 for(const path of ['pull','snapshot','continue','publish-review','authorize-delivery','project-scan','project-run','queue']){
  assert.equal((await request(path,{pkg:path==='queue'?'three':'',online:path==='project-scan'})).status,403,path)
 }
 const state=await (await request('state')).json()
 assert.equal(state.jobs.length,0)
 assert.equal(state.preview,true)
 assert.equal(state.batch,null)
 assert.deepEqual(state.catalog,[])
 assert.equal(existsSync(join(home,'ForgeDesk','jobs.sqlite')),true)
 const lock=new DatabaseSync(join(home,'worker.lock.sqlite'))
 try{assert.throws(()=>lock.exec('BEGIN EXCLUSIVE'),/locked/)}finally{lock.close()}
 console.log('Foreign listener, duplicate launch, storage lock, session and local-only routes passed')
 browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 const context=await browser.newContext()
 const page=await context.newPage()
 other.listen(0,'127.0.0.1')
 await once(other,'listening')
 const neighbor=await context.newPage()
 await neighbor.goto('http://127.0.0.1:'+other.address().port)
 await neighbor.evaluate(()=>{
  localStorage.setItem('lawDraft',JSON.stringify({prompt:'Other origin'}))
  localStorage.setItem('forgeScene','Separate scene')
 })
 const unexpected=[]
 await page.route('**/*',route=>{
  const u=new URL(route.request().url())
  if(u.origin===base)return route.continue()
  unexpected.push(u.origin)
  return route.abort()
 })
 page.on('pageerror',e=>unexpected.push(e.message))
 await page.goto(base)
 await page.waitForSelector('#runtime:not(:empty)',{state:'attached'})
 assert.match(await page.innerText('.brand'),/LAW Preview/)
 assert.equal(await page.isVisible('#syncGit'),false)
 assert.equal(await page.inputValue('#prompt'),'')
 await page.fill('#prompt','Private draft')
 await page.click('a[href="#repository"]')
 await page.waitForSelector('#checkoutCopy')
 for(const selector of ['#syncGit','#scan','#inspect','#awake','#publishGit'])assert.equal(await page.isVisible(selector),false)
 await page.goto(base+'/studio.html')
 await page.waitForSelector('canvas')
 await page.waitForFunction(()=>/Ready · local generation|No local models available/.test(document.querySelector('#status').textContent))
 assert.notEqual(await page.evaluate(()=>localStorage.getItem('forgeScene')),'Separate scene')
 assert.deepEqual(await neighbor.evaluate(()=>[JSON.parse(localStorage.getItem('lawDraft')).prompt,localStorage.getItem('forgeScene')]),['Other origin','Separate scene'])
 assert.match(await page.innerText('.brand'),/LAW Preview/)
 await page.goto(base)
 assert.equal(await page.inputValue('#prompt'),'Private draft')
 if(live){
  assert.ok(state.available.includes('llama3.2:3b'))
  await page.selectOption('#model','llama3.2:3b')
  await page.fill('#prompt','What is two plus three? Give a very short answer.')
  await page.click('#go')
  await page.waitForSelector('#reply',{timeout:180000})
  assert.match(await page.innerText('#result'),/5|five/i)
  await page.fill('#question','Add one to the previous answer. Reply with only the number.')
  await page.click('#sendReply')
  await page.waitForSelector('#turns article',{state:'attached',timeout:30000})
  await page.waitForSelector('#reply',{timeout:180000})
  assert.match(await page.innerText('#result'),/6|six/i)
  console.log('Live local Ollama conversation and contextual reply passed')
 }else{
  await checkCompact(page)
  await page.selectOption('#model','fixture')
  await page.click('#go')
  await page.waitForFunction(()=>document.querySelector('#state').textContent==='Running')
  try{
   await assert.rejects(cmd('stop'),/Preview busy/)
   assert.equal((await version()).pid,info.pid)
  }finally{release()}
  await page.waitForSelector('#reply')
  assert.equal((await page.innerText('#result')).trim(),'Complete')
  console.log('Busy stop refused, same worker completed the job')
 }
 assert.deepEqual(unexpected,[])
 await browser.close()
 browser=null
 await cmd('stop')
 running=false
 await assert.rejects(cmd('status'),/No preview listening/)
 const marker=join(home,'checkout.id'),original=readFileSync(marker)
 writeFileSync(marker,'another checkout')
 await assert.rejects(cmd('start'),/another checkout/)
 writeFileSync(marker,original)
 const held=new DatabaseSync(join(home,'worker.lock.sqlite'))
 try{
  held.exec('BEGIN EXCLUSIVE')
  await assert.rejects(cmd('start'),/locked/)
 }finally{held.close()}
 await cmd('start')
 running=true
 assert.notEqual((await version()).session,info.session)
 assert.equal((await request('preview-stop',{session:info.session})).status,409)
 assert.equal((await (await request('state')).json()).jobs.length,live?2:4)
 await cmd('stop')
 running=false
 assert.deepEqual(readdirSync(installed),['jobs.sqlite'])
 assert.equal(readFileSync(join(installed,'jobs.sqlite'),'utf8'),'untouched sentinel')
 console.log('Workspace, Studio, stop, restart, stale session and installed sentinel passed')
}finally{
 finishStream()
 release()
 if(model.listening)model.close()
 if(other.listening)other.close()
 if(foreign.listening)foreign.close()
 await browser?.close()
 if(running)await cmd('stop')
 rmSync(root,{recursive:true,force:true,maxRetries:3})
}

import {proofFor} from './project.mjs'
import {DatabaseSync} from 'node:sqlite'
import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {tmpdir} from 'node:os'
import {mkdtempSync} from 'node:fs'
import axe from 'axe-core'
const root=mkdtempSync(join(tmpdir(),'law-smoke-'))
console.log('Test artifacts',root)

import {setTimeout as wait} from 'node:timers/promises'
import http from 'node:http'
import assert from 'node:assert/strict'
const base='http://127.0.0.1:17590'
mkdirSync(join(root,'rc'))
for(const p of ['operator.mjs','evidence.mjs','trials.mjs','phone.mjs','phone.html','phone.css','phone.js','scope.mjs','delivery.mjs','regressions.json','update.mjs','continuity.mjs','project.mjs','awake.ps1','package.json','app.js','index.html','studio.html','studio.js','router.mjs','repository.mjs','tokens.css','modes.js','modes.html','modes.css','bloom.svg','orbit.svg','workshop.css','mark.svg','icons.js'])copyFileSync(p,join(root,'rc',p))
writeFileSync(join(root,'rc/server.mjs'),readFileSync('server.mjs','utf8').replaceAll('17461','17590').replaceAll('11434','17591').replaceAll('os.freemem()','96*2**30'))
const names=['qwen3-coder:30b','gemma4:12b','llama3.2:3b','devstral:24b','qwen2.5-coder:7b','gpt-oss:20b']
let offline=false
const mock=http.createServer(async(req,res)=>{
 if(offline){res.writeHead(503);res.end('offline');return}
 if(req.url==='/api/tags')return res.end(JSON.stringify({models:names.map((name,i)=>({name,size:[19,7.6,2,14,4.7,14][i]*1e9}))}))
 if(req.url==='/api/show')return res.end(JSON.stringify({capabilities:['completion']}))
 if(req.url==='/api/chat'){
  let body=''
  for await(const chunk of req)body+=chunk
  const messages=JSON.parse(body).messages
  const prompt=messages.at(-1).content
  if(prompt==='Check parent context'&&(messages.length!==4||messages[1].content!=='Review my code'||messages[2].role!=='assistant')){
   res.writeHead(400);res.end(JSON.stringify({error:'Previous context missing'}));return
  }
  const tick=String.fromCharCode(96).repeat(3)
  const out='## Review summary\n**One issue** in the retry handler. The counter resets after every attempt.\n\n'+tick+'js\nconst retries = Math.min(count, 3)\n'+tick+'\n<img src=x onerror=alert(1)>'
  res.write(JSON.stringify({message:{content:out.slice(0,12)}})+'\n')
  await wait(prompt.includes('Cancel me')?15000:500)
  res.end(JSON.stringify({message:{content:out.slice(12)},done:true})+'\n');return
 }
 res.writeHead(404);res.end()
})
mock.listen(17591,'127.0.0.1')
const w=spawn(process.execPath,[join(root,'rc/server.mjs')],{env:{...process.env,LOCALAPPDATA:root},stdio:'inherit'})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 for(let tries=0;;tries++){
  if(w.exitCode!==null)throw Error('Fixture server exited during startup.')
  if(await fetch(base,{signal:AbortSignal.timeout(1000)}).then(async r=>{await r.text();return r.ok},()=>false))break
  if(tries>=100)throw Error('Fixture server did not become ready.')
  await wait(150)
 }
 const p=await browser.newPage({viewport:{width:1366,height:850}})
 p.setDefaultTimeout(30000)
 const errors=[]
 p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
 p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,200));errors.push(m.text().slice(0,140))}})
 const api=async(path,data)=>(await fetch(base+'/'+path,{headers:{'X-Forge':'1'},...(data?{method:'POST',body:JSON.stringify(data)}:{})})).json()
 for(const [kind,prompt] of [['Plan','Build a keyboard-friendly map editor'],['Review','Check the retry handler for race conditions'],['Patch','Keep the search query when switching tabs'],['Ask','How should a worker recover after a restart?']])await api('queue',{prompt,kind,due:Date.now(),model:'auto'})
 await p.goto(base+'/#workspace')
 await p.waitForSelector('#jobs button')
 await p.waitForFunction(()=>document.querySelectorAll('#jobs button[data-state=Done]').length===4)
 const regression=async()=>{
  for(const rule of JSON.parse(readFileSync('regressions.json','utf8'))){
   assert.match(rule.id,/^[A-Za-z][\w-]*$/)
   const target=p.locator('#'+rule.id)
   if(await target.isVisible()){
    checked.add(rule.id)
    assert.ok((await target.innerText()).includes(rule.text),'Expected visible regression text on #'+rule.id)
   }
  }
 }
 const checked=new Set()
 const shot=async n=>{
 if(['desktop','models','repository'].includes(n))await regression()
 await p.screenshot({path:join(root,n+'.png')})
 if(['desktop','models','answer','repository','home390','queue1366','queue390','scope390','recap','studio-rc','studio-mobile'].includes(n)){
  await p.evaluate(axe.source)
  const issues=await p.evaluate(async()=> (await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(v=>[v.id,v.nodes.slice(0,3).map(n=>n.target)]))
  if(issues.length){console.log('Accessibility',n,JSON.stringify(issues));errors.push(n+' accessibility')}
 }
;const width=await p.evaluate(()=>[innerWidth,document.body.scrollWidth,...[...document.querySelectorAll('main,.page:not([hidden])')].map(el=>el.scrollWidth-el.clientWidth)]);console.log(n,width);assert.equal(width[0],width[1]);assert.ok(width.slice(2).every(x=>x<2))}
 await shot('desktop')
 assert.equal(await p.locator('[data-voice]').count(),0)
 const baseRequest=await fetch(base+'/state')
 assert.equal(baseRequest.status,403)
 const cross=await fetch(base+'/state',{headers:{'X-Forge':'1','Origin':'https://example.org'}})
 assert.equal(cross.status,403)
 assert.equal((await fetch(base+'/server.mjs')).status,403)

 await p.click('[data-template=Review]')
 await p.reload();await p.waitForSelector('#jobs button')
 assert.match(await p.inputValue('#prompt'),/correctness/)
 await p.fill('#prompt','Review my code');await p.press('#prompt','Control+Enter')
 await p.waitForSelector('#result .codebar');assert.equal(await p.locator('#result img').count(),0)
 await p.click('#pin');await p.getByRole('button',{name:'Saved',exact:true}).first().click()
 await shot('answer')
 const old=p.url()
 await p.fill('#question','Check parent context')
 await p.press('#question','Control+Enter')
 await p.waitForURL(url=>url.toString()!==old)
 await p.waitForSelector('#result .codebar')
 assert.match(await p.innerText('#turns'),/Review my code/)
 assert.equal(await p.locator('#turns img').count(),0)
 await p.fill('#question','Unsent follow-up')
 const child=p.url()
 await p.click('#back')
 await p.reload()
 await p.click('#resumeTasks a')
 await p.waitForURL(child)
 await p.waitForSelector('#question')
 assert.equal(await p.inputValue('#question'),'Unsent follow-up')
 await p.locator('#links a').first().click();await p.waitForURL(old)
 await p.locator('#links a').filter({hasText:/Follow-up/}).first().waitFor()
 assert.match(await p.innerText('#links'),/Follow-up/)
 const bad=await api('queue',{parent:9999999,kind:'Ask',due:Date.now(),model:'auto',prompt:'missing'})
 assert.ok(bad.error)

 await p.click('a[href="#models"]');await p.waitForSelector('#library button');await shot('models')
 await p.selectOption('#prefModel','gemma4:12b')
 await p.click('#savePref')
 await p.waitForFunction(()=>document.querySelector('#prefSummary').textContent.includes('gemma4:12b'))
 await p.click('a[href="#repository"]');await p.waitForSelector('#scan')
 await p.click('#checkSetup')
 await p.waitForSelector('#setupResults li')
 assert.match(await p.innerText('#setupResults'),/6 installed models/)
 assert.match(await p.innerText('#setupResults'),/Git/)
 assert.match(await p.innerText('#setupResults'),/Docker/)
 await shot('repository')
 const setupPath='**/project-setup'
 const pinned='node@sha256:'+'a'.repeat(64)
 await p.route(setupPath,route=>route.fulfill({json:{git:true,models:1,engine:true,prepared:false,image:pinned,problem:'Prepare the pinned test image while online.'}}))
 await p.click('#checkSetup')
 await p.waitForSelector('#copyImage')
 assert.equal(await p.textContent('#pullImage'),'docker pull '+pinned)
 await p.unroute(setupPath)
 for(const rule of JSON.parse(readFileSync('regressions.json','utf8')))assert.ok(checked.has(rule.id),'Element was never visible during regression test: '+rule.id)
 const db=new DatabaseSync(join(root,'ForgeDesk/jobs.sqlite'))
 const source={repo:'Aggredicus/Local-Agent-Workshop',branch:'law-next',base:'a'.repeat(40),total:3,files:{'helper.js':'const b=true','LAW-HANDOFF.md':'Resume cached work','example.js':'const flag=true'}}
 db.prepare('INSERT INTO offline VALUES(?,?,?)').run(source.repo,source.branch,JSON.stringify(source))
 const addProject=(status,due,after=null,title='Show project status')=>{
  const id=db.prepare("INSERT INTO jobs(kind,model,prompt,pkg,due,status) VALUES('Project','auto',?,'',?,?)").run(title,due,status).lastInsertRowid
  const summary={repo:source.repo,branch:source.branch,base:source.base,managed:true,paths:['example.js'],attempts:2,profile:'node --test',after}
  db.prepare('INSERT INTO projects(id,source,progress,summary) VALUES(?,?,?,?)').run(id,JSON.stringify(source),JSON.stringify({baseline:'passed',used:1,evidence:[{stage:'Baseline',status:'passed',ms:20,command:summary.profile}]}),JSON.stringify(summary))
  return id
 }
 const future=Date.now()+3600000
 const plan=addProject('Planned',future)
 const dependent=addProject('Queued',future,plan)
 const ready=addProject('Queued',future)
 const later=addProject('Queued',future+3600000,null,'LongProjectTitle'.repeat(8))
 db.close()
 const before=await api('state')
 const denied=await api('project-scan',{repo:'unapproved-example/fixture',branch:'main',offline:true})
 assert.match(denied.error,/Approve repository/)
 const minimal=await api('state?revision='+before.revision)
 assert.ok(!minimal.jobs&&!minimal.board)
 await p.clock.setFixedTime(new Date(future+1000))
 await p.reload()
 await p.waitForSelector('#board article')
 for(const width of [1366,390,320]){
  await p.setViewportSize({width,height:850})
  const card=id=>p.locator('[data-task="'+id+'"]')
  assert.match(await card(dependent).innerText(),new RegExp('Waiting.*#'+plan+' · Planned'))
  assert.match(await card(ready).innerText(),/Ready/)
  assert.match(await card(later).innerText(),/Scheduled/)
  assert.ok(await card(later).locator('time').getAttribute('datetime'))
  assert.ok(await card(plan).getByRole('button',{name:'Start #'+plan}).isVisible())
  assert.equal(await p.locator('#board').evaluate(el=>el.scrollWidth-el.clientWidth),0)
  await shot('queue'+width)
 }
 await p.focus('#open-'+later)
 await p.keyboard.press('Enter')
 await p.waitForURL('**/#task-'+later)
 await p.waitForSelector('#runReport')
 assert.match(await p.innerText('#checkList'),/Baseline/)
 await p.click('a[href="#repository"]')
 await p.setViewportSize({width:1366,height:850})
 await p.clock.setFixedTime(new Date())
 await p.click('#sample')
 await p.waitForFunction(()=>document.querySelector('#targetCount').textContent.includes('format.mjs'))
 assert.equal(await p.inputValue('#profile'),'node --test')
 await p.fill('#objective','')
 await p.fill('#repo',source.repo)
 await p.fill('#branch',source.branch)
 await p.click('#cached')
 await p.click('#resumeLaw')
 assert.equal(await p.inputValue('#objective'),'Resume cached work')
 assert.equal(await p.locator('#fileList input:disabled').count(),1)
 const deniedScope=await api('project-run',{repo:source.repo,branch:source.branch,base:source.base,offline:true,managed:false,planned:true,paths:['example.js'],profile:'node --test',attempts:2,expected:'',model:'auto',all:true,prompt:'Use example.js and helper.js',due:Date.now()})
 assert.match(deniedScope.error,/Review file selection/)
 await p.fill('#objective','Change example.js. Preserve all checks.')
 await p.click('#useNamed')
 assert.equal(await p.isChecked('#allTargets'),false)
 assert.equal(await p.isChecked('#fileList label:has-text("example.js") input'),true)
 await p.click('#clearFiles')
 await p.check('#fileList label:has-text("example.js") input')
 assert.match(await p.innerText('#targetCount'),/example.js/)
 await p.fill('#criteria','The flag is off after reload')
 assert.equal(await p.inputValue('#profile'),'node --test')
 const savedPlan=p.waitForResponse(r=>r.url()===base+'/project-run')
 await p.click('#planTask')
 const plannedResponse=await savedPlan
 assert.ok(plannedResponse.ok(),await plannedResponse.text())
 await p.waitForFunction(()=>document.querySelectorAll('#board article').length===5)
 const planned=(await api('state')).jobs.find(j=>j.title.startsWith('Change example.js'))
 const record=await api('job/'+planned.id)
 assert.equal(record.project.contract.criteria[0].text,'The flag is off after reload')
 assert.equal(record.project.proof,null)
 assert.equal(record.project.journal[0].kind,'planned')
 const summary='3 indexed · 2 editable · 1 read-only'
 assert.equal(await p.innerText('#fileSummary'),summary)
 await p.fill('#pathsFilter','example.js')
 assert.equal(await p.locator('#fileList input').count(),1)
 assert.equal(await p.innerText('#fileSummary'),summary)
 await p.fill('#pathsFilter','')
 assert.equal(await p.locator('#fileList input:checked').count(),1)
 await p.setViewportSize({width:390,height:844})
 await p.locator('#scopePanel').scrollIntoViewIfNeeded()
 await shot('scope390')
 await p.setViewportSize({width:1366,height:850})
 await p.fill('#branch','another-branch')
 assert.equal(await p.isVisible('#fileSummary'),false)
 // Seed a checked patch independently of the model mock and drive the local review from Chrome.
 const reviewDb=new DatabaseSync(join(root,'ForgeDesk/jobs.sqlite'))
 const result='diff --git a/example.js b/example.js\n--- a/example.js\n+++ b/example.js\n@@ -1 +1 @@\n-const flag=true\n+const flag=false\n'
 const proof=proofFor({project:source,profile:'node --test',contract:record.project.contract,used:1},result)
 const evidence=['Attempt 1','Scope and text'].map(stage=>({stage,attempt:1,status:'passed',ms:20}))
 reviewDb.prepare('UPDATE projects SET progress=? WHERE id=?').run(JSON.stringify({proof,used:1,evidence}),planned.id)
 reviewDb.prepare("UPDATE jobs SET status='Done',result=? WHERE id=?").run(result,planned.id)
 reviewDb.close()
 await p.goto(base+'/#task-'+planned.id)
 await p.waitForSelector('#recordReview')
 await p.selectOption('#criteriaResults select','met')
 await p.selectOption('#edited','no')
 await p.fill('#seconds','45')
 p.once('dialog',d=>d.accept())
 await p.click('#recordReview')
 await p.waitForFunction(()=>document.querySelector('#outcome').textContent.includes('Accepted without edits'))
 assert.ok((await api('job/'+planned.id)).project.decision.accepted)
 await p.selectOption('#respondent','customer')
 await p.selectOption('#satisfaction','3')
 await p.selectOption('#ease','2')
 await p.fill('#uxNote','Make the label clear.')
 p.once('dialog',d=>d.accept())
 await p.click('#saveScore')
 await p.waitForSelector('#draftImprovement')
 p.once('dialog',d=>d.accept())
 await p.click('#draftImprovement')
 await p.waitForSelector('#objective')
 assert.match(await p.inputValue('#objective'),/Make the label clear/)
 assert.equal((await api('state')).board.length,5)
 await p.click('a[href="#repository"]')
 await p.waitForSelector('#metrics strong')
 assert.match(await p.innerText('#uxScores'),/Satisfaction 3.00\/5 · Ease 2.00\/5/)
 assert.match(await p.innerText('#uxScores'),/Operator · 0 rated/)
 assert.match(await p.innerText('#metrics'),/1 \/ 1/)
 await p.setViewportSize({width:390,height:844})
 await shot('recap')
 await p.setViewportSize({width:1366,height:850})
 await p.click('#new');await p.waitForSelector('#prompt')
 await p.click('#help');await p.waitForSelector('#runtime');await p.keyboard.press('Escape')
 await p.click('#model');await p.keyboard.press('Escape')
 await p.selectOption('#model','gemma4:12b')
 await p.reload();await p.waitForSelector('#model option[value="gemma4:12b"]',{state:'attached'})
 assert.equal(await p.inputValue('#model'),'gemma4:12b')

 await p.click('#options');await p.fill('#due','2020-01-02T12:30');await p.fill('#prompt','Scheduled test')
 await p.click('#go');await p.waitForSelector('#error:not(:empty)');await p.fill('#due','');await p.fill('#prompt','')
 await p.click('#options')

 for(const width of [1024,768,390,320]){
 await p.setViewportSize({width,height:800});await shot('home'+width)
 }
 await p.click('#openRail');await p.fill('#search','review my code');await p.click('#jobs button');await p.waitForSelector('#copy');await shot('mobile-answer')
 await p.click('#back');await p.waitForSelector('#prompt')
 await p.fill('#prompt','Cancel me');await p.click('#go');await p.waitForSelector('#cancel')
 p.once('dialog',d=>d.accept());await p.click('#cancel')
 await p.waitForFunction(()=>document.querySelector('#state').textContent==='Cancelled')
 offline=true;await p.reload();await p.waitForSelector('#offline')
 offline=false;await p.waitForSelector('#offline',{state:'hidden'})
 await p.setViewportSize({width:1280,height:820})
 await p.goto(base+'/studio.html');await p.waitForSelector('canvas');await p.click('#hand');await shot('studio-rc')
 await p.click('#wire')
 await p.getByText('Scene files',{exact:true}).click()
 for(const id of ['png','backup','export']){
  const ev=p.waitForEvent('download')
  await p.click('#'+id)
  const d=await ev
  console.log(d.suggestedFilename())
  await d.saveAs(join(root,'rc',id));assert.ok(readFileSync(join(root,'rc',id)).length>50)
 }
 await p.click('#demo');await p.click('#undo')
 assert.equal(await p.innerText('#name'),'Hand · study')
 await p.click('#redo');assert.match(await p.innerText('#name'),/Scout/)
 await p.setInputFiles('#import',join(root,'rc/backup'))
 await p.waitForFunction(()=>document.querySelector('#name').textContent==='Imported scene')
 await p.click('#wire');await p.click('#inspector summary')
 await p.fill('#size0','1.23');await p.press('#size0','Tab')
 await p.click('#undo');assert.equal(await p.inputValue('#size0'),'1.1')
 await p.click('#redo');assert.equal(await p.inputValue('#size0'),'1.23')
 await p.click('#inspector summary')

 await p.setViewportSize({width:390,height:844});await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(3100);await shot('studio-mobile')
 offline=false
 await p.setViewportSize({width:1366,height:850})
 await p.goto(base)
 await p.waitForSelector('#send:enabled')
 assert.equal(await p.locator('#model option').count(),names.length+1)
 await p.selectOption('#model','llama3.2:3b')
 await p.reload()
 await p.waitForFunction(()=>document.querySelector('#model').value==='llama3.2:3b')
 await p.fill('#message','Review my code')
 await p.press('#message','Enter')
 await p.waitForSelector('#log code')
 assert.equal(await p.locator('#log img').count(),0)
 await p.fill('#message','Check parent context')
 await p.press('#message','Enter')
 await p.waitForSelector('#log article:nth-child(2) code')
 await p.waitForSelector('#send:enabled')
 assert.match(await p.locator('#log article small').first().textContent(),/llama3.2:3b/)
 await p.getByText('Reply from here').first().click()
 await p.waitForFunction(()=>document.querySelectorAll('#log article').length===1)
 await p.locator('nav a[href="#swarm"]').click()
 await p.fill('#goal','Inspect a change')
 await p.click('#run')
 await p.fill('#goal','Keep the keyboard shortcuts')
 await p.waitForSelector('#run:enabled')
 await p.press('#goal','Enter')
 await p.waitForSelector('#timeline .dispatch:nth-of-type(3)')
 assert.equal(await p.locator('#timeline time').count(),2)
 await p.waitForSelector('#collect')
 const turns=(await api('state')).jobs.filter(j=>j.title.includes('Give a concise')).slice(0,3)
 assert.equal(turns.length,3)
 for(const t of turns){
  const job=await api('job/'+t.id)
  assert.match(job.context.at(-1).prompt,/Inspect a change/)
  assert.match(job.prompt,/Keep the keyboard shortcuts/)
 }
 assert.equal(await p.locator('#team small').allTextContents().then(v=>v.join()),'Done,Done,Done')
 await p.click('#collect');await p.waitForSelector('#message')
 assert.match(await p.inputValue('#message'),/Builder/)
 await p.locator('nav a[href="#studio"]').click()
 await p.frameLocator('iframe').locator('canvas').waitFor()
 const isolated=await browser.newPage()
 isolated.on('pageerror',e=>errors.push(e.message))
 await isolated.addInitScript(()=>{
  localStorage.setItem('lawSaved','{}')
  localStorage.setItem('lawDraft','{"prompt":{},"mode":[]}')
  Storage.prototype.setItem=Storage.prototype.removeItem=()=>{throw new Error('Storage blocked')}
 })
 await isolated.goto(base+'/#workspace')
 await isolated.waitForSelector('#agents button')
 assert.equal(await isolated.inputValue('#prompt'),'')
 await isolated.fill('#prompt','Temporary main draft')
 await isolated.locator('#agents button').nth(1).click()
 assert.equal(await isolated.inputValue('#prompt'),'')
 await isolated.fill('#prompt','Temporary second draft')
 await isolated.locator('#agents button').first().click()
 assert.equal(await isolated.inputValue('#prompt'),'Temporary main draft')
 await isolated.close()
 assert.deepEqual(errors,[])
 console.log('Smoke tests passed')
}finally{await browser.close();w.kill();mock.closeAllConnections();mock.close()}

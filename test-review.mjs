// Isolated worker, real Git and pinned offline Docker. Only --live contacts local Ollama.
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {copyFileSync,mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import http from 'node:http'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import {directory,integrate,openGit} from './continuity.mjs'
import {git} from './project.mjs'

const preview=process.argv.includes('--preview')
const live=process.argv.includes('--live')
const root=mkdtempSync(join(tmpdir(),'law-review-smoke-'))
const data=join(root,preview?'LAW-Preview':'','ForgeDesk')
const q=preview?{repo:'Aggredicus/Local-Agent-Workshop',branch:'checkout'}:{repo:'Aggredicus/fixture',branch:'law-next'}
const dir=directory(data,q)
const model='qwen2.5-coder:7b'
const mock=http.createServer((req,res)=>{
 const edits=[{path:'a.mjs',before:'value = 1',after:'value = 2'}]
 const body=req.url==='/api/tags'?{models:[{name:model,size:4e9}]}:
  req.url==='/api/show'?{capabilities:['completion']}:{done:true,message:{content:JSON.stringify({edits})}}
 res.end(JSON.stringify(body)+'\n')
})
const base='http://127.0.0.1:17592'
async function api(path,body){
 const r=await fetch(base+'/'+path,{headers:{'X-Forge':'1'},...(body?{method:'POST',body:JSON.stringify(body)}:{})})
 const result=await r.json()
 if(!r.ok)throw Error(result.error)
 return result
}
let worker,browser
async function start(){
 worker=spawn(process.execPath,[join(root,'server.mjs'),...(preview?['--preview']:[])],{env:{...process.env,LOCALAPPDATA:root},stdio:'inherit'})
 for(let i=0;i<60;i++){
  if(worker.exitCode!==null)throw Error('Worker exited')
  if((await api('version').catch(()=>null))?.pid===worker.pid)return
  await wait(100)
 }
 throw Error('Isolated port unavailable')
}
async function stop(){
 if(worker?.exitCode===null&&worker.signalCode===null){
  const done=once(worker,'exit')
  worker.kill()
  await done
 }
}
try{
 if(!preview)mkdirSync(dir,{recursive:true})
 let cwd=preview?root:dir
 const env={GIT_AUTHOR_NAME:'Fixture',GIT_AUTHOR_EMAIL:'test@localhost',GIT_COMMITTER_NAME:'Fixture',GIT_COMMITTER_EMAIL:'test@localhost'}
 const run=async(args,input)=>(await git(cwd,args,input,undefined,env)).toString().trim()
 await run(['init',...(preview?[]:['--bare']),'--template=','--initial-branch=law-local'])
 const blob=text=>run(['hash-object','-w','--stdin'],text)
 const a=await blob('export const value = 1\n')
 const test=await blob("import {value} from './a.mjs';import assert from 'node:assert/strict';assert.equal(value,2)\n")
 const tree=await run(['mktree'],'100644 blob '+a+'\ta.mjs\n100644 blob '+test+'\ttest.mjs\n')
 const first=await run(['commit-tree',tree],'Initial')
 if(preview){
  await run(['update-ref','HEAD',first])
  writeFileSync(join(root,'preview.mjs'),readFileSync('preview.mjs','utf8').replaceAll('17462','17592'))
 }else await integrate(dir,first)
 cwd=dir
 for(const file of ['scope.mjs','operator.mjs','evidence.mjs','trials.mjs','phone.mjs','delivery.mjs','regressions.json','update.mjs','continuity.mjs','project.mjs','package.json','router.mjs','repository.mjs','app.js','index.html','workshop.css','mark.svg','icons.js'])copyFileSync(file,join(root,file))
 if(!live){mock.listen(17593,'127.0.0.1');await once(mock,'listening')}
 const source=readFileSync('server.mjs','utf8').replaceAll('17461',preview?'17591':'17592').replaceAll('11434',live?'11434':'17593')
 // Faults exist only in the disposable worker. Live runs never inject them.
 function stageWorker(boundary,code){
  let workerSource=source
  if(boundary){
   assert.ok(source.includes(boundary))
   workerSource=source.replace(boundary,'  process.exit('+code+')\n'+boundary)
  }
  if(code===85){
   // First approval fails its container check. The second passes but exits before Git.
   workerSource=workerSource.replace('let reviewing=null','let reviewing=null,failOnce=true')
    .replace('await testProject(files,s.profile,signal)',"await testProject(failOnce?(failOnce=false,{...files,'test.mjs':'throw Error(\\'fixture recheck failure\\')'}):files,s.profile,signal)")
  }
  writeFileSync(join(root,'server.mjs'),workerSource)
 }
 if(live)stageWorker()
 else stageWorker('  s.commit=await commitVerified(',85)
 await start()
 assert.equal(!!(await api('version')).preview,preview)
 const scan=await api('project-scan',{...q,managed:true,offline:true,checkout:preview})
 assert.equal(scan.base,first)
 const task={...q,managed:true,base:first,offline:true,paths:['a.mjs'],model,profile:'node --test',attempts:2,all:true,expected:'value = 2',prompt:'Change value = 1 to value = 2 in a.mjs. Preserve everything else.'}
 const queue=async extra=>(await api('project-run',{...task,due:Date.now(),...extra})).id
 const id=await queue()
 async function pending(id){
  for(let i=0;i<(live?600:100);i++){
   const j=await api('job/'+id)
   if(j.status==='Failed')throw Error(j.result)
   if(j.status==='Done'){
    assert.equal(j.project.review,'Pending')
    assert.deepEqual(j.project.changed,['a.mjs'])
    assert.ok(j.project.checks.includes('Baseline failed'))
    assert.match(j.project.checks.at(-1),/passed$/)
    return j.project.candidate
   }
   await wait(500)
  }
  throw Error('Timed out waiting for proposal')
 }
 const candidate=await pending(id)
 assert.equal((await openGit(data,q)).base,first)
 await stop()
 await start()
 assert.equal(await pending(id),candidate)
 const decide=(decision,extra)=>api('project-review',{id,candidate,decision,...extra})
 await assert.rejects(decide('approve',{candidate:'wrong'}),/pending patch/)
 let stale
 if(!live){
  await api('project-scan',{...q,managed:true,offline:true})
  const second=await queue()
  const other=await pending(second)
  const child=await queue({after:second})
  await wait(1600)
  assert.equal((await api('job/'+child)).status,'Queued')
  await api('cancel',{id:child})
  assert.equal((await decide('decline',{id:second,candidate:other})).review,'Declined')
  await assert.rejects(decide('approve',{id:second,candidate:other}),/pending patch/)
  assert.equal((await openGit(data,q)).base,first)
  const staleId=await queue()
  stale={id:staleId,candidate:await pending(staleId)}
 }
 const {chromium}=await import('playwright-core')
 browser=await chromium.launch({channel:'chrome',headless:true})
 const page=await browser.newPage({viewport:{width:390,height:844}})
 page.on('pageerror',e=>console.error(e.message))
 await page.goto(base)
 assert.equal(await page.evaluate(()=>new Set([...document.querySelectorAll('[id]')].map(e=>e.id)).size===document.querySelectorAll('[id]').length),true)
 await page.click('#resumeTasks a[href="#task-'+id+'"]')
 await page.waitForSelector('#approve')
 assert.match(await page.innerText('#checks'),/Baseline failed/)
 assert.match(await page.innerText('#changed'),/a\.mjs/)
 assert.match(await page.innerText('#result'),/value = 2/)
 assert.equal(await page.evaluate(()=>document.body.scrollWidth<=innerWidth),true)
 page.once('dialog',dialog=>dialog.dismiss())
 await page.click('#approve')
 assert.equal((await openGit(data,q)).base,first)
 if(!live){
  page.once('dialog',dialog=>dialog.accept())
  await page.click('#approve')
  await page.waitForFunction(()=>document.querySelector('#reviewState').textContent.includes('Fresh checks failed'))
  assert.match(await page.innerText('#checks'),/Recheck failed/)
  assert.match(await page.textContent('#runLog'),/fixture recheck failure/)
  assert.equal((await openGit(data,q)).base,first)
  assert.equal(await pending(id),candidate)
 }
 async function approveUntilExit(code){
  const exit=code&&once(worker,'exit',{signal:AbortSignal.timeout(165000)})
  page.once('dialog',dialog=>dialog.accept())
  await page.click('#approve')
  if(!code)return
  assert.equal((await exit)[0],code)
  await page.goto('about:blank')
  const db=new DatabaseSync(join(data,'jobs.sqlite'))
  try{
   const interrupted=JSON.parse(db.prepare('SELECT summary FROM projects WHERE id=?').get(id).summary)
   assert.equal(interrupted.review,'Pending')
   assert.equal(interrupted.recheck,'Passed')
   assert.equal(interrupted.reviewError,undefined)
   assert.equal(interrupted.candidate,candidate)
   assert.equal(interrupted.commit,undefined)
  }finally{db.close()}
 }
 if(live)await approveUntilExit()
 else{
  await approveUntilExit(85)
  stageWorker("  s.review='Committed'",86)
  await start()
  assert.equal(await pending(id),candidate)
  assert.equal(await run(['rev-parse','refs/heads/law-local']),first)
  assert.equal(await run(['for-each-ref','--format=%(objectname)','refs/law/jobs/'+id]),'')
  assert.equal((await api('state')).board.find(r=>r.id===id).sha,null)
  console.log('No receipt after interrupted check, still pending explicit approval')
  await page.goto(base+'/#task-'+id)
  await page.waitForSelector('#approve')
  await approveUntilExit(86)
  const receipt=await run(['rev-parse','refs/law/jobs/'+id])
  assert.equal(await run(['rev-parse','refs/heads/law-local']),receipt)
  stageWorker()
  await start()
  const recovered=(await api('job/'+id)).project
  assert.equal(recovered.commit,receipt)
  assert.equal(recovered.review,'Committed')
  assert.equal(recovered.reviewError,undefined)
  assert.equal(recovered.log.match(/Local review · Passed/g)?.length,2)
  assert.equal(recovered.log.match(/Recovered local commit/g)?.length,1)
  assert.equal((await api('state')).board.find(r=>r.id===id).sha,receipt)
  await assert.rejects(decide('approve'),/pending patch/)
  await assert.rejects(decide('decline'),/pending patch/)
  await stop()
  await start()
  assert.equal((await api('job/'+id)).project.log,recovered.log)
  assert.equal(await run(['rev-list',first+'..refs/heads/law-local']),receipt)
  assert.equal(await run(['rev-parse','refs/law/jobs/'+id]),receipt)
  await page.goto(base+'/#repository')
  const card=page.locator('#board a').filter({hasText:'#'+id+' ·'}).first()
  await card.waitFor()
  assert.ok((await card.locator('..').innerText()).includes(receipt.slice(0,10)))
  await card.click()
  console.log('Interrupted approval recovered once across two restarts, board and receipt agree')
 }
 await page.waitForFunction(()=>document.querySelector('#milestone').textContent.startsWith('Committed'),null,{timeout:165000})
 assert.equal(await page.isVisible('#approve'),false)
 assert.match(await page.innerText('#checks'),/Recheck passed/)
 const {commit}=(await api('job/'+id)).project
 assert.equal((await openGit(data,q)).base,commit)
 assert.equal(await run(['diff','--name-only',first,commit]),'a.mjs')
 assert.equal((await api('job/'+id)).project.recheck,'Passed')
 await assert.rejects(decide('approve'),/pending patch/)
 if(stale){
  await assert.rejects(decide('approve',stale),/Local branch changed/)
  assert.equal((await openGit(data,q)).base,commit)
  assert.equal((await api('job/'+stale.id)).project.review,'Pending')
 }
 const reply=await api('queue',{parent:id,kind:'Ask',model,prompt:'Which test profile ran?',due:Date.now()+360000})
 assert.match((await api('job/'+reply.id)).context[0].answer,/node --test · Baseline failed .*Attempt \d+ passed/)
 await api('cancel',{id:reply.id})
 await page.fill('#lesson','Keep the exported name stable.')
 await page.click('#keepLesson')
 await page.waitForFunction(()=>document.querySelector('#lessonState').textContent.includes('Approved'))
 const before=(await api('state')).jobs.length
 page.once('dialog',dialog=>dialog.accept())
 await page.click('#iterate')
 await page.waitForSelector('#scopePanel')
 assert.equal(await page.inputValue('#objective'),task.prompt)
 assert.equal(await page.inputValue('#profile'),task.profile)
 assert.match(await page.innerText('#targetCount'),/a\.mjs/)
 assert.match(await page.innerText('#priorNotes'),/Keep the exported name stable/)
 assert.equal(await page.isChecked('#useNotes'),false)
 assert.equal((await api('state')).jobs.length,before)
 for(const enabled of [false,true]){
  if(enabled)await page.check('#useNotes')
  const response=page.waitForResponse(r=>r.url()===base+'/project-run')
  await page.click('#planTask')
  const plan=await (await response).json()
  assert.ok(plan.id,plan.error)
  const next=await api('job/'+plan.id)
  assert.equal(next.status,'Planned')
  assert.equal(next.project.base,commit)
  assert.deepEqual(next.project.lessons.map(l=>l.id),enabled?[id]:[])
 }
 if(preview){
  const reopened=await api('project-scan',{...q,managed:true,offline:true,checkout:true})
  assert.equal(reopened.base,commit)
  assert.equal((await git(root,['rev-parse','HEAD'])).toString().trim(),first)
  assert.equal((await git(root,['for-each-ref','refs/law/jobs'])).length,0)
  assert.equal(await page.isVisible('#publishGit'),false)
  console.log('Preview branch advanced independently of the disposable checkout')
 }
 console.log('Review, restart, scoped local commit and replay checks passed with Docker and '+(live?'local Ollama':'fixture model'))
}finally{
 await browser?.close()
 await stop()
 mock.close()
 rmSync(root,{recursive:true,force:true,maxRetries:3})
}

import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {approvalFor,deliver,validate,repo,checkRules,regression,passing,checks,nextVersion} from './delivery.mjs'
import {DatabaseSync} from 'node:sqlite'
import {recoverPending,restoreInterrupted,replaceFiles} from './update.mjs'
const files=Object.fromEntries(['app.js','workshop.css','index.html','regressions.json'].map(f=>[f,readFileSync(f,'utf8')]))
checkRules(files,JSON.parse(files['regressions.json']))
const id=n=>String(n).repeat(40)
const p={repo,branch:'law-next',managed:true,base:id(1),info:{remoteBase:id(1)},files:{'index.html':'<button id="demo">Before</button>','regressions.json':'[]'}}
const spec={project:p,paths:['index.html'],expected:'After',profile:'npm test',attempts:2}
const rule=validate(p,spec,'demo')
assert.throws(()=>validate(p,{...spec,experiment:2},'demo'),/experimental/)
assert.throws(()=>validate(p,{...spec,paths:['server.mjs']},'demo'))
assert.throws(()=>validate(p,{...spec,expected:'Before'},'demo'))
assert.throws(()=>validate({...p,branch:'main'},spec,'demo'))
assert.throws(()=>validate({...p,repo:'Aggredicus/demo'},spec,'demo'))
assert.throws(()=>validate(p,spec,'demo i'))
const rules=JSON.parse(regression(p.files,rule))
assert.throws(()=>checkRules(p.files,rules))
checkRules({'index.html':'After'},rules)
assert.equal(nextVersion('0.4.0-rc.2'),'0.4.0-rc.3')
const success={status:'completed',conclusion:'success'}
const jobs=['windows','container'].map(name=>({name,conclusion:'success'}))
assert.ok(passing(success,jobs,false))
assert.ok(!passing(success,jobs,true))
assert.ok(!passing(success,jobs.slice(1),false))
const signal=AbortSignal.timeout(60000)
let polls=0
const run={...success,event:'pull_request',head_sha:id(4),head_repository:{full_name:repo},id:42}
const monitored=await checks(async path=>path.includes('/jobs?')?{jobs}:{workflow_runs:[++polls===1?{...run,head_sha:id(3)}:run]},id(4),'pull_request',false,signal,()=>{},async()=>{})
assert.ok(monitored.passed&&polls===2)
async function cycle({ceiling='install',moved=false,limit=2,blocked=false,releaseFail=false,intervene=false,required=false,lost=''}={}){
 let head,attempt=0,merged=false,main=id(2),promoted=false,durable
 let pushes=0,opened=0,merges=0,promotions=0
 const branch='law/overnight-56-'+id(1).slice(0,10)
 const job={id:56,prompt:'Update button',model:'demo',due:1}
 const night={ceiling,selector:'demo',requestedModel:'demo',approval:approvalFor(job,p,{...spec,attempts:limit},'demo',job.model,ceiling)}
 const api=async(path,body,method)=>{
  if(path.startsWith('/git/ref/heads/')){
   const value=path.endsWith('law-next')?(merged?id(6):moved&&head?id(9):id(1)):path.endsWith('main')?main:head
   if(!value)throw Object.assign(Error('Missing'),{status:404})
   return {object:{sha:value}}
  }
  if(path==='/git/commits'){assert.ok(merged);return {sha:id(7),tree:{sha:body.tree}}}
  if(path.startsWith('/git/commits/'))return {tree:{sha:merged?id(5):id(0)}}
  if(path.startsWith('/pulls?'))return []
  if(path==='/pulls'){opened++;return {number:17}}
  if(path==='/pulls/17')return {head:{sha:head,ref:branch,repo:{full_name:repo}},base:{sha:p.base,ref:'law-next'},state:merged?'closed':'open',merged,merge_commit_sha:merged?id(6):null,mergeable:true,mergeable_state:required?'blocked':'clean'}
  if(path.includes('/reviews?'))return blocked||intervene&&attempt===2?[{state:'CHANGES_REQUESTED'}]:[]
  if(path.endsWith('/merge')){assert.equal(body.sha,head);assert.equal(attempt,2);merged=true;merges++;if(lost==='merge')throw Error('Reply lost');return {merged,sha:id(6)}}
  if(path==='/git/refs/heads/main'){assert.equal(method,'PATCH');assert.equal(body.force,false);main=body.sha;promoted=true;promotions++;if(lost==='promote')throw Error('Reply lost');return {}}
  if(path.startsWith('/releases/tags/'))return {tag_name:'desktop-'+main,assets:[{name:'Local-Agent-Workshop-0.4.0-rc.3-windows.zip',digest:'sha256:'+'a'.repeat(64),size:500}]}
  throw Error('Unexpected '+path)
 }
 const resume=current=>deliver({root:tmpdir(),job,spec:{...spec,attempts:limit},night:current,signal,api,save(){durable=structuredClone(current)},report(){},checkpoint(){},
  push:async sha=>{if(intervene&&attempt===2)assert.fail('Pushed after review objection');head=sha;pushes++},
  run:async(s,{checkpoint})=>{
   if(attempt)assert.match(s.feedback,/Chrome/)
   checkpoint({...s,baseline:'passed',used:++attempt,changes:{'index.html':'After'}})
   return 'diff'
  },
  build:async()=>({commit:id(2+attempt),tree:id(5),version:'0.4.0-rc.3'}),
  wait:async(_,sha,event,release)=>({passed:release?!releaseFail:attempt>1,feedback:'Chrome failed'}),
  refresh:async(_,q)=>({base:q.branch==='main'?main:id(6)})
 })
 if(lost)await assert.rejects(resume(night),/Reply lost/)
 const result=await resume(lost?structuredClone(durable):night)
 assert.equal(result,'diff')
 if(ceiling==='push')return assert.deepEqual([pushes,opened,merges,promotions],[1,0,0,0])
 if(ceiling==='review')return assert.deepEqual([pushes,opened,merges,promotions],[2,1,0,0])
 if(ceiling==='merge')return assert.deepEqual([pushes,opened,merges,promotions],[2,1,1,0])
 assert.ok(promoted&&merged&&durable.digest)
 if(ceiling==='release')assert.match(durable.phase,/unchanged/)
 assert.deepEqual([pushes,opened,merges,promotions],[2,1,1,1])
}
await cycle()
for(const ceiling of ['push','review','merge','release'])await cycle({ceiling})
await cycle({lost:'merge'})
await cycle({lost:'promote'})
await assert.rejects(cycle({intervene:true}),/reviewer/)
await assert.rejects(cycle({required:true}),/blocked/)
assert.throws(()=>validate(p,{...spec,lessons:[{text:'other'}]},'demo'))
assert.throws(()=>validate(p,{...spec,attempts:5},'demo'))
assert.throws(()=>validate({...p,files:{...p.files,'regressions.json':JSON.stringify(rules)}},spec,'demo'))
const wrongJob={id:1,model:'fixture',due:10,prompt:'Another change'}
await assert.rejects(deliver({root:tmpdir(),job:wrongJob,spec,night:{selector:'demo',ceiling:'review',requestedModel:'fixture',approval:approvalFor({...wrongJob,due:0},p,spec,'demo','fixture','review')},signal,api:()=>assert.fail('Stale authorization used')}),/authorization/)
await assert.rejects(deliver({root:tmpdir(),job:wrongJob,spec,night:{selector:'demo',ceiling:'install',requestedModel:'fixture',approval:approvalFor(wrongJob,p,spec,'demo','fixture','push')},signal,api:()=>assert.fail('Raised ceiling used')}),/authorization/)
let seen=0
const match={branch:'topic',pr:7,base:p.base}
const linked={...run,head_branch:match.branch,pull_requests:[{number:7,base:{sha:p.base,ref:'law-next'},head:{sha:run.head_sha}}]}
await checks(async path=>path.includes('/jobs?')?{jobs}:{workflow_runs:[++seen===1?{...linked,pull_requests:[]}:linked]},run.head_sha,'pull_request',false,signal,()=>{},async()=>{},match)
assert.equal(seen,2)
await assert.rejects(cycle({moved:true}),/moved/)
await assert.rejects(cycle({limit:1}),/exhausted/)
await assert.rejects(cycle({blocked:true}),/reviewer/)
await assert.rejects(cycle({releaseFail:true}),/Release checks failed/)
const dest=mkdtempSync(join(tmpdir(),'law-rollback-')),stage=join(dest,'stage')
try{
 mkdirSync(stage)
 for(const f of ['app.js','index.html','workshop.css','package.json','package-lock.json','README.md','START-HERE.txt','LAW-HANDOFF.md','regressions.json']){
  writeFileSync(join(dest,f),'old');writeFileSync(join(stage,f),'new')
 }
 await assert.rejects(replaceFiles(dest,stage,async()=>{assert.equal(readFileSync(join(dest,'app.js'),'utf8'),'new');throw Error('Startup failed')}),/Startup failed/)
 assert.equal(readFileSync(join(dest,'app.js'),'utf8'),'old')
 const second=join(stage,'second')
 mkdirSync(second)
 for(const f of ['app.js','index.html','workshop.css','package.json','package-lock.json','README.md','START-HERE.txt','LAW-HANDOFF.md','regressions.json'])writeFileSync(join(second,f),'candidate')
 await assert.rejects(replaceFiles(dest,second,async()=>{
  writeFileSync(join(dest,'app.js'),'operator edit')
  throw Error('Startup failed')
 }),/Manual recovery required/)
 assert.equal(readFileSync(join(dest,'app.js'),'utf8'),'operator edit')
 assert.equal(readFileSync(join(second,'prior','app.js'),'utf8'),'old')
 assert.equal(readFileSync(join(dest,'index.html'),'utf8'),'old')
 writeFileSync(join(dest,'app.js'),'old')
 const digest=text=>createHash('sha256').update(text).digest('hex')
 const inventory={'app.js':{prior:digest('old'),next:digest('new')}}
 writeFileSync(join(stage,'app.js'),'stale')
 await assert.rejects(replaceFiles(dest,stage,()=>assert.fail('Unverified startup'),inventory),/changed after validation/)
 assert.equal(readFileSync(join(dest,'app.js'),'utf8'),'old')
 // Simulate power loss between two file replacements. First prove an edit blocks all writes.
 const pending=join(dest,'updates','release-fixture')
 mkdirSync(join(pending,'prior'),{recursive:true})
 const full={}
 for(const f of ['app.js','index.html','workshop.css','package.json','package-lock.json','README.md','START-HERE.txt','LAW-HANDOFF.md','regressions.json']){
  writeFileSync(join(pending,'prior',f),'old')
  full[f]={prior:digest('old'),next:digest('candidate')}
 }
 writeFileSync(join(dest,'app.js'),'candidate')
 writeFileSync(join(dest,'index.html'),'operator edit')
 assert.throws(()=>restoreInterrupted(dest,pending,full),/conflicting local edits/)
 assert.equal(readFileSync(join(dest,'app.js'),'utf8'),'candidate')
 writeFileSync(join(dest,'index.html'),'candidate')
 const db=new DatabaseSync(join(dest,'jobs.sqlite'))
 db.exec("CREATE TABLE jobs(id PRIMARY KEY,status,result);CREATE TABLE projects(id PRIMARY KEY,summary);INSERT INTO jobs VALUES(1,'Installing','')")
 db.prepare('INSERT INTO projects VALUES(1,?)').run(JSON.stringify({delivery:{stage:pending,dest,inventory:full,installStarted:Date.now()-600000}}))
 db.close()
 assert.equal(recoverPending(dest,dest),2)
 assert.equal(recoverPending(dest,dest),undefined)
 assert.equal(readFileSync(join(dest,'app.js'),'utf8'),'old')
 assert.equal(readFileSync(join(dest,'index.html'),'utf8'),'old')
}finally{rmSync(dest,{force:true,recursive:true})}
console.log('Release scope, required regressions, failed CI repair, merge gates, remote drift and rollback passed')

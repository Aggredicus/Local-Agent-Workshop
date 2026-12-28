import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {deliver,validate,repo,checkRules,regression,passing,checks,nextVersion} from './delivery.mjs'
import {replaceFiles} from './update.mjs'
const files=Object.fromEntries(['app.js','workshop.css','index.html','regressions.json'].map(f=>[f,readFileSync(f,'utf8')]))
checkRules(files,JSON.parse(files['regressions.json']))
const id=n=>String(n).repeat(40)
const p={repo,branch:'law-next',managed:true,base:id(1),info:{remoteBase:id(1)},files:{'index.html':'<button id="demo">Before</button>','regressions.json':'[]'}}
const spec={project:p,paths:['index.html'],expected:'After',profile:'npm test',attempts:2}
const rule=validate(p,spec,'demo')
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
const monitored=await checks(async path=>path.endsWith('/jobs')?{jobs}:{workflow_runs:[++polls===1?{...run,head_sha:id(3)}:run]},id(4),'pull_request',false,signal,()=>{},async()=>{})
assert.ok(monitored.passed&&polls===2)
async function cycle({moved=false,limit=2,blocked=false,releaseFail=false}={}){
 let head,attempt=0,merged=false,main=id(2),promoted=false
 const branch='law/overnight-56-'+id(1).slice(0,10)
 const night={selector:'demo'}
 const api=async(path,body,method)=>{
  if(path.startsWith('/git/ref/heads/')){
   const value=path.endsWith('law-next')?(merged?id(6):moved&&head?id(9):id(1)):path.endsWith('main')?main:head
   if(!value)throw Object.assign(Error('Missing'),{status:404})
   return {object:{sha:value}}
  }
  if(path==='/git/commits'){assert.ok(merged);return {sha:id(7),tree:{sha:body.tree}}}
  if(path.startsWith('/git/commits/'))return {tree:{sha:merged?id(5):id(0)}}
  if(path.startsWith('/pulls?'))return []
  if(path==='/pulls')return {number:17}
  if(path==='/pulls/17')return {head:{sha:head,ref:branch,repo:{full_name:repo}},base:{sha:p.base,ref:'law-next'},state:'open',mergeable:true}
  if(path.endsWith('/reviews'))return blocked?[{state:'CHANGES_REQUESTED'}]:[]
  if(path.endsWith('/merge')){assert.equal(body.sha,head);assert.equal(attempt,2);merged=true;return {merged,sha:id(6)}}
  if(path==='/git/refs/heads/main'){assert.equal(method,'PATCH');assert.equal(body.force,false);main=body.sha;promoted=true;return {}}
  if(path.startsWith('/releases/tags/'))return {tag_name:'desktop-'+main,assets:[{name:'Local-Agent-Workshop-0.4.0-rc.3-windows.zip',digest:'sha256:'+'a'.repeat(64),size:500}]}
  throw Error('Unexpected '+path)
 }
 const result=await deliver({root:tmpdir(),job:{id:56,prompt:'Update button'},spec:{...spec,attempts:limit},night,signal,api,save(){},report(){},checkpoint(){},
  push:async sha=>{head=sha},
  run:async(s,{checkpoint})=>{
   if(attempt)assert.match(s.feedback,/Chrome/)
   checkpoint({...s,used:++attempt,changes:{'index.html':'After'}})
   return 'diff'
  },
  build:async()=>({commit:id(2+attempt),tree:id(5),version:'0.4.0-rc.3'}),
  wait:async(_,sha,event,release)=>({passed:release?!releaseFail:attempt>1,feedback:'Chrome failed'}),
  refresh:async(_,q)=>({base:q.branch==='main'?main:id(6)})
 })
 assert.ok(promoted&&merged&&night.digest&&result==='diff')
}
await cycle()
await assert.rejects(cycle({moved:true}),/moved/)
await assert.rejects(cycle({limit:1}),/exhausted/)
await assert.rejects(cycle({blocked:true}),/reviewer/)
await assert.rejects(cycle({releaseFail:true}),/Release checks failed/)
const dest=mkdtempSync(join(tmpdir(),'law-rollback-')),stage=join(dest,'stage')
try{
 mkdirSync(stage)
 for(const f of ['app.js','index.html','workshop.css','package.json','README.md','START-HERE.txt','LAW-HANDOFF.md','regressions.json']){
  writeFileSync(join(dest,f),'old');writeFileSync(join(stage,f),'new')
 }
 await assert.rejects(replaceFiles(dest,stage,async()=>{assert.equal(readFileSync(join(dest,'app.js'),'utf8'),'new');throw Error('Startup failed')}),/Startup failed/)
 assert.equal(readFileSync(join(dest,'app.js'),'utf8'),'old')
}finally{rmSync(dest,{force:true,recursive:true})}
console.log('Release scope, required regressions, failed CI repair, merge gates, remote drift and rollback passed')

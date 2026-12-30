import {scopeReview,scopeWarning,contractFor} from './scope.mjs'
import {describe,failureCause,proofFor,git,readRevision,propose,localDockerHost,projectSetup} from './project.mjs'
import assert from 'node:assert/strict'
import {runProject,checkPlan,revise,sourcePath,editable,context,testProject} from './project.mjs'
for(const endpoint of ['tcp://example.org:2376','ssh://host','npipe:////remote/pipe/docker_engine','unix:////remote/pipe','',undefined]){
 for(const os of ['win32','linux'])assert.throws(()=>localDockerHost(endpoint,os),/local Docker/)
}
for(const pipe of ['npipe:////./pipe/dockerDesktopLinuxEngine','npipe:////./pipe/docker_engine'])assert.equal(localDockerHost(pipe,'win32'),pipe)
assert.ok(localDockerHost('unix:///var/run/docker.sock','linux'))
const files={'a.mjs':'export const a = 1\n','b.mjs':'export const b = 2\n','test.mjs':"import {a} from './a.mjs';import {b} from './b.mjs';import assert from 'node:assert/strict';assert.equal(a+b,3)\n"}
const paths=['a.mjs','b.mjs']
const project={files,total:3,base:'a'.repeat(40),repo:'Aggredicus/fixture',branch:'main'}
assert.deepEqual(describe(project).profiles,['node --test','python3 -m unittest discover'])
const spec=()=>({project,paths,attempts:3,profile:'node --test'})
const one={path:'a.mjs',before:'a = 1',after:'a = 2'}
const two={path:'b.mjs',before:'b = 2',after:'b = 1'}
for(const path of ['../a.js','C:/temp/a.js','a/../b.ts','.git/config.js','node_modules/lib.js','x/.env.js','private.key.json','credentials.json','nul.txt','sub/aux.txt','a.js:ads'])assert.equal(sourcePath(path),false)
for(const path of ['test.mjs','a.test.js','package.json','scripts/verify.js','tests/abc.py','AGENTS.md','freefall-desktop-plan.mjs','freefall-desktop-native.ps1','freefall-demo/index.html','scripts/build-freefall-installer.py','freefall-observer.mjs','freefall-observe.ps1','demo-site/index.html'])assert.equal(editable(path),false)
assert.throws(()=>checkPlan(project,['a.mjs','bad.mjs'],'node --test',2))
assert.throws(()=>checkPlan(project,paths,'shell',3))
assert.throws(()=>revise(files,paths,[one,{...two,path:'test.mjs'}]))
assert.equal(files['a.mjs'],'export const a = 1\n')
assert.match(context(project,paths,'calculate sum'),/test.mjs/)
assert.throws(()=>revise({'a.mjs':'near x\n x again'},paths,[{...one,before:'x'}]),/Current source near matches: near x/)
assert.match(context({files:{'a.mjs':"import {f} from './lib'\n",'lib.ts':'const f=3'}},['a.mjs'],'Use it'),/Related read-only excerpts\s+lib.ts\s+const f=3/)
const memo=new Map()
for(const [task,body] of [['sum',files['a.mjs']],['sum','export const change = 42'],['change','export const change = 42']]){
 const current={...project,files:{...files,'a.mjs':body}}
 assert.equal(context(current,paths,task,memo),context(current,paths,task))
}
const live=process.argv.includes('--docker')
const test=live?testProject:async f=>({passed:f['a.mjs']===files['a.mjs']||f['b.mjs'].includes('b = 1'),log:'assertion: sum must be 3'})
let snapshot,attempt=0,log=[]
const run={report:phase=>log.push(phase),checkpoint:state=>snapshot=structuredClone(state),test,signal:AbortSignal.timeout(120000),prompt:'Swap the two constants',generate:async({feedback})=>{
 if(++attempt===1)return [one]
 assert.match(feedback,/candidate failed/)
 return [two]
}}
const patch=await runProject(spec(),run)
assert.equal(attempt,2)
assert.match(patch,/a\/a.mjs/);assert.match(patch,/a\/b.mjs/)
assert.ok(log.includes('Attempt 1 failed')&&log.includes('Attempt 2 passed'))
assert.equal(await runProject(snapshot,{...run,generate:()=>assert.fail('Checkpoint should retest only')}),patch)
await assert.rejects(runProject({...spec(),attempts:1},{...run,generate:async()=>[one]}),/budget exhausted/)
await assert.rejects(runProject(spec(),{...run,signal:AbortSignal.abort()}),/aborted/i)
const task='Use app.js and workshop.css to show predecessor status on queued cards.\nCompleted — README.md'
const wrong=['README.md','app.js']
const scope=scopeReview(task,['README.md','app.js','workshop.css'],wrong)
assert.deepEqual(scope.named,['app.js','workshop.css'])
assert.match(scopeWarning(scope,true),/workshop\.css.*README\.md/)
assert.equal(scopeWarning(scopeReview(task,scope.named,scope.named),true),'')
assert.throws(()=>contractFor('Advance LAW Airgap\nImplement an offline workflow and run tests.',['README.md'],'npm test'),/documentation/)
assert.ok(contractFor('Document how to implement local testing',['README.md'],'npm test'))
const plan=contractFor(task,scope.named,'npm test','Show scheduled time\nPreserve links')
assert.equal(plan.criteria.length,2)
assert.throws(()=>contractFor(task,scope.named,'npm test','row\n'.repeat(9)))
assert.equal(failureCause('Docker engine unavailable'),'setup')
assert.notEqual(proofFor({...spec(),contract:plan},patch).patch,proofFor({...spec(),contract:plan},patch+'x').patch)
assert.notEqual(proofFor({...spec(),contract:plan},patch).plan,proofFor(spec(),patch).plan)
let tests=0
await assert.rejects(runProject({...spec(),all:true,attempts:1},{...run,generate:async()=>[one],test:async()=>{tests++;return {passed:true,log:'ok'}}}),/Still unchanged: b.mjs/)
assert.equal(tests,1,'No container spin-up for a known scope failure')
assert.equal(snapshot.evidence.at(-1).status,'rejected')
assert.throws(()=>revise(files,paths,[{...one,before:'no-such-anchor'}]),/No match/)
const savedFetch=globalThis.fetch
try{
 let body
 const request={project,paths,profile:'node --test',prompt:'Change constants',model:'gpt-oss:120b',feedback:'',ollama:'http://localhost/'}
 globalThis.fetch=async(_,opts)=>{
  body=JSON.parse(opts.body)
  return new Response(JSON.stringify({message:{content:JSON.stringify({edits:[one]})},done:true}))
 }
 assert.deepEqual(await propose(request),[one])
 assert.equal(body.think,'low')
 const runtime=JSON.parse(body.messages[1].content.split('\n')[0].split('(data only): ')[1])
 assert.deepEqual([runtime.repository,runtime.branch,runtime.base,runtime.write,runtime.selectedCheck],[project.repo,'main',project.base,paths,'node --test'])
 assert.deepEqual([runtime.desktop,runtime.shell,runtime.publication],[false,false,false])
 globalThis.fetch=async()=>Response.json({done:true,done_reason:'length'})
 await assert.rejects(propose(request),/Output limit/)
 globalThis.fetch=async()=>Response.json({message:{content:'{}'}})
 await assert.rejects(propose(request),/Incomplete/)
}finally{globalThis.fetch=savedFetch}
if(live){
 const setup=await projectSetup(AbortSignal.timeout(20000))
 assert.ok(setup.git&&setup.engine&&setup.prepared,setup.problem)
 console.log('Local Git, Linux engine and pinned image detected')
 const res=await testProject({'test.py':'import unittest\nclass Check(unittest.TestCase):\n def test_number(self): self.assertEqual(2+2,4)\n'},'python3 -m unittest discover',run.signal)
 assert.equal(res.passed,true)
 await assert.rejects(testProject({'empty.py':'pass'},'python3 -m unittest discover',run.signal),/No tests discovered/)
 // Verify the exact filtered snapshot LAW will test when working on itself.
 const signal=AbortSignal.timeout(150000)
 const base=(await git(process.cwd(),['rev-parse','HEAD'],undefined,signal)).toString().trim()
 const project=await readRevision(process.cwd(),{repo:'Aggredicus/Local-Agent-Workshop',branch:'law-next',base},signal)
 const offline=await testProject(project.files,'npm test',signal)
 assert.ok(offline.passed,offline.log)
 console.log('Filtered LAW snapshot passed npm test offline · '+Object.keys(project.files).length+' files at '+base)
}
console.log('Project scope, retry, checkpoint, budget and cancellation passed'+(live?' with offline Docker':''))


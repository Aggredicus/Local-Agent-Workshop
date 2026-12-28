import assert from 'node:assert/strict'
import {runProject,checkPlan,revise,sourcePath,editable,context,testProject} from './project.mjs'
const files={'a.mjs':'export const a = 1\n','b.mjs':'export const b = 2\n','test.mjs':"import {a} from './a.mjs';import {b} from './b.mjs';import assert from 'node:assert/strict';assert.equal(a+b,3)\n"}
const paths=['a.mjs','b.mjs']
const project={files,total:3,base:'a'.repeat(40),repo:'Aggredicus/fixture',branch:'main'}
const spec=()=>({project,paths,attempts:3,profile:'node --test'})
const one={path:'a.mjs',before:'a = 1',after:'a = 2'}
const two={path:'b.mjs',before:'b = 2',after:'b = 1'}
for(const path of ['../a.js','C:/temp/a.js','a/../b.ts','.git/config.js','node_modules/lib.js','x/.env.js','private.key.json','credentials.json','nul.txt','sub/aux.txt','a.js:ads'])assert.equal(sourcePath(path),false)
for(const path of ['test.mjs','a.test.js','package.json','scripts/verify.js','tests/abc.py','AGENTS.md'])assert.equal(editable(path),false)
assert.throws(()=>checkPlan(project,['a.mjs','bad.mjs'],'node --test',2))
assert.throws(()=>checkPlan(project,paths,'shell',3))
assert.throws(()=>revise(files,paths,[one,{...two,path:'test.mjs'}]))
assert.equal(files['a.mjs'],'export const a = 1\n')
assert.match(context(project,paths,'calculate sum'),/test.mjs/)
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
if(live){
 const res=await testProject({'test.py':'import unittest\nclass Check(unittest.TestCase):\n def test_number(self): self.assertEqual(2+2,4)\n'},'python3 -m unittest discover',run.signal)
 assert.equal(res.passed,true)
 await assert.rejects(testProject({'empty.py':'pass'},'python3 -m unittest discover',run.signal),/No tests discovered/)
}
console.log('Project scope, retry, checkpoint, budget and cancellation passed'+(live?' with offline Docker':''))

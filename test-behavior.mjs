import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {clickCheck,behaviorTest,parseAction,runProject} from './project.mjs'
const rule=parseAction('index.html | archive | result | Archived')
assert.throws(()=>parseAction('../index.html | archive | result | Archived'))
assert.throws(()=>parseAction('index.html | * | result | Archived'))
const empty='<main><output id="result">Ready</output></main>'
const inert=empty+'<button id="archive">Archive</button>'
const active=inert+'<script>document.querySelector("button").onclick=()=>document.querySelector("output").textContent="Archived"</script>'
const files={'index.html':empty}
const project={files,repo:'Aggredicus/sample',branch:'main',base:'a'.repeat(40)}
const docker=process.argv.includes('--docker')
const chromium=docker?null:createRequire(import.meta.url)('playwright-core').chromium
const testClick=docker?behaviorTest:(source,action)=>clickCheck(chromium,source,action,process.platform==='win32'?{channel:'chrome'}:{})
const signal=AbortSignal.timeout(100000)
for(const [html,expected] of [[empty+'<!-- Archived -->',false],[inert,false],[active,true],[active.replace('Ready','Archived'),false]]){
 const result=await testClick({'index.html':html},rule,signal)
 assert.equal(result.passed,expected,result.detail)
}
let used=0,record
await runProject({project,paths:['index.html'],profile:'node --test',attempts:2,contract:{action:rule}},{
 prompt:'Implement archive',signal,report(){},checkpoint:s=>{record=structuredClone(s)},
 generate:async()=>[{path:'index.html',before:used?inert:empty,after:++used===1?inert:active}],
 test:async()=>({passed:true,log:'unit fixture'}),verify:testClick
})
assert.equal(used,2)
assert.deepEqual(record.evidence.filter(e=>e.stage==='Browser action').map(e=>e.status),['failed','passed'])
assert.ok(record.proof.action)
assert.throws(()=>parseAction('',true))
const simulation=parseAction('index.html | archive | result | Archived',true)
const mouseOnly=active.replace('<button','<button tabindex="-1"')
const prompts=[]
await runProject({project:{...project,files:{'index.html':inert}},paths:['index.html'],profile:'node --test',attempts:2,contract:{action:simulation}},{
 prompt:'Enable Archive',signal,report(){},checkpoint:s=>{record=structuredClone(s)},
 generate:async({feedback,prompt})=>{
  assert.match(prompt,/Tab then Enter/)
  prompts.push(feedback)
  return [{path:'index.html',before:prompts.length===1?inert:mouseOnly,after:prompts.length===1?mouseOnly:active}]
 },test:async()=>({passed:true,log:'unit fixture'}),verify:testClick
})
const rounds=record.evidence.filter(e=>e.simulation).map(e=>e.simulation)
assert.deepEqual(rounds.map(r=>r.map(s=>s.passed)),[[false,false,false],[true,true,false],[true,true,true]])
assert.deepEqual(rounds[2].map(r=>r.input),['touch','mouse','keyboard'])
assert.match(prompts[1],/keyboard.*Tab/)
assert.equal(record.proof.action.simulate,true)
console.log('Freefall simulated touch, mouse and keyboard. Retry repaired keyboard access.')
console.log('Independent browser action rejected comments, inert controls and pre-filled text. Repair passed both widths.')

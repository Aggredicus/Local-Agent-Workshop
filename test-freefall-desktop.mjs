import assert from 'node:assert/strict'
import {validateProposal,plan,routeWindow} from './freefall-desktop-plan.mjs'
const windows=[{title:'Draft — Notepad',app:'notepad'},{title:'Sketch — Paint',app:'mspaint'},{title:'Notes — Notepad',app:'notepad'}]
assert.equal(routeWindow({prompt:'In Paint change zoom',windows}).index,1)
assert.equal(routeWindow({prompt:'In Notepad edit Draft',windows}).index,0)
assert.equal(routeWindow({prompt:'In Notepad edit Notes',windows}).index,2)
assert.equal(routeWindow({prompt:'In Notepad change zoom',windows}).index,-1)
assert.equal(routeWindow({prompt:'Click Save',windows}).index,-1)
assert.equal(routeWindow({prompt:'In Paint',windows:[]}).index,-1)
assert.throws(()=>routeWindow({prompt:'Click',windows:[{app:'Bad',title:'a\nb'}]}))
const controls=[{id:'c1',name:'Title',role:'Edit',operations:['setValue']},{id:'c2',name:'Preview',role:'Button',operations:['invoke']}]
const good={operation:'setValue',control:'c1',text:'New draft',reason:'Set title'}
assert.deepEqual(validateProposal(good,controls),good)
for(const p of [{...good,control:'c9'},{...good,operation:'invoke'},{...good,text:'a\nb'},{...good,text:'x'.repeat(501)},{...good,command:'calc'},{...good,operation:'stop'},{...good,operation:'invoke',control:'c2'}])assert.throws(()=>validateProposal(p,controls))
const request={prompt:'Set title to New draft',controls,previous:[]}
const calls=[]
const fake=async(url,options)=>{
 calls.push({url,options})
 let response
 if(url.endsWith('/tags'))response={models:[{name:'llama3.2:3b',size:2e9},{name:'remote:cloud',size:1e9,remote_host:'example.com'}]}
 else if(url.endsWith('/show'))response={capabilities:['completion']}
 else response={message:{content:JSON.stringify(good)}}
 return {ok:true,json:async()=>response}
}
assert.deepEqual(await plan(request,fake,32*2**30),good)
assert.equal(calls.length,3)
assert(calls.every(c=>c.url.startsWith('http://127.0.0.1:11434/api/')&&c.options.redirect==='error'))
assert.equal(JSON.parse(calls[2].options.body).model,'llama3.2:3b')
assert.equal(JSON.parse(calls[2].options.body).format.additionalProperties,false)
await assert.rejects(()=>plan({...request,controls:[...controls,controls[0]]},fake,32*2**30))
await assert.rejects(()=>plan(request,async(url,options)=>url.endsWith('/show')?{ok:true,json:async()=>({remote_host:'example.com',capabilities:['completion']})}:fake(url,options),32*2**30))
const stopped=await plan({...request,controls:[]},()=>{throw Error('no API needed')})
assert.equal(stopped.operation,'stop')
console.log('Freefall desktop planner: one-action schema, control allowlist, local-only routing and remote rejection passed.')

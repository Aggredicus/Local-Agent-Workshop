import assert from 'node:assert/strict'
import {capabilities,openFixture} from './freefall.mjs'
import {selectSize,manage,sizes} from './sandbox-manager.mjs'
const limits={running:[],total:67e9}
assert.equal(selectSize('auto',limits),2)
for(const size of sizes)assert.equal(selectSize(size,limits),size)
limits.running.push({size:64,healthy:true})
assert.equal(selectSize('auto',limits),64)
assert.throws(()=>selectSize(8,limits),/exceed/)
assert.throws(()=>selectSize(3,limits),/Unsupported/)
await assert.rejects(manage({action:'shell',size:2}),/Invalid/)

const scope={session:'demo',target:'test-form',allow:['observe','fill','preview'],budget:4,durationMs:5000}
const wire=x=>JSON.parse(JSON.stringify(x))
assert.deepEqual(wire(capabilities()),capabilities())
for(const bad of [{target:'desktop'},{allow:['observe','desktop']},{allow:['observe','publish']},{allow:[]},{budget:0},{durationMs:60001},{grant:true}]){
 assert.throws(()=>openFixture({...scope,...bad}),/Invalid/)
}
let ms=0
const open=(s=scope)=>openFixture(s,()=>ms)
const call=(app,tool,args={})=>app.request(JSON.stringify({target:scope.target,session:scope.session,tool,...args}))
const observe=app=>call(app,'observe').observation.ticket
const app=open(),other=open()
const fill={ticket:observe(app),control:'title',value:'Private test text'}
for(const bad of ['{',null,'x'.repeat(1025)])assert.equal(app.request(bad).reason,'invalid')
for(const bad of [{value:''},{value:1},{value:'a\n'},{value:'a'.repeat(81)},{control:'password'},{approve:true}]){
 assert.equal(call(app,'fill',{...fill,...bad}).reason,'invalid')
}
assert.equal(call(app,'desktop').reason,'unsupported')
assert.equal(call(other,'fill',fill).reason,'stale')
for(const bad of [{session:'other'},{target:'other'}])assert.equal(call(app,'fill',{...fill,...bad}).reason,'scope')
assert.equal(app.audit().filter(r=>r.executed).length,1)
assert.equal(call(app,'fill',fill).verified,true)
assert.equal(call(app,'fill',fill).reason,'stale')
assert.equal(call(app,'preview',{ticket:observe(app),control:'preview'}).observation.status,'ready')
assert.equal(call(app,'observe').reason,'budget')
assert.ok(!JSON.stringify(app.audit()).includes(fill.value))
assert.deepEqual(wire(app.audit()),app.audit())
const restricted={...scope,allow:['observe']}
const reader=open(restricted)
restricted.allow.push('fill')
assert.equal(call(reader,'fill',{...fill,ticket:observe(reader)}).reason,'denied')
reader.revoke()
assert.equal(call(reader,'observe').reason,'revoked')
const ticket=observe(other)
ms=2000
assert.equal(call(other,'fill',{...fill,ticket}).reason,'stale')
ms=5000
assert.equal(call(other,'observe').reason,'expired')
assert.equal(other.audit().filter(r=>r.executed).length,1)
console.log('Freefall fixture scope, tickets, receipts, budget and revocation passed')

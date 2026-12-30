import assert from 'node:assert/strict'
import {capabilities,openFixture} from './freefall.mjs'
import {selectSize,manage,sizes,checkoutEvidence,requireCleanCheckout,requireRevision,sandboxIdentity,testReceipt} from './sandbox-manager.mjs'
const limits={running:[],total:67e9}
assert.equal(selectSize('auto',limits),2)
for(const size of sizes)assert.equal(selectSize(size,limits),size)
limits.running.push({size:64,healthy:true,current:true})
assert.equal(selectSize('auto',limits),64)
assert.throws(()=>selectSize(8,limits),/exceed/)
assert.throws(()=>selectSize(3,limits),/Unsupported/)
await assert.rejects(manage({action:'shell',size:2}),/Invalid/)
const current='a'.repeat(40),stale='b'.repeat(40),containerId='c'.repeat(64),imageId='sha256:'+'d'.repeat(64)
assert.deepEqual(checkoutEvidence(current,''),{revision:current,clean:true})
assert.deepEqual(checkoutEvidence(current,' M app.js'),{revision:current,clean:false})
assert.deepEqual(checkoutEvidence('unknown',''),{revision:null,clean:false})
assert.throws(()=>requireCleanCheckout(checkoutEvidence(current,' M app.js')),/uncommitted/)
assert.throws(()=>requireCleanCheckout(checkoutEvidence()),/checkout/)
assert.equal(requireCleanCheckout(checkoutEvidence(current,'')),current)
assert.equal(requireRevision(current,current),current)
assert.throws(()=>requireRevision(stale,current),/revision does not match/)
assert.throws(()=>requireRevision(null,current),/revision does not match/)
const mixed={running:[{size:2,healthy:true,current:false},{size:4,healthy:true,current:true}],total:10e9}
assert.equal(selectSize('auto',mixed),4)
assert.throws(()=>selectSize(2,mixed),/old or unverified/)
assert.throws(()=>selectSize('auto',{...mixed,running:mixed.running.slice(0,1)}),/old or unverified/)
assert.equal(selectSize('auto',{running:[{size:4,healthy:true,current:false}],total:8e9}),2)
assert.deepEqual(sandboxIdentity({Id:containerId,Image:imageId,Config:{Labels:{'org.opencontainers.image.revision':current}}}),{containerId,imageId,revision:current})
assert.throws(()=>sandboxIdentity({Id:containerId,Image:imageId,Config:{Labels:{}}}),/identity or build revision/)
const receipt={schema:'law-freefall-test/v1',status:'passed',revision:current,containerId,imageId,sizeGB:2}
assert.deepEqual(testReceipt('npm tests passed\n'+JSON.stringify(receipt),current,2),receipt)
for(const bad of ['npm tests passed',JSON.stringify({...receipt,revision:stale}),JSON.stringify({...receipt,status:'failed'}),JSON.stringify({...receipt,containerId:'unknown'}),JSON.stringify({...receipt,imageId:'unknown'}),JSON.stringify({...receipt,sizeGB:4})])
 assert.throws(()=>testReceipt(bad,current,2),/No verified test receipt/)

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
console.log('Sandbox selection, checkout revision and test receipt provenance passed')


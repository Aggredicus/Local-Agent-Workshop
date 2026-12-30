import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {randomUUID} from 'node:crypto'
import {strict as assert} from 'node:assert'
import {DatabaseSync} from 'node:sqlite'
import {enroll,supervise,privateAddress,revoke,handler} from './phone.mjs'

for(const ip of ['0.0.0.0','127.0.0.1','8.8.8.8','::','host','192.168.1.262','172.32.0.1'])assert.equal(privateAddress(ip),false)
assert.ok(privateAddress('192.168.1.5'))
const db=new DatabaseSync(':memory:')
db.exec("CREATE TABLE jobs(id PRIMARY KEY,status,prompt);CREATE TABLE projects(id PRIMARY KEY,summary);INSERT INTO jobs VALUES(1,'Running','private'),(2,'Queued','another'),(3,'Planned','release');INSERT INTO projects VALUES(3,'{\"delivery\":{}}')")
let effects=0,now=Date.now()
const stop=task=>{assert.equal(task,1);effects++}
const send=q=>supervise(db,q,stop,now+=2000)
const cmd=(token,action='status')=>({token,action,at:now,request:randomUUID()})
assert.throws(()=>enroll(db,3))
const {token,id}=enroll(db,1,now)
assert.notEqual(db.prepare('SELECT secret FROM devices').get().secret,token)
assert.throws(()=>send(cmd(token,'publish')))
assert.throws(()=>send(cmd('a'.repeat(32))))
assert.deepEqual(send({...cmd(token),task:2}),{task:1,status:'Running',stopped:false})
assert.throws(()=>supervise(db,cmd(token),stop,now))
const request=cmd(token,'cancel')
assert.ok(send(request).stopped)
assert.throws(()=>send(request))
assert.equal(send(cmd(token,'cancel')).stopped,false)
assert.equal(effects,1)
assert.equal(db.prepare('SELECT status FROM jobs WHERE id=2').get().status,'Queued')
revoke(db,id)
assert.throws(()=>send(cmd(token)))
const second=enroll(db,2,now)
now+=901000
assert.throws(()=>send(cmd(second.token)))
db.close()
const host='192.168.1.5:17462'
let calls=0
const respond=handler(host,async q=>{
 calls++
 assert.deepEqual(Object.keys(q).sort(),['action','at','request','token'])
 return {task:1,status:'Running',stopped:false,prompt:'private'}
})
async function requestPage(url,origin='https://'+host){
 const req=Object.assign([JSON.stringify({...cmd(token),extra:'x'})],{url,method:'POST',headers:{host,origin,'content-type':'application/json'}})
 let result
 await respond(req,{setHeader(){},writeHead(){},end(body){result=body}})
 return result
}
assert.equal(await requestPage('/state'),undefined)
assert.equal(await requestPage('/supervise','https://elsewhere.invalid'),undefined)
assert.deepEqual(JSON.parse(await requestPage('/supervise')),{task:1,status:'Running',stopped:false})
assert.equal(calls,1)
console.log('Phone grant scope, expiry, revocation, deduplication, redaction and origin checks passed')

// Exercise the actual phone handlers, including out-of-order replies and autofill.
const ui={code:{value:token},result:{},stop:{hidden:true},status:{},clear:{}}
const timers=[],requests=[]
let hide
runInNewContext(readFileSync('phone.js','utf8'),{
 document:{getElementById:id=>ui[id]},window:{addEventListener:(event,fn)=>{if(event==='pagehide')hide=fn}},
 crypto:{randomUUID},AbortSignal,confirm:()=>true,setTimeout:fn=>timers.push(fn),
 fetch:(url,options)=>new Promise(resolve=>requests.push({url,options,reply:task=>resolve({ok:true,json:async()=>({task,status:'Running'})})}))
})
const old=ui.status.onclick()
ui.code.value=second.token
ui.code.oninput()
const current=ui.status.onclick()
requests[0].reply(1)
await old
assert.equal(ui.status.disabled,true)
assert.equal(ui.stop.hidden,true)
assert.doesNotMatch(ui.result.textContent,/#1/)
requests[1].reply(2)
await current
assert.equal(requests[1].options.redirect,'error')
assert.equal(requests[1].options.credentials,'omit')
assert.match(ui.result.textContent,/#2/)
assert.equal(ui.stop.hidden,false)
timers.shift()()
ui.code.value=token
await ui.stop.onclick()
assert.equal(requests.length,2)
assert.equal(ui.stop.hidden,true)
assert.doesNotMatch(ui.result.textContent,/#2/)
hide()
assert.equal(ui.code.value,'')

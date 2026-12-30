import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {sample,evidenceStore} from './evidence.mjs'
import {digest,runProject,testProject} from './project.mjs'
import {contractFor} from './scope.mjs'

const db=new DatabaseSync(':memory:')
db.exec('CREATE TABLE jobs(id INTEGER PRIMARY KEY,model,prompt,status,result);CREATE TABLE projects(id INTEGER PRIMARY KEY,summary,source,progress);CREATE TABLE lessons(id INTEGER PRIMARY KEY,repo,profile,note,enabled)')
const store=evidenceStore(db)
const project=sample()
const paths=['format.mjs'],profile='node --test',prompt='Repair singular forms'
const contract={...contractFor(prompt,paths,profile,'One is singular\nOther counts use plural'),objective:digest(prompt),all:false,required:'',create:''}
const data={paths,profile,contract,all:false,expected:'',create:'',attempts:2}
const summary={...data,repo:project.repo,branch:project.branch,base:project.base,modelDigest:'fixture'}
let saved
const patch=await runProject({project,...data},{signal:AbortSignal.timeout(120000),prompt,report:()=>{},checkpoint:s=>{saved=s},generate:async()=>[{path:paths[0],before:"n+' items'",after:"n+(n===1?' item':' items')"}],...(process.argv.includes('--docker')?{}:{test:async f=>({passed:f[paths[0]].includes('n===1'),log:'one'})})})
assert.equal(saved.baseline,'failed')
assert.match(patch,/n===1/)
for(const id of [1,2]){
 db.prepare("INSERT INTO jobs VALUES(?,'fixture',?,'Done',?)").run(id,prompt,patch)
 db.prepare('INSERT INTO projects VALUES(?,?,?,?)').run(id,JSON.stringify(summary),JSON.stringify(project),JSON.stringify(saved))
 const verdict={id,key:store.decision(id).reviewKey,answers:['met','met'],edited:id===2,seconds:22}
 assert.ok(verdict.key)
 assert.throws(()=>store.review({...verdict,answers:['met']}))
 assert.throws(()=>store.review({...verdict,key:'stale'}))
 assert.equal(store.review(verdict).accepted,id===1)
 assert.throws(()=>store.review(verdict))
}
assert.deepEqual(store.history(profile),[])
// A separate criterion verdict can precede Git recheck, retry and approval.
const managed={...summary,managed:true,repo:'Aggredicus/fixture',review:'Pending',candidate:digest(patch)}
db.prepare("INSERT INTO jobs VALUES(3,'fixture',?,'Done',?)").run(prompt,patch)
db.prepare('INSERT INTO projects VALUES(3,?,?,?)').run(JSON.stringify(managed),JSON.stringify(project),JSON.stringify(saved))
const key=store.decision(3).reviewKey
const response={id:3,key,source:'customer',satisfaction:3,ease:2,note:'The control needs a clearer name.'}
for(const bad of [{source:'agent'},{satisfaction:0},{ease:6},{ease:2.5},{key:'stale'},{id:1,key:store.decision(1).reviewKey}]){
 assert.throws(()=>store.score({...response,...bad}))
}
store.score(response)
assert.throws(()=>store.score(response))
store.score({...response,source:'operator',satisfaction:5})
assert.equal(store.decision(3).decision,null)
assert.equal(store.recent()[0].scores.length,2)
assert.ok(!JSON.stringify(store.recent()).includes(response.note))
store.review({id:3,key,answers:['met','met'],edited:false,seconds:13})
const update=db.prepare('UPDATE projects SET summary=? WHERE id=3')
for(const extra of [{recheck:'Failed',reviewError:'Retry'}, {recheck:'Passed',commit:'c'.repeat(40),review:'Committed'}]){
 update.run(JSON.stringify({...managed,...extra}))
 assert.equal(store.decision(3).reviewKey,key)
 assert.equal(store.decision(3).decision.accepted,true)
 assert.equal(store.decision(3).scores.length,2)
 assert.equal(store.history(profile)[0].accepted,true)
}
update.run(JSON.stringify({...managed,base:'moved'}))
assert.deepEqual(store.history(profile),[])
assert.equal(store.decision(3).decision,undefined)
assert.equal(store.recent()[0].scores,undefined)
store.lesson(1,'Keep single counts singular',true)
assert.equal(store.lessons(project).length,1)
assert.equal(store.lessons({...project,files:{}}).length,0)
assert.equal(store.lessons({...project,branch:'different'}).length,0)
store.lesson(1,'',false)
assert.equal(store.lessons(project).length,0)
store.lesson(1,'Keep the plural',true)
assert.equal(store.lessons(project)[0].version,2)
db.exec("UPDATE jobs SET result='other' WHERE id=1")
assert.ok(!store.decision(1).reviewKey)
assert.equal(store.lessons(project).length,0)
store.lesson(2,'Review count semantics',true)
db.exec('UPDATE guidance SET expires=1')
assert.equal(store.lessons(project).length,0)
db.exec("UPDATE jobs SET prompt='different' WHERE id=2")
assert.ok(!store.decision(2).decision)
db.close()
if(process.argv.includes('--docker')){
 const independent={'law-holdout.test.mjs':"import assert from 'node:assert/strict'\nimport {formatCount} from './format.mjs'\nassert.equal(formatCount(1),'1 item')\nassert.equal(formatCount(51),'51 items')\n"}
 const check=files=>testProject({...files,...independent},'protected node test',AbortSignal.timeout(120000))
 assert.equal((await check(project.files)).passed,false)
 assert.equal((await check({...project.files,...saved.changes})).passed,true)
}
console.log('Practice repair, review binding, manual edits, history exclusion and lesson expiry passed')

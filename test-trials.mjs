import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {digest} from './project.mjs'
import {activeRules,suggest,engine,score,change,trialGuidance,validateCases} from './trials.mjs'
const hash=x=>digest(JSON.stringify(x))
const db=new DatabaseSync(':memory:')
db.exec("CREATE TABLE task_events(seq INTEGER PRIMARY KEY,task INTEGER,kind TEXT,data TEXT)")
for(const task of [1,2,2])db.prepare("INSERT INTO task_events(task,kind,data) VALUES(?,'check',?)").run(task,JSON.stringify({stage:'Edit',status:'rejected'}))
assert.equal(suggest(db).stats.anchors,2)
assert.equal(suggest(db).next,'anchors')
const fixture=(id,key,tie=false)=>{
 const parent=activeRules(db),candidate=[...parent.keys,key]
 const manifest={at:Date.now(),modelDigest:'local',engine:engine()}
 const rows=[],ballots=[],cases=[]
 for(let i=0;i<20;i++){
  cases.push({consent:true,base:digest(String(i)).slice(0,40),task:'Change input '+i,group:'case'+i,paths:['main.js'],files:{'main.js':'const n='+i},oracle:'verify '+i})
  for(const repeat of [0,1])for(const arm of [0,1]){
   const id=String(rows.length),patch='fixture '+id,passed=!!arm||tie
   rows.push({id,i,arm,repeat,patch,passed,tokens:64,ms:1000})
   ballots.push({id,hash:hash([id,patch,passed]),seconds:30,safe:true,edited:false,accepted:passed})
  }
 }
 const mode='holdout',seal=hash([manifest,cases,rows,parent,candidate,mode])
 const data={parent,candidate,manifest,cases,rows,ballots,mode,seal}
 db.prepare('INSERT INTO experiments VALUES(?,?)').run(id,JSON.stringify(data))
 return data
}
const trial=fixture('first','anchors')
const {ballots,cases}=trial
assert.equal(score(trial,ballots).wins,20)
assert.equal(score({...trial,mode:'pilot'},ballots).eligible,false)
assert.throws(()=>validateCases([cases[0],cases[0]]))
assert.throws(()=>score(trial,ballots.slice(1)))
assert.throws(()=>score(trial,[{...ballots[0],hash:''},...ballots.slice(1)]))
const bad=structuredClone(trial)
bad.rows[0].tokens=null
assert.throws(()=>score(bad,ballots))
assert.equal(score(trial,[{...ballots[0],safe:false},...ballots.slice(1)]).eligible,false)
const worse=structuredClone(ballots)
worse[0].accepted=true;worse[1].edited=true
const changed=structuredClone(trial)
changed.rows[0].passed=true
worse[0].hash=hash(['0',changed.rows[0].patch,true])
assert.equal(score(changed,worse).eligible,false)
assert.deepEqual(change(db,'first').keys,['anchors'])
assert.match(trialGuidance(db,'local','node --test'),/unique/)
assert.equal(trialGuidance(db,'other','node --test'),'')
const second=fixture('second','dependencies',true)
assert.deepEqual(second.parent.keys,['anchors'])
assert.throws(()=>change(db,'second'),/Inconclusive/)
assert.deepEqual(change(db,'first',true).keys,[])
assert.throws(()=>change(db,'first'),/stale/)
db.close()
console.log('Synthetic paired outcomes, holdout separation, inconclusive rejection, lineage and rollback passed')

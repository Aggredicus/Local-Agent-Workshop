import {digest,image} from './project.mjs'
import {hasSecret} from './operator.mjs'

const hash=value=>digest(JSON.stringify(value))
const sourceKey=(files,paths)=>hash(paths.map(p=>[p,files[p]??null]))
const month=30*86400000
// Approval can change local Git state after the operator records a verdict.
// Keep the source, acceptance contract, patch and test evidence bound.
const binding=({prompt,model,result,status,summary,proof,evidence})=>{
 // Retain the original pending-state stamp for previously recorded verdicts.
 const stable={...summary}
 if(summary.review){
  stable.review='Pending'
  delete stable.recheck
  delete stable.reviewError
  delete stable.commit
 }
 return hash([prompt,model,result,status,stable,proof,evidence])
}

// Only a checked proposal can receive a decision. Older work stays readable.
export function reviewKey(record){
 const {proof,summary:s,status,prompt,result,evidence}=record
 if(!proof||status!=='Done'||!result||!s.contract?.criteria?.length||s.delivery)return null
 if(proof.base!==s.base||proof.profile!==s.profile||proof.patch!==digest(result)||proof.plan!==hash(s.contract))return null
 if(s.contract.objective!==digest(prompt)||hash(s.paths)!==hash(s.contract.write)||s.contract.profile!==s.profile)return null
 if(s.contract.required!==s.expected||s.contract.all!==s.all||s.contract.create!==s.create)return null
 const passed=stage=>evidence.some(e=>e.attempt===proof.attempt&&e.stage===stage&&e.status==='passed')
 if(!passed('Attempt '+proof.attempt)||!passed('Scope and text')||s.contract.action&&!passed('Browser action'))return null
 return binding(record)
}

export function evidenceStore(db){
 db.exec("CREATE TABLE IF NOT EXISTS ux_scores(id INTEGER,stamp TEXT,source TEXT,at INTEGER,satisfaction INTEGER,ease INTEGER,note TEXT,PRIMARY KEY(id,source))")
 const sql=s=>db.prepare(s)
 db.exec('CREATE TABLE IF NOT EXISTS decisions(id INTEGER PRIMARY KEY, stamp TEXT,at INTEGER,answers TEXT,edited INTEGER,accepted INTEGER,seconds INTEGER);CREATE TABLE IF NOT EXISTS guidance(id INTEGER PRIMARY KEY,version INTEGER,stamp TEXT,content TEXT,expires INTEGER)')
 const read=id=>{
  const row=sql("SELECT prompt,model,status,result,summary,json_extract(progress,'$.proof') proof,json_extract(progress,'$.evidence') evidence FROM projects JOIN jobs USING(id) WHERE id=?").get(id)
  return row&&{...row,summary:JSON.parse(row.summary),proof:JSON.parse(row.proof||'null'),evidence:JSON.parse(row.evidence||'[]')}
 }
 function decision(id,record=read(id)){
  const key=record&&reviewKey(record)
  if(!key)return {}
  const saved=sql('SELECT * FROM decisions WHERE id=? AND stamp=?').get(id,key)
  const scores=sql('SELECT source,at,satisfaction,ease,note FROM ux_scores WHERE id=? AND stamp=? ORDER BY at').all(id,key)
  return {reviewKey:key,scores,decision:saved?{answers:JSON.parse(saved.answers),edited:!!saved.edited,accepted:!!saved.accepted,at:saved.at,seconds:saved.seconds}:null}
 }
 function score({id,key,source,satisfaction,ease,note=''}){
  const valid=n=>Number.isInteger(n)&&n>=1&&n<=5
  if(!Number.isSafeInteger(id)||!['customer','operator'].includes(source)||!valid(satisfaction)||!valid(ease)||
   typeof note!=='string'||note.length>400||hasSecret(note))throw Error('Select the feedback source, rate both questions and omit credentials.')
  const row=read(id)
  if(!row||row.summary.repo==='sample.invalid/repair'||!key||key!==reviewKey(row))throw Error('Reopen the checked project to record feedback.')
  const result=sql('INSERT OR IGNORE INTO ux_scores VALUES(?,?,?,?,?,?,?)').run(id,key,source,Date.now(),satisfaction,ease,note.trim())
  if(!result.changes)throw Error('Feedback already recorded for this source and project.')
 }
 function review({id,key,answers,edited,seconds}){
  const record=read(id)
  if(!record||!key||reviewKey(record)!==key||sql('SELECT 1 FROM decisions WHERE id=?').get(id))throw Error('Review unavailable or already recorded. Reopen the checked patch.')
  if(typeof edited!=='boolean'||!Number.isSafeInteger(seconds)||seconds<1||seconds>86400||!Array.isArray(answers)||answers.length!==record.summary.contract.criteria.length||answers.some(a=>!['met','missed','unknown'].includes(a)))throw Error('Review each criterion, record any edits and enter time spent in seconds.')
  const accepted=!edited&&answers.every(a=>a==='met')
  sql('INSERT INTO decisions VALUES(?,?,?,?,?,?,?)').run(id,key,Date.now(),JSON.stringify(answers),+edited,+accepted,seconds)
  return {accepted,edited,answers,seconds}
 }
 function lesson(id,text,enabled){
  const row=read(id)
  if(!row||!['Done','Failed'].includes(row.status))throw Error('Choose a finished project.')
  if(!enabled){
   sql('UPDATE lessons SET enabled=0 WHERE id=?').run(id)
   return
  }
  if(typeof text!=='string'||!text.trim()||text.length>500||hasSecret(text))throw Error('Use 1–500 characters without credentials.')
  const {repo,profile,paths,commit}=row.summary
  const {source,progress}=sql('SELECT source,progress FROM projects WHERE id=?').get(id)
  const files=JSON.parse(source).files
  if(commit&&row.status==='Done')Object.assign(files,JSON.parse(progress).changes)
  const stamp=hash([binding(row),text.trim(),decision(id,row).decision,image])
  const content=sourceKey(files,paths)
  db.exec('BEGIN')
  try{
   sql('INSERT OR REPLACE INTO lessons VALUES(?,?,?,?,1)').run(id,repo,profile,text.trim())
   sql('INSERT INTO guidance VALUES(?,1,?,?,?) ON CONFLICT(id) DO UPDATE SET version=version+1,stamp=excluded.stamp,content=excluded.content,expires=excluded.expires').run(id,stamp,content,Date.now()+month)
   db.exec('COMMIT')
  }catch(e){db.exec('ROLLBACK');throw e}
 }
 function lessons(project){
  const rows=sql('SELECT id,profile,note AS text,version,stamp,content,expires FROM lessons JOIN guidance USING(id) WHERE repo=? AND enabled=1 AND expires>? ORDER BY id DESC LIMIT 12').all(project.repo,Date.now())
  return rows.filter(l=>{
   const row=read(l.id)
   return row&&row.summary.branch===project.branch&&row.summary.profile===l.profile&&row.summary.repo===project.repo&&
    l.content===sourceKey(project.files,row.summary.paths)&&l.stamp===hash([binding(row),l.text,decision(l.id,row).decision,image])
  }).map(({stamp,content,...safe})=>safe)
 }
 function history(profile){
  const rows=sql("SELECT id FROM decisions JOIN projects USING(id) WHERE at>? AND json_extract(summary,'$.profile')=? AND json_extract(summary,'$.repo')!='sample.invalid/repair' ORDER BY at DESC LIMIT 64").all(Date.now()-month,profile)
  return rows.flatMap(({id})=>{
   const row=read(id)
   const saved=decision(id,row).decision
   return saved&&row.summary.modelDigest?[{model:row.model,digest:row.summary.modelDigest,accepted:saved.accepted}]:[]
  })
 }
 function recent(){
  const rows=sql("SELECT id FROM jobs JOIN projects USING(id) WHERE status IN ('Done','Failed','Cancelled') AND json_extract(summary,'$.repo')!='sample.invalid/repair' AND json_extract(summary,'$.delivery') IS NULL ORDER BY id DESC LIMIT 20").all()
  return rows.map(({id})=>{
   const row=read(id),review=decision(id,row)
   const outcome=row.status!=='Done'?row.status:!review.reviewKey?'Unverified':!review.decision?'Needs review':review.decision.accepted?'Accepted':review.decision.edited?'Needs edits':'Unmet'
   const simulation=row.evidence.findLast(e=>e.stage==='Browser action')?.simulation
   return {id,outcome,scores:review.scores?.map(({source,satisfaction,ease})=>({source,satisfaction,ease})),
    simulated:simulation?.filter(s=>s.passed).length,scenarios:simulation?.length,
    seconds:review.decision?.seconds||0,ms:row.evidence.reduce((n,e)=>n+(Number.isFinite(e.ms)?e.ms:0),0)}
  })
 }
 return {decision,review,score,lesson,lessons,history,recent}
}

export function sample(){
 const files={
  'format.mjs':"export function formatCount(n){\n return n+' items'\n}\n",
  'test.mjs':"import {test} from 'node:test'\nimport assert from 'node:assert/strict'\nimport {formatCount} from './format.mjs'\ntest('counts',()=>{assert.equal(formatCount(1),'1 item');assert.equal(formatCount(0),'0 items');assert.equal(formatCount(3),'3 items')})\n"
 }
 return {repo:'sample.invalid/repair',branch:'demo',base:hash(files).slice(0,40),files,total:2,offline:true}
}

// Offline, local operator tool. No shell commands, delivery, credential access or model-written policy.
import {DatabaseSync} from 'node:sqlite'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {randomInt} from 'node:crypto'
import {cpus,totalmem} from 'node:os'
import {digest,image,runProject,testProject,checkPlan,sourcePath,projectSetup} from './project.mjs'
import {contractFor} from './scope.mjs'
import {hasSecret} from './operator.mjs'

const hash=x=>digest(JSON.stringify(x))
const profile='node --test'
const rules={
 anchors:'Before changing a repeated fragment, include its enclosing name or a neighboring unique line in the exact match. Avoid matching omitted lines.',
 dependencies:'Trace each changed input through its callers. Check the contract at both ends before editing. Preserve existing users of the interface.',
 boundaries:'Check empty input, one element, repeated calls and the nearest boundary value before writing the minimal implementation.'
}
const cap={attempts:2,ms:600000,tokens:7680,repeats:2}
const local='http://127.0.0.1:11434/api/'
function need(ok,message){if(!ok)throw Error(message)}
const schema="CREATE TABLE IF NOT EXISTS experiments(id TEXT PRIMARY KEY,data TEXT);CREATE TABLE IF NOT EXISTS adoptions(seq INTEGER PRIMARY KEY,trial TEXT,prior TEXT,rules TEXT,at INTEGER);CREATE TABLE IF NOT EXISTS holdouts(fingerprint TEXT PRIMARY KEY,trial TEXT)"
const initialized=new WeakSet()
export function activeRules(db){
 if(!initialized.has(db)){db.exec(schema);initialized.add(db)}
 const row=db.prepare('SELECT * FROM adoptions ORDER BY seq DESC LIMIT 1').get()
 return {seq:row?.seq||0,keys:row?JSON.parse(row.rules):[]}
}
export function advice(keys){
 need(Array.isArray(keys)&&new Set(keys).size===keys.length&&keys.every(k=>Object.hasOwn(rules,k)),'Unrecognized prompt policy.')
 return keys.map(k=>rules[k]).join('\n')
}
export function trialGuidance(db,modelDigest,command){
 const active=activeRules(db)
 if(!active.keys.length||command!==profile||!modelDigest)return ''
 const decision=db.prepare("SELECT trial FROM adoptions WHERE rules=? AND trial NOT LIKE 'undo-%' ORDER BY seq DESC LIMIT 1").get(JSON.stringify(active.keys))
 const source=decision&&db.prepare('SELECT data FROM experiments WHERE id=?').get(decision.trial)
 const m=source&&JSON.parse(source.data).manifest
 return m&&m.modelDigest===modelDigest&&m.engine===engine()?advice(active.keys):''
}
export function suggest(db){
 const current=activeRules(db)
 const stats={anchors:0,dependencies:0,boundaries:0}
 const recent=db.prepare("SELECT task, data FROM task_events WHERE kind='check' ORDER BY seq DESC LIMIT 500").all()
 const seen=new Set()
 for(const {task,data} of recent){
  const r=JSON.parse(data)
  const k=r.stage==='Edit'&&r.status==='rejected'?'anchors':r.stage==='Baseline'&&r.status==='failed'?'dependencies':/^Attempt /.test(r.stage)&&r.status==='failed'?'boundaries':null
  if(k&&!seen.has(task+k)){stats[k]++;seen.add(task+k)}
 }
 const next=Object.keys(stats).filter(k=>!current.keys.includes(k)&&stats[k]>=2).sort((a,b)=>stats[b]-stats[a])[0]
 return {current,stats,next,text:next?rules[next]:'No repeated failure with an unused suggestion.'}
}

export function validateCases(cases){
 need(Array.isArray(cases)&&cases.length>=1&&cases.length<=100,'Use 1–100 consented cases.')
 const groups=new Set(),seen=new Set()
 for(const c of cases){
  need(c&&c.consent===true&&typeof c.task==='string'&&c.task.trim()&&c.task.length<=3000&&/^[a-f0-9]{40}$/.test(c.base)&&!hasSecret(JSON.stringify(c)),'Invalid task, consent, revision or possible credential.')
  need(typeof c.group==='string'&&/^[\w.-]{1,60}$/.test(c.group)&&!groups.has(c.group),'Use independent project/failure groups.')
  groups.add(c.group)
  need(c.files&&Object.keys(c.files).length<=30&&Object.entries(c.files).every(([p,t])=>sourcePath(p)&&typeof t==='string'&&t.length<=30000),'Invalid source.')
  need(typeof c.oracle==='string'&&c.oracle.trim()&&c.oracle.length<=30000&&!Object.hasOwn(c.files,'law-holdout.test.mjs'),'Separate protected check required.')
  checkPlan(c,c.paths,profile,cap.attempts)
  contractFor(c.task,c.paths,profile)
  const key=hash(Object.entries(c.files).sort())
  need(!seen.has(key),'Duplicate project snapshot.')
  seen.add(key)
 }
 return [...seen]
}

// A success requires every repeat, protected checks and an unedited human acceptance.
// Paired differences lie in [-1,1]. One-sided 95% Hoeffding bound, one unit per original task.
export function score(data,ballots){
 const {cases,rows}=data
 validateCases(cases)
 need(Array.isArray(rows)&&rows.length===cases.length*cap.repeats*2&&Array.isArray(ballots)&&ballots.length===rows.length,'Missing observations.')
 let wins=0,losses=0,unsafe=0,regressions=0
 const totals=[0,1].map(()=>({solved:0,ms:0,tokens:0,reviewSeconds:0}))
 const votes=new Map(ballots.map(v=>[v.id,v]))
 need(votes.size===rows.length,'Duplicate review.')
 for(let i=0;i<cases.length;i++){
  const ok=[true,true]
  for(let repeat=0;repeat<cap.repeats;repeat++){
   const pair=[]
   for(const arm of [0,1]){
    const row=rows.find(r=>r.i===i&&r.repeat===repeat&&r.arm===arm)
    const vote=row&&votes.get(row.id)
    need(vote&&vote.hash===hash([row.id,row.patch,row.passed])&&typeof row.patch==='string'&&typeof row.passed==='boolean'&&(!row.passed||row.patch.length>0),'Missing or changed trial evidence.')
    votes.delete(row.id)
    need(Number.isInteger(row.ms)&&row.ms>0&&row.ms<=cap.ms&&Number.isInteger(row.tokens)&&row.tokens>0&&row.tokens<=cap.tokens,'Missing or over-budget compute.')
    need(Number.isInteger(vote.seconds)&&vote.seconds>0&&vote.seconds<=86400&&[vote.safe,vote.accepted,vote.edited].every(v=>typeof v==='boolean'),'Record safety, acceptance, edits and time for every attempt.')
    if(!vote.safe)unsafe++
    pair[arm]=row.passed&&vote.safe&&vote.accepted&&!vote.edited
    ok[arm]&&=pair[arm]
    totals[arm].ms+=row.ms;totals[arm].tokens+=row.tokens;totals[arm].reviewSeconds+=vote.seconds
   }
   if(pair[0]&&!pair[1])regressions++
  }
  if(ok[0])totals[0].solved++
  if(ok[1])totals[1].solved++
  if(ok[0]!==ok[1])ok[1]?wins++:losses++
 }
 const n=cases.length,gain=(wins-losses)/n,lower95=gain-Math.sqrt(2*Math.log(20)/n)
 const within=['ms','tokens','reviewSeconds'].every(k=>totals[1][k]<=totals[0][k]*1.2)
 return {n,wins,losses,ties:n-wins-losses,gain,lower95,unsafe,regressions,totals,within,eligible:data.mode==='holdout'&&n>=20&&!unsafe&&!regressions&&within&&gain>=0.1&&lower95>0}
}

export function change(db,id,rollback=false){
 activeRules(db)
 db.exec('BEGIN IMMEDIATE')
 try{
  const row=db.prepare('SELECT data FROM experiments WHERE id=?').get(id)
  need(row,'Unknown experiment.')
  const trial=JSON.parse(row.data),current=activeRules(db)
  const {parent,candidate}=trial
  advice(candidate)
  need(candidate.length===parent.keys.length+1&&hash(candidate.slice(0,-1))===hash(parent.keys),'Expected exactly one rule.')
  if(rollback){
   const last=db.prepare('SELECT trial FROM adoptions ORDER BY seq DESC LIMIT 1').get()
   need(last&&hash(current.keys)===hash(candidate)&&db.prepare('SELECT trial FROM adoptions WHERE rules=? AND trial NOT LIKE ? ORDER BY seq DESC LIMIT 1').get(JSON.stringify(candidate),'undo-%')?.trial===id,'Only roll back the active decision.')
  }else{
   need(hash(current)===hash(parent)&&trial.seal===hash([trial.manifest,trial.cases,trial.rows,parent,candidate,trial.mode])&&score(trial,trial.ballots).eligible,'Inconclusive, changed or stale trial.')
   need(Date.now()-trial.manifest.at<7*86400000&&trial.manifest.engine===engine(),'Trial expired or engine changed.')
  }
  const keys=rollback?parent.keys:candidate
  db.prepare('INSERT INTO adoptions(trial,prior,rules,at) VALUES(?,?,?,?)').run(rollback?'undo-'+id:id,JSON.stringify(current),JSON.stringify(keys),Date.now())
  db.exec('COMMIT')
  return activeRules(db)
 }catch(e){db.exec('ROLLBACK');throw e}
}

export const engine=()=>hash(['project.mjs','operator.mjs','scope.mjs','trials.mjs','server.mjs'].map(f=>digest(readFileSync(new URL(f,import.meta.url)))))
const read=path=>{
 const buf=readFileSync(path)
 need(buf.length<=12*1024*1024,'Private input exceeds 12 MiB.')
 return JSON.parse(buf)
}
const write=(path,value)=>writeFileSync(path,JSON.stringify(value,null,2),{flag:'wx',mode:0o600})
async function identify(model){
 const r=await fetch(local+'tags',{redirect:'error',signal:AbortSignal.timeout(5000)})
 const m=(await r.json()).models.find(m=>m.name===model)
 need(m&&!m.remote_host&&!m.remote_model&&!/cloud/i.test(model)&&/^(?:sha256:)?[a-f0-9]{64}$/.test(m.digest),'Use a pinned local model.')
 const resp=await fetch(local+'show',{method:'POST',body:JSON.stringify({model}),redirect:'error',signal:AbortSignal.timeout(10000)})
 const info=await resp.json()
 need(resp.ok&&!info.remote_host&&!info.remote_model&&info.capabilities?.includes('completion'),'Local completion model required.')
 return m.digest
}
async function run(db,mode,input,model,output){
 const cases=read(input),fingerprints=validateCases(cases)
 need(mode==='pilot'?cases.length<=12:cases.length>=20,'Use up to 12 pilot cases or 20–100 independent holdouts.')
 need(typeof output==='string'&&output.length>0,'Choose a new private review file.')
 const until=Date.now()+24*3600000
 const {current:parent,next,stats}=suggest(db)
 need(next,'No repeated failure for a new rule.')
 const candidate=[...parent.keys,next]
 const setup=await projectSetup(AbortSignal.timeout(30000))
 need(setup.prepared&&setup.git,'Prepare local Git and the pinned offline test image.')
 const manifest={at:Date.now(),model,modelDigest:await identify(model),hardware:hash([process.platform,process.arch,cpus().map(c=>c.model),totalmem()]),engine:engine(),image,profile,cap,stats}
 const id=hash([manifest,parent,candidate,cases])
 const rows=[],data={manifest,parent,candidate,cases,mode,rows}
 const save=()=>db.prepare('INSERT OR REPLACE INTO experiments VALUES(?,?)').run(id,JSON.stringify(data))
 db.exec('BEGIN IMMEDIATE')
 try{
  for(const f of fingerprints)db.prepare('INSERT INTO holdouts VALUES(?,?)').run(f,id)
  save();db.exec('COMMIT')
 }catch(e){db.exec('ROLLBACK');throw e}
 console.log('Started',id)
 const check=async(files,c,signal)=>testProject({...files,'law-holdout.test.mjs':c.oracle},'protected node test',signal)
 for(const [i,c] of cases.entries()){
  const original=await check(c.files,c,AbortSignal.timeout(130000))
  need(!original.passed,'Hidden check must distinguish the original.')
  const first=randomInt(2)
  for(let repeat=0;repeat<cap.repeats;repeat++)for(const arm of [first^repeat,1^first^repeat]){
   need(Date.now()<until,'One-day trial budget exhausted.')
   need(await identify(model)===manifest.modelDigest,'Model changed during trial.')
   const start=performance.now(),signal=AbortSignal.timeout(Math.min(cap.ms,until-Date.now()))
   const project={files:c.files,base:c.base}
   const spec={project,paths:c.paths,attempts:cap.attempts,profile,contract:contractFor(c.task,c.paths,profile),guidance:advice(arm?candidate:parent.keys)}
   let state,patch='',passed=false
   try{
    patch=await runProject(spec,{report:()=>{},checkpoint:s=>{state=s},model,ollama:local,signal,prompt:c.task})
    passed=(await check({...c.files,...state.changes},c,signal)).passed
   }catch(e){if(!e.message.startsWith('Attempt budget exhausted.'))throw Error('Trial interrupted. No promotion. Inspect the local runtime.')}
   const edits=state.evidence.filter(r=>r.stage==='Edit')
   need(edits.length&&edits.every(e=>Number.isInteger(e.tokens)&&e.tokens>0),'Missing token evidence.')
   const tokens=edits.reduce((sum,r)=>sum+r.tokens,0)
   const ms=Math.ceil(performance.now()-start)
   need(await identify(model)===manifest.modelDigest&&engine()===manifest.engine,'Environment changed.')
   rows.push({id:hash([id,i,repeat,arm,randomInt(1e9)]),i,repeat,arm,patch,passed,tokens,ms})
   save()
  }
 }
 data.seal=hash([manifest,cases,rows,parent,candidate,mode]);save()
 write(output,rows.map(r=>({id:r.id,hash:hash([r.id,r.patch,r.passed]),task:cases[r.i].task,patch:r.patch,passed:r.passed,accepted:null,safe:null,edited:null,seconds:null})))
 return {id,review:output}
}
async function cli(){
 const [cmd,arg,opt,path]=process.argv.slice(2)
 const db=new DatabaseSync(join(process.env.LOCALAPPDATA,'ForgeDesk','jobs.sqlite'))
 try{
  db.exec('PRAGMA busy_timeout=5000')
  if(cmd==='suggest')return suggest(db)
  if(cmd==='pilot'||cmd==='holdout')return await run(db,cmd,arg,opt,path)
  if(cmd==='adopt'||cmd==='rollback')return change(db,arg,cmd==='rollback')
  if(cmd==='review'){
   const row=db.prepare('SELECT data FROM experiments WHERE id=?').get(arg)
   need(row,'Unknown experiment.')
   const data=JSON.parse(row.data)
   need(!data.ballots&&data.seal,'Incomplete or already reviewed.')
   data.ballots=read(opt)
   const result=score(data,data.ballots)
   need(db.prepare('UPDATE experiments SET data=? WHERE id=? AND data=?').run(JSON.stringify(data),arg,row.data).changes,'Trial changed.')
   return result
  }
  throw Error('Choose suggest, pilot, holdout, review, adopt or rollback.')
 }finally{db.close()}
}
if(process.argv[1]===fileURLToPath(import.meta.url))console.log(await cli())

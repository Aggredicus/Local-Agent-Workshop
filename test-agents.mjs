// No installed worker, model, Docker, browser, or repository access.
import assert from 'node:assert/strict'
import {fork} from 'node:child_process'
import {once} from 'node:events'
import {copyFileSync,mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import http from 'node:http'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {setTimeout as wait} from 'node:timers/promises'

const dir=mkdtempSync(join(tmpdir(),'law-agents-'))
const open=new Map(),requests=[],models=['alpha','beta'].map(name=>({name,size:2**30}))
let peak=0,worker,base,db
const mock=http.createServer(async(req,res)=>{
 if(req.url==='/api/tags')return res.end(JSON.stringify({models}))
 if(req.url==='/api/show')return res.end('{"capabilities":["completion"]}')
 let body=''
 for await(const chunk of req)body+=chunk
 const payload=JSON.parse(body)
 const name=payload.messages?.at(-1).content||payload.operation
 assert(name&&!open.has(name))
 requests.push({name,...payload})
 open.set(name,res)
 peak=Math.max(peak,open.size)
 res.on('close',()=>open.delete(name))
 res.write(JSON.stringify({message:{content:'partial '+name}})+'\n')
})
mock.listen(0,'127.0.0.1')
await once(mock,'listening')
const fixture='http://127.0.0.1:'+mock.address().port
const file=join(dir,'server.mjs')
async function start(gib){
 const source=readFileSync('server.mjs','utf8')
  .replace('const port=smoke?0:separate?17464:17461','const port=0')
  .replace('http://127.0.0.1:11434',fixture)
  .replace("server.listen(port,'127.0.0.1',ready)","server.listen(0,'127.0.0.1',async()=>{host='127.0.0.1:'+server.address().port;await ready();process.send(host)})")
  .replaceAll('os.freemem()',String(gib*2**30))
  .replace('setInterval(work,1000)','setInterval(work,40)')
 // Hold repository operations at their external I/O boundary.
  .replace('await runProject(spec,','await hold(job.prompt,')
  .replace('await jobReceipt(root,p,id)',"await hold('approval').then(()=>null)")
 assert(!/17461|11434/.test(source))
 writeFileSync(file,source+`
async function hold(operation){
 const r=await fetch('${fixture}/hold',{method:'POST',body:JSON.stringify({operation})})
 return r.text()
}`)
 worker=fork(file,[],{cwd:dir,env:{...process.env,LOCALAPPDATA:dir}})
 base='http://'+(await once(worker,'message',{signal:AbortSignal.timeout(8000)}))[0]
 console.log('Disposable worker',base,gib,'GiB')
}
async function stop(){
 if(worker?.exitCode===null&&!worker.signalCode){
  const done=once(worker,'exit')
  worker.kill()
  await done
 }
 await until(()=>!open.size)
}
async function api(path,body,status=200){
 const r=await fetch(base+'/'+path,{headers:{'X-Forge':'1'},...(body?{method:'POST',body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(3000)})
 const result=await r.json()
 assert.equal(r.status,status,path+' '+JSON.stringify(result))
 return result
}
async function until(check){
 for(let i=0;i<150;i++){
  if(await check())return
  await wait(20)
 }
 assert.fail(check.toString()+' open='+[...open.keys()])
}
const seen=name=>until(()=>open.has(name))
const job=id=>api('job/'+id)
const status=(id,s)=>until(async()=>(await job(id)).status===s)
const queue=async(prompt,agent='Main',extra={},code)=> (await api('queue',{prompt,agent,model:agent==='Scout'?'beta':'alpha',kind:'Ask',due:Date.now(),...extra},code)).id
const release=(name,error)=>open.get(name).end(JSON.stringify(error?{error}:{done:true,message:{content:' done'}})+'\n')
async function alone(name,reason){
 await wait(150)
 assert.deepEqual([...open.keys()],[name])
 assert.match((await api('state')).scheduler,reason)
}
try{
 for(const f of ['package.json','router.mjs','scope.mjs','operator.mjs','evidence.mjs','trials.mjs','phone.mjs','delivery.mjs','continuity.mjs','repository.mjs','project.mjs','update.mjs'])copyFileSync(f,join(dir,f))
 await start(64)
 const a=await queue('one'),b=await queue('two','Scout'),c=await queue('three','Builder')
 await seen('one')
 await alone('one',/off/)
 await api('parallel',{enabled:true})
 await seen('two')
 const startTime=performance.now()
 await wait(200)
 assert.equal(open.size,2)
 assert.equal((await api('state')).streams.length,2)
 assert.equal((await job(c)).status,'Queued')
 assert.equal((await job(a)).result,'partial one')
 assert.equal((await job(b)).result,'partial two')
 console.log('Concurrent open chat streams',open.size,'held ms',Math.floor(performance.now()-startTime))
 await api('cancel',{id:b})
 await seen('three')
 assert.equal((await job(b)).status,'Cancelled')
 release('three','fixture model error')
 await status(c,'Failed')
 assert.equal((await job(c)).result,'fixture model error')
 release('one')
 await status(a,'Done')
 assert.equal((await job(a)).result,'partial one done')
 await queue('bad','Scout',{parent:a},400)
 await queue('bad','unknown',{},400)
 const d=await queue('reply','Main',{parent:a})
 const e=await queue('private','Scout')
 await seen('reply');await seen('private')
 assert.deepEqual(requests.find(r=>r.name==='reply').messages.slice(1).map(m=>m.content),['one','partial one done','reply'])
 assert.deepEqual(requests.find(r=>r.name==='private').messages.slice(1).map(m=>m.content),['private'])
 assert.equal(requests.find(r=>r.name==='private').model,'beta')
 const cancelled=await queue('never')
 await api('cancel',{id:cancelled})
 await stop()
 await start(8)
 assert.equal((await api('state')).parallel,false)
 await api('parallel',{enabled:true})
 await seen('reply')
 await alone('reply',/Low free RAM/)
 assert.equal((await job(e)).agent,'Scout')
 release('reply');await status(d,'Done')
 await seen('private');release('private');await status(e,'Done')
 assert.equal((await job(cancelled)).status,'Cancelled')
 assert(!requests.some(r=>r.name==='never'))
 await stop()
 await start(64)
 await api('parallel',{enabled:true})
 await queue('same');await queue('again')
 await seen('same');await alone('same',/per agent/)
 release('same');await seen('again')
 await queue('patch','Scout',{kind:'Patch'})
 await alone('again',/plain Ask/)
 release('again');await seen('patch')
 db=new DatabaseSync(join(dir,'ForgeDesk','jobs.sqlite'))
 const project=name=>{
  db.exec('BEGIN')
  const id=db.prepare("INSERT INTO jobs(kind,prompt,model,due,status) VALUES('Project',?,'alpha',0,'Queued')").run(name).lastInsertRowid
  const source=JSON.stringify({repo:'fixture/repo',branch:'local',base:'abc',files:{a:'old'},managed:true})
  db.prepare('INSERT INTO projects(id,source,progress,summary) VALUES(?,?,?,?)').run(id,source,JSON.stringify({baseline:true,paths:['a'],changes:{a:'new'}}),source)
  db.exec('COMMIT')
  return id
 }
 const p=project('project1'),q=project('project2')
 await alone('patch',/plain Ask/)
 release('patch');await seen('project1');await alone('project1',/plain Ask/)
 release('project1');await seen('project2')
 const review={id:p,candidate:(await job(p)).project.candidate,decision:'decline'}
 await api('project-review',review,409)
 release('project2');await status(q,'Done')
 const pending=api('project-review',review)
 await seen('approval')
 const last=project('project3')
 await alone('approval',/Repository operation/)
 await api('project-review',review,409)
 assert.equal((await job(last)).status,'Queued')
 release('approval')
 assert.equal((await pending).review,'Declined')
 await seen('project3');release('project3');await status(last,'Done')
 assert.equal(peak,2)
 console.log('PASS peak',peak,'requests',requests.map(r=>r.name).join(', '))
}finally{
 db?.close()
 await stop()
 mock.close()
 rmSync(dir,{recursive:true,force:true,maxRetries:3})
}

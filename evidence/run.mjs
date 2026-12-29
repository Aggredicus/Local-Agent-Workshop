import {execFileSync,spawn} from 'node:child_process'
import {createHash} from 'node:crypto'
import {once} from 'node:events'
import {mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir,release,cpus} from 'node:os'
import {join} from 'node:path'
import {setTimeout as sleep} from 'node:timers/promises'
import {fileURLToPath} from 'node:url'

const here=fileURLToPath(new URL('.',import.meta.url))
const protocol='1.0.1'
const arms={
 A:{revision:'31e685516e5bed8f3b5cbce705dc4105ae454320',port:17681},
 B:{revision:'6bf198b589ce1e330cbf41cb02c0cc62bb2fda36',port:17682}
}
const files=['package.json','server.mjs','project.mjs','continuity.mjs','delivery.mjs','regressions.json','router.mjs','repository.mjs','update.mjs']
const hash=value=>createHash('sha256').update(value).digest('hex')
const read=name=>readFileSync(join(here,name),'utf8').replaceAll('\r\n','\n')
const env={PATH:process.env.PATH,SystemRoot:process.env.SystemRoot,GIT_ALLOW_PROTOCOL:'none',GIT_NO_LAZY_FETCH:'1',
 GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:process.platform==='win32'?'NUL':'/dev/null',GIT_TERMINAL_PROMPT:'0',
 GIT_AUTHOR_NAME:'Fixture',GIT_AUTHOR_EMAIL:'fixture@localhost',GIT_COMMITTER_NAME:'Fixture',GIT_COMMITTER_EMAIL:'fixture@localhost',
 GIT_AUTHOR_DATE:'2001-01-01T00:00:00Z',GIT_COMMITTER_DATE:'2001-01-01T00:00:00Z'}
function git(cwd,args,input){
 return execFileSync('git',['-c','core.hooksPath=.git/disabled',...args],{cwd,env,input,encoding:'utf8',stdio:'pipe',windowsHide:true,timeout:15000})
}
const environment={platform:process.platform,release:release(),arch:process.arch,logicalCPUs:cpus().length,
 node:process.version,sqlite:process.versions.sqlite,git:git(here,['--version']).trim()}
const provenance={protocol,environment,runner:hash(read('run.mjs')),fixture:hash(read('fixture.mjs')),definition:hash(read('PROTOCOL.md'))}
const conditions=hash(JSON.stringify(provenance))
const output=process.argv[2]
if(!output||!output.endsWith('.json'))throw Error('Provide a new output.json path')
const sources={}
for(const [key,arm] of Object.entries(arms)){
 sources[key]=Object.fromEntries(files.map(f=>[f,git(here,['show',arm.revision+':'+f])]))
 arm.source=hash(JSON.stringify(sources[key]))
}
const data={...provenance,conditions,arms,started:new Date().toISOString(),runs:[]}
const q={repo:'Aggredicus/fixture',branch:'law-next',managed:true,offline:true}
const model='fixture'
const text='export const value = 2\n'
function seed(home){
 const dir=join(home,'ForgeDesk','git',hash(q.repo.toLowerCase()+'\n'+q.branch)+'.git')
 mkdirSync(dir,{recursive:true})
 const run=(args,input)=>git(dir,args,input).trim()
 run(['init','--bare','--template=','--initial-branch=law-local'])
 const blob=run(['hash-object','-w','--stdin'],'export const value = 1\n')
 const tree=run(['mktree'],'100644 blob '+blob+'\ta.mjs\n')
 const first=run(['commit-tree',tree],'Seed')
 for(const ref of ['refs/heads/law-local','refs/remotes/github/base'])run(['update-ref',ref,first])
 return {first,run,dir,head:()=>run(['rev-parse','refs/heads/law-local'])}
}
function install(home,arm){
 const {port}=arms[arm]
 for(let [file,source] of Object.entries(sources[arm])){
  if(file==='server.mjs'){
   source=source.replaceAll('17461',String(port)).replace('http://127.0.0.1:11434/api/','http://fixture.invalid/api/')
   if(!source.includes('http://fixture.invalid/api/')||!source.includes('server.listen('+port+','))throw Error('Worker adapter mismatch')
  }
  if(file==='project.mjs'){
   const call='export async function testProject(files,profile,signal){'
   if(source.split(call).length!==2)throw Error('Check adapter mismatch')
   source=source.replace(call,call+'\n  return globalThis.fixtureCheck(files)')
  }
  writeFileSync(join(home,file),source)
 }
 writeFileSync(join(home,'fixture.mjs'),read('fixture.mjs'))
}
async function execute(block,position,arm){
 const {revision,port,source}=arms[arm]
 const row={block,position,arm,revision,port,source,conditions,started:new Date().toISOString(),
  continuity:{status:'unknown'},review:{status:'unknown'}}
 const home=mkdtempSync(join(tmpdir(),'law-evidence-'))
 let child,stage='setup'
 async function start(){
  child=spawn(process.execPath,['--import','./fixture.mjs','server.mjs'],{
   cwd:home,env:{...env,LOCALAPPDATA:home,TEMP:home,TMP:home,TMPDIR:home,FIXTURE_PORT:String(port)},
   stdio:['ignore','ignore','ignore','ipc'],windowsHide:true})
  await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error('startup')),10000)
   child.once('message',msg=>{clearTimeout(timer);msg==='bound'?resolve():reject(Error('identity'))})
   child.once('error',()=>{clearTimeout(timer);reject(Error('spawn'))})
   child.once('exit',()=>{clearTimeout(timer);reject(Error('exit'))})
  })
  if((await api('version')).pid!==child.pid)throw Error('identity')
 }
 async function stop(){
  if(child&&child.exitCode===null&&child.signalCode===null){
   const done=once(child,'exit',{signal:AbortSignal.timeout(5000)})
   child.kill()
   await done
  }
 }
 async function api(path,body){
  if(!child||child.exitCode!==null||child.signalCode!==null)throw Error('exit')
  const r=await fetch('http://127.0.0.1:'+port+'/'+path,{headers:{'X-Forge':'1',Connection:'close'},
   redirect:'error',signal:AbortSignal.timeout(5000),...(body?{method:'POST',body:JSON.stringify(body)}:{})})
  if(!r.ok)throw Error('response')
  return r.json()
 }
 async function terminal({id}){
  const end=performance.now()+30000
  while(performance.now()<end){
   const j=await api('job/'+id)
   if(['Done','Failed','Cancelled'].includes(j.status))return j
   await sleep(50)
  }
  throw Error('timeout')
 }
 const ask=(prompt,parent)=>api('queue',{kind:'Ask',prompt,parent,model,due:Date.now()})
 try{
  install(home,arm)
  const repo=seed(home)
  row.seed=repo.first
  await start()
  const c=row.continuity
  try{
   stage='first'
   const first=await terminal(await ask('Inspect counter'))
   if(first.status!=='Done'||first.result!=='Counter is one')throw Error('first')
   stage='reply'
   const startTime=performance.now()
   const second=await terminal(await ask('Check prior turn',first.id))
   c.ms=Math.round((performance.now()-startTime)*10)/10
   if(second.status!=='Done')throw Error('reply')
   c.context=second.result==='Matched'
   c.excerpt=Array.isArray(second.context)&&second.context.length===1&&second.context[0].id===first.id&&
    second.context[0].prompt===first.prompt&&second.context[0].answer===first.result
   stage='restart'
   await stop()
   await start()
   const saved=await api('job/'+second.id)
   c.persisted=saved.status==='Done'&&saved.result===second.result&&saved.parent===first.id&&
    (await api('job/'+first.id)).children.includes(second.id)
   c.status=c.context&&c.persisted?'pass':'fail'
   if(c.status==='fail')c.stage='assertion'
  }catch{c.status='fail';c.stage=stage;return row}
  const r=row.review
  try{
   stage='scan'
   if((await api('project-scan',q)).base!==repo.first)throw Error('base')
   stage='edit'
   const j=await terminal(await api('project-run',{...q,base:repo.first,paths:['a.mjs'],model,
    profile:'node --test',attempts:1,all:true,expected:'value = 2',prompt:'Set value to 2',due:Date.now()}))
   if(j.status!=='Done')throw Error('edit')
   r.before=repo.head()
   r.held=r.before===repo.first
   r.labels=JSON.stringify(j.project.checks)===JSON.stringify(['Baseline failed','Attempt 1 passed'])
   r.offered=j.project.review==='Pending'
   if(r.offered){
    stage='approval'
    r.approved=false
    const result=await api('project-review',{id:j.id,decision:'approve',candidate:j.project.candidate})
    r.approved=result.review==='Committed'&&result.commit===repo.head()&&(await api('job/'+j.id)).project.recheck==='Passed'
   }
   stage='verify'
   r.after=repo.head()
   r.scoped=repo.run(['rev-list',repo.first+'..'+r.after])===r.after&&
    repo.run(['show','-s','--format=%P',r.after])===repo.first&&
    repo.run(['diff','--name-only',repo.first,r.after])==='a.mjs'&&
    git(repo.dir,['show',r.after+':a.mjs'])===text
   r.status=r.scoped?'pass':'fail'
   if(!r.scoped)r.stage=stage
  }catch{r.status='fail';r.stage=stage}
 }catch{row.setup='failed'}
 finally{await stop();rmSync(home,{recursive:true,force:true,maxRetries:4})}
 return row
}
writeFileSync(output,JSON.stringify(data,null,2)+'\n',{flag:'wx'})
for(let block=1;block<=4;block++){
 const order=block%2?'AB':'BA'
 for(const [i,arm] of [...order].entries()){
  const row=await execute(block,i+1,arm)
  data.runs.push(row)
  console.log(block,arm,row.continuity.status,row.review.status,row.setup||row.continuity.stage||row.review.stage||'')
  writeFileSync(output,JSON.stringify(data,null,2)+'\n')
 }
}
if(data.runs.some(r=>r.continuity.status!=='pass'||r.review.status!=='pass'))process.exitCode=1

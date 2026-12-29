import {childEnv} from './operator.mjs'
import {createHash,randomUUID} from 'node:crypto'
import {execFileSync,spawn} from 'node:child_process'
import {DatabaseSync} from 'node:sqlite'
import {existsSync,lstatSync,renameSync,rmSync,mkdirSync,mkdtempSync,readFileSync,writeFileSync} from 'node:fs'
import {join,dirname,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {setTimeout as wait} from 'node:timers/promises'
import {directory} from './continuity.mjs'
import {git} from './project.mjs'

const here=dirname(fileURLToPath(import.meta.url))
const changed=['app.js','index.html','workshop.css','package.json','package-lock.json','README.md','START-HERE.txt','LAW-HANDOFF.md','regressions.json']
const hash=data=>createHash('sha256').update(data).digest('hex')
const canonical=data=>new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(data).replaceAll('\r\n','\n')
const root=join(process.env.LOCALAPPDATA||'.','ForgeDesk')
export async function stageRelease(night,p,signal){
 const {version,main,digest}=night
 if(!/^[0-9]+\.[0-9]+\.[0-9]+-rc\.\d+$/.test(version)||!/^[a-f0-9]{40}$/.test(main)||!/^[a-f0-9]{64}$/.test(digest))throw Error('Invalid release metadata.')
 const dir=directory(root,{repo:p.repo,branch:'main'})
 const folder=join(root,'updates')
 mkdirSync(folder,{recursive:true})
 const stage=mkdtempSync(join(folder,'release-'))
 const zip=join(stage,'release.zip')
 const url='https://github.com/Aggredicus/Local-Agent-Workshop/releases/download/desktop-'+main+'/Local-Agent-Workshop-'+version+'-windows.zip'
 const res=await fetch(url,{signal:AbortSignal.any([signal,AbortSignal.timeout(90000)])})
 if(!res.ok)throw Error('Release download failed.')
 const chunks=[]
 let bytes=0
 for await(const part of res.body){
  bytes+=part.length
  if(bytes>night.size||bytes>=30000000)throw Error('Release exceeded declared size.')
  chunks.push(part)
 }
 if(bytes!==night.size)throw Error('Release size mismatch.')
 const data=Buffer.concat(chunks)
 if(createHash('sha256').update(data).digest('hex')!==digest)throw Error('Release checksum mismatch.')
 writeFileSync(zip,data)
 execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',`
 $ErrorActionPreference='Stop'
 Add-Type -AssemblyName System.IO.Compression.FileSystem
 $z=[IO.Compression.ZipFile]::OpenRead($env:LAW_ZIP)
 try{
  foreach($file in ($env:LAW_FILES -split ',')){
   $entry=$z.GetEntry($file)
   if(!$entry -or $entry.Length -gt 1000000){throw 'Invalid release entry'}
   [IO.Compression.ZipFileExtensions]::ExtractToFile($entry,(Join-Path $env:LAW_STAGE $file))
  }
 }finally{$z.Dispose()}`],{windowsHide:true,timeout:45000,env:{...childEnv(),LAW_STAGE:stage,LAW_ZIP:zip,LAW_FILES:changed.join(',')}})
 night.inventory={}
 for(const f of changed){
  const src=await git(dir,['show',main+':'+f],undefined,signal)
  const next=regular(stage,f),prior=regular(here,f)
  night.inventory[f]={prior:hash(prior),next:hash(next)}
  if(canonical(src)!==canonical(next))throw Error('Artifact differs from Git for '+f)
  if(canonical(await git(directory(root,p),['show',p.base+':'+f],undefined,signal))!==canonical(prior))throw Error('Installed file has local changes. Preserved '+f)
 }
 return stage
}
function regular(dir,file){
 const path=join(dir,file),s=lstatSync(path)
 if(!s.isFile()||s.nlink!==1||s.size>1000000)throw Error('Expected a regular application file: '+file)
 return readFileSync(path)
}
function replace(dest,file,data){
 const temp=join(dest,'.law-'+randomUUID()+'.tmp')
 try{
  writeFileSync(temp,data,{flag:'wx',flush:true})
  renameSync(temp,join(dest,file))
 }finally{rmSync(temp,{force:true})}
}
export async function replaceFiles(dest,stage,health,inventory){
 const backup=join(stage,'prior'),applied=[]
 const entries=changed.map(file=>{
  const prior=regular(dest,file),next=regular(stage,file)
  if(inventory&&(hash(prior)!==inventory[file]?.prior||hash(next)!==inventory[file]?.next))throw Error('File changed after validation: '+file)
  return {file,prior,next}
 })
 mkdirSync(backup)
 for(const {file,prior} of entries)writeFileSync(join(backup,file),prior,{flag:'wx',flush:true})
 try{
  for(const entry of entries){
   if(!regular(dest,entry.file).equals(entry.prior))throw Error('Installed file changed: '+entry.file)
   replace(dest,entry.file,entry.next)
   applied.push(entry)
  }
  await health()
 }catch(e){
  const conflicts=[]
  for(const {file,prior,next} of applied.reverse()){
   try{
    if(!regular(dest,file).equals(next))throw Error()
    replace(dest,file,prior)
   }catch{conflicts.push(file)}
  }
  if(conflicts.length)throw Error('Manual recovery required. Preserved changes to '+conflicts.join(', ')+'. Backup in '+backup)
  throw e
 }
}
// Recover only the fixed UI file set. Unknown bytes belong to the operator.
export function restoreInterrupted(dest,stage,inventory){
 const restore=[]
 for(const file of changed){
  const item=inventory?.[file],actual=hash(regular(dest,file))
  if(actual===item?.prior)continue
  if(actual!==item?.next)throw Error('Preserved conflicting local edits to '+file+'. Inspect '+stage)
  const prior=regular(join(stage,'prior'),file)
  if(hash(prior)!==item.prior)throw Error('Damaged update backup. Inspect '+stage)
  restore.push({file,prior,next:actual})
 }
 for(const {file,prior,next} of restore){
  if(hash(regular(dest,file))!==next)throw Error('Preserved concurrent change to '+file)
  replace(dest,file,prior)
 }
 if(changed.some(f=>hash(regular(dest,f))!==inventory[f].prior))throw Error('Recovery requires manual review.')
 return restore.length
}
export function recoverPending(dest,dataRoot=root){
 const path=join(dataRoot,'jobs.sqlite')
 if(!existsSync(path))return
 const db=new DatabaseSync(path)
 try{
  db.exec('PRAGMA busy_timeout=5000; BEGIN IMMEDIATE')
  if(!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='projects'").get())return
  const item=db.prepare("SELECT id,summary FROM projects JOIN jobs USING(id) WHERE status='Installing'").get()
  if(!item)return
  const night=JSON.parse(item.summary).delivery
  if(!night?.dest||resolve(night.dest)!==resolve(dest)||dirname(night.stage)!==join(dataRoot,'updates'))throw Error('Interrupted installation belongs to another folder. Review the original application and updates backup.')
  if(!Number.isSafeInteger(night.installStarted)||Date.now()-night.installStarted<300000)throw Error('Installation in progress. Wait five minutes before offline recovery.')
  if(Number.isSafeInteger(night.installerPid)){
   try{process.kill(night.installerPid,0);throw Error('Installer still active.')}catch(e){if(e.code!=='ESRCH')throw e}
  }
  for(const dir of [dest,join(dataRoot,'updates'),night.stage,join(night.stage,'prior')]){
   if(existsSync(dir)&&!lstatSync(dir).isDirectory())throw Error('Unsafe recovery directory.')
  }
  const count=restoreInterrupted(dest,night.stage,night.inventory)
  db.prepare("UPDATE jobs SET status='Failed',result=? WHERE id=? AND status='Installing'").run('Interrupted desktop update. Verified the prior installation and restored '+count+' files. Review delivery history before retrying.',item.id)
  db.exec('COMMIT')
  return count
 }finally{db.close()}
}
async function install(id,stage,oldPid){
 const db=new DatabaseSync(join(root,'jobs.sqlite'))
 db.exec('PRAGMA busy_timeout=5000')
 const summary=JSON.parse(db.prepare('SELECT summary FROM projects JOIN jobs USING(id) WHERE id=? AND status=\'Installing\'').get(id).summary)
 const update=(phase,ok)=>{
  summary.delivery.phase=phase
  db.exec('BEGIN')
  db.prepare('UPDATE projects SET summary=?,log=log||? WHERE id=?').run(JSON.stringify(summary),new Date().toISOString()+'  '+phase+'\n',id)
  db.prepare("UPDATE jobs SET status=? WHERE id=? AND status='Installing'").run(ok?'Done':'Failed',id)
  db.exec('COMMIT')
 }
 const verify=()=>{if(summary.delivery.stage!==stage||dirname(stage)!==join(root,'updates')||!summary.delivery.inventory||!existsSync(join(stage,'release.zip'))||hash(readFileSync(join(stage,'release.zip')))!==summary.delivery.digest)throw Error('Unknown update.')}
 const start=()=>{const c=spawn(process.execPath,['server.mjs'],{env:childEnv(),cwd:here,detached:true,windowsHide:true,stdio:'ignore'});c.unref();return c}
 let worker,stopped=false
 try{
  for(let i=0;i<100;i++){
   try{process.kill(oldPid,0)}catch{stopped=true;break}
   await wait(200)
  }
  if(!stopped)throw Error('Worker still active.')
  verify()
  summary.delivery.installerPid=process.pid
  db.prepare('UPDATE projects SET summary=? WHERE id=?').run(JSON.stringify(summary),id)
  await replaceFiles(here,stage,async()=>{
   worker=start()
   await new Promise((resolve,reject)=>{worker.once('spawn',resolve);worker.once('error',reject)})
   for(let i=0;i<40;i++){
    if(worker.exitCode!==null)break
    await wait(500)
    try{
     const r=await fetch('http://127.0.0.1:17461/state',{headers:{'X-Forge':'1'},signal:AbortSignal.timeout(5500)})
     const s=await r.json()
     if(s.pid===worker.pid&&s.version===summary.delivery.version&&s.jobs.some(x=>x.id===id&&x.status==='Installing'))return
    }catch{}
   }
   if(worker.exitCode===null)worker.kill()
   throw Error('Startup failed.')
  },summary.delivery.inventory)
  update('Installed '+summary.delivery.version,true)
 }catch(e){
  update('Deployment stopped · '+e.message.slice(0,160),false)
  if(stopped&&(!worker||!worker.pid||worker.killed||worker.exitCode!==null)&&!e.message.startsWith('Manual recovery'))start()
 }finally{db.close()}
}
if(process.argv[1]===fileURLToPath(import.meta.url)&&process.argv[2]==='--install')await install(Number(process.argv[3]),process.argv[4],Number(process.argv[5]))

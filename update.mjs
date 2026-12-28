import {createHash} from 'node:crypto'
import {execFileSync,spawn} from 'node:child_process'
import {DatabaseSync} from 'node:sqlite'
import {copyFileSync,existsSync,mkdirSync,mkdtempSync,readFileSync,writeFileSync} from 'node:fs'
import {join,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {setTimeout as wait} from 'node:timers/promises'
import {directory} from './continuity.mjs'
import {git} from './project.mjs'

const here=dirname(fileURLToPath(import.meta.url))
const changed=['app.js','index.html','workshop.css','package.json','README.md','START-HERE.txt','LAW-HANDOFF.md','regressions.json']
const canonical=data=>data.toString().replaceAll('\r\n','\n')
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
 const data=Buffer.from(await res.arrayBuffer())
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
 }finally{$z.Dispose()}`],{windowsHide:true,timeout:45000,env:{...process.env,LAW_STAGE:stage,LAW_ZIP:zip,LAW_FILES:changed.join(',')}})
 for(const f of changed){
  const src=await git(dir,['show',main+':'+f],undefined,signal)
  if(canonical(src)!==canonical(readFileSync(join(stage,f))))throw Error('Artifact differs from Git for '+f)
  if(canonical(await git(directory(root,p),['show',p.base+':'+f],undefined,signal))!==canonical(readFileSync(join(here,f))))throw Error('Installed file has local changes. Preserved '+f)
 }
 return stage
}
export async function replaceFiles(dest,stage,health){
 const backup=join(stage,'prior')
 mkdirSync(backup)
 for(const file of changed)copyFileSync(join(dest,file),join(backup,file))
 try{
  for(const file of changed)copyFileSync(join(stage,file),join(dest,file))
  await health()
 }catch(e){
  for(const file of changed)copyFileSync(join(backup,file),join(dest,file))
  throw e
 }
}
async function install(id,stage,oldPid){
 const db=new DatabaseSync(join(root,'jobs.sqlite'))
 db.exec('PRAGMA busy_timeout=5000')
 const summary=JSON.parse(db.prepare('SELECT summary FROM projects WHERE id=?').get(id).summary)
 const update=(phase,ok)=>{
  summary.delivery.phase=phase
  db.exec('BEGIN')
  db.prepare('UPDATE projects SET summary=?,log=log||? WHERE id=?').run(JSON.stringify(summary),new Date().toISOString()+'  '+phase+'\n',id)
  db.prepare("UPDATE jobs SET status=? WHERE id=? AND status='Installing'").run(ok?'Done':'Failed',id)
  db.exec('COMMIT')
 }
 if(summary.delivery.stage!==stage||!existsSync(join(stage,'release.zip')))throw Error('Unknown update.')
 const start=()=>{const c=spawn(process.execPath,['server.mjs'],{cwd:here,detached:true,windowsHide:true,stdio:'ignore'});c.unref();return c}
 let worker
 try{
  let stopped=false
  for(let i=0;i<100;i++){
   try{process.kill(oldPid,0)}catch{stopped=true;break}
   await wait(200)
  }
  if(!stopped)throw Error('Worker still active.')
  await replaceFiles(here,stage,async()=>{
   worker=start()
   for(let i=0;i<40;i++){
    await wait(500)
    try{
     const r=await fetch('http://127.0.0.1:17461/state',{headers:{'X-Forge':'1'},signal:AbortSignal.timeout(5500)})
     const s=await r.json()
     if(s.pid===worker.pid&&s.version===summary.delivery.version&&s.jobs.some(x=>x.id===id))return
    }catch{}
   }
   worker.kill()
   throw Error('Startup failed.')
  })
  update('Installed '+summary.delivery.version,true)
 }catch(e){
  update('Deployment stopped · '+e.message.slice(0,160),false)
  if(worker)start()
 }finally{db.close()}
}
if(process.argv[1]===fileURLToPath(import.meta.url)&&process.argv[2]==='--install')await install(Number(process.argv[3]),process.argv[4],Number(process.argv[5]))

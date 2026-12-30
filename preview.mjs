import {directory,integrate} from './continuity.mjs'
import {git} from './project.mjs'
import {spawn} from 'node:child_process'
import {createHash,randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {existsSync,lstatSync,mkdirSync,readFileSync,realpathSync,writeFileSync} from 'node:fs'
import {dirname,isAbsolute,join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {fileURLToPath} from 'node:url'
import {setTimeout as wait} from 'node:timers/promises'

const file=fileURLToPath(import.meta.url),checkout=realpathSync(dirname(file))
const freefall=process.env.LAW_FREEFALL==='1'
const port=freefall?17463:17462,host='127.0.0.1:'+port,url='http://'+host
if(!isAbsolute(process.env.LOCALAPPDATA||''))throw Error('LOCALAPPDATA must be an absolute path.')
const home=join(realpathSync(process.env.LOCALAPPDATA),freefall?'LAW-Freefall':'LAW-Preview')
const owner=createHash('sha256').update(checkout+'\n'+home).digest('hex')
const marker=join(home,'checkout.id')

function checkPath(path){
 if(!existsSync(path))return
 const info=lstatSync(path)
 if(info.isSymbolicLink()||info.isFile()&&info.nlink!==1)throw Error('Refusing linked preview storage.')
}

export async function reserve(server){
 // Bind before opening any database. Never attach to an existing listener.
 server.listen({host:'127.0.0.1',port,exclusive:true})
 await once(server,'listening')
 try{
  if(!existsSync(home)){
   mkdirSync(home)
   writeFileSync(marker,owner,{flag:'wx'})
  }
  for(const name of ['','checkout.id','worker.lock.sqlite','ForgeDesk','ForgeDesk/jobs.sqlite','ForgeDesk/jobs.sqlite-wal','ForgeDesk/jobs.sqlite-shm','ForgeDesk/git'])checkPath(join(home,name))
  if(!existsSync(marker)||readFileSync(marker,'utf8')!==owner)throw Error('Preview directory belongs to another checkout or is uninitialized.')
  const lock=new DatabaseSync(join(home,'worker.lock.sqlite'))
  lock.exec('PRAGMA busy_timeout=0; BEGIN EXCLUSIVE')
  // Child processes inherit a private application directory too.
  process.env.LOCALAPPDATA=home
  return {host,owner,session:randomUUID(),lock,freefall}
 }catch(e){server.close();throw e}
}

// Only the fixed checkout is a source. No user-supplied path or remote.
export async function checkoutCopy(root,q,signal){
 if(q.repo!=='Aggredicus/Local-Agent-Workshop'||q.branch!=='checkout')throw Error('Choose the preview checkout.')
 const dir=directory(root,q)
 checkPath(dir)
 if(existsSync(join(dir,'refs','heads','law-local')))return
 const local={GIT_ALLOW_PROTOCOL:'file',GIT_NO_LAZY_FETCH:'1'}
 if(existsSync(join(dir,'HEAD'))){
  const refs=await git(dir,['for-each-ref','refs/heads/law-local'],undefined,signal)
  if(refs.length)return
 }
 mkdirSync(dir,{recursive:true})
 await git(dir,['init','--bare','--template=','--initial-branch=law-local'],undefined,signal)
 await git(dir,['fetch','--depth=1','--no-auto-maintenance','--no-tags','--no-recurse-submodules',checkout,'HEAD'],undefined,signal,local)
 const sha=(await git(dir,['rev-parse','--verify','FETCH_HEAD^{commit}'],undefined,signal)).toString().trim()
 await integrate(dir,sha)
}

async function probe(){
 const r=await fetch(url+'/version',{redirect:'error',signal:AbortSignal.timeout(3000)})
 const info=await r.json()
 if(!r.ok||info.preview!==true||info.owner!==owner||!info.session||!Number.isSafeInteger(info.pid))throw Error('Different listener on '+host+'. No action taken.')
 return info
}
async function main(action='start'){
 if(!['start','status','stop'].includes(action)||process.argv.length>3)throw Error('Use node preview.mjs [start|status|stop]')
 if(action==='start'){
  for(const name of ['studio.js','app.js','server.mjs','index.html','workshop.css','studio.html','icons.js','mark.svg']){
   if(!existsSync(join(checkout,name)))throw Error('Missing checkout file '+name)
  }
  const child=spawn(process.execPath,[join(checkout,'server.mjs'),'--preview'],{
   cwd:checkout,windowsHide:true,detached:true,stdio:['ignore','ignore','ignore','ipc']
  })
  await new Promise((resolve,reject)=>{
   child.once('error',reject)
   child.once('exit',()=>reject(Error('Preview failed to start. Check port '+port+' and preview storage.')))
   child.once('message',msg=>{
    if(msg.error||msg.owner!==owner||msg.pid!==child.pid)return reject(Error(msg.error||'Unexpected preview worker.'))
    child.disconnect()
    child.unref()
    resolve()
   })
  })
 }
 const info=await probe()
 if(action==='stop'){
  const r=await fetch(url+'/preview-stop',{method:'POST',redirect:'error',signal:AbortSignal.timeout(6000),headers:{'X-Forge':'1'},body:JSON.stringify({session:info.session})})
  const reply=await r.json()
  if(!r.ok||reply.pid!==info.pid)throw Error(reply.error||'Stop not confirmed.')
  for(let i=0;i<50;i++){
   try{process.kill(info.pid,0)}catch(e){if(e.code==='ESRCH'){console.log('Stopped preview PID '+info.pid);return}throw e}
   await wait(100)
  }
  throw Error('Preview still closing. Check status.')
 }
 console.log('LAW Preview '+url+' · PID '+info.pid+'\nData '+join(home,'ForgeDesk'))
}
if(import.meta.main||process.argv[1]&&realpathSync(process.argv[1])===realpathSync(file))main(process.argv[2]).catch(e=>{
 console.error(e.cause?.code==='ECONNREFUSED'?'No preview listening on '+host:e.message)
 process.exitCode=1
})

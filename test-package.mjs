// Run only against a newly extracted customer ZIP, with disposable local data.
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {fork} from 'node:child_process'
import {once} from 'node:events'
import {readFileSync,mkdtempSync,rmSync,readdirSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {childEnv} from './operator.mjs'

const dir=resolve(process.argv[2])
const expected=JSON.parse(readFileSync(new URL('package.json',import.meta.url))).version
const files=readdirSync(dir)
for(const f of ['Browser.Dockerfile','Browser.Dockerfile.dockerignore','package-lock.json','test-behavior.mjs','freefall-desktop-native.ps1','freefall-desktop.ps1','freefall-desktop-plan.mjs','Freefall Desktop.cmd','freefall-prepare.mjs','maintenance.mjs','trials.mjs','phone.html','phone.css','phone.js'])assert.ok(files.includes(f),f)
assert.equal(JSON.parse(readFileSync(join(dir,'package-lock.json'))).packages[''].version,expected)
assert.ok(files.includes('Three-LICENSE.txt')&&files.includes('Local Agent Workshop.cmd'))
assert.ok(!files.some(f=>/^(?:\.|node_modules)|\.(?:db|sqlite|log|gguf|patch)$|^LAW-task-/i.test(f)))
for(const file of files)assert.deepEqual(readFileSync(join(dir,file)),readFileSync(new URL(file,import.meta.url)),file)
const user=mkdtempSync(join(tmpdir(),'law-package-'))
async function verify(existing){
 const worker=fork(join(dir,'server.mjs'),['--package-smoke'],{cwd:dir,env:{...childEnv(),LOCALAPPDATA:user},windowsHide:true})
 const signal=AbortSignal.timeout(20000)
 try{
  const [{host}]=await once(worker,'message',{signal})
  assert.match(host,/^127\.0\.0\.1:\d+$/)
  const get=async path=>{
   const res=await fetch('http://'+host+'/'+path,{headers:{'X-Forge':'1'},redirect:'error',signal})
   assert.equal(res.status,200,path)
   return res
  }
  const info=await (await get('version')).json()
  assert.equal(info.pid,worker.pid)
  assert.equal(info.version,expected)
  for(const file of ['index.html','modes.html','modes.js','modes.css','tokens.css','orbit.svg','bloom.svg','icons.js','app.js','scope.mjs','workshop.css','mark.svg','studio.html','studio.js']){
   const response=await get(file==='index.html'?'':file)
   assert.deepEqual(Buffer.from(await response.arrayBuffer()),readFileSync(join(dir,file)),file)
  }
  const state=await (await get('state')).json()
  if(existing){
   assert.equal(state.paused,true)
   assert.equal(state.jobs.length,1)
   const saved=await (await get('job/71')).json()
   assert.equal(saved.prompt,'Previous session')
   assert.equal(saved.result,'Keep my notes ✓')
   assert.equal(saved.status,'Done')
   assert.equal(state.preferences.coding,'example:local')
  }else assert.deepEqual(state.jobs,[])
  assert.equal(state.ollamaOnline,false)
  console.log('Extracted desktop offline '+(existing?'reopen with prior history':'startup')+' passed · '+info.version+' · '+files.length+' files')
 }finally{
  if(worker.exitCode===null&&worker.signalCode===null){
   const done=once(worker,'exit')
   worker.kill()
   await done
  }
 }
}
try{
 await verify(false)
 const db=new DatabaseSync(join(user,'ForgeDesk','jobs.sqlite'))
 try{
  db.exec('UPDATE controls SET paused=1')
  db.prepare('INSERT INTO jobs(id,kind,model,prompt,pkg,due,status,result) VALUES(?,?,?,?,?,?,?,?)').run(71,'Ask','example:local','Previous session','',1,'Done','Keep my notes ✓')
  db.prepare('INSERT INTO defaults(role,model) VALUES(?,?)').run('coding','example:local')
 }finally{db.close()}
 await verify(true)
}finally{
 rmSync(user,{recursive:true,force:true,maxRetries:3})
}

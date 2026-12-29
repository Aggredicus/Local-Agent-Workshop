// Run only against a newly extracted customer ZIP, with disposable local data.
import assert from 'node:assert/strict'
import {fork} from 'node:child_process'
import {once} from 'node:events'
import {readFileSync,mkdtempSync,rmSync,readdirSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {childEnv} from './operator.mjs'

const dir=resolve(process.argv[2])
const expected=JSON.parse(readFileSync(new URL('package.json',import.meta.url))).version
const files=readdirSync(dir)
assert.ok(files.includes('Three-LICENSE.txt')&&files.includes('Local Agent Workshop.cmd'))
assert.ok(!files.some(f=>/^(?:\.|node_modules)|\.(?:db|sqlite|log|gguf|patch)$|^LAW-task-/i.test(f)))
for(const file of files)assert.deepEqual(readFileSync(join(dir,file)),readFileSync(new URL(file,import.meta.url)),file)
const user=mkdtempSync(join(tmpdir(),'law-package-'))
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
 for(const file of ['index.html','icons.js','app.js','scope.mjs','workshop.css','mark.svg','studio.html','studio.js']){
  const response=await get(file==='index.html'?'':file)
  assert.deepEqual(Buffer.from(await response.arrayBuffer()),readFileSync(join(dir,file)),file)
 }
 const state=await (await get('state')).json()
 assert.deepEqual(state.jobs,[])
 assert.equal(state.ollamaOnline,false)
 console.log('Extracted desktop offline startup passed · '+info.version+' · '+files.length+' files')
}finally{
 if(worker.exitCode===null&&worker.signalCode===null){
  const done=once(worker,'exit')
  worker.kill()
  await done
 }
 rmSync(user,{recursive:true,force:true,maxRetries:3})
}

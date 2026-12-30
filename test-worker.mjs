import {strict as assert} from 'node:assert'
import {fork} from 'node:child_process'
import {once} from 'node:events'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {mkdtempSync,rmSync} from 'node:fs'
import {childEnv} from './operator.mjs'

const root=mkdtempSync(join(tmpdir(),'law-worker-'))
try{
 for(let boot=0;boot<3;boot++){
  const worker=fork('server.mjs',['--package-smoke'],{env:{...childEnv(),LOCALAPPDATA:root}})
  const signal=AbortSignal.timeout(20000)
  try{
   const [{host}]=await once(worker,'message',{signal})
   const api=async(path,body,status=200)=>{
    const res=await fetch('http://'+host+'/'+path,{headers:{'X-Forge':'1'},...(body?{method:'POST',body:JSON.stringify(body)}:{}),signal})
    assert.equal(res.status,status,path)
    return res.json()
   }
   const state=await api('state')
   assert.equal(state.paused,boot>0)
   if(!boot){
    const post=(body,headers={'X-Forge':'1'})=>fetch('http://'+host+'/pause',{method:'POST',headers,body,signal})
    await api('freefall-open',{},403)
    await api('freefall-open',{target:'a window'},403)
    const pause='{"pause":true}'
    for(const headers of [{},{'X-Forge':'1',Origin:'https://other.invalid'}]){
     assert.equal((await post(pause,headers)).status,403)
    }
    for(const invalid of ['','{','null','42','[]','"private"']){
     const res=await post(invalid)
     assert.equal(res.status,400)
     assert.doesNotMatch(await res.text(),/private|SyntaxError/)
     assert.equal(res.headers.get('referrer-policy'),'no-referrer')
     assert.equal(res.headers.get('x-frame-options'),'DENY')
    }
    assert.equal((await post(pause+' '.repeat(60000))).status,413)
    assert.equal((await api('state')).paused,false)
    await api('pause',{pause:'true'},400)
    assert.ok((await api('pause',{pause:true})).paused)
    await api('queue',{kind:'Ask',model:'auto',prompt:'Keep this task',due:Date.now()})
    await api('queue',{kind:'Ask',model:'auto',prompt:'ghp_'+'a'.repeat(24),due:Date.now()},400)
   }else{
    assert.equal(state.jobs.length,1)
    assert.equal(state.jobs[0].status,'Queued')
    if(boot===2)assert.equal((await api('pause',{pause:false})).paused,false)
   }
  }finally{
   const exit=once(worker,'exit')
   worker.kill()
   await exit
  }
 }
 console.log('Offline worker controls and queue persist through two restarts')
}finally{rmSync(root,{recursive:true,force:true,maxRetries:3})}

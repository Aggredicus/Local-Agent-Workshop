// Disposable, authored fixture. No customer source, live inference, public Git or credentials.
import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {createRequire} from 'node:module'
import {git,runProject,clickCheck,testProject,behaviorTest,parseAction,digest} from './project.mjs'
import {importLocal,commitVerified,openGit} from './continuity.mjs'
const docker=process.argv.includes('--docker')
const chrome=docker?null:createRequire(import.meta.url)('playwright-core').chromium
const verify=docker?behaviorTest:(files,rule)=>clickCheck(chrome,files,rule,{channel:'chrome'})
const root=mkdtempSync(join(tmpdir(),'law-journey-'))
const dir=join(root,'original'),clean=join(root,'clean'),checkpoint=join(root,'state.json')
const env={GIT_AUTHOR_NAME:'Test',GIT_AUTHOR_EMAIL:'fixture@localhost',GIT_COMMITTER_NAME:'Test',GIT_COMMITTER_EMAIL:'fixture@localhost'}
const signal=AbortSignal.timeout(180000)
try{
 const original={
  'index.html':'<!doctype html><meta name="viewport" content="width=device-width"><button id="reopen">Save and reopen</button><output id="cell">Empty</output><script src="store.js"></script><script src="editor.js"></script>\n',
  'store.js':"function save(value){localStorage.setItem('cell', value)}\nfunction load(){return localStorage.getItem('other')}\n",
  'editor.js':"document.querySelector('#reopen').onclick=()=>{save('B7');document.querySelector('#cell').textContent='Ready'}\n",
  'test.mjs':"import {readFileSync} from 'node:fs'\nimport assert from 'node:assert/strict'\nimport {test} from 'node:test'\ntest('preserve label',()=>assert.match(readFileSync('index.html','utf8'),/Save and reopen/))\n"
 }
 for(const d of [dir,clean]){
  mkdirSync(d)
  await git(d,['init','--template=','--initial-branch=main'])
  for(const [path,text] of Object.entries(original))writeFileSync(join(d,path),text)
  await git(d,['add','.'])
  await git(d,['commit','-m','Seed faulty save and reopen'],undefined,signal,env)
 }
 writeFileSync(join(dir,'editor.js'),'staged')
 await git(dir,['add','editor.js'])
 writeFileSync(join(dir,'editor.js'),'unfinished')
 writeFileSync(join(dir,'private.txt'),'untracked')
 const before=await git(dir,['status','--porcelain'])
 const project=await importLocal(root,dir,signal)
 const action=parseAction('index.html | reopen | cell | B7')
 let state={project,paths:['store.js','editor.js'],all:true,contract:{action},attempts:2,profile:'node --test'}
 let generations=0,interruptions=0
 const options={
  prompt:'After saving and reopening the selected hex cell, show B7',signal,verify,
  report(){},
  generate:async()=>{
   generations++
   return [{path:'store.js',before:"getItem('other')",after:"getItem('cell')"},{path:'editor.js',before:"textContent='Ready'",after:'textContent=load()'}]
  },
  test:docker?testProject:async f=>({passed:f['index.html']===original['index.html'],log:'Fixture label retained'}),
  checkpoint:s=>{
   writeFileSync(checkpoint,JSON.stringify(s))
   if(interruptions===0&&s.needsCheck||interruptions===1&&s.proof){
    interruptions++
    throw Error('Simulated restart')
   }
  }
 }
 for(let boot=0;boot<2;boot++){
  await assert.rejects(runProject(state,options),/Simulated restart/)
  state=JSON.parse(readFileSync(checkpoint,'utf8'))
 }
 const patch=await runProject(state,options)
 const saved=JSON.parse(readFileSync(checkpoint,'utf8'))
 assert.equal(generations,1)
 assert.equal(saved.proof.patch,digest(patch))
 assert.ok(saved.evidence.some(e=>e.stage==='Original action'&&e.status==='failed'))
 assert.equal(saved.evidence.filter(e=>e.stage==='Browser action'&&e.status==='passed').length,2)
 const sha=await commitVerified(root,project,saved,1,signal)
 assert.equal(await commitVerified(root,project,saved,1,signal),sha)
 assert.equal((await openGit(root,project)).info.ahead,1)
 await git(clean,['apply','--check','-'],patch,signal)
 await git(clean,['apply','-'],patch,signal)
 const applied=Object.fromEntries(Object.keys(original).map(p=>[p,readFileSync(join(clean,p),'utf8')]))
 assert.deepEqual(applied,{...original,...saved.changes})
 assert.ok((await verify(applied,action,signal)).passed)
 assert.deepEqual(await git(dir,['status','--porcelain']),before)
 assert.equal((await git(dir,['show',':editor.js'])).toString(),'staged')
 assert.equal(readFileSync(join(dir,'editor.js'),'utf8'),'unfinished')
 assert.equal(readFileSync(join(dir,'private.txt'),'utf8'),'untracked')
 console.log('Two-file hex fixture passed two checkpoint reloads, one local commit and clean patch replay in '+(docker?'offline Docker':'Chrome'))
}finally{rmSync(root,{recursive:true,force:true,maxRetries:4})}

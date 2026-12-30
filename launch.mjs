import {childEnv} from './operator.mjs'
import {existsSync,readFileSync,openSync,closeSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {spawn} from 'node:child_process'
import {setTimeout as wait} from 'node:timers/promises'
const dir=fileURLToPath(new URL('.',import.meta.url))
const separate=process.argv.includes('--side-by-side')
const port=separate?17464:17461
const url='http://127.0.0.1:'+port
let version
async function probe(){
 let response
 try{response=await fetch(url+'/version',{redirect:'error',signal:AbortSignal.timeout(2500)})}
 catch(e){if(e.cause?.code==='ECONNREFUSED')return false;throw Error('Cannot reach the local worker. Check port '+port+'.')}
 const state=await response.json().catch(()=>null)
 if(!response.ok||state?.app!=='Local Agent Workshop'||state.version!==version)throw Error('A different server or Workshop version is using port '+port+'. Finish any jobs and stop the old worker before reopening this version.')
 return true
}
async function launch(){
 const [major,minor]=process.versions.node.split('.').map(Number)
 if(major<22||major===22&&minor<13)throw Error('Install Node.js 22.13 or newer.')
 const chrome=['ProgramFiles','ProgramFiles(x86)','LOCALAPPDATA'].map(n=>process.env[n]).filter(Boolean).map(base=>join(base,'Google','Chrome','Application','chrome.exe')).find(path=>existsSync(path))
 if(!chrome)throw Error('Google Chrome is required. No fallback browser will be used.')
 for(const file of ['arm.mjs','LAW Overnight.cmd','operator.mjs','evidence.mjs','trials.mjs','phone.mjs','phone.html','phone.css','phone.js','scope.mjs','delivery.mjs','regressions.json','update.mjs','continuity.mjs','project.mjs','awake.ps1','server.mjs','workshop.css','modes.html','modes.js','modes.css','tokens.css','orbit.svg','bloom.svg','index.html','app.js','icons.js','studio.html','studio.js','repository.mjs','router.mjs','mark.svg']){
  if(!existsSync(join(dir,file)))throw Error('Missing '+file+'. Extract the full release or run the source build.')
 }
 version=JSON.parse(readFileSync(join(dir,'package.json'),'utf8')).version
 if(!await probe()){
  const {recoverPending}=await import('./update.mjs')
  const restored=separate?undefined:recoverPending(dir)
  if(restored!==undefined){
   version=JSON.parse(readFileSync(join(dir,'package.json'),'utf8')).version
   console.log('Verified prior installation. Restored '+restored+' files.')
  }
  const fd=openSync(join(process.env.LOCALAPPDATA,'LAW-startup.log'),'a')
  const child=spawn(process.execPath,separate?['server.mjs','--side-by-side']:['server.mjs'],{env:childEnv(),cwd:dir,detached:true,stdio:['ignore','ignore',fd],windowsHide:true})
  closeSync(fd);child.unref()
  let ready=false
  for(let i=0;i<30;i++){await wait(250);if(await probe()){ready=true;break}}
  if(!ready)throw Error('Workshop did not start. See %LOCALAPPDATA%\\LAW-startup.log.')
 }
 console.log('Local Agent Workshop '+version+' ready on '+url)
 if(!process.argv.includes('--check')){
  const window=spawn(chrome,['--app='+url+'/modes.html'],{env:childEnv(),detached:true,stdio:'ignore'})
  window.on('error',()=>{console.error('Failed to start Chrome.');process.exitCode=1})
  window.unref()
 }
}
launch().catch(e=>{console.error(e.message);process.exitCode=1})

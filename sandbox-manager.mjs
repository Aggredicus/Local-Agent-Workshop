import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {fileURLToPath} from 'node:url'
import {childEnv} from './operator.mjs'
import {localDockerHost} from './project.mjs'

export const sizes=Object.freeze([2,4,8,16,32,64])
const revisionPattern=/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/
const containerPattern=/^[a-f0-9]{64}$/
const imagePattern=/^sha256:[a-f0-9]{64}$/
const label='org.opencontainers.image.revision'
export const validRevision=value=>typeof value==='string'&&revisionPattern.test(value)
export function checkoutEvidence(revision,trackedChanges){
 return {revision:validRevision(revision)?revision:null,clean:validRevision(revision)&&trackedChanges===''}
}
export function requireCleanCheckout(checkout){
 if(!checkout?.revision||!validRevision(checkout.revision)||checkout.clean!==true)
  throw Error('Use a Git checkout with no uncommitted tracked changes before starting or testing a sandbox.')
 return checkout.revision
}
export function requireRevision(actual,expected){
 if(!validRevision(expected)||actual!==expected)
  throw Error('Sandbox revision does not match the reviewed checkout. Rebuild the cached image from this commit.')
 return expected
}
export function sandboxIdentity(container){
 const revision=container?.Config?.Labels?.[label]
 if(typeof container?.Id!=='string'||!containerPattern.test(container.Id)||typeof container.Image!=='string'||!imagePattern.test(container.Image)||!validRevision(revision))
  throw Error('Sandbox identity or build revision is unavailable. Rebuild from the reviewed checkout.')
 return {containerId:container.Id,imageId:container.Image,revision}
}
// Receipt emitted only after the pinned container passes tests and post-checks.
export function testReceipt(output,revision,size){
 let receipt
 try{receipt=JSON.parse(output.trim().split(/\r?\n/).at(-1))}catch{}
 if(receipt?.schema!=='law-freefall-test/v1'||receipt.status!=='passed'||receipt.revision!==revision||!validRevision(revision)||
    receipt.sizeGB!==size||typeof receipt.containerId!=='string'||!containerPattern.test(receipt.containerId)||typeof receipt.imageId!=='string'||!imagePattern.test(receipt.imageId))
  throw Error('No verified test receipt for this checkout and sandbox size.')
 return receipt
}
const run=promisify(execFile)
async function command(exe,args,timeout=12000){
 const {stdout}=await run(exe,args,{cwd:fileURLToPath(new URL('.',import.meta.url)),env:childEnv(),windowsHide:true,timeout,maxBuffer:512000})
 return stdout.trim()
}
async function checkout(){
 try{return checkoutEvidence(await command('git',['rev-parse','--verify','HEAD']),await command('git',['status','--porcelain','--untracked-files=no']))}
 catch{return checkoutEvidence()}
}
export async function fleet(){
 const source=await checkout()
 const host=localDockerHost(await command('docker',['context','inspect','--format','{{.Endpoints.docker.Host}}']))
 const docker=(...args)=>command('docker',['--host',host,...args])
 const total=Number(await docker('info','--format','{{.MemTotal}}'))
 const list=await docker('ps','--filter','label=com.docker.compose.service=law','--format','{{.Names}}')
 const names=list.split(/\r?\n/).filter(n=>/^law-freefall(?:-(?:2|4|8|16|32)gb)?-law-1$/.test(n))
 const containers=names.length?JSON.parse(await docker('inspect',...names)):[]
 const running=containers.map(c=>{
  let identity
  try{identity=sandboxIdentity(c)}catch{}
  const revision=identity?.revision??null
  return {size:c.HostConfig.Memory/1e9,healthy:c.State.Health?.Status==='healthy'&&c.HostConfig.NetworkMode==='none'&&c.Config.Image==='law-freefall-sandbox:local',
   revision,containerId:identity?.containerId??null,imageId:identity?.imageId??null,current:source.clean&&revision===source.revision}
 })
 return {running,total,checkout:source}
}
export function selectSize(size,{running,total}){
 if(size!=='auto'&&!sizes.includes(size))throw Error('Unsupported sandbox size.')
 if(!Number.isFinite(total)||total<=0||!Array.isArray(running)||running.some(r=>!Number.isFinite(r?.size)||r.size<=0))throw Error('Docker memory inventory is unavailable.')
 const active=running.filter(r=>r.healthy&&r.current===true&&sizes.includes(r.size)).sort((a,b)=>a.size-b.size)
 const selected=size==='auto'?active[0]?.size??2:size
 if(running.some(r=>r.size===selected&&r.current!==true))
  throw Error('Selected sandbox is running an old or unverified build. Stop it and rebuild from the reviewed checkout.')
 if(!active.some(r=>r.size===selected)&&running.filter(r=>r.size!==selected).reduce((n,r)=>n+r.size,selected)*1e9>total)
  throw Error('Stop another LAW sandbox first. The combined limits would exceed the Docker engine budget.')
 return selected
}
export async function manage({action,size}){
 if(!['status','start','test','stop'].includes(action)||size!=='auto'&&!sizes.includes(size))throw Error('Invalid sandbox request.')
 const state=await fleet().catch(()=>{throw Error('Start Docker Desktop in Linux mode and check again.')})
 if(action==='status')return state
 if(action==='stop'&&!sizes.includes(size))throw Error('Choose the size to stop.')
 const revision=action==='stop'?null:requireCleanCheckout(state.checkout)
 const selected=action==='stop'?size:selectSize(size,state)
 const launch=mode=>command(process.execPath,['sandbox.mjs',mode,String(selected)],360000)
 let receipt
 try{
  if(action==='stop')await launch('stop')
  else{
   if(state.running.some(r=>r.healthy&&r.current&&r.size===selected))await launch('status')
   else await launch('start')
  }
 }catch{throw Error('Sandbox '+action+' failed. Check Docker Desktop and rebuild the cached image from the reviewed checkout.')}
 if(action==='test'){
  let output
  try{output=await launch('test')}catch{throw Error('Sandbox tests did not verify this checkout. Check Docker Desktop, the running revision and test output in the CLI.')}
  receipt=testReceipt(output,revision,selected)
 }
 const after=await fleet()
 if(action!=='stop'){
  requireRevision(requireCleanCheckout(after.checkout),revision)
  const active=after.running.find(r=>r.size===selected&&r.current&&r.healthy)
  if(!active||receipt&&(active.containerId!==receipt.containerId||active.imageId!==receipt.imageId))
   throw Error('Sandbox changed during verification. No current test result is available.')
 }
 return {...after,selected,action,...(receipt?{receipt}:{})}
}


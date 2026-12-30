import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {fileURLToPath} from 'node:url'
import {childEnv} from './operator.mjs'
import {localDockerHost} from './project.mjs'

export const sizes=Object.freeze([2,4,8,16,32,64])
const run=promisify(execFile)
async function command(exe,args,timeout=12000){
 const {stdout}=await run(exe,args,{cwd:fileURLToPath(new URL('.',import.meta.url)),env:childEnv(),windowsHide:true,timeout,maxBuffer:512000})
 return stdout.trim()
}
export async function fleet(){
 const host=localDockerHost(await command('docker',['context','inspect','--format','{{.Endpoints.docker.Host}}']))
 const docker=(...args)=>command('docker',['--host',host,...args])
 const total=Number(await docker('info','--format','{{.MemTotal}}'))
 const list=await docker('ps','--filter','label=com.docker.compose.service=law','--format','{{.Names}}')
 const names=list.split(/\r?\n/).filter(n=>/^law-freefall(?:-(?:2|4|8|16|32)gb)?-law-1$/.test(n))
 const containers=names.length?JSON.parse(await docker('inspect',...names)):[]
 const running=containers.map(c=>({
  size:c.HostConfig.Memory/1e9,healthy:c.State.Health?.Status==='healthy'&&c.HostConfig.NetworkMode==='none'&&c.Config.Image==='law-freefall-sandbox:local',
  revision:c.Config.Labels['org.opencontainers.image.revision']?.slice(0,10)
 }))
 return {running,total}
}
export function selectSize(size,{running,total}){
 if(size!=='auto'&&!sizes.includes(size))throw Error('Unsupported sandbox size.')
 const active=running.filter(r=>r.healthy&&sizes.includes(r.size)).sort((a,b)=>a.size-b.size)
 const selected=size==='auto'?active[0]?.size??2:size
 if(!active.some(r=>r.size===selected)&&running.filter(r=>r.size!==selected).reduce((n,r)=>n+r.size,selected)*1e9>total)
  throw Error('Stop another LAW sandbox first. The combined limits would exceed the Docker engine budget.')
 return selected
}
export async function manage({action,size}){
 if(!['status','start','test','stop'].includes(action)||size!=='auto'&&!sizes.includes(size))throw Error('Invalid sandbox request.')
 const state=await fleet().catch(()=>{throw Error('Start Docker Desktop in Linux mode and check again.')})
 if(action==='status')return state
 if(action==='stop'&&!sizes.includes(size))throw Error('Choose the size to stop.')
 const selected=action==='stop'?size:selectSize(size,state)
 const launch=mode=>command(process.execPath,['sandbox.mjs',mode,String(selected)],360000)
 try{
  if(action==='stop')await launch('stop')
  else{
   if(state.running.some(r=>r.healthy&&r.size===selected))await launch('status')
   else await launch('start')
   if(action==='test')await launch('test')
  }
 }catch{throw Error('Sandbox '+action+' failed. Check the cached build and the container in Docker Desktop.')}
 return {...await fleet(),selected,action}
}

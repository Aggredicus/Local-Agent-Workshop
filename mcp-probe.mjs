// Discovery only. The pinned server is the local image in the reviewed AI coding profile.
import {execFile,spawn} from 'node:child_process'
import {promisify} from 'node:util'
import {randomUUID} from 'node:crypto'
import {createInterface} from 'node:readline'
import {childEnv} from './operator.mjs'
import {localDockerHost} from './project.mjs'

const image='mcp/sequentialthinking@sha256:cd3174b2ecf37738654cf7671fb1b719a225c40a78274817da00c4241f465e5f'
const protocolVersion='2024-11-05'
const exec=promisify(execFile)
export async function probe(){
 const opts={env:childEnv(),windowsHide:true,timeout:8000}
 const cli=async args=>(await exec('docker',args,opts)).stdout.trim()
 const host=localDockerHost(await cli(['context','inspect','--format','{{.Endpoints.docker.Host}}']))
 const toolkit=await cli(['mcp','version'])
 const args=['--host',host],name='law-mcp-'+randomUUID()
 const child=spawn('docker',[...args,'run','--rm','--pull=never','--name',name,'--network=none',
  '--read-only','--user=1000:1000','--cap-drop=ALL','--security-opt=no-new-privileges',
  '--memory=256m','--memory-swap=256m','--cpus=1','--pids-limit=48','-i',image],
  {...opts,timeout:16000,stdio:['pipe','pipe','ignore']})
 const closed=new Promise(resolve=>{child.on('error',()=>resolve(false));child.once('close',code=>resolve(code===0))})
 child.stdin.on('error',()=>{})
 const send=payload=>child.stdin.write(JSON.stringify({jsonrpc:'2.0',...payload})+'\n')
 let count=0,initialized=false
 child.stdout.on('data',chunk=>{count+=chunk.length;if(count>65536)child.kill()})
 try{
  const lines=createInterface({input:child.stdout,crlfDelay:Infinity})
  send({id:1,method:'initialize',params:{protocolVersion,capabilities:{},clientInfo:{name:'LAW Freefall',version:'1.0'}}})
  for await(const line of lines){
   const msg=JSON.parse(line)
   if(msg.jsonrpc!=='2.0'||msg.error)throw Error('Protocol error')
   if(!initialized&&msg.id===1&&msg.result?.protocolVersion===protocolVersion&&msg.result.capabilities?.tools){
    initialized=true
    send({method:'notifications/initialized'})
    send({id:2,method:'tools/list',params:{}})
   }else if(!initialized&&msg.id===1)throw Error('Unsupported MCP version')
   else if(initialized&&msg.id===2){
    if(!msg.result?.tools?.some(t=>t.name==='sequentialthinking'&&t.inputSchema?.type==='object'))throw Error('Unexpected catalog')
    return {toolkit,protocolVersion,tool:'sequentialthinking',calls:0}
   }
  }
  throw Error('Server unavailable')
 }finally{
  child.stdin.end()
  if(!await closed)await cli([...args,'rm','-f',name]).catch(()=>{})
 }
}

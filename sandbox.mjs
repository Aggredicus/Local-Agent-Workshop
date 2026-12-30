// Host launcher. Stage tracked application code only, never the operator's data.
import {execFileSync} from 'node:child_process'
import {mkdtempSync,writeFileSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {localDockerHost,image} from './project.mjs'
import {checkoutEvidence,requireCleanCheckout,requireRevision,sandboxIdentity} from './sandbox-manager.mjs'

process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const mode=process.argv[2]||'up'
const size=process.argv[3]??'64'
if(!['2','4','8','16','32','64'].includes(size)||process.argv.length>4)throw Error('Choose 2, 4, 8, 16, 32 or 64 GB.')
process.env.LAW_BYTES=String(Number(size)*1000000000)
process.env.LAW_CPUS=String(size<=4?2:size<=16?4:6)
const project=size==='64'?'law-freefall':'law-freefall-'+size+'gb'
if(!['up','test','status','stop','start'].includes(mode))throw Error('Use up, test, status, stop or start.')
const run=(exe,args,live=false)=>execFileSync(exe,args,{windowsHide:true,timeout:300000,maxBuffer:16000000,
 encoding:'utf8',stdio:live?'inherit':['ignore','pipe','inherit']})?.trim()
const git=(...args)=>run('git',args)
function checkout(){
 try{return checkoutEvidence(git('rev-parse','--verify','HEAD'),git('status','--porcelain','--untracked-files=no'))}
 catch{return checkoutEvidence()}
}
const endpoint=localDockerHost(run('docker',['context','inspect','--format','{{.Endpoints.docker.Host}}']))
const docker=(args,live)=>run('docker',['--host',endpoint,...args],live)
const compose=(...args)=>docker(['compose','--project-name',project,'-f','compose.sandbox.yaml',...args],true)
if(mode==='stop'){compose('stop','law');process.exit(0)}
const expected=mode==='status'?null:requireCleanCheckout(checkout())
const verifyCheckout=()=>requireRevision(requireCleanCheckout(checkout()),expected)
const [total,cpus]=docker(['info','--format','{{.MemTotal}} {{.NCPU}}']).split(' ').map(Number)
process.env.LAW_CPUS=String(Math.min(Number(process.env.LAW_CPUS),Math.max(1,cpus-1)))
if(!(total>=Number(process.env.LAW_BYTES)))throw Error('Docker has less than '+size+' GB total memory. No settings changed.')
if(mode==='up'){
 const rev=expected
 docker(['image','inspect',image,'--format','{{.Id}}'])
 const dir=mkdtempSync(join(tmpdir(),'law-sandbox-'))
 try{
  const names=git('ls-tree','--name-only',rev).split(/\r?\n/)
  const allowed=readFileSync('Sandbox.Dockerfile.dockerignore','utf8').split(/\r?\n/).filter(x=>x.startsWith('!')).map(x=>x.slice(1))
  for(const name of names){
   if(!allowed.includes(name)&&!/^[-a-zA-Z0-9]+\.mjs$/.test(name)&&!['Sandbox.Dockerfile','Sandbox.Dockerfile.dockerignore'].includes(name))continue
   writeFileSync(join(dir,name),execFileSync('git',['show',rev+':'+name],{windowsHide:true,maxBuffer:2000000}))
  }
  const {buildSync}=await import('esbuild')
  buildSync({stdin:{contents:execFileSync('git',['show',rev+':studio.source.js'],{encoding:'utf8',windowsHide:true}),resolveDir:process.cwd()},bundle:true,minify:true,outfile:join(dir,'studio.js')})
  docker(['build','--network=none','--pull=false','--build-arg','REVISION='+rev,'-f',join(dir,'Sandbox.Dockerfile'),'-t','law-freefall-sandbox:local',dir],true)
  console.log('Built LAW sandbox at '+rev)
 }finally{rmSync(dir,{recursive:true,force:true,maxRetries:3})}
}
let startedImage
if(mode==='up'||mode==='start'){
 verifyCheckout()
 const [cached]=JSON.parse(docker(['image','inspect','law-freefall-sandbox:local']))
 requireRevision(cached?.Config?.Labels?.['org.opencontainers.image.revision'],expected)
 startedImage=cached.Id
 if(typeof startedImage!=='string'||!/^sha256:[a-f0-9]{64}$/.test(startedImage))throw Error('Cached image identity unavailable.')
 compose('up','-d','--wait','--wait-timeout','55','--pull','never','--no-build','law')
}
compose('ps','law')
const id=docker(['compose','--project-name',project,'-f','compose.sandbox.yaml','ps','-q','law'])
if(!/^[a-f0-9]{12,64}$/.test(id))throw Error('No running sandbox for '+size+' GB.')
function inspect(target){
 const [container]=JSON.parse(docker(['inspect',target]))
 const config=container.HostConfig
 if(config.Memory!==Number(process.env.LAW_BYTES)||config.MemorySwap!==config.Memory||config.NanoCpus!==Number(process.env.LAW_CPUS)*1e9||
  config.NetworkMode!=='none'||!config.ReadonlyRootfs||config.Privileged||container.Mounts.some(m=>m.Type!=='tmpfs'))
  throw Error('Container isolation or memory limits differ from the selected profile.')
 if(container.State?.Running!==true)throw Error('Sandbox is not running.')
 const identity=sandboxIdentity(container)
 if(expected)requireRevision(identity.revision,expected)
 if(startedImage&&identity.imageId!==startedImage)throw Error('Started container does not match the selected cached image.')
 return {...identity,bytes:config.Memory,cpus:config.NanoCpus/1e9}
}
const identity=inspect(id)
if(expected)verifyCheckout()
const source=checkout()
console.log(JSON.stringify({project,sizeGB:Number(size),...identity,checkout:source,current:source.clean&&source.revision===identity.revision}))
// Never resolve the compose service name again while executing a check: pin the exact container.
const execute=(...args)=>docker(['exec','-i',identity.containerId,...args],true)
execute('node','sandbox-health.mjs')
if(mode==='test'||mode==='up'){
 execute('npm','--offline','test')
 execute('node','sandbox-health.mjs')
 const after=inspect(identity.containerId)
 verifyCheckout()
 if(after.containerId!==identity.containerId||after.imageId!==identity.imageId)throw Error('Sandbox identity changed during testing.')
 console.log(JSON.stringify({schema:'law-freefall-test/v1',status:'passed',revision:expected,containerId:identity.containerId,imageId:identity.imageId,sizeGB:Number(size)}))
}


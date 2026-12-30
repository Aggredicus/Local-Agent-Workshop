// Host launcher. Stage tracked application code only, never the operator's data.
import {execFileSync} from 'node:child_process'
import {mkdtempSync,writeFileSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {localDockerHost,image} from './project.mjs'

process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const mode=process.argv[2]||'up'
if(!['up','test','status','stop','start'].includes(mode))throw Error('Use up, test, status, stop or start.')
const run=(exe,args,live=false)=>execFileSync(exe,args,{windowsHide:true,timeout:300000,maxBuffer:16000000,
 encoding:'utf8',stdio:live?'inherit':['ignore','pipe','inherit']})?.trim()
const endpoint=localDockerHost(run('docker',['context','inspect','--format','{{.Endpoints.docker.Host}}']))
const docker=(args,live)=>run('docker',['--host',endpoint,...args],live)
const compose=(...args)=>docker(['compose','--project-name','law-freefall','-f','compose.sandbox.yaml',...args],true)
if(mode==='stop'){compose('stop','law');process.exit(0)}
const total=Number(docker(['info','--format','{{.MemTotal}}']))
if(!(total>=64000000000))throw Error('Docker has less than 64 GB total memory. No settings changed.')
if(mode==='up'){
 const git=(...args)=>run('git',args)
 const rev=git('rev-parse','HEAD')
 if(git('status','--porcelain','--untracked-files=no'))throw Error('Commit tracked changes before building a revision.')
 docker(['image','inspect',image,'--format','{{.Id}}'])
 const dir=mkdtempSync(join(tmpdir(),'law-sandbox-'))
 try{
  const names=git('ls-tree','--name-only',rev).split('\n')
  const allowed=readFileSync('Sandbox.Dockerfile.dockerignore','utf8').split(/\r?\n/).filter(x=>x.startsWith('!')).map(x=>x.slice(1))
  for(const name of names){
   if(!allowed.includes(name)&&!/^[-a-zA-Z0-9]+\.mjs$/.test(name)&&!['Sandbox.Dockerfile','Sandbox.Dockerfile.dockerignore'].includes(name))continue
   writeFileSync(join(dir,name),execFileSync('git',['show',rev+':'+name],{windowsHide:true,maxBuffer:2000000}))
  }
  const {buildSync}=await import('esbuild')
  buildSync({entryPoints:['studio.source.js'],bundle:true,minify:true,outfile:join(dir,'studio.js')})
  docker(['build','--network=none','--pull=false','--build-arg','REVISION='+rev,'-f',join(dir,'Sandbox.Dockerfile'),'-t','law-freefall-sandbox:local',dir],true)
  console.log('Built LAW sandbox at '+rev)
 }finally{rmSync(dir,{recursive:true,force:true,maxRetries:3})}
}
if(mode==='up'||mode==='start')compose('up','-d','--wait','--wait-timeout','55','--pull','never','--no-build','law')
compose('ps','law')
compose('exec','-T','law','node','sandbox-health.mjs')
if(mode==='test'||mode==='up')compose('exec','-T','law','npm','--offline','test')

import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {image,testProject} from './project.mjs'

function docker(args,env){
 return execFileSync('docker',args,{env,timeout:10000,windowsHide:true,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim()
}

const fixture=`
import assert from 'node:assert/strict'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {networkInterfaces} from 'node:os'
import test from 'node:test'
test('LAW disposable sandbox',()=>{
 assert.equal(process.getuid(),1000)
 assert.equal(process.cwd(),'/work')
 assert.equal(process.env.npm_config_offline,'true')
 assert.ok(Object.values(networkInterfaces()).flat().every(address=>address.internal))
 assert.equal(existsSync('/var/run/docker.sock'),false)
 const status=readFileSync('/proc/self/status','utf8')
 assert.match(status,/^CapEff:\\s+0+$/m)
 assert.match(status,/^NoNewPrivs:\\s+1$/m)
 const mounts=readFileSync('/proc/mounts','utf8').split('\\n').map(row=>row.split(' '))
 assert.ok(mounts.find(row=>row[1]==='/')[3].split(',').includes('ro'))
 for(const path of ['/work','/tmp']){
  const mount=mounts.find(row=>row[1]===path)
  assert.equal(mount[2],'tmpfs')
  for(const flag of ['noexec','nosuid','nodev'])assert.ok(mount[3].split(',').includes(flag))
  writeFileSync(path+'/law-sentinel','temporary',{flag:'wx'})
 }
 console.log('LAW_ISOLATED',process.version)
 if(existsSync('fail.txt'))assert.fail('LAW_EXPECTED_FAILURE')
})
`

export async function readiness(cli=docker,run=testProject){
 let stage='Docker CLI or context unavailable'
 let config
 try{
  const host=cli(['context','inspect','--format','{{.Endpoints.docker.Host}}'],process.env)
  stage='select a local Docker Desktop Linux pipe or Unix socket'
  if(!['npipe:////./pipe/dockerDesktopLinuxEngine','npipe:////./pipe/docker_engine'].includes(host)
     && !/^unix:\/\/\/(?!\/).+/.test(host))throw Error()
  // Freeze the endpoint and exclude inherited registry, proxy and TLS configuration.
  config=mkdtempSync(join(tmpdir(),'law-docker-'))
  const env={PATH:process.env.PATH,SystemRoot:process.env.SystemRoot,TEMP:tmpdir(),DOCKER_HOST:host,DOCKER_CONFIG:config}
  stage='local engine unavailable or not in Linux mode'
  if(cli(['version','--format','{{.Server.Os}}'],env)!=='linux')throw Error()
  stage='cached Linux image missing or unreadable: '+image
  const info=JSON.parse(cli(['image','inspect','--format','{{json .}}',image],env))
  if(info.Os!=='linux'||!info.RepoDigests?.includes(image))throw Error()
  const evidence={image,platform:info.Os+'/'+info.Architecture,removed:[]}
  for(const fail of [true,false]){
   let name
   stage=fail?'expected failure probe':'fresh sandbox probe'
   try{
    const files={'test.mjs':fixture}
    if(fail)files['fail.txt']='intentional'
    const result=await run(files,'node --test',undefined,{env,onName:value=>{name=value}})
    const version=result.log.match(/LAW_ISOLATED (v[\d.]+)/)?.[1]
    if(!name||!version||result.passed!==!fail||fail&&!result.log.includes('LAW_EXPECTED_FAILURE'))throw Error()
    evidence.node=version
   }finally{
    if(name){
     const previous=stage
     stage='could not confirm removal of '+name
     if(cli(['ps','-aq','--filter','name=^/'+name+'$'],env))throw Error()
     evidence.removed.push(name)
     stage=previous
    }
   }
  }
  return evidence
 }catch{
  throw Error(stage)
 }finally{
  if(config)rmSync(config,{recursive:true,force:true,maxRetries:3})
 }
}

if(import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
  console.log(JSON.stringify({status:'ready',...await readiness()}))
 }catch(error){
  console.error(JSON.stringify({status:'failed',reason:error.message}))
  process.exitCode=1
 }
}

import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {test} from 'node:test'
import {readiness} from './docker-readiness.mjs'
import {image} from './project.mjs'

for(const [fault,reason] of [
 ['cli',/CLI/],['remote',/local Docker/],['daemon',/engine/],['windows',/Linux mode/],
 ['missing',/cached/],['different',/cached/],['false positive',/expected failure/],
 ['wrong failure',/expected failure/],['leak',/removal/],['error',/expected failure/]
]){
 test(fault,async()=>{
  const host='unix:///var/run/docker.sock'
  let config,runs=0,checks=0
  function cli(args,env){
   if(args[0]==='context'){
    if(fault==='cli')throw Error('unavailable')
    return fault==='remote'?'ssh://example.invalid':host
   }
   config=env.DOCKER_CONFIG
   if(args[0]==='version'){
    if(fault==='daemon')throw Error('unavailable')
    return fault==='windows'?'windows':'linux'
   }
   if(args[0]==='image'){
    if(fault==='missing')throw Error('absent')
    return JSON.stringify({Os:'linux',Architecture:'amd64',RepoDigests:[fault==='different'?'other':image]})
   }
   if(args[0]==='ps'&&args.at(-1)==='name=^/law-check-test$')checks++
   return fault==='leak'?'remaining-id':''
  }
  async function run(files,profile,signal,{env,onName}){
   runs++
   onName('law-check-test')
   if(fault==='error')throw Error('runner failed')
   return {passed:fault==='false positive',log:'LAW_ISOLATED v22.0.0 '+(fault==='wrong failure'?'unexpected':'LAW_EXPECTED_FAILURE')}
  }
  await assert.rejects(readiness(cli,run),reason)
  const expected=['false positive','wrong failure','leak','error'].includes(fault)?1:0
  assert.equal(runs,expected)
  assert.equal(checks,expected)
  if(config)assert.equal(existsSync(config),false)
 })
}

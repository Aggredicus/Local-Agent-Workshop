// F02 pilot: explicit, fixture-only native observation. No long-lived session or action grant.
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {childEnv} from './operator.mjs'

const roles={title:'edit',preview:'button',status:'text'}
const keys=(value,list)=>!!value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===list.length&&list.every(k=>Object.hasOwn(value,k))

export function validateObservation(value){
 if(!keys(value,['schema','mode','target','identity','controls','guards','fixtureClosed'])||
    value.schema!=='law-freefall-native-observation/v1'||value.mode!=='read-only'||value.target!=='owned-fixture'||value.fixtureClosed!==true)
  throw Error('Invalid read-only fixture evidence')
 const {identity,controls,guards}=value
 if(!keys(identity,['pid','handle','nonce'])||!Number.isSafeInteger(identity.pid)||identity.pid<=0||identity.pid>0xffffffff||
    typeof identity.handle!=='string'||!/^[1-9][0-9]{0,19}$/.test(identity.handle)||BigInt(identity.handle)>0xffffffffffffffffn||
    typeof identity.nonce!=='string'||!/^[a-f0-9]{32}$/.test(identity.nonce))throw Error('Invalid fixture identity')
 if(!keys(guards,['wrongPidRejected','wrongNonceRejected','zeroHandleRejected','identityRechecked'])||!Object.values(guards).every(x=>x===true))
  throw Error('Fixture identity isolation not verified')
 if(!Array.isArray(controls)||controls.length!==3||new Set(controls.map(c=>c?.id)).size!==3||controls.some(c=>
    !keys(c,['id','role','enabled','focused','visible'])||!Object.hasOwn(roles,c.id)||roles[c.id]!==c.role||
    ['enabled','focused','visible'].some(k=>typeof c[k]!=='boolean')))
  throw Error('Fixture accessibility data incomplete or invalid')
 return structuredClone(value)
}

// Explicit test entry point only. No arbitrary window, process, command, or path arguments.
export async function observeOwnedFixture(){
 if(process.platform!=='win32'||!process.env.SystemRoot)throw Error('Native fixture observation requires Windows Desktop.')
 const exe=join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe')
 const script=fileURLToPath(new URL('freefall-observe.ps1',import.meta.url))
 const {stdout}=await promisify(execFile)(exe,['-NoProfile','-NonInteractive','-STA','-File',script],{
  env:childEnv(),windowsHide:true,timeout:35000,maxBuffer:32000,encoding:'utf8'
 })
 return validateObservation(JSON.parse(stdout.trim()))
}

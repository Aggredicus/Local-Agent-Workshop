import assert from 'node:assert/strict'
import {validateObservation,observeOwnedFixture} from './freefall-observer.mjs'

const good={schema:'law-freefall-native-observation/v1',mode:'read-only',target:'owned-fixture',
 identity:{pid:123,handle:'1234',nonce:'a'.repeat(32)},
 controls:[{id:'title',role:'edit',enabled:true,focused:false,visible:true},{id:'preview',role:'button',enabled:false,focused:false,visible:true},{id:'status',role:'text',enabled:true,focused:false,visible:true}],
 guards:{wrongPidRejected:true,wrongNonceRejected:true,zeroHandleRejected:true,identityRechecked:true},fixtureClosed:true}
const result=validateObservation(good)
assert.deepEqual(result,good)
assert.notEqual(result,good)
for(const bad of [{mode:'input'},{target:'desktop'},{fixtureClosed:false},{action:'click'},
 {identity:{...good.identity,handle:'0'}},{identity:{...good.identity,nonce:'unknown'}},
 {guards:{...good.guards,wrongPidRejected:false}},{controls:good.controls.slice(0,2)},
 {controls:[good.controls[0],good.controls[0],good.controls[2]]},
 {controls:[{...good.controls[0],value:'private text'},...good.controls.slice(1)]},
 {controls:[{...good.controls[0],role:'password'},...good.controls.slice(1)]}])
 assert.throws(()=>validateObservation({...good,...bad}),/Invalid|not verified|incomplete/)
console.log('Freefall F02 observation contract: exact scope, identity guards, cleanup and minimized controls passed.')
if(process.argv[2]==='--native'){
 assert.equal(process.platform,'win32','Native check must run on Windows.')
 const actual=await observeOwnedFixture()
 assert.equal(actual.controls.find(c=>c.id==='preview').enabled,false)
 assert.equal(actual.controls.find(c=>c.id==='title').role,'edit')
 console.log('Freefall native read-only owned fixture observed, three identity rejections verified, fixture closed.')
}else if(process.argv.length!==2)throw Error('Use --native only for explicit Windows fixture validation.')

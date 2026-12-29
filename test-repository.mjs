import {permitted,trustPublic,childEnv} from './operator.mjs'
import assert from 'node:assert/strict'
import {validate,createPatch,snapshot} from './repository.mjs'
const q={repo:'Aggredicus/Local-Agent-Workshop',branch:'law-next',path:'src/example.mjs',text:'export const total = 1\n'}
validate(q)
for(const v of [{repo:'other/repo'},{branch:'../main'},{path:'../outside.js'},{path:'.env'},{path:'src/secret.json'},{path:'src/.git/config.js'},{path:'src/con.js'},{path:'src/example.js:other.js'}])assert.throws(()=>validate({...q,...v}))
process.env.LAW_FAKE_SECRET='must not propagate'
assert.equal(childEnv().LAW_FAKE_SECRET,undefined)
delete process.env.LAW_FAKE_SECRET
assert.equal(permitted('new-owner/project'),false)
assert.throws(()=>trustPublic('bad-owner/../project'))
trustPublic('new-owner/project')
validate({...q,repo:'new-owner/project'})
assert.equal(permitted('new-owner/other'),false)
assert.match(createPatch(q,{before:'1',after:'2'}),/\+export const total = 2/)
assert.throws(()=>createPatch(q,{before:'1',after:'1'}))
assert.throws(()=>createPatch(q,{before:'absent',after:'2'}))
assert.throws(()=>createPatch(q,{before:'t',after:'2'}))
assert.throws(()=>createPatch(q,{before:'1',after:'('}))
const old=globalThis.fetch
try{
 globalThis.fetch=async()=>Response.json({object:{sha:'a'.repeat(40)}})
 await assert.rejects(snapshot({...q,base:'b'.repeat(40)}),/Branch moved/)
}finally{globalThis.fetch=old}
console.log('Repository validation, isolated patch, syntax and stale-base checks passed')

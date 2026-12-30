import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {files,verifyRelease,digestInput} from './freefall-prepare.mjs'
const sha=b=>createHash('sha256').update(b).digest('hex')
function archive(names){
 const parts=names.map(name=>{const n=Buffer.from(name),payload=Buffer.from('content:'+name),h=Buffer.alloc(30);h.writeUInt32LE(0x04034b50);h.writeUInt32LE(payload.length,18);h.writeUInt32LE(payload.length,22);h.writeUInt16LE(n.length,26);return Buffer.concat([h,n,payload])})
 const end=Buffer.alloc(4);end.writeUInt32LE(0x02014b50);return Buffer.concat([...parts,end])
}
const zip=archive(files),read=name=>Buffer.from('content:'+name)
assert.equal(verifyRelease(zip,sha(zip),read),files.length)
assert.equal(digestInput(sha(zip)+'  freefall-desktop.zip'),sha(zip))
assert.throws(()=>verifyRelease(zip,'0'.repeat(64),read),/SHA-256 mismatch/)
assert.throws(()=>verifyRelease(zip,sha(zip),()=>Buffer.from('changed')),/Extracted file/)
const extra=archive([...files,'../unexpected.ps1'])
assert.throws(()=>verifyRelease(extra,sha(extra),read),/Unexpected/)
const missing=archive(files.slice(1))
assert.throws(()=>verifyRelease(missing,sha(missing),read),/Incomplete/)
console.log('Freefall preparation: trusted ZIP digest, exact file payloads, changed files, unexpected paths and incomplete release rejected.')

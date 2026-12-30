import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {networkInterfaces} from 'node:os'

assert.equal(process.getuid(),1000)
assert.ok(Object.values(networkInterfaces()).flat().every(a=>a.internal))
assert.equal(existsSync('/var/run/docker.sock'),false)
const memory=readFileSync('/sys/fs/cgroup/memory.max','utf8').trim()
assert.equal(memory,'64000000000')
const status=readFileSync('/proc/self/status','utf8')
assert.match(status,/^CapEff:\s+0+$/m)
assert.match(status,/^NoNewPrivs:\s+1$/m)
assert.match(readFileSync('/proc/mounts','utf8'),/^\S+ \/ \S+ ro,/m)
async function get(path){
 const r=await fetch('http://127.0.0.1:17461/'+path,{redirect:'error',signal:AbortSignal.timeout(2500),headers:{'X-Forge':'1'}})
 assert.equal(r.status,200)
 return r
}
const info=await (await get('version')).json()
assert.equal(info.app,'Local Agent Workshop')
assert.equal(info.version,JSON.parse(readFileSync('package.json')).version)
assert.match(await (await get('')).text(),/Freefall/)
assert.equal((await (await get('state')).json()).ollamaOnline,false)
console.log(JSON.stringify({version:info.version,memoryBytes:Number(memory),network:'loopback only',worker:'ready'}))

import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {existsSync,readFileSync} from 'node:fs'
import {networkInterfaces} from 'node:os'

assert.equal(process.getuid(),1000)
assert.ok(Object.values(networkInterfaces()).flat().every(a=>a.internal))
assert.equal(existsSync('/var/run/docker.sock'),false)
const memory=readFileSync('/sys/fs/cgroup/memory.max','utf8').trim()
assert.ok(['2','4','8','16','32','64'].map(n=>n+'000000000').includes(process.env.LAW_BYTES))
// Linux accounts for whole pages. Docker retains the exact requested bytes.
const page=Number(execFileSync('getconf',['PAGESIZE'],{encoding:'utf8'}))
assert.ok(Number.isSafeInteger(page)&&page>0&&page<=65536)
assert.equal(Number(memory),Math.floor(Number(process.env.LAW_BYTES)/page)*page)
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
const counter=name=>Number(readFileSync('/sys/fs/cgroup/'+name,'utf8').trim())
assert.equal(counter('memory.swap.max'),0)
const oomKills=Number(readFileSync('/sys/fs/cgroup/memory.events','utf8').match(/^oom_kill (\d+)$/m)?.[1])
assert.equal(oomKills,0)
console.log(JSON.stringify({version:info.version,memoryBytes:Number(memory),peakBytes:counter('memory.peak'),
 network:'loopback only',swapBytes:0,oomKills,worker:'ready'}))

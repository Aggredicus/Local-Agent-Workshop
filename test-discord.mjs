import assert from 'node:assert/strict'
import {commands} from './discord.mjs'
const calls=[]
const owner='123456789012345678'
const handle=commands(owner,async(path,data)=>{
 calls.push({path,data})
 return {paused:data?.pause,streams:[],jobs:[{status:'Queued',title:'sensitive project'}],saved:true}
},()=>60000)
let seq=100000000000000000n
const dm=(content,extra={})=>({author:{id:owner},type:0,channel_id:owner,id:String(++seq),content,timestamp:new Date(60000).toISOString(),...extra})
for(const extra of [{guild_id:owner},{author:{id:'another'}},{author:{id:owner,bot:true}},{timestamp:new Date(1).toISOString()},{type:1}]){
 assert.equal(await handle(dm('!law resume',extra)),undefined)
}
await handle(dm('!law publish'))
await handle(dm('!law draft token=abcdefghijklmno'))
assert.equal(calls.length,0)
const message=dm('!law draft Improve the keyboard UX')
assert.match(await handle(message),/local review/)
assert.equal(await handle(message),undefined)
assert.deepEqual(calls[0],{path:'inbox',data:{id:message.id,prompt:'Improve the keyboard UX'}})
assert.equal((await handle(dm('!law status'))).includes('sensitive'),false)
await handle(dm('!law pause'))
await handle(dm('!law resume'))
assert.deepEqual(calls.slice(2),[{path:'pause',data:{pause:true}},{path:'pause',data:{pause:false}}])
console.log('Discord DM filtering, replay, draft-only submission and limited status passed')

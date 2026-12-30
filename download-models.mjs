import {statfsSync,writeFileSync,renameSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {setTimeout as sleep} from 'node:timers/promises'
const dir=join(process.env.LOCALAPPDATA,'ForgeDesk')
mkdirSync(dir,{recursive:true})
const file=join(dir,'downloads.json'),api='http://127.0.0.1:11434/api/'
const items=[['qwen2.5-coder:7b',4.7],['qwen3-coder:30b',19],['gpt-oss:20b',14],['llama3.2:3b',2],['devstral:24b',14],['gemma3:4b',3.4],['qwen2.5vl:7b',6],['codegemma:7b',5],['deepseek-r1:32b',20],['gpt-oss:120b',65]].map(([name,gb])=>({name,gb,status:'Waiting'}))
let last=0
function save(force=true){
 if(!force&&Date.now()-last<1000)return
 last=Date.now()
 writeFileSync(file+'.tmp',JSON.stringify({pid:process.pid,updated:last,items}))
 renameSync(file+'.tmp',file)
}
async function has(m){
 const tags=await (await fetch(api+'tags',{redirect:'error',signal:AbortSignal.timeout(10000)})).json()
 return tags.models.some(t=>t.name===m&&t.size>100000000&&!t.remote_model)
}
for(const item of items){
 for(let retry=0;retry<2;retry++){
 try{
 if(await has(item.name)){item.status='Installed';save();break}
 const stat=statfsSync(process.env.OLLAMA_MODELS||dir)
 if(stat.bavail*stat.bsize<(item.gb*1.1+40)*1e9)throw Error('Insufficient free space')
 item.status='Connecting';save()
 const r=await fetch(api+'pull',{redirect:'error',method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model:item.name,stream:true}),signal:AbortSignal.timeout(12*3600000)})
 if(!r.ok)throw Error('HTTP '+r.status)
 let buf=''
 for await(const part of r.body.pipeThrough(new TextDecoderStream())){
 const lines=(buf+part).split('\n');buf=lines.pop()
 for(const line of lines){
 if(!line.trim())continue
 const row=JSON.parse(line)
 if(row.error)throw Error(row.error)
 item.status=row.status+(row.total?' · '+Math.floor((row.completed||0)/row.total*100)+'% of layer':'')
 save(false)
 }
 }
 if(!await has(item.name))throw Error('Model missing from local list')
 item.status='Installed';save();break
 }catch(e){item.status=(retry?'Failed: ':'Retrying: ')+e.message.slice(0,220);save();if(!retry)await sleep(5000)}
 }
}

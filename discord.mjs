// Optional foreground bridge. No Docker, shell, repository or approval commands.
import {pathToFileURL} from 'node:url'
import {hasSecret} from './operator.mjs'

const snowflake=id=>typeof id==='string'&&/^\d{16,21}$/.test(id)
export function commands(owner,call,now=Date.now){
 if(!snowflake(owner))throw Error('Set the numeric Discord user ID of the operator.')
 let last=0n
 return async message=>{
  const {author,id,channel_id,content,timestamp}=message
  if(author?.id!==owner||author.bot||message.guild_id!=null||message.webhook_id||message.type!==0||
     !snowflake(id)||!snowflake(channel_id)||typeof content!=='string'||BigInt(id)<=last||
     !(Math.abs(now()-Date.parse(timestamp))<30000))return
  last=BigInt(id)
  if(content==='!law status'){
   const r=await call('state')
   return 'Freefall '+(r.paused?'paused':'ready')+' · '+r.streams.length+' running · '+r.jobs.filter(j=>j.status==='Queued').length+' queued'
  }
  if(content==='!law pause'||content==='!law resume'){
   const r=await call('pause',{pause:content==='!law pause'})
   return r.paused?'Queue paused. Active work continues.':'Queue resumed.'
  }
  if(content.startsWith('!law draft ')){
   const prompt=content.slice(11).trim()
   if(!prompt||prompt.length>1800||hasSecret(prompt)||/\b(?:token|secret|password)\s*[:=]/i.test(prompt))return 'Draft rejected. Check length and remove secrets.'
   const r=await call('inbox',{id,prompt})
   return r.saved?'Saved for local review. No task started.':'Already received.'
  }
  if(content.startsWith('!law'))return 'Use !law status, !law pause, !law resume or !law draft <text>.'
 }
}

async function main(){
 const token=process.env.LAW_BOT_TOKEN,owner=process.env.LAW_DISCORD_USER
 delete process.env.LAW_BOT_TOKEN
 if(!token||!snowflake(owner))throw Error('Configure the bot locally.')
 const request=async(path,data)=>{
  const r=await fetch('http://127.0.0.1:17463/'+path,{headers:{'X-Forge':'1'},redirect:'error',
   signal:AbortSignal.timeout(8000),...(data?{method:'POST',body:JSON.stringify(data)}:{})})
  if(!r.ok)throw Error('Local request failed.')
  return r.json()
 }
 const info=await request('version')
 if(!info.freefall||!info.preview||!info.session)throw Error('Start Freefall first.')
 const handle=commands(owner,async(path,data)=>{
  if((await request('version')).session!==info.session)throw Error('Session changed.')
  return request(path,data?{...data,session:info.session}:undefined)
 })
 const socket=new WebSocket('wss://gateway.discord.gg/?v=10&encoding=json')
 let seq=null,timer,waiting=false,ready=false,busy=false
 const send=(op,d)=>socket.send(JSON.stringify({op,d}))
 const beat=()=>{waiting=true;send(1,seq)}
 socket.onmessage=async event=>{
  try{
   const {op,d,s,t}=JSON.parse(event.data)
   if(s!=null)seq=s
   if(op===10){
    const interval=d.heartbeat_interval
    const pulse=()=>{
     if(waiting)return socket.close()
     beat()
     timer=setTimeout(pulse,interval)
    }
    timer=setTimeout(pulse,Math.random()*interval)
    send(2,{token,intents:1<<12,properties:{os:process.platform,browser:'LAW',device:'LAW'}})
   }else if(op===11)waiting=false
   else if(op===1)beat()
   else if(op===7||op===9)socket.close()
   else if(op===0&&t==='READY'){ready=true;console.log('Freefall DM bridge ready. Ctrl+C disconnects.')}
   else if(op===0&&t==='MESSAGE_CREATE'&&ready&&!busy){
    busy=true
    try{
     const content=await handle(d)
     if(!content)return
     const r=await fetch('https://discord.com/api/v10/channels/'+d.channel_id+'/messages',{
      method:'POST',redirect:'error',signal:AbortSignal.timeout(10000),
      headers:{Authorization:'Bot '+token,'Content-Type':'application/json'},
      body:JSON.stringify({content,allowed_mentions:{parse:[]}})
     })
     if(!r.ok)console.error('Reply unavailable. Check local state before repeating a command.')
    }finally{busy=false}
   }
  }catch{console.error('Bridge request failed. Check Freefall locally before retrying.')}
 }
 socket.onclose=()=>{clearTimeout(timer);console.log('Discord disconnected. Restart the bridge to reconnect.')}
 socket.onerror=()=>{clearTimeout(timer);console.error('Discord connection failed.')}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(()=>{
 console.error('Bridge not started. Check Freefall, your operator ID and local bot configuration.')
 process.exitCode=1
})

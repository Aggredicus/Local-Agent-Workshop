const get=id=>document.getElementById(id)
let task,pairedCode,epoch=0
function resetPairing(){
 epoch++
 task=pairedCode=null
 get('stop').hidden=true
 get('stop').disabled=get('status').disabled=false
 get('result').textContent=get('code').value?'Check status to confirm this code.':'Waiting for a code'
}
function clearPhone(){
 get('code').value=''
 resetPairing()
}
get('clear').onclick=clearPhone
get('code').oninput=resetPairing
window.addEventListener('pagehide',clearPhone)
async function send(action){
 const token=get('code').value
 if(get('status').disabled)return
 if(action==='cancel'){
  if(!task||token!==pairedCode||get('stop').hidden)return resetPairing()
  if(!confirm('Cancel task #'+task+' on your PC?'))return
 }
 const turn=++epoch
 get('stop').disabled=get('status').disabled=true
 get('result').textContent=action==='cancel'?'Requesting cancellation…':'Checking status…'
 try{
  const response=await fetch('/supervise',{
   method:'POST',redirect:'error',credentials:'omit',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({token,action,request:crypto.randomUUID(),at:Date.now()}),signal:AbortSignal.timeout(8000)
  })
  if(!response.ok)throw Error()
  const result=await response.json()
  if(turn!==epoch)return
  if(token!==get('code').value)return resetPairing()
  task=result.task
  pairedCode=token
  get('result').textContent='Task #'+task+' · '+result.status
  get('stop').hidden=!['Planned','Running','Queued'].includes(result.status)
 }catch{
  if(turn===epoch){
   task=pairedCode=null
   get('stop').hidden=true
   get('result').textContent='No confirmation. Check the code, connection and device clock, then check status again.'
  }
 }finally{
  if(turn===epoch)setTimeout(()=>{
   if(turn===epoch)get('stop').disabled=get('status').disabled=false
  },1100)
 }
}
get('status').onclick=()=>send('status')
get('stop').onclick=()=>send('cancel')

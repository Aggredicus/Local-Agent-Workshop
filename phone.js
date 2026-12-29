const get=id=>document.getElementById(id)
let task,epoch=0
function clearPhone(){
 epoch++;task=null;get('stop').hidden=true;get('code').value='';get('result').textContent='Waiting for a code'
}
get('clear').onclick=clearPhone
get('code').oninput=()=>{epoch++;task=null;get('stop').hidden=true}
window.addEventListener('pagehide',clearPhone)
async function send(action){
 if(action==='cancel'&&(!task||!confirm('Cancel task #'+task+' on your PC?')))return
 const turn=++epoch
 get('stop').disabled=get('status').disabled=true
 try{
  const response=await fetch('/supervise',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:get('code').value,action,request:crypto.randomUUID(),at:Date.now()}),signal:AbortSignal.timeout(8000)})
  if(!response.ok)throw Error()
  const result=await response.json()
  if(turn!==epoch)return
  task=result.task
  get('result').textContent='Task #'+task+' · '+result.status
  get('stop').hidden=!['Planned','Running','Queued'].includes(result.status)
 }catch{
  if(turn===epoch){
   get('stop').hidden=true
   get('result').textContent='No confirmation. Check the code, connection and device clock, then check status again.'
  }
 }finally{setTimeout(()=>{get('stop').disabled=get('status').disabled=false},1100)}
}
get('status').onclick=()=>send('status')
get('stop').onclick=()=>send('cancel')

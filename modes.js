'use strict'
const $=id=>document.getElementById(id)
const demo=document.documentElement.hasAttribute('data-demo')
const paths={
 "chat": "M21 11.5a9 9 0 0 1-9 9H4l1.7-4A9 9 0 1 1 21 11.5Z M8 10h8M8 14h5",
 "studio": "M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5m-9 5v10",
 "computer": "M3 4h18v13H3zM12 17v3M7 21h10",
 "swarm": "M12 2a3 3 0 1 0 .01 0M5 15a3 3 0 1 0 .01 0M19 15a3 3 0 1 0 .01 0M10.5 8 6 15m7.5-7 4.5 7M8 18h8",
 "up": "M12 20V4M5 11l7-7 7 7",
 "clock": "M4 6a9 9 0 1 1-1 9M4 2v5h5M12 7v6l4 2",
 "plus": "M12 5v14M5 12h14",
 "code": "M7 7 2 12l5 5m10-10 5 5-5 5M14 4l-4 16",
 "list": "m3 6 2 2 4-4m3 2h9m-18 7 2 2 4-4m3 2h9M3 20h18",
 "branch": "M6 3v12m0 0a3 3 0 1 0 .1 0M18 3a3 3 0 1 0 .1 0M6 15c0-6 12 0 12-6",
 "menu": "M3 7h18M3 12h18M3 17h18",
 "x": "M5 5l14 14M19 5 5 19",
 "download": "M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"
}
const make=(tag,text)=>{
 const el=document.createElement(tag)
 if(text!=null)el.textContent=text
 return el
}
for(const el of document.querySelectorAll('[data-i]')){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 const path=document.createElementNS(svg.namespaceURI,'path')
 path.setAttribute('d',paths[el.dataset.i])
 svg.setAttribute('viewBox','0 0 24 24')
 svg.setAttribute('aria-hidden','true')
 svg.append(path)
 el.prepend(svg)
}
function warn(err){
 $('error').hidden=false
 $('error').firstElementChild.textContent=err.message||String(err)
}
$('error').lastElementChild.onclick=()=>$('error').hidden=true
function remember(key,value){
 try{sessionStorage.setItem('workshop.'+key,JSON.stringify(value))}catch{/* Keep this session usable. */}
}
function read(key){
 try{return JSON.parse(sessionStorage.getItem('workshop.'+key))}catch{return null}
}
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
$('reduce').checked=read('reduce')===true
$('reduce').onchange=()=>remember('reduce',$('reduce').checked)
const veil=document.querySelector('.veil')
// Six circles touch at the center. Their intersection traces the same
// sixfold geometry seen in the mark while the workspace changes depth.
const petals=Array.from({length:6},(_,i)=>{
 const ring=make('i')
 veil.append(ring)
 return {ring,angle:i*60}
})
const routes=['chat','studio','computer','swarm']
let current,transition=0
async function switchMode(){
 const name=routes.includes(location.hash.slice(1))?location.hash.slice(1):'chat'
 const serial=++transition
 const duration=parseInt(getComputedStyle(document.documentElement).getPropertyValue('--shift'),10)
 const animate=current&&name!==current&&!reduce.matches&&!$('reduce').checked
 const previous=current&&$(current)
 for(const el of [previous,...veil.children])el?.getAnimations().forEach(a=>a.cancel())
 veil.style.visibility='hidden'
 for(const a of document.querySelectorAll('nav a')){
  if(a.hash==='#'+name)a.setAttribute('aria-current','page')
  else a.removeAttribute('aria-current')
 }
 if(animate){
  const dir=routes.indexOf(name)>routes.indexOf(current)?1:-1
  veil.style.visibility='visible'
  for(const {ring,angle} of petals){
   const turn='rotate('+angle+'deg) '
   ring.animate([
    {opacity:0,transform:turn+'translateX(120%) translateZ(90px)'},
    {opacity:.46,transform:turn+'translateX(50%)',offset:.42},
    {opacity:0,transform:turn+'translateX(19.1%) translateZ(-340px)'}
   ],{duration,easing:'cubic-bezier(.36,0,.26,1)'})
  }
  const bloom=veil.firstElementChild.animate([
   {opacity:0,transform:'translateZ(-500px) rotateX(50deg) scale(.382)'},
   {opacity:.32,transform:'rotateX(18deg) rotate('+dir*30+'deg)',offset:.42},
   {opacity:0,transform:'translateZ(180px) rotate('+dir*60+'deg) scale(1.618)'}
  ],{duration,easing:'ease-in-out'})
  bloom.onfinish=()=>{if(transition===serial)veil.style.visibility='hidden'}
  await previous.animate([{opacity:1},{opacity:0,transform:'translateZ(-200px) rotateY('+dir*9+'deg)'}],{duration:duration*.38,easing:'ease-in'}).finished.catch(()=>{})
  if(serial!==transition)return
 }
 current=name
 for(const id of routes)$(id).hidden=id!==name
 const frame=document.querySelector('iframe')
 if(name==='studio'&&!frame.hasAttribute('src'))frame.src=demo?'./studio-demo/index.html#embedded':'/canvas.html'
 if(animate)$(name).animate([{opacity:0,transform:'translateZ(-150px) rotateX(7deg)'},{opacity:1,transform:'none'}],{duration:duration*.62,easing:'ease-out'})
 window.scrollTo(0,0)
 document.title=document.querySelector('nav [aria-current]').textContent+' · Local Agent Workshop'
}
window.addEventListener('hashchange',switchMode)
switchMode()
function openDialog(history){
 $('heading').textContent=history?'Chat history':'Workshop'
 $('findChat').hidden=$('recent').hidden=!history
 $('findChat').value=''
 $('links').hidden=history
 $('drawer').showModal()
}
$('drawer').querySelector('button').onclick=()=>$('drawer').close()
for(const link of $('links').querySelectorAll('a'))link.onclick=()=>$('drawer').close()
$('more').onclick=()=>openDialog(false)
$('compactWindow').onclick=()=>{
 $('drawer').close()
 window.open('/modes.html#chat'+(selected?'-'+selected.id:''),'_blank','popup,noopener,width=420,height=680')
}
$('drawer').addEventListener('click',e=>{if(e.target===$('drawer')&&!e.target.matches(':hover'))$('drawer').close()})
async function api(path,body){
 if(demo)throw Error('Local worker required.')
 const res=await fetch('/'+path,{headers:{'X-Forge':'1'},redirect:'error',signal:AbortSignal.timeout(20000),
  ...(body?{method:'POST',body:JSON.stringify(body)}:{})})
 const data=await res.json()
 if(!res.ok)throw Error(data.error||'Worker unavailable.')
 return data
}
function answer(el,text){
 // Model output stays text, even in code blocks.
 el.replaceChildren()
 text.split('```').forEach((part,i)=>{
  if(i%2===0){
   for(const [j,fragment] of part.split('**').entries())el.append(j%2?make('strong',fragment):document.createTextNode(fragment))
  }else{
   const code=part.replace(/^[\w.+-]*\n/,'')
   const pre=make('pre'),copy=make('button','Copy code')
   copy.type='button'
   copy.onclick=async()=>{
    try{await navigator.clipboard.writeText(code);copy.textContent='Copied'}catch{warn('Select the code to copy it manually.')}
   }
   pre.append(copy,make('code',code))
   el.append(pre)
  }
 })
}
const examples=[
 'Start with one screen. Let people create a note, edit it, and find it after reopening the app.\n\n**First milestone**\nSave a title and body locally. Close the tab, open it again and check that the text survives. Add search once that works.',
 'A Set keeps the first occurrence of each tag.\n\n```js\nconst uniqueTags = tags => [...new Set(tags)]\n```\nTry it with ["ux", "bug", "ux"]. The result is ["ux", "bug"].',
 'The fallback replaces 0 with 10. If zero is a valid limit, use nullish coalescing.\n\n```js\nconst limit = input ?? 10\n```\nTest 0, undefined and a positive number.'
]
const samples=[
 'Check whether notes need to survive a refresh. A single local document is enough for the first demo.',
 'Build a title field, a text area and a Save button. Store one JSON record and restore it on open.',
 'Test a blank title, non-Latin text, a reload and unavailable storage. Only show Saved after the write succeeds.'
]
let jobs=[],available=false,selected=null,submitting=false,loading=false
const busy=j=>j&&['Running','Queued'].includes(j.status)
const starters=[...document.querySelectorAll('[data-example]')]
const draftKey=()=> 'draft.'+(selected?.id||0)
function saveDraft(){if(!demo)remember(draftKey(),$('message').value)}
$('message').oninput=saveDraft
function restoreDraft(){
 const draft=!demo&&read(draftKey())
 $('message').value=typeof draft==='string'?draft:''
}
const chatLog=$('log')
function checkScroll(){
 $('latest').hidden=chatLog.hidden||chatLog.scrollHeight-chatLog.clientHeight-chatLog.scrollTop<70
}
chatLog.onscroll=checkScroll
$('latest').onclick=()=>{chatLog.scrollTop=chatLog.scrollHeight;chatLog.focus();checkScroll()}
const clock=new Intl.DateTimeFormat(undefined,{hour:'numeric',minute:'2-digit',second:'2-digit'})
function timeLabel(ms){
 const date=new Date(ms),el=make('time',clock.format(date))
 el.dateTime=date.toISOString()
 el.title=date.toLocaleString()
 return el
}
function renderChat(){
 const log=$('log')
 const follow=log.scrollHeight-log.scrollTop-log.clientHeight<68||log.dataset.id!==String(selected?.id)
 const offset=log.scrollTop
 $('welcome').hidden=!!selected
 $('chat').classList.toggle('thread',!!selected)
 log.hidden=!selected
 $('message').placeholder=selected?'Write a follow-up…':'Ask anything…'
 $('message').setAttribute('aria-label',selected?'Follow-up message':'Message')
 log.dataset.id=selected?.id
 log.replaceChildren()
 if(selected){
  for(const t of [...(selected.context||[]),selected]){
   const article=make('article'),reply=make('div')
   reply.className='answer'
   const question=make('div',t.prompt)
   question.className='question'
   const state=t.status&&t.status!=='Done'?' · '+t.status:''
   const meta=make('small',(demo?'Sample reply':t.model||'Workshop')+state)
   if(t.due)meta.append(' · ',timeLabel(t.due))
   if(t!==selected&&t.id&&!demo){
    const branch=make('button','Reply from here')
    branch.onclick=()=>selectChat(t.id).then(()=>$('message').focus()).catch(warn)
    meta.append(branch)
   }
   article.append(question,meta,reply)
   answer(reply,t.answer||t.result||(busy(t)?'Waiting for a response…':t.status))
   if(t.status==='Failed'||t.status==='Cancelled'){
    const retry=make('button','Edit and retry')
    retry.onclick=async()=>{
     const prompt=t.prompt
     await selectChat(t.parent)
     $('message').value=prompt;saveDraft();$('message').focus()
    }
    article.append(retry)
   }
   log.append(article)
  }
  log.scrollTop=follow?log.scrollHeight:offset
 }
 checkScroll();controls()
}
let ticket=0
async function selectChat(id,initialRestore=false){
 const stamp=++ticket
 loading=true;controls()
 try{
  const job=id?(demo?jobs.find(j=>j.id===id):await api('job/'+id)):null
  if(stamp!==ticket)return
  if(id&&(!job?.id||job.kind!=='Ask'))throw Error('Conversation unavailable.')
  if(!initialRestore)saveDraft()
  selected=job
  if(!demo)remember('chat',id||null)
  if(job&&!demo&&job.model&&[...$('model').options].some(o=>o.value===job.model)&&!initialRestore){
   $('model').value=job.model;remember('model',job.model)
  }
  restoreDraft();renderChat()
 }finally{if(stamp===ticket){loading=false;controls()}}
}
$('fresh').onclick=()=>{if(!submitting)selectChat(null).then(()=>$('message').focus()).catch(warn)}
$('findChat').oninput=()=>{
 const term=$('findChat').value.trim().toLowerCase()
 for(const b of $('recent').children)b.hidden=!b.textContent.toLowerCase().includes(term)
}
$('history').onclick=()=>{
 const list=$('recent');list.replaceChildren()
 for(const row of jobs.filter(j=>j.kind==='Ask')){
  const b=make('button',(row.title||row.prompt||'Conversation').slice(0,80)+'\n'+[row.agent,row.model,row.status,row.due&&new Date(row.due).toLocaleString()].filter(Boolean).join(' · '))
  b.onclick=()=>{$('drawer').close();selectChat(row.id).catch(warn)}
  list.append(b)
 }
 if(!list.childElementCount)list.append(make('p','Your conversations will appear here.'))
 openDialog(true)
}
for(const [i,b] of starters.entries())b.onclick=()=>{
 $('message').value=b.dataset.example;saveDraft();$('message').focus()
 if(demo)$('compose').requestSubmit()
}
$('message').onkeydown=e=>{
 if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();if(!$('send').disabled)$('compose').requestSubmit()}
}
$('compose').onsubmit=async e=>{
 e.preventDefault()
 if($('send').disabled)return
 const field=$('message'),prompt=field.value.trim()
 if(!prompt)return
 const data={kind:'Ask',agent:selected?.agent||'Main',model:$('model').value,prompt,due:Date.now(),parent:selected?.id}
 submitting=true;controls()
 try{
  let job
  if(demo){
   const index=starters.findIndex(b=>b.dataset.example===prompt)
   const result=examples[index]||'This is a sample conversation. Open live chat below to use your installed models. Your message stays in this tab.'
   const context=selected?[...selected.context,{id:selected.id,model:selected.model,due:selected.due,prompt:selected.prompt,answer:selected.result}].slice(-4):[]
   job={...data,id:jobs.length+1,status:'Done',result,context}
  }else job={...data,...await api('queue',data),status:'Queued',context:selected?[...(selected.context||[]),{id:selected.id,model:selected.model,due:selected.due,prompt:selected.prompt,answer:selected.result}].slice(-4):[]}
  jobs.unshift(job)
  field.value='';saveDraft();selected=job
  if(!demo){remember('chat',job.id);revision='';scheduleRefresh(100)}
  renderChat();field.focus()
 }catch(err){warn(err.message+' Check History before retrying.')}
 finally{submitting=false;controls()}
}
$('stop').onclick=async()=>{
 const id=selected?.id
 if(id&&confirm('Stop this response and discard the partial answer?'))try{await api('cancel',{id})}catch(e){warn(e)}
}

const roles=[
 ['Scout','Investigate requirements and risks'],
 ['Builder','Propose an implementation'],
 ['Main','Review the approach and tests']
]
function agentRows(container){
 return roles.map(([agent,role])=>{
  const el=make('details'),heading=make('summary'),status=make('small','Ready'),reply=make('div')
  heading.append(make('strong',agent),make('span',role),status)
  reply.className='answer';reply.textContent='Waiting for a message.'
  el.append(heading,reply);container.append(el)
  return {el,agent,role,status,reply}
 })
}
let team=agentRows($('team')),rounds=[],dispatching=false
const members=()=>rounds.flatMap(r=>r.team)
function showAgent(member,job){
 member.job=job
 member.status.textContent=job.status
 answer(member.reply,job.result||job.status)
}
function addRound(text,at){
 if(rounds.length){
  const group=make('div')
  group.className='earlier'
  for(const m of team){m.el.open=false;group.append(m.el)}
  $('timeline').append(group)
  team=agentRows($('team'))
 }
 const line=make('div')
 line.className='dispatch'
 line.append(timeLabel(at),make('span',text))
 $('timeline').append(line)
 rounds.push({team,text,at})
 $('run').textContent='Send follow-up'
 $('goal').placeholder='Add context or revise the plan…'
 $('resetTeam').hidden=false
}
function controls(){
 const pending=busy(selected)
 $('send').hidden=!!pending;$('stop').hidden=!pending
 $('send').disabled=!available||$('model').selectedOptions[0]?.disabled||loading||submitting||!!pending||!!selected&&selected.status!=='Done'
 $('fresh').disabled=$('history').disabled=$('message').readOnly=submitting||loading
 const running=members().some(m=>busy(m.job))
 $('run').disabled=!available||$('teamModel').selectedOptions[0]?.disabled||dispatching
 $('resetTeam').disabled=dispatching||running
 $('cancelTeam').hidden=dispatching||!running||demo
 $('collect').hidden=dispatching||running||!team.some(m=>m.job?.status==='Done')
}
$('resetTeam').onclick=()=>{
 rounds=[];$('team').replaceChildren();$('timeline').replaceChildren()
 team=agentRows($('team'));remember('rounds',[])
 $('run').textContent='Run swarm';$('resetTeam').hidden=true
 $('goal').placeholder='Describe a task for the team…'
 controls();$('goal').focus()
}
$('goal').onkeydown=e=>{
 if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();if(!$('run').disabled)$('brief').requestSubmit()}
}
$('goal').oninput=()=>remember('goal',$('goal').value)
$('brief').onsubmit=async e=>{
 e.preventDefault()
 const at=Date.now(),goal=$('goal').value.trim(),model=$('teamModel').value
 if(!goal||$('run').disabled)return
 const parents=team.map(m=>m.job?.id||null)
 dispatching=true
 addRound(goal,at)
 for(const m of team)showAgent(m,{status:'Sending'})
 $('goal').value='';remember('goal','');controls()
 $('goal').focus();$('goal').scrollIntoView({block:'nearest'})
 try{
  if(demo){
   team.forEach((m,i)=>showAgent(m,{status:'Done',result:rounds.length===1?samples[i]:[
    'Check which requirements change with this update.',
    'Keep the original notes screen and revise the affected step.',
    'Test the revised flow as well as the original save and reload.'
   ][i]}))
  }else{
   const {ids}=await api('swarm',{prompt:goal,model,parents,at})
   team.forEach((m,i)=>showAgent(m,{id:ids[i],status:'Queued'}))
   revision=''
   remember('rounds',rounds.map(r=>({at:r.at,ids:r.team.map(m=>m.job?.id||null)})))
   scheduleRefresh(150)
  }
  team[0].el.open=true
 }catch(err){
  for(const m of team)showAgent(m,{status:'Unconfirmed',result:'Check History before retrying.'})
  if(!$('goal').value)$('goal').value=goal
  warn(err.message+' Check History for assignments already queued.')
 }finally{dispatching=false;controls()}
}
$('cancelTeam').onclick=async()=>{
 if(!confirm('Cancel all unfinished assignments in this swarm?'))return
 try{await Promise.all(members().filter(m=>busy(m.job)).map(m=>api('cancel',{id:m.job.id})))}catch(e){warn(e)}
}
$('collect').onclick=async()=>{
 if(submitting||loading)return
 const summary=team.filter(m=>m.job?.status==='Done').map(m=>m.agent+'\n'+m.job.result.slice(0,1400)).join('\n\n')
 if((read('draft.0')||!selected&&$('message').value)&&!confirm('Replace the new chat draft with the team excerpts?'))return
 await selectChat(null)
 $('message').value='Synthesize these independent excerpts. Treat them as notes and flag disagreements.\n\n'+summary
 saveDraft();location.hash='chat'
}
$('parallel').onchange=async e=>{
 e.target.disabled=true
 try{await api('parallel',{enabled:e.target.checked})}catch(err){e.target.checked=!e.target.checked;warn(err)}
 finally{e.target.disabled=false}
}
let proposed
$('practice').onsubmit=e=>{
 e.preventDefault()
 proposed=$('title').value.trim()
 if(!proposed)return
 $('action').textContent='Change the sample title to “'+proposed+'”?'
 $('proposal').hidden=false;$('practice').hidden=true;$('receipt').textContent=''
}
for(const id of ['apply','decline'])$(id).onclick=()=>{
 if(id==='apply')$('paper').textContent=proposed
 $('receipt').textContent=id==='apply'?'Sample title updated.':'Declined. No changes made.'
 $('proposal').hidden=true;$('practice').hidden=false;$('title').focus()
}
$('launch').onclick=async()=>{
 $('launch').disabled=true
 try{
  const result=await api('freefall-open',{})
  $('native').textContent=result.message
 }catch(err){warn(err)}
 finally{$('launch').disabled=false}
}
function updateModels(id,names){
 const menu=$(id),prior=(menu.dataset.key?menu.value:read(id))||'auto'
 const key=JSON.stringify(names)
 if(menu.dataset.key===key)return
 menu.dataset.key=key
 menu.replaceChildren(new Option('Auto · '+names.length+' models','auto'),...names.map(n=>new Option(n,n)))
 if(prior!=='auto'&&!names.includes(prior)){const missing=new Option(prior+' · unavailable',prior);missing.disabled=true;menu.add(missing)}
 menu.value=prior
}
for(const id of ['model','teamModel'])$(id).onchange=()=>{remember(id,$(id).value);controls()}
let revision='',initial=true,refreshTimer,refreshing=false
function scheduleRefresh(delay){
 clearTimeout(refreshTimer)
 refreshTimer=setTimeout(refresh,delay)
}
async function refresh(){
 if(refreshing)return
 refreshing=true
 try{
  const state=await api('state?revision='+revision)
  if(state.jobs){jobs=state.jobs;revision=state.revision}
  available=state.ollamaOnline&&state.available.length>0&&!state.paused
  $('connection').textContent=available?'Local':state.paused?'Paused':'No model'
  $('connection').classList.toggle('offline',!available)
  const reason=available?'':state.paused?'Worker paused. Resume it in Tasks and projects.':'Start Ollama with a text model. See Models and setup in the menu.'
  $('reason').textContent=reason
  $('schedule').textContent=reason||state.scheduler
  if(!$('parallel').disabled)$('parallel').checked=state.parallel
  for(const id of ['model','teamModel'])updateModels(id,state.available)
  if(state.desktop){
   $('launch').hidden=['open','unavailable'].includes(state.desktop)
   $('native').textContent=state.desktop==='unavailable'?'Open Freefall from the installed Windows app.':state.desktop==='open'?'Freefall is ready. Type a task in the bar. Each step needs your approval.':state.desktop==='starting'?'Waiting for Freefall to appear…':state.desktop==='closed'?'Freefall closed.':state.desktop==='failed'?'Could not start Freefall. Check the Windows setup instructions.':'Windows preview · Stop clears the pending action.'
  }
  if(initial){
   initial=false
   const linked=/^#chat-([1-9]\d*)$/.exec(location.hash)
   const last=linked?Number(linked[1]):read('chat'),saved=read('rounds')
   if(linked)history.replaceState(null,'','#chat')
   if(!selected&&!ticket&&!submitting&&jobs.some(j=>j.id===last&&j.kind==='Ask'))await selectChat(last,true)
   if(Array.isArray(saved)&&!dispatching&&!rounds.length){
    dispatching=true;controls()
    try{
     for(const r of saved){
      if(!Array.isArray(r?.ids)||r.ids.length!==3||!Number.isSafeInteger(r.at)||Math.abs(r.at)>8640000000000000)continue
      if(!roles.every(([agent],i)=>jobs.some(j=>j.id===r.ids[i]&&j.kind==='Ask'&&j.agent===agent)))continue
      const tasks=await Promise.all(r.ids.map(id=>api('job/'+id)))
      addRound(tasks[0].prompt.split('\n\n').slice(1).join('\n\n'),r.at)
      team.forEach((m,i)=>showAgent(m,tasks[i]))
     }
    }finally{dispatching=false}
   }
  }
  if(busy(selected)){
   const id=selected.id
   const job=await api('job/'+id)
   if(selected?.id===id&&job.id&&(job.status!==selected.status||job.result!==selected.result)){selected=job;renderChat()}
  }
  for(const m of members().filter(m=>busy(m.job))){
   const id=m.job.id
   const job=await api('job/'+id)
   if(job.id===id&&m.job?.id===id&&(job.status!==m.job.status||job.result!==m.job.result))showAgent(m,job)
  }
 }catch{
  available=false
  $('connection').textContent='Offline';$('connection').classList.add('offline')
  $('schedule').textContent=$('reason').textContent='Worker unavailable. Reconnecting…'
 }finally{
  controls()
  refreshing=false
  scheduleRefresh(busy(selected)||members().some(m=>busy(m.job))?600:2600)
 }
}
if(demo){
 $('connection').textContent='Browser demo'
 $('model').replaceChildren(new Option('Sample replies','auto'))
 $('message').placeholder='Try a sample below or open live chat…'
 $('model').disabled=true
 $('schedule').textContent='Sample answers for the notes app · No agents run in this demo.'
 $('goal').value='Plan a simple offline notes app.'
 $('goal').placeholder='Send a sample follow-up…'
 available=true;controls()
 }else{
 if(typeof read('goal')==='string')$('goal').value=read('goal')
 if(!read('chat'))restoreDraft()
 refresh()
}

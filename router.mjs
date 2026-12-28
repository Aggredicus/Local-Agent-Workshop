export function choose(job,inventory,free,recent,defaults={},reviews=[]){
 const code=/\b(code|typescript|python|javascript|sql|function|debug|test|diff|refactor|error|class|api|bug|git|rust|css|html)\b/i.test(job.prompt)
 const deep=/\b(architecture|architectural|complex|concurrency|tradeoffs|distributed|migration|invariants|deep analysis)\b/i.test(job.prompt)||job.prompt.length>2400
 const task=job.kind==='Scene'?'geometry':job.kind==='Plan'||deep&&job.kind==='Ask'?'planning':job.kind==='Review'||job.kind==='Patch'||job.kind==='Continue'||job.kind==='Project'||code?'coding':'general'
 const preferences={
  geometry:['qwen3-coder:30b','qwen3.6:latest','gemma4:12b','gemma3:4b','qwen2.5-coder:7b'],
  planning:deep?['gpt-oss:120b','qwen3.6:latest','gpt-oss:20b','deepseek-r1:32b','qwen3-coder:30b']:['gpt-oss:20b','qwen3.6:latest','gemma4:12b','qwen3-coder:30b'],
  coding:job.kind==='Ask'&&!deep&&job.prompt.length<600?['qwen2.5-coder:7b','qwen3-coder:30b','codegemma:7b','qwen3.6:latest']:['qwen3-coder:30b','devstral:24b','qwen3.6:latest','qwen2.5-coder:7b','codegemma:7b'],
  general:['llama3.2:3b','gemma3:4b','gemma4:12b','qwen3.6:latest','gpt-oss:20b']
 }[task]
 const role=job.kind==='Project'?'project':task
 if(defaults[role])preferences.unshift(defaults[role])
 const viable=inventory.filter(m=>m.size*1.2+12*2**30<free)
 const counts=viable.map(m=>{
  const trials=reviews.filter(r=>m.digest&&m.digest===r.digest&&m.name===r.model&&typeof r.accepted==='boolean')
  return {n:trials.length,wins:trials.filter(r=>r.accepted).length}
 })
 const compare=job.kind==='Project'&&!defaults.project&&counts.filter(c=>c.n>=5).length>=2
 const ranked=viable.map(m=>{
 const history=recent.filter(r=>r.model===m.name&&(r.status==='Done'||r.cause==='model'||(job.kind!=='Project'&&!r.cause))).slice(0,3)
 const failures=history.filter(r=>r.status==='Failed').length
 const pos=preferences.indexOf(m.name)
 const {n,wins}=counts[viable.indexOf(m)]
 const credit=compare&&n>=5?4*((wins+1)/(n+2)-0.5):0
 return {name:m.name,score:(pos<0?15+m.size/1e10:pos)+failures*4-credit,detail:compare&&n>=5?' · '+wins+'/'+n+' accepted unchanged on this profile':''}
 }).sort((a,b)=>a.score-b.score)
 if(!ranked.length)throw Error('No local model fits the free RAM estimate. Close other applications or choose a smaller model.')
 return {model:ranked[0].name,reason:'Auto · '+role+(defaults[role]===ranked[0].name?' · preferred':'')+' · '+viable.length+' candidates within RAM budget'+ranked[0].detail+(recent.some(r=>r.status==='Failed'&&(r.cause==='model'||(job.kind!=='Project'&&!r.cause)))?' · recent failures weighted':'')}
}

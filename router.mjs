export function choose(job,inventory,free,recent,defaults={}){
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
 const ranked=viable.map(m=>{
 const history=recent.filter(r=>r.model===m.name&&(r.status==='Done'||r.cause==='model'||(job.kind!=='Project'&&!r.cause))).slice(0,3)
 const failures=history.filter(r=>r.status==='Failed').length
 const pos=preferences.indexOf(m.name)
 return {name:m.name,score:(pos<0?15+m.size/1e10:pos)+failures*4}
 }).sort((a,b)=>a.score-b.score)
 if(!ranked.length)throw Error('No local model fits the free RAM estimate. Close other applications or choose a smaller model.')
 return {model:ranked[0].name,reason:'Auto · '+role+(defaults[role]===ranked[0].name?' · preferred':'')+' · '+viable.length+' candidates within RAM budget'+(recent.some(r=>r.status==='Failed'&&(r.cause==='model'||(job.kind!=='Project'&&!r.cause)))?' · recent failures weighted':'')}
}

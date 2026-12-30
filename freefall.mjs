// F01. Only the operator harness can open or revoke a session. No host adapter.
import {randomUUID} from 'node:crypto'

export function capabilities(){
 return {
  version:1,platform:'memory',target:'test-form',authorization:'operator scope',
  limits:{budget:12,durationMs:60000,freshMs:2000},
  tools:[
   {id:'observe',risk:'read',available:true,fields:{}},
   {id:'fill',risk:'fixture change',available:true,fields:{ticket:'string',control:'title',value:'string'}},
   {id:'preview',risk:'fixture change',available:true,fields:{ticket:'string',control:'preview'}},
   {id:'desktop',risk:'host input',available:false,fields:{}}
  ]
 }
}

function exact(value,keys){
 return !!value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===keys.length&&keys.every(k=>Object.hasOwn(value,k))
}
const within=(n,max)=>Number.isSafeInteger(n)&&n>0&&n<=max

// The only effects are on this private, synthetic form. No user text in receipts.
function fixture(){
 let title='',status='empty'
 return {
  read:()=>({focused:true,filled:!!title,status}),
  apply(request){
   if(request.tool==='fill'){title=request.value;status='draft'}
   else if(request.tool==='preview')status='ready'
  }
 }
}

export function openFixture(scope,now=()=>performance.now()){
 const {tools,target,limits}=capabilities()
 if(!exact(scope,['session','target','allow','budget','durationMs'])||
    typeof scope.session!=='string'||!/^[-a-zA-Z0-9_]{1,48}$/.test(scope.session)||scope.target!==target||
    !within(scope.budget,limits.budget)||!within(scope.durationMs,limits.durationMs)||
    !Array.isArray(scope.allow)||scope.allow.length>tools.length||!scope.allow.includes('observe')||
    new Set(scope.allow).size!==scope.allow.length||!Array.from(scope.allow).every(id=>tools.some(t=>t.id===id&&t.available)))
  throw Error('Invalid Freefall scope')
 const {session,budget,durationMs}=scope,allowed=new Set(scope.allow)
 const adapter=fixture(),deadline=now()+durationMs,receipts=[]
 let revoked=false,ticket=null,used=0
 function request(json){
  let tool=null
  function record(reason,observation){
   const receipt={session,target,tool,reason,executed:!!observation,verified:reason==='verified',remaining:budget-used}
   if(receipts.length===64)receipts.shift()
   receipts.push(receipt)
   return {...receipt,observation}
  }
  if(revoked)return record('revoked')
  const at=now()
  if(at>=deadline)return record('expired')
  if(used>=budget)return record('budget')
  if(typeof json!=='string'||json.length>1024)return record('invalid')
  let q
  try{q=JSON.parse(json)}catch{return record('invalid')}
  const spec=tools.find(t=>t.id===q?.tool&&t.available)
  if(!spec)return record('unsupported')
  tool=spec.id
  if(!allowed.has(tool))return record('denied')
  if(!exact(q,['session','target','tool',...Object.keys(spec.fields)])||
     Object.entries(spec.fields).some(([key,type])=>type==='string'?typeof q[key]!=='string':q[key]!==type))
   return record('invalid')
  if(q.session!==session||q.target!==target)return record('scope')
  if(tool==='observe'){
   used++
   ticket={id:randomUUID(),at}
   return record('observed',{...adapter.read(),ticket:ticket.id})
  }
  if(!ticket||ticket.id!==q.ticket||at-ticket.at>=limits.freshMs)return record('stale')
  if(tool==='fill'&&(!q.value.trim()||q.value.length>80||/[\x00-\x1f]/.test(q.value)))return record('invalid')
  if(tool==='preview'&&adapter.read().status!=='draft')return record('no draft')
  ticket=null
  used++
  adapter.apply(q)
  const result=adapter.read()
  const verified=result.filled&&result.status===(tool==='fill'?'draft':'ready')
  return record(verified?'verified':'mismatch',result)
 }
 return {request,revoke(){revoked=true;ticket=null},audit:()=>structuredClone(receipts)}
}

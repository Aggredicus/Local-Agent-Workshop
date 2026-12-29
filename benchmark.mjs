// Each pair uses the same project and a fresh request. Require byte-equivalent context.
import assert from 'node:assert/strict'
import {context} from './project.mjs'
const files=Object.fromEntries(Array.from({length:122},(_,i)=>['src/module'+i+'.js',('export function compute'+i+'(input) { return input + 1 }\n').repeat(500)]))
const task='Show the scheduled time and predecessor status on each queued project card. Preserve the current board filters, short dates and responsive phone layout.'
const paths=['src/module0.js','src/module1.js']
const samples=[[],[]],first=[[],[]]
for(let i=-2;i<11;i++){
 const outputs=[]
 for(const arm of [i&1,1-(i&1)]){
  const cache=arm?new Map():undefined
  let total=0
  outputs[arm]=[]
  for(let attempt=0;attempt<3;attempt++){
   const source={...files,[paths[0]]:files[paths[0]]+'\nconst revision='+attempt}
   const t=performance.now()
   const result=context({files:source},paths,task,cache)
   const ms=performance.now()-t
   total+=ms;outputs[arm].push(result)
   if(i>=0&&attempt===0)first[arm].push(ms)
  }
  if(i>=0)samples[arm].push(total)
 }
 assert.deepEqual(outputs[0],outputs[1])
}
const median=v=>Math.round(v.sort((a,b)=>a-b)[Math.floor(v.length/2)]*10)/10
console.log({node:process.version,platform:process.platform,bytes:Object.values(files).join('').length,pairs:11,order:['fresh each time','reuse unchanged scores'],firstMs:first.map(median),threeAttemptsMs:samples.map(median)})

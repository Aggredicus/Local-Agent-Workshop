import {choose} from './router.mjs'
import assert from 'node:assert/strict'
const inv=['gpt-oss:120b','gemma4:12b','gpt-oss:20b','qwen3-coder:30b','qwen2.5-coder:7b','llama3.2:3b'].map((name,i)=>({name,size:[65,8,14,19,5,2][i]*1e9}))
const preferred={project:'gpt-oss:120b'}
assert.equal(choose({kind:'Project',prompt:''},inv,110*2**30,[],preferred).model,'gpt-oss:120b')
assert.equal(choose({kind:'Project',prompt:''},inv,40*2**30,[],preferred).model,'qwen3-coder:30b')
const route=(kind,prompt='',gb=110,history=[])=>choose({kind,prompt},inv,gb*2**30,history).model
assert.equal(route('Plan','complex'),'gpt-oss:120b')
assert.equal(route('Plan','complex',40),'gpt-oss:20b')
assert.equal(route('Review'),'qwen3-coder:30b')
assert.equal(route('Scene'),'qwen3-coder:30b')
assert.equal(route('Ask','python'),'qwen2.5-coder:7b')
assert.equal(route('Ask','hello'),'llama3.2:3b')
assert.equal(route('Ask','python',110,[{model:'qwen2.5-coder:7b',status:'Failed'}]),'qwen3-coder:30b')
assert.throws(()=>route('Plan','',5))
for(const cause of ['setup','policy','service','interrupted','unknown',undefined]){
 assert.equal(route('Project','Fix the queue',110,[{model:'qwen3-coder:30b',status:'Failed',cause}]),'qwen3-coder:30b')
}
assert.notEqual(route('Project','Fix the queue',110,[{model:'qwen3-coder:30b',status:'Failed',cause:'model'}]),'qwen3-coder:30b')
console.log('Routing, resource limits and model failure attribution passed')

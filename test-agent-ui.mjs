// Exercise actual composer handlers without launching a browser or a worker.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

function element(){
 const children=[]
 return {children,value:'',dataset:{},classList:{toggle(){}},setAttribute(k,v){this[k]=v},
  addEventListener(){},append(...items){children.push(...items)},
  replaceChildren(...items){children.splice(0,children.length,...items)},
  get firstChild(){return children[0]},get lastChild(){return children.at(-1)},
  get childElementCount(){return children.length}}
}
const html=readFileSync('index.html','utf8')
const nodes=Object.fromEntries([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],element()]))
for(const id of ['go','options'])nodes[id].append(element())
const data=new Map(),sent=[]
const state={board:[],approved:[],agents:['Main','Scout','Builder'],available:['alpha','beta'],sizes:[1e9,2e9],
 jobs:[{agent:'Main',id:1,status:'Running'},{agent:'Scout',id:2,status:'Running'},{agent:'Builder',id:3,status:'Queued'}],
 streams:[1,2].map(id=>({id,started:Date.now(),phase:'stream'+id,chars:10})),parallel:true,scheduler:'Two tasks active'}
state.live=state.streams[0]
const document={documentElement:{hasAttribute:()=>false},getElementById:id=>nodes[id],
 createElement:element,querySelector:element,querySelectorAll:()=>[],addEventListener(){}}
const source=readFileSync('app.js','utf8').replace(/^import .*$/m,'').replace('\nnavigate()\n','\n')
const ui=runInNewContext(source+`
renderBoard=renderResume=historyList=renderLibrary=go=()=>{}
api=async(path,payload)=>{sent.push({path,payload});return {id:4}}
selected=2
const params=updateState(state)
;({params,compact(){page='chat';chatInput.value='continue';chatJob={id:2,agent:'Scout',status:'Done'};$('chatSend').disabled=false},reply(){activeJob={id:2,agent:'Scout'}}})
`,{document,ResizeObserver:class{observe(){}},window:element(),matchMedia:element,Option:function(){},sent,state,
 localStorage:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)},sessionStorage:{removeItem(){}}})
assert.match(ui.params[2],/stream2/)
const [main,scout,builder]=nodes.agents.children
assert.equal(scout.lastChild.textContent,'Running #2')
assert.equal(builder.lastChild.textContent,'1 queued')
function compose(model,prompt){
 nodes.model.value=model
 nodes.model.onchange({target:nodes.model})
 nodes.prompt.value=prompt
 nodes.prompt.oninput()
}
compose('alpha','main draft')
scout.onclick()
assert.equal(nodes.prompt.value,'')
compose('beta','scout draft')
main.onclick()
assert.equal(nodes.prompt.value,'main draft')
assert.equal(nodes.model.value,'alpha')
scout.onclick()
assert.equal(nodes.repoModel.value,'alpha')
assert.equal(nodes.model.value,'beta')
assert.equal(nodes.prompt.value,'scout draft')
const event={preventDefault(){}}
await nodes.form.onsubmit(event)
assert.equal(sent[0].payload.agent,'Scout')
assert.equal(sent[0].payload.model,'beta')
main.onclick()
ui.reply()
nodes.question.value='follow up'
nodes.replyModel.value='beta'
await nodes.reply.onsubmit(event)
assert.equal(sent[1].payload.agent,'Scout')
assert.equal(sent[1].payload.parent,2)
ui.compact()
await nodes.chatForm.onsubmit(event)
assert.equal(sent[2].payload.agent,'Scout')
assert.equal(sent[2].payload.parent,2)
console.log('PASS composer, draft, model, reply ownership, selected progress and queue labels')

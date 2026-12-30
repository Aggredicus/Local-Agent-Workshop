if(window.self!==window.top)document.body.classList.add('embedded')
const browserDemo=document.documentElement.hasAttribute('data-browser-demo')
import {MarchingCubes} from 'three/addons/objects/MarchingCubes.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
let sculpt
function handGeometry(){
 if(sculpt)return sculpt.clone()
 const n=112,mc=new MarchingCubes(n,new T.MeshBasicMaterial(),false,false,90000)
 mc.isolation=0
 mc.field.fill(-1)
 // Blend a palm, thenar pad, wrist and tapered phalanges in one scalar field.
 function bone(a,b,r,end=r,depth=1,k=.032){
  const [x,y,z]=a,dx=b[0]-x,dy=b[1]-y,dz=b[2]-z
  const length=dx*dx+dy*dy+dz*dz||1
  const margin=Math.max(r,end)+k+.05
  const lo=a.map((v,i)=>Math.max(0,Math.floor((1+Math.min(v,b[i])-margin)*n/2)))
  const hi=a.map((v,i)=>Math.min(n-1,Math.ceil((1+Math.max(v,b[i])+margin)*n/2)))
  for(let h=lo[2];h<=hi[2];h++)for(let j=lo[1];j<=hi[1];j++)for(let i=lo[0];i<=hi[0];i++){
   const u=2*i/n-1-x,v=2*j/n-1-y,w=2*h/n-1-z
   const t=Math.min(1,Math.max(0,(u*dx+v*dy+w*dz)/length))
   const f=r+(end-r)*t-Math.hypot(u-t*dx,v-t*dy,(w-t*dz)/depth)
   const idx=i+n*(j+h*n),old=mc.field[idx]
   mc.field[idx]=Math.max(f,old)+Math.max(0,k-Math.abs(f-old))**2/(4*k)
  }
 }
 bone([0,-.68,0],[0,-.39,0],.222,.25,.52)
 bone([0,-.46,0],[0,-.21,0],.265,.338,.39)
 bone([-.21,-.16,0],[.21,-.19,0],.16,.15,.75)
 bone([-.145,-.45,.065],[-.23,-.24,.05],.14,.134,.72)
 bone([.18,-.42,.035],[.235,-.23,.04],.096,.12,.76)
 for(const [x,y,tip,drift,r] of [[-.267,-.11,.615,-.091,.083],[-.086,-.065,.715,-.02,.088],[.095,-.082,.648,.055,.08],[.265,-.14,.464,.121,.068]]){
  const pt=(t,z)=>[x+drift*t,y+(tip-y)*t,z]
  bone(pt(0,0),pt(.46,.01),r*1.12,r*.92,.96,.022)
  bone(pt(.46,.01),pt(.77,.041),r*.96,r*.82,.95,.016)
  bone(pt(.77,.041),pt(1,.084),r*.84,r*.78,1,.014)
 }
 bone([-.19,-.41,.04],[-.388,-.225,.096],.14,.105,.92)
 bone([-.388,-.225,.096],[-.537,-.067,.125],.109,.085)
 bone([-.537,-.067,.125],[-.618,.083,.158],.088,.078)
 mc.update()
 const src=mc.geometry,idx=src.index.array.slice(0,src.drawRange.count)
 let count=0
 for(const i of idx)count=Math.max(count,i+1)
 sculpt=new T.BufferGeometry().setIndex(new T.BufferAttribute(idx,1))
 for(const key of ['position','normal'])sculpt.setAttribute(key,new T.BufferAttribute(src.attributes[key].array.slice(0,count*3),3))
 sculpt.center();sculpt.computeBoundingBox()
 const size=sculpt.boundingBox.getSize(new T.Vector3())
 sculpt.scale(1/size.x,1/size.y,1/size.z)
 src.dispose();mc.material.dispose()
 return sculpt.clone()
}
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
const $=id=>document.getElementById(id),view=$('view'),error=e=>$('message').textContent=e.message||e
const shapes=['box','cylinder','sphere','cone','torus','capsule','roundedBox','hand']
const piece=(shape,size,position,color,rotation=[0,0,0])=>({shape,size,position,color,rotation})
const dark='#243548',white='#dce9eb',cyan='#41f4db',orange='#ff8c45'
const demo={parts:[
piece('cylinder',[2.9,.14,2.9],[0,.07,0],dark),piece('cylinder',[2.65,.045,2.65],[0,.155,0],cyan),
piece('sphere',[1.4,1.4,1.3],[0,1.48,0],white),piece('cylinder',[.72,.25,.72],[0,2.17,0],dark),
piece('box',[1.9,1.06,1.12],[0,2.8,0],white),piece('box',[1.7,.78,.15],[0,2.78,.58],dark),
piece('cylinder',[.06,.46,.06],[.53,3.54,0],dark),piece('sphere',[.21,.21,.21],[.53,3.8,0],orange),
...[-1,1].flatMap(s=>[piece('sphere',[.24,.31,.1],[s*.39,2.8,.66],cyan),piece('cylinder',[.47,.23,.47],[s*1.02,2.78,0],orange,[0,0,90]),piece('box',[.38,.76,.49],[s*.92,1.5,0],orange,[0,0,s*18]),piece('box',[.56,.69,.6],[s*.38,.61,0],dark),piece('box',[.62,.28,.91],[s*.38,.33,.12],white)])]}
function validate(data){
 if(!Array.isArray(data?.parts)||!data.parts.length||data.parts.length>36)throw Error('Expected 1–36 parts. Try a simpler scene.')
 return {parts:data.parts.map(p=>{
 const vec=(a,size=false)=>Array.isArray(a)&&a.length===3&&a.every(v=>Number.isFinite(v)&&Math.abs(v)<=10000&&(!size||v>0))
 if(!shapes.includes(p.shape)||!vec(p.size,true)||!vec(p.position)||!vec(p.rotation??[0,0,0])||!/^#[0-9a-f]{6}$/i.test(p.color))throw Error('Invalid geometry. Try regenerating with simpler dimensions.')
 return piece(p.shape,p.size,p.position,p.color,p.rotation)
 })}
}
const scene=new T.Scene(),group=new T.Group(),camera=new T.PerspectiveCamera(36,1,.01,1000)
let renderer
try{renderer=new T.WebGLRenderer({antialias:true,alpha:true})}catch(e){$('status').textContent='Preview unavailable';error('Chrome could not start WebGL 2. Check graphics acceleration and reload. Your saved designs are unchanged.');throw e}
renderer.setPixelRatio(Math.min(devicePixelRatio,2))
const canvas=renderer.domElement
view.append(canvas)
const controls=new OrbitControls(camera,canvas)
canvas.setAttribute('aria-label','3D model preview. Use the view buttons and part inspector to change the scene.')
const grid=new T.GridHelper(10,20,0x597280,0x344654)
scene.add(group,grid,new T.HemisphereLight(0xd9efff,0x82899c,1.7))
for(const [x,y,z,c,v] of [[4,7,5,0xfff3de,2.2],[-3,4,-5,0x98ceff,1.15]]){
 const light=new T.DirectionalLight(c,v);light.position.set(x,y,z);scene.add(light)
}
const draw=()=>renderer.render(scene,camera)
controls.addEventListener('change',draw)
new ResizeObserver(()=>{renderer.setSize(view.clientWidth,view.clientHeight);camera.aspect=view.clientWidth/view.clientHeight;camera.updateProjectionMatrix();draw()}).observe(view)
function fit(front=false){
 const box=new T.Box3().setFromObject(group),center=box.getCenter(new T.Vector3()),d=box.getSize(new T.Vector3()).length()||1
 controls.target.copy(center)
 camera.position.copy(center).addScaledVector(front?new T.Vector3(0,0,1):new T.Vector3(.65,.44,1).normalize(),1.85*d/Math.min(1,view.clientWidth/view.clientHeight))
 camera.near=d/1000;camera.far=d*200;camera.updateProjectionMatrix()
 controls.maxDistance=d*80;controls.minDistance=d*.04
 grid.scale.setScalar(d/2);grid.position.set(center.x,box.min.y-.001*d,center.z)
 controls.update();draw()
}
$('fit').onclick=()=>fit()
$('front').onclick=()=>fit(true)
$('grid').onclick=()=>{grid.visible=!grid.visible;$('grid').setAttribute('aria-pressed',grid.visible);draw()}
$('spin').onclick=()=>{
 controls.autoRotate=!controls.autoRotate
 $('spin').setAttribute('aria-pressed',controls.autoRotate);$('spin').textContent=controls.autoRotate?'Stop orbit':'Auto orbit'
 renderer.setAnimationLoop(controls.autoRotate?()=>controls.update():null)
}
const variables=['size','position','rotation']
for(const key of variables){
 const label=document.createElement('span');label.textContent=key;$('fields').append(label)
 for(let i=0;i<3;i++){
 const el=document.createElement('input');el.type='number';el.step=key==='rotation'?5:.1;el.id=key+i;el.setAttribute('aria-label',key+' '+'XYZ'[i]);el.onchange=()=>change(p=>p[key][i]=el.valueAsNumber)
 $('fields').append(el)
 }
}
for(const t of shapes)$('shape').add(new Option(t,t))
let thread=[],data,index=0,title,version=0,undo=[],redo=[],wire=false
function inspect(i){
 index=i;const p=data.parts[i]
 $('part').value=i;$('shape').value=p.shape;$('color').value=p.color
 for(const k of variables)p[k].forEach((n,j)=>$(k+j).value=n)
 $('remove').disabled=data.parts.length===1;$('add').disabled=data.parts.length>=36
}
function set(next,name,i=0,reset=true,save=true,turns=thread,preview=false){
 const checked=validate(next)
 if(save&&data){redo=[];undo.push({data,title,index,thread});if(undo.length>30)undo.shift()}
 data=checked;title=name;thread=turns;if(!preview)version++
 $('redo').disabled=!redo.length;$('undo').disabled=!undo.length;$('message').textContent='';$('name').textContent=title
 for(const m of group.children){m.geometry.dispose();m.material.dispose()}
 group.clear();$('part').replaceChildren()
 data.parts.forEach((p,n)=>{
 const geometry=p.shape==='hand'?handGeometry():p.shape==='roundedBox'?new RoundedBoxGeometry(1,1,1,4,.12):p.shape==='capsule'?new T.CapsuleGeometry(.5,1,12,32).scale(1,.5,1):p.shape==='box'?new T.BoxGeometry():p.shape==='cylinder'?new T.CylinderGeometry(.5,.5,1,48):p.shape==='cone'?new T.ConeGeometry(.5,1,48):p.shape==='sphere'?new T.SphereGeometry(.5,40,28):new T.TorusGeometry(.38,.12,18,60)
 if(p.shape==='torus')geometry.scale(1,1,1/.24)
 const m=new T.Mesh(geometry,new T.MeshStandardMaterial({wireframe:wire,color:p.color,roughness:.72,metalness:.06}))
 m.name=p.shape+'_'+(n+1);m.scale.fromArray(p.size);m.position.fromArray(p.position);m.rotation.set(...p.rotation.map(T.MathUtils.degToRad))
 group.add(m);$('part').add(new Option((n+1)+' · '+p.shape,n))
 })
 inspect(i);$('badge').textContent=data.parts.length+(data.parts.length===1?' PART':' PARTS')+'  /  PERSPECTIVE'
 if(reset)fit();else draw()
 if(!preview){if(!browserDemo)localStorage.setItem('forgeScene',JSON.stringify({data,title,thread}));renderThread()}
}
function change(fn){
 const copy=structuredClone(data)
 try{fn(copy.parts[index]);set(copy,'Edited scene',index,false)}catch(e){error(e);inspect(index)}
}
$('part').onchange=e=>inspect(+e.target.value)
$('shape').onchange=e=>change(p=>p.shape=e.target.value)
$('color').onchange=e=>change(p=>p.color=e.target.value)
$('demo').onclick=()=>set(demo,'Scout · sample',0,true,true,[])
$('add').onclick=()=>{const copy=structuredClone(data),p=structuredClone(copy.parts[index]);p.position[0]+=p.size[0];copy.parts.push(p);try{set(copy,'Edited scene',copy.parts.length-1)}catch(e){error(e)}}
$('remove').onclick=()=>set({parts:data.parts.filter((_,i)=>i!==index)},'Edited scene',0,false)

let down
canvas.addEventListener('pointerdown',e=>down=[e.clientX,e.clientY])
canvas.addEventListener('click',e=>{
 if(pending||busy||!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>4)return
 const r=canvas.getBoundingClientRect(),ray=new T.Raycaster()
 ray.setFromCamera({x:(e.clientX-r.left)*2/r.width-1,y:1-(e.clientY-r.top)*2/r.height},camera)
 const hit=ray.intersectObjects(group.children)[0];if(hit){inspect(group.children.indexOf(hit.object));$('inspector').open=true}
})
$('export').onclick=async()=>{
 try{
 const copy=group.clone();for(const child of copy.children){child.material=child.material.clone();child.material.wireframe=false}
 const bytes=await new GLTFExporter().parseAsync(copy,{binary:true})
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([bytes],{type:'model/gltf-binary'}));a.download='Local-Agent-Workshop-'+Date.now()+'.glb';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }catch(e){error(e)}
}
if(browserDemo)$('demo').click()
else try{const saved=JSON.parse(localStorage.getItem('forgeScene'));set(saved.data,saved.title,0,true,true,saved.thread||[])}catch{$('demo').click()}
async function api(path,body){
 if(browserDemo)throw Error('Local model generation requires the installed Windows application.')
 const r=await fetch('/'+path,{headers:{'X-Forge':'1'},...(body?{method:'POST',body:JSON.stringify(body)}:{})})
 const out=await r.json();if(!r.ok)throw Error(out.error||'Workshop unavailable');return out
}
function summary(before,scene){
 const parts=scene.parts
 if(!before)return 'Created '+parts.length+(parts.length===1?' part.':' parts.')
 const changes=[]
 for(const key of ['shape','color','size','position','rotation']){
  const count=parts.filter((p,i)=>before[i]&&JSON.stringify(p[key])!==JSON.stringify(before[i][key])).length
  if(count)changes.push(key+' × '+count)
 }
 const n=parts.length-before.length
 if(n)changes.push((n>0?'added ':'removed ')+Math.abs(n)+(Math.abs(n)===1?' part':' parts'))
 return changes.length?'Updated '+changes.join(' · '):'No geometry or color changes detected.'
}

function renderThread(){
 const log=$('thread')
 log.replaceChildren()
 for(const turn of thread){
  const row=document.createElement('div'),tag=document.createElement('small'),msg=document.createElement('div')
  tag.textContent='REV '+turn.id+'  /  '+turn.model+'  /  '+turn.count+' parts'
  msg.textContent=turn.text
  const reply=document.createElement('p'),restore=document.createElement('button')
  reply.textContent=turn.summary||turn.count+' parts'
  restore.textContent='View #'+turn.id
  restore.onclick=()=>load(turn.id)
  row.append(msg,reply,tag,restore);log.append(row)
 }
 if(!thread.length)log.textContent=browserDemo?'Pick a part to adjust its shape or color.':'Describe a new design, or refine the model in view.'
 log.scrollTop=log.scrollHeight
}
let pending=null,busy=false,online=false
const separator='\n\nLAW_CONTEXT_V1\n'
function conversation(job,scene){
 const [message,ctx]=job.prompt.split(separator)
 let history=[],before
 if(ctx)try{const previous=JSON.parse(ctx);history=previous.history||[];before=previous.currentScene?.parts}catch{}
 return [...history,{text:message.split('\nModify this scene:')[0],id:job.id,model:job.model,count:scene.parts.length,summary:summary(before,scene)}].slice(-12)
}
function lock(){
 const locked=!!pending||busy
 for(const id of ['import','backup','png','load','undo','export','demo','hand','edit','model','history'])$(id).disabled=locked
 $('undo').disabled=locked||!undo.length;$('redo').disabled=locked||!redo.length
 $('inspector').inert=locked;for(const b of $('thread').querySelectorAll('button'))b.disabled=locked
 $('go').disabled=locked||!online
 $('stop').hidden=!pending
 $('go').textContent=$('edit').checked?'Refine ↗':'Create ↗'
 $('prompt').placeholder=$('edit').checked?'What should change? Try “make the base wider and brass”…':'Describe a new object…'
}
$('edit').onchange=lock
$('hand').onclick=()=>{set({parts:[piece('hand',[1.1,1.7,.38],[0,.85,0],'#c98867')]},'Hand · study',0,true,true,[]);fit(true);$('edit').checked=true;lock()}
$('demo').addEventListener('click',()=>{$('edit').checked=true;lock()})
async function load(id){
 if(!id||busy||pending)return
 busy=true;lock()
 try{
  const job=await api('job/'+id)
  if(job.kind!=='Scene'||job.status!=='Done')throw Error('Choose a completed 3D scene.')
  const scene=validate(JSON.parse(job.result))
  set(scene,'Scene #'+id,0,true,true,conversation(job,scene))
  $('edit').checked=true
  history.replaceState(null,'',location.pathname)
 }catch(e){error(e)}finally{busy=false;lock()}
}
$('load').onclick=()=>load($('history').value)
$('stop').onclick=async()=>{if(pending)try{await api('cancel',{id:pending.id})}catch(e){error(e)}}
function start(id,edit){
 pending={id,edit,base:{data,index,title,thread},count:0}
 localStorage.setItem('lawStudioPending',JSON.stringify({id,edit}))
 lock()
}
function preview(job){
 const p=pending
 const complete=job.result.match(/\{[^{}]*\}/g)||[]
 if(complete.length<=p.count||complete.length>36)return
 try{
  const parts=complete.map(v=>JSON.parse(v))
  if(p.edit)parts.push(...p.base.data.parts.slice(parts.length))
  set({parts},'Live · #'+job.id,0,!p.edit,false,p.base.thread,true)
  p.count=complete.length
  $('badge').textContent='LIVE  /  '+p.count+(p.count===1?' PART RECEIVED':' PARTS RECEIVED')
 }catch{/* Only display complete, validated geometry. */}
}
function finish(job){
 const p=pending,b=p.base
 pending=null;localStorage.removeItem('lawStudioPending')
 if(p.count)set(b.data,b.title,b.index,!p.edit,false,b.thread);else renderThread()
 try{
  if(job.status!=='Done')throw Error(job.status==='Cancelled'?'Stopped. Previous design restored.':job.result||'Generation failed.')
  const next=validate(JSON.parse(job.result))
  set(next,'Scene #'+job.id,0,!p.edit,true,conversation(job,next))
  $('edit').checked=true
  $('history').value=job.id
 }catch(e){error(e)}
 lock()
}
$('edit').checked=!!thread.length||title.startsWith('Scene #')||title==='Edited scene'||title==='Hand · study'
let resume=null
try{if(!browserDemo)resume=JSON.parse(localStorage.getItem('lawStudioPending')||'null')}catch{error('Saved activity is unreadable. Load a revision from scene history.')}
if(Number.isSafeInteger(resume?.id))start(resume.id,resume.edit)
else if(!browserDemo&&/^#\d+$/.test(location.hash))load(Number(location.hash.slice(1)))
function options(el,list){
 const prior=el.value
 if(el.dataset.list===JSON.stringify(list))return
 el.dataset.list=JSON.stringify(list);el.replaceChildren(...list.map(([v,t])=>new Option(t,v)))
 if(list.some(([v])=>String(v)===prior))el.value=prior
}
async function refresh(){
 try{
  const {jobs,available,live}=await api('state'),rows=jobs.filter(j=>j.kind==='Scene')
  online=available.length>0;$('health').textContent=online?'Ollama online':'No models';$('health').classList.toggle('online',online)
  options($('model'),[['auto','Auto · 3D'],...available.sort().map(m=>[m,m])])
  options($('history'),rows.map(j=>[j.id,'#'+j.id+' · '+j.status+' · '+j.title.split(separator)[0].slice(0,42)]))
  if(pending){
   const job=await api('job/'+pending.id)
   if(!job.id){finish({status:'Failed',result:'This task is no longer available. Restored the saved scene.'});return}
   if(job.status==='Running')preview(job)
   if(['Done','Cancelled','Failed'].includes(job.status))finish(job)
   $('status').textContent='#'+job.id+' · '+job.model+' · '+job.status+(job.id===live?.id?' · '+live.phase+' · '+live.chars+' chars':'')
  }else $('status').textContent=online?'Ready · local generation':'No local models available'
 }catch(e){online=false;$('health').textContent='Disconnected';$('health').classList.remove('online');$('status').textContent='Connection interrupted · retrying'}
 finally{lock();setTimeout(refresh,pending?750:2200)}
}
$('form').onsubmit=async e=>{
 e.preventDefault()
 if(pending||busy)return
 const text=$('prompt').value.trim(),edit=$('edit').checked
 if(!text){error('Enter a design request.');return}
 busy=true;lock();$('message').textContent=''
 try{
  const history=thread.slice(-12).map(t=>({...t,text:t.text.slice(0,240),summary:t.summary?.slice(0,100)}))
  const prompt=text+(edit?separator+JSON.stringify({history,currentScene:data}):'')
  if(prompt.length>16000)throw Error('Design context too long. Shorten your prompt or start a new design.')
  const {id}=await api('queue',{model:$('model').value,kind:'Scene',prompt,due:Date.now()})
  start(id,edit);$('status').textContent='#'+id+' · Queued';if($('prompt').value.trim()===text){$('prompt').value='';sessionStorage.removeItem('lawStudioDraft')}
  $('thread').append(Object.assign(document.createElement('div'),{textContent:text}))
  $('thread').scrollTop=$('thread').scrollHeight
 }catch(e){error(e)}finally{busy=false;lock()}
}
$('prompt').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('form').requestSubmit()}}
if(browserDemo){
 $('health').textContent='Interactive browser demo'
 $('status').textContent='Edit samples and export locally. AI generation requires installed LAW.'
 lock()
}else refresh()
let toastTimer
function notice(text){
 $('toast').textContent=text;$('toast').hidden=false
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,3000)
}
$('help').onclick=()=>$('guide').showModal()
function download(blob,name){
 const link=document.createElement('a')
 link.href=URL.createObjectURL(blob);link.download='LAW-'+Date.now()+'.'+name;link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
$('backup').onclick=()=>download(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),'json')
$('import').onchange=async e=>{
 try{
  const file=e.target.files[0]
  if(!file||file.size>150000)throw Error('Choose a scene JSON under 150 KB.')
  const scene=validate(JSON.parse(await file.text()))
  if(pending||busy)throw Error('Finish the current operation first.')
  set(scene,'Imported scene',0,true,true,[])
  $('edit').checked=true;lock()
  notice('Scene loaded. Undo restores the previous design.')
 }catch(e){error(e)}finally{e.target.value=''}
}
$('png').onclick=()=>{
 const wasVisible=grid.visible
 grid.visible=false
 try{
  draw()
  canvas.toBlob(blob=>{if(blob)download(blob,'png');else error('Image export failed. Try again.')},'image/png')
 }finally{grid.visible=wasVisible;draw()}
}
$('top').onclick=()=>{
 fit()
 const d=camera.position.distanceTo(controls.target)
 camera.position.copy(controls.target).add(new T.Vector3(0,d,.0001*d))
 controls.update();draw()
}
$('wire').onclick=()=>{
 wire=!wire
 $('wire').setAttribute('aria-pressed',wire)
 for(const part of group.children)part.material.wireframe=wire
 draw()
}
function move(from,to){
 if(busy||pending||!from.length)return
 const item=from.pop()
 to.push({data,title,index,thread})
 set(item.data,item.title,item.index,true,false,item.thread)
 $('edit').checked=true;lock()
}
$('undo').onclick=()=>move(undo,redo)
$('redo').onclick=()=>move(redo,undo)
window.addEventListener('keydown',e=>{
 if(e.target.matches('input,textarea,select')||$('guide').open)return
 if(e.ctrlKey&&e.key.toLowerCase()==='z'){e.preventDefault();$(e.shiftKey?'redo':'undo').click()}
})
if(!browserDemo){
 $('prompt').value=sessionStorage.getItem('lawStudioDraft')||''
 $('prompt').oninput=()=>sessionStorage.setItem('lawStudioDraft',$('prompt').value)
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();error('Graphics context lost. Reload Studio if the preview does not recover.')})
canvas.addEventListener('webglcontextrestored',()=>{draw();$('message').textContent=''})

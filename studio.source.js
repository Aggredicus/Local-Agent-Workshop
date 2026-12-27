import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
const $=id=>document.getElementById(id),view=$('view'),error=e=>$('message').textContent=e.message||e
const shapes=['box','cylinder','sphere','cone','torus']
const piece=(shape,size,position,color,rotation=[0,0,0])=>({shape,size,position,color,rotation})
const dark='#243548',white='#dce9eb',cyan='#41f4db',orange='#ff8c45'
const demo={parts:[
piece('cylinder',[2.9,.14,2.9],[0,.07,0],dark),piece('cylinder',[2.65,.045,2.65],[0,.155,0],cyan),
piece('sphere',[1.4,1.4,1.3],[0,1.48,0],white),piece('cylinder',[.72,.25,.72],[0,2.17,0],dark),
piece('box',[1.9,1.06,1.12],[0,2.8,0],white),piece('box',[1.7,.78,.15],[0,2.78,.58],dark),
piece('cylinder',[.06,.46,.06],[.53,3.54,0],dark),piece('sphere',[.21,.21,.21],[.53,3.8,0],orange),
...[-1,1].flatMap(s=>[piece('sphere',[.24,.31,.1],[s*.39,2.8,.66],cyan),piece('cylinder',[.47,.23,.47],[s*1.02,2.78,0],orange,[0,0,90]),piece('box',[.38,.76,.49],[s*.92,1.5,0],orange,[0,0,s*18]),piece('box',[.56,.69,.6],[s*.38,.61,0],dark),piece('box',[.62,.28,.91],[s*.38,.33,.12],white)])]}
function validate(data){
 if(!Array.isArray(data?.parts)||!data.parts.length||data.parts.length>18)throw Error('Expected 1–18 parts. Try a simpler scene.')
 return {parts:data.parts.map(p=>{
 const vec=(a,size=false)=>Array.isArray(a)&&a.length===3&&a.every(v=>Number.isFinite(v)&&Math.abs(v)<=10000&&(!size||v>0))
 if(!shapes.includes(p.shape)||!vec(p.size,true)||!vec(p.position)||!vec(p.rotation??[0,0,0])||!/^#[0-9a-f]{6}$/i.test(p.color))throw Error('Invalid geometry. Try regenerating with simpler dimensions.')
 return piece(p.shape,p.size,p.position,p.color,p.rotation)
 })}
}
const scene=new T.Scene(),group=new T.Group(),camera=new T.PerspectiveCamera(36,1,.01,1000)
const renderer=new T.WebGLRenderer({antialias:true,alpha:true})
renderer.setPixelRatio(Math.min(devicePixelRatio,2))
const canvas=renderer.domElement
view.append(canvas)
const controls=new OrbitControls(camera,canvas)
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
$('grid').onclick=()=>{grid.visible=!grid.visible;draw()}
$('spin').onclick=()=>{
 controls.autoRotate=!controls.autoRotate
 $('spin').textContent=controls.autoRotate?'Stop orbit':'Auto orbit'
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
let data,index=0,title,version=0,undo=[]
function inspect(i){
 index=i;const p=data.parts[i]
 $('part').value=i;$('shape').value=p.shape;$('color').value=p.color
 for(const k of variables)p[k].forEach((n,j)=>$(k+j).value=n)
 $('remove').disabled=data.parts.length===1;$('add').disabled=data.parts.length>=18
}
function set(next,name,i=0,reset=true,save=true){
 const checked=validate(next)
 if(save&&data){undo.push({data,title,index});if(undo.length>30)undo.shift()}
 data=checked;title=name;version++
 $('undo').disabled=!undo.length;$('message').textContent='';$('name').textContent=title
 for(const m of group.children){m.geometry.dispose();m.material.dispose()}
 group.clear();$('part').replaceChildren()
 data.parts.forEach((p,n)=>{
 const geometry=p.shape==='box'?new T.BoxGeometry():p.shape==='cylinder'?new T.CylinderGeometry(.5,.5,1,48):p.shape==='cone'?new T.ConeGeometry(.5,1,48):p.shape==='sphere'?new T.SphereGeometry(.5,40,28):new T.TorusGeometry(.38,.12,18,60)
 if(p.shape==='torus')geometry.scale(1,1,1/.24)
 const m=new T.Mesh(geometry,new T.MeshStandardMaterial({color:p.color,roughness:.72,metalness:.06}))
 m.name=p.shape+'_'+(n+1);m.scale.fromArray(p.size);m.position.fromArray(p.position);m.rotation.set(...p.rotation.map(T.MathUtils.degToRad))
 group.add(m);$('part').add(new Option((n+1)+' · '+p.shape,n))
 })
 inspect(i);$('badge').textContent=data.parts.length+' PARTS  /  PERSPECTIVE'
 if(reset)fit();else draw()
 localStorage.setItem('forgeScene',JSON.stringify({data,title}))
}
function change(fn){
 const copy=structuredClone(data)
 try{fn(copy.parts[index]);set(copy,'Edited scene',index,false)}catch(e){error(e);inspect(index)}
}
$('part').onchange=e=>inspect(+e.target.value)
$('shape').onchange=e=>change(p=>p.shape=e.target.value)
$('color').onchange=e=>change(p=>p.color=e.target.value)
$('demo').onclick=()=>set(demo,'Scout · sample')
$('add').onclick=()=>{const copy=structuredClone(data),p=structuredClone(copy.parts[index]);p.position[0]+=p.size[0];copy.parts.push(p);try{set(copy,'Edited scene',copy.parts.length-1)}catch(e){error(e)}}
$('remove').onclick=()=>set({parts:data.parts.filter((_,i)=>i!==index)},'Edited scene',0,false)
$('undo').onclick=()=>{const u=undo.pop();if(u)set(u.data,u.title,u.index,true,false)}
let down
canvas.addEventListener('pointerdown',e=>down=[e.clientX,e.clientY])
canvas.addEventListener('click',e=>{
 if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>4)return
 const r=canvas.getBoundingClientRect(),ray=new T.Raycaster()
 ray.setFromCamera({x:(e.clientX-r.left)*2/r.width-1,y:1-(e.clientY-r.top)*2/r.height},camera)
 const hit=ray.intersectObjects(group.children)[0];if(hit)inspect(group.children.indexOf(hit.object))
})
$('export').onclick=async()=>{
 try{
 const bytes=await new GLTFExporter().parseAsync(group,{binary:true})
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([bytes],{type:'model/gltf-binary'}));a.download='Local-Agent-Workshop-'+Date.now()+'.glb';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }catch(e){error(e)}
}
try{const saved=JSON.parse(localStorage.getItem('forgeScene'));set(saved.data,saved.title)}catch{$('demo').click()}
async function api(path,body){
 const r=await fetch('/'+path,{headers:{'X-Forge':'1'},...(body?{method:'POST',body:JSON.stringify(body)}:{})})
 const out=await r.json();if(!r.ok)throw Error(out.error||'Workshop unavailable');return out
}
let pending,busy=false
async function load(id){
 try{const job=await api('job/'+id);if(job.status!=='Done')throw Error(job.result||job.status);set(JSON.parse(job.result),'Scene #'+id)}
 catch(e){error(e)}
}
$('load').onclick=()=>load($('history').value)
if(/^#\d+$/.test(location.hash))load(Number(location.hash.slice(1)))
async function refresh(){
 try{
 const {jobs,available,live}=await api('state'),rows=jobs.filter(j=>j.kind==='Scene')
 function options(el,list){
 const prior=el.value
 if(el.dataset.list===JSON.stringify(list))return
 el.dataset.list=JSON.stringify(list);el.replaceChildren(...list.map(([v,t])=>new Option(t,v)))
 if(list.some(([v])=>String(v)===prior))el.value=prior
 }
 options($('model'),[['auto','Auto · 3D'],...available.sort((a,b)=>a.localeCompare(b)).map(m=>[m,m])])
 options($('history'),rows.map(j=>[j.id,'#'+j.id+' · '+j.status+' · '+j.title.slice(0,42)]))
 $('go').disabled=busy||!available.length
 const focus=rows.find(j=>j.id===pending?.id)||rows.find(j=>j.status==='Running')||rows[0]
 $('status').textContent=focus?'#'+focus.id+' · '+focus.model+' · '+focus.status+(focus.id===live?.id?' · '+live.phase+' · '+live.chars+' chars':''):'Ready'
 $('load').disabled=!$('history').value
 if(pending&&focus?.id===pending.id&&['Done','Failed','Cancelled'].includes(focus.status)){
 const p=pending;pending=null
 if(version===p.version||focus.status==='Failed')await load(p.id)
 else error('Preview changed. Load #'+p.id+' from history to view its result.')
 }
 }catch(e){$('status').textContent='Worker unavailable';$('go').disabled=true}
 finally{setTimeout(refresh,2200)}
}
$('form').onsubmit=async e=>{
 e.preventDefault();busy=true;$('go').disabled=true;$('message').textContent=''
 try{
 const v=version
 const {id}=await api('queue',{model:$('model').value,kind:'Scene',prompt:$('prompt').value+($('edit').checked?'\nModify this scene: '+JSON.stringify(data):''),due:Date.now()})
 pending={id,version:v};$('status').textContent='#'+id+' · Queued';$('prompt').value=''
 }catch(e){error(e)}finally{busy=false}
}
refresh()


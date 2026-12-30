import * as T from 'three'
import {OrbitControls} from './orbit.js'
const $=id=>document.getElementById(id), view=$('viewport'), scene=new T.Scene(), cam=new T.OrthographicCamera(-1,1,1,-1,.01,10000)
const renderer=new T.WebGLRenderer({antialias:true}), canvas=renderer.domElement
view.append(canvas)
renderer.setPixelRatio(Math.min(devicePixelRatio,2))
renderer.setClearColor(0xefeee7)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
const controls=new OrbitControls(cam,canvas)
controls.mouseButtons.LEFT=T.MOUSE.PAN
controls.mouseButtons.RIGHT=T.MOUSE.ROTATE
controls.screenSpacePanning=false
controls.maxPolarAngle=1.49
controls.minZoom=.005
controls.maxZoom=100
controls.autoRotateSpeed=1.3
const sun=new T.DirectionalLight(0xfff4df,2.05)
sun.position.set(-12,22,10)
sun.castShadow=true
sun.shadow.mapSize.set(2048,2048)
Object.assign(sun.shadow.camera,{left:-30,right:30,top:30,bottom:-30,far:90})
sun.shadow.normalBias=.018
scene.add(sun,new T.HemisphereLight(0xffffff,0xffead5,1.65))
const ground=new T.Mesh(new T.PlaneGeometry(6000,6000),new T.MeshStandardMaterial({color:0xe6e4da}))
ground.rotation.x=-Math.PI/2
ground.receiveShadow=true
const grid=new T.GridHelper(300,300,0xa9afa3,0xbfc1b7)
grid.position.y=.004
grid.material.transparent=true
grid.material.opacity=.46
scene.add(ground,grid)
const noise=new Uint8Array(128*128*4)
for(let i=0;i<noise.length;i+=4){noise.fill(202+Math.random()*53,i,i+3);noise[i+3]=255}
const map=new T.DataTexture(noise,128,128)
map.magFilter=T.LinearFilter
map.needsUpdate=true
const cube=new T.BoxGeometry(), bush=new T.DodecahedronGeometry(.5)
const defaults={House:[5,4,4],Garden:[5,4,.35],Wall:[8,.4,4]}
function item(type,x,z,owner,angle=0,[w,d,h]=defaults[type]){return {type,x,z,owner,angle,w,d,h}}
const sample={owners:[['Reuben','#d57b52'],['Simon','#5489bd'],['Levy','#78a765']],items:[item('House',-3.5,-2.5,0),item('House',3.5,-2.5,1),item('Garden',-3.5,2.5,2),item('Garden',3.5,2.5,1),item('Wall',0,0,0,90,[10,.35,4])]}
const key='courtyard-v1'
let state=JSON.parse(localStorage.getItem(key)||'null')||structuredClone(sample),sel=state.items.length-1,owner=state.items[sel]?.owner||0,mode=null,drag=null
if(!state.frontFirst){
 for(const wall of state.items){
  if(wall.split==='sides')[wall.owner,wall.second]=[wall.second,wall.owner]
 }
 owner=state.items[sel]?.owner??0
}
state.frontFirst=sample.frontFirst=true
const history=[],world=new T.Group()
scene.add(world)
function checkpoint(){history.push(JSON.stringify(state));if(history.length>80)history.shift()}
function save(){try{localStorage.setItem(key,JSON.stringify(state));statusLabel()}catch{$('filename').textContent="Storage full — export scene"};$('undo').disabled=!history.length}
function build(){
 world.traverse(m=>{m.material?.dispose();if(m.geometry&&m.geometry!==cube&&m.geometry!==bush)m.geometry.dispose()})
 world.clear()
 state.items.forEach((o,i)=>{
 const g=new T.Group()
 world.add(g)
 g.position.set(o.x,0,o.z)
 g.rotation.y=-o.angle*Math.PI/180
 g.scale.set(o.w,o.h,o.d)
 function part(x,y,z,w,h,d,tone=1,geo=cube,who=o.owner){
 const color=new T.Color(state.owners[who][1]).multiplyScalar(tone)
 const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,map,flatShading:true}))
 m.scale.set(w,h,d);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;m.userData.index=i;g.add(m)
 }
 if(o.type==='House'){
 part(0,.34,0,.94,.68,.94)
 for(let j=0;j<16;j++)part(0,.69+j*.02,0,1,.02,1-j/16,.79)
 part(0,.215,.475,.18,.43,.015,.42)
 for(const s of [-1,1]){
 for(const a of [-.29,.29])part(a,.4,s*.474,.16,.21,.014,.57)
 for(const a of [-.22,.22])part(s*.474,.4,a,.014,.21,.16,.57)
 }
 }else if(o.type==='Garden'){
 part(0,.23,0,1,.46,1,.72)
 for(let j=-2;j<=2;j++)for(let k=-3;k<=3;k++)part(j*.185,.7,k*.13,.17,.6,.125,1+(k%2)*.1,bush)
 }else{
 const axis={length:0,height:1,sides:2,shared:0}[o.split]
 const count=o.split==='shared'?12:axis===undefined?1:2
 for(let j=0;j<count;j++){
 const dims=[1,1,1],pos=[0,0,0]
 if(count===2){
 const fraction=o.fraction??.5
 const boundary=axis===2?1-fraction:fraction
 dims[axis]=j?1-boundary:boundary
 pos[axis]=j?boundary/2:(boundary-1)/2
 }else if(count>2){dims[axis]=1/count;pos[axis]=(j+.5)/count-.5}
 part(...pos.map((n,k)=>k===1?n+.5:n),...dims,1,cube,(axis===2?!j:j%2)?o.second:o.owner)
 }
 }
 if(state.guide){
 const y=4/o.h
 const points=[[-.505,-.505],[.505,-.505],[.505,.505],[-.505,.505],[-.505,-.505]].map(([x,z])=>new T.Vector3(x,y,z))
 const line=new T.Line(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color:0xc11557,depthTest:false}))
 line.renderOrder=9
 g.add(line)
 if(o.h<4){
 const stem=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(-.505,1,-.505),points[0]]),new T.LineDashedMaterial({color:0xc11557,dashSize:.12/o.h,gapSize:.09/o.h}))
 stem.computeLineDistances();g.add(stem)
 }
 }
 if(i===sel){
 const outline=new T.Box3Helper(new T.Box3(new T.Vector3(-.505,.001,-.505),new T.Vector3(.505,1.01,.505)),0x126651)
 outline.material.depthTest=false;outline.renderOrder=5;g.add(outline)
 }
 })
}
function panel(){
 const o=state.items[sel],p=$('props')
 p.innerHTML='<h3>Selection</h3>'
 if(o){
 p.innerHTML+='<h2>'+o.type+'</h2><small>Dimensions in amot</small>'
 for(const fields of [{w:'Width',d:'Depth',h:'Height'},{x:'X',z:'Z',angle:'Angle °'}]){
 const row=document.createElement('div');row.className='grid';p.append(row)
 for(const [k,name] of Object.entries(fields)){
 const label=document.createElement('label')
 label.innerHTML=name+'<input type=number step=any id="'+k+'" value="'+o[k]+'">'
 const input=label.lastChild
 input.onchange=()=>{
 const v=input.valueAsNumber
 if(Number.isFinite(v)&&Math.abs(v)<=1000&&(!'wdh'.includes(k)||v>=.01)){checkpoint();o[k]=v;build();save();if(o.split)panel()}
 input.value=o[k]
 }
 row.append(label)
 }}
 if(o.type==='Wall'){
 p.insertAdjacentHTML('beforeend','<h3>Wall ownership</h3><select id=split aria-label="Wall ownership"><option value="">Single owner</option><option value="length">Left / right sections</option><option value="sides">Front / back sections</option><option value="height">Bottom / top sections</option><option value="shared">Shared · alternating colors</option></select>')
 $('split').value=o.split||''
 $('split').onchange=()=>{
 checkpoint();const next=$('split').value
 
 o.split=next;owner=o.owner
 if(o.split&&(!Number.isInteger(o.second)||o.second===o.owner))o.second=(o.owner+1)%state.owners.length
 refresh()
 }
 if(o.split){
 const titles={length:['Left','Right'],sides:['Front (+Z)','Back (−Z)'],height:['Bottom','Top'],shared:['Owner 1','Owner 2']}[o.split]
 const row=document.createElement('div');row.className='row';p.append(row)
 const keys=['owner','second']
 keys.forEach((key,i)=>{
 const label=document.createElement('label');label.textContent=titles[i]
 const list=document.createElement('select');list.id='wall'+i
 state.owners.forEach(([name],index)=>list.add(new Option(name,index)))
 list.value=o[key];list.onchange=()=>{checkpoint();o[key]=Number(list.value);owner=o.owner;refresh()}
 label.append(list);row.append(label)
 })
 if(o.split!=='shared'){
 const total=o[{length:'w',height:'h',sides:'d'}[o.split]]
 const [first,last]=titles
 const group=document.createElement('div')
 group.style.marginBottom='16px'
 group.innerHTML='<div class=row><b>Division</b><small id=ratio></small></div><input id=cut type=range aria-label="First section percentage" min="0.01" max="99.99" step="0.01" style="width:100%;padding:0;margin:12px 0;accent-color:#176654"><div class=row><label>'+first+' (amot)<input type=number step=any id=firstSize></label><label>'+last+' (amot)<input type=number step=any id=lastSize></label></div><div class=row style="margin-top:10px"><button id=equal>50 / 50</button><button id=swap>⇄ Swap</button></div>'
 p.append(group)
 const fmt=n=>Number(n.toPrecision(9))
 function sync(){
 const f=o.fraction??.5
 $('ratio').textContent=fmt(f*100)+' / '+fmt(100-f*100)+'%'
 $('cut').value=f*100
 $('firstSize').value=fmt(total*f)
 $('lastSize').value=fmt(total*(1-f))
 }
 sync()
 let sliding=false
 $('cut').oninput=()=>{
 if(!sliding)checkpoint()
 sliding=true;o.fraction=Number($('cut').value)/100;sync();build();save()
 }
 $('cut').onchange=()=>{sliding=false}
 for(const id of ['firstSize','lastSize']){
 $(id).onchange=()=>{
 const f=$(id).valueAsNumber/total
 if(f>=.0001&&f<=.9999){checkpoint();o.fraction=id==='firstSize'?f:1-f;build();save()}
 sync()
 }
 }
 $('equal').onclick=()=>{checkpoint();o.fraction=.5;sync();build();save()}
 $('swap').onclick=()=>{checkpoint();[o.owner,o.second]=[o.second,o.owner];owner=o.owner;refresh()}
 }

 }
 }
 p.insertAdjacentHTML('beforeend','<div class=row><button id=rotate>↻ 90°</button><button id=remove style="color:#a33f31">Delete</button></div>')
 $('rotate').onclick=()=>{checkpoint();o.angle=(o.angle+90)%360;refresh()}
 $('remove').onclick=()=>{checkpoint();state.items.splice(sel,1);sel=-1;refresh()}
 }else p.innerHTML+='<h2>Courtyard</h2>Choose a tool above and click the ground to place it, or select an object to edit.'
 $('people').replaceChildren()
 state.owners.forEach(([name,color],i)=>{
 const row=document.createElement('div');row.className='person'
 row.innerHTML='<button>Assign</button><input type=color title="Edit shared color"><input type=text title="Rename owner">'
 const [b,c,n]=row.children
 if(o?.split)b.style.display='none'
 b.textContent=i===owner?'✓ Selected':o?'Assign':'Choose'
 b.classList.toggle('active',i===owner)
 b.onclick=()=>{owner=i;if(o){checkpoint();o.owner=i}refresh()}
 c.value=color;n.value=name
 c.onchange=()=>{checkpoint();state.owners[i][1]=c.value;build();save()}
 n.onchange=()=>{checkpoint();n.value=state.owners[i][0]=n.value.trim()||name;panel();save()}
 $('people').append(row)
 })
}
$('guide').onclick=()=>{checkpoint();state.guide=!state.guide;refresh()}
function refresh(){$('guide').classList.toggle('active',!!state.guide);build();panel();save()}
function tool(t){
 mode=t;$('hint').hidden=!t;$('hint').textContent='Click to place '+t+' · Esc to cancel'
 for(const b of $('add').children)b.classList.toggle('active',b.dataset.type===t)
 canvas.style.cursor=t?'crosshair':'grab'
}
for(const [type,path] of Object.entries({House:'M2 11 12 2 22 11M5 9V21H19V9M10 21V14H14V21',Garden:'M12 22V10Q3 11 3 3Q12 3 12 10M12 16Q12 7 22 7Q22 16 12 16M5 22H19',Wall:'M2 4H22V20H2ZM2 12H22M12 4V12M7 12V20M17 12V20'})){
 const b=document.createElement('button');b.dataset.type=type
 b.innerHTML='<svg viewBox="0 0 24 24"><path d="'+path+'"/></svg>'+type
 b.onclick=()=>{tool(mode===type?null:type);sel=-1;refresh()}
 $('add').append(b)
}
$('newOwner').onclick=()=>{checkpoint();owner=state.owners.push(['Owner '+(state.owners.length+1),'#9971ad'])-1;if(state.items[sel]?.split)owner=state.items[sel].owner;else if(state.items[sel])state.items[sel].owner=owner;refresh()}
function restore(s){state=s;sel=-1;owner=0;tool(null);refresh();fit()}
$('undo').onclick=()=>restore({...JSON.parse(history.pop()),fileId:state.fileId})
$('clearAll').onclick=()=>{checkpoint();restore({...state,items:[]})}
$('reset').onclick=()=>{checkpoint();restore({...structuredClone(sample),fileId:state.fileId})}
$('move').onclick=()=>{tool(null);$('move').classList.toggle('active')}
window.onkeydown=e=>{if(e.key==='Escape')tool(null)}
const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0))
function point(e){
 const r=canvas.getBoundingClientRect()
 ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},cam)
 return ray.ray.intersectPlane(plane,new T.Vector3())
}
const round=x=>Math.round(x*10)/10
let press=null
canvas.addEventListener('pointerup',e=>{
 if(press?.id!==e.pointerId)return
 if(Math.hypot(e.clientX-press.x,e.clientY-press.y)<4){
 sel=press.index
 owner=state.items[sel]?.owner??owner
 refresh()
 }
 press=null
},true)
canvas.addEventListener('pointerdown',e=>{
 if(e.button!==0)return
 const v=point(e)
 if(!v)return
 const hit=ray.intersectObject(world,true).find(h=>h.object.isMesh)
 if(!mode&&!(hit&&(e.shiftKey||$('move').classList.contains('active')))){
 press={id:e.pointerId,x:e.clientX,y:e.clientY,index:hit?.object.userData.index??-1}
 return
 }
 e.stopImmediatePropagation()
 if(mode){
 checkpoint();sel=state.items.push(item(mode,round(v.x),round(v.z),owner))-1;tool(null)
 }else{
 sel=hit.object.userData.index
 const o=state.items[sel];owner=o.owner
 drag={id:e.pointerId,x:o.x-v.x,z:o.z-v.z,moved:false}
 canvas.setPointerCapture(e.pointerId)
 }
 refresh()
},true)
canvas.onpointermove=e=>{
 if(drag?.id!==e.pointerId)return
 const v=point(e),o=state.items[sel]
 if(!v||!o)return
 if(!drag.moved){checkpoint();drag.moved=true}
 o.x=round(v.x+drag.x);o.z=round(v.z+drag.z)
 world.children[sel].position.set(o.x,0,o.z)
 $('x').value=o.x;$('z').value=o.z
}
canvas.onlostpointercapture=()=>{drag=null;save()}
function resize(){
 const w=view.clientWidth,h=view.clientHeight,a=w/h
 renderer.setSize(w,h)
 Object.assign(cam,{left:-10*a,right:10*a,top:10,bottom:-10})
 cam.updateProjectionMatrix()
}
function fit(top=false){
 const box=new T.Box3().setFromObject(world),size=box.getSize(new T.Vector3())
 box.getCenter(controls.target)
 cam.position.copy(controls.target).add(top?new T.Vector3(0,3000,.1):new T.Vector3(1350,1750,2450))
 controls.update()
 const span=new T.Vector3()
 for(let i=0;i<8;i++){
 const v=new T.Vector3(i&1?size.x:-size.x,i&2?size.y:-size.y,i&4?size.z:-size.z)
 v.applyQuaternion(cam.quaternion.clone().invert())
 span.x=Math.max(span.x,Math.abs(v.x));span.y=Math.max(span.y,Math.abs(v.y))
 }
 cam.zoom=Math.min(cam.right*1.65/Math.max(6,span.x),12.7/Math.max(6,span.y))
 cam.updateProjectionMatrix()
}
$('fit').onclick=()=>fit()
$('topView').onclick=()=>fit(true)
$('spin').onclick=()=> $('spin').classList.toggle('active',controls.autoRotate=!controls.autoRotate)
for(const id of ['plus','minus'])$(id).onclick=()=>{cam.zoom=T.MathUtils.clamp(cam.zoom*(id==='plus'?1.25:.8),.005,100);cam.updateProjectionMatrix()}
const libKey='courtyard-library-v1'
let entries=JSON.parse(localStorage.getItem(libKey)||'[]'),folder=null
const lookup=id=>entries.find(e=>e.id===id)
const active=()=>lookup(state.fileId)
const snapshot=()=>{const {fileId,...data}=state;return data}
const dirty=()=>!active()||JSON.stringify(active().data)!==JSON.stringify(snapshot())
function statusLabel(){
 const title=(active()?.name||'Untitled')+(dirty()?' • Draft':' • Saved')
 $('filename').textContent=title
 $('current').textContent='Editing '+title
}
function commit(next){
 try{localStorage.setItem(libKey,JSON.stringify(next));entries=next;return true}
 catch{alert('Could not save. Export your scene to disk and free browser storage.');return false}
}
function nameDialog(title,initial,done,except){
 $('nameHeading').textContent=title
 const input=$('titleInput')
 input.value=initial
 input.setCustomValidity('')
 input.oninput=()=>input.setCustomValidity('')
 $('nameForm').onsubmit=e=>{
 e.preventDefault()
 const name=input.value.trim()
 if(!name||entries.some(x=>x.parent===folder&&x.id!==except&&x.name.toLowerCase()===name.toLowerCase())){
 input.setCustomValidity('Choose a unique, nonempty name.');input.reportValidity();return
 }
 $('naming').close();done(name)
 }
 $('naming').showModal();input.select()
}
$('cancelName').onclick=()=>$('naming').close()
function create(name,data){
 const entry={name,parent:folder,id:crypto.randomUUID(),data}
 if(!commit([...entries,entry]))return
 if(data){state.fileId=entry.id;save();$('library').close()}
 else renderFiles()
}
function storeScene(){
 const file=active()
 if(!file){showFiles();$('saveAs').click();return}
 if(commit(entries.map(e=>e===file?{...e,data:snapshot()}:e)))save()
}
function showFiles(){
 entries=JSON.parse(localStorage.getItem(libKey)||'[]')
 if(!lookup(folder))folder=null
 renderFiles();$('library').showModal()
}
function switchScene(data,fileId){
 if(dirty()&&!confirm('Replace the working draft? Choose Cancel to save it first.'))return
 history.length=0
 $('library').close()
 restore({...structuredClone(data),fileId})
}
function renderFiles(){
 statusLabel()
 const target=$('listing')
 target.replaceChildren()
 const path=['My scenes']
 for(let x=lookup(folder);x;x=lookup(x.parent))path.push(x.name)
 $('path').textContent=path.reverse().join(' / ')
 function action(parent,name,fn){
 const b=document.createElement('button');b.textContent=name;b.onclick=fn;parent.append(b)
 }
 if(folder)action(target,'↑ Up one folder',()=>{folder=lookup(folder).parent;renderFiles()})
 const children=entries.filter(e=>e.parent===folder).sort((a,b)=>Number(!!a.data)-Number(!!b.data)||a.name.localeCompare(b.name))
 if(!children.length)target.append('This folder is empty.')
 for(const entry of children){
 const row=document.createElement('div');row.className='entry'
 const label=document.createElement('b')
 label.textContent=(entry.data?'▤ ':'📁 ')+entry.name
 label.title=entry.name;row.append(label)
 action(row,'Open',()=>{
 if(entry.data)switchScene(entry.data,entry.id)
 else{folder=entry.id;renderFiles()}
 })
 action(row,'Rename',()=>nameDialog('Rename',entry.name,name=>{
 if(commit(entries.map(x=>x===entry?{...x,name}:x)))renderFiles()
 },entry.id))
 if(entry.data){
 const move=document.createElement('select')
 move.style.cssText='width:104px;margin:0;font-size:12px'
 move.add(new Option('Move to…',''))
 move.add(new Option('My scenes','root'))
 for(const x of entries.filter(e=>!e.data)){
 let title=x.name
 for(let p=lookup(x.parent);p;p=lookup(p.parent))title=p.name+' / '+title
 move.add(new Option(title,x.id))
 }
 move.onchange=()=>{
 if(!move.value)return
 if(commit(entries.map(x=>x===entry?{...x,parent:move.value==='root'?null:move.value}:x)))renderFiles()
 }
 row.append(move)
 }
 action(row,'Delete',()=>{
 if(entries.some(x=>x.parent===entry.id))return alert('Move or remove the contents first.')
 if(confirm('Delete “'+entry.name+'”?')&&commit(entries.filter(x=>x!==entry))){
 if(state.fileId===entry.id){delete state.fileId;save()}
 renderFiles()
 }
 })
 target.append(row)
 }
}
$('files').onclick=showFiles
$('storeScene').onclick=storeScene
$('saveAs').onclick=()=>nameDialog('Save scene as',active()?active().name+' copy':'',name=>create(name,snapshot()))
$('folder').onclick=()=>nameDialog('New folder','',name=>create(name,null))
$('closeFiles').onclick=()=>$('library').close()
$('blank').onclick=()=>switchScene({...snapshot(),items:[]},undefined)
$('download').onclick=()=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(snapshot(),null,2)],{type:'application/json'}))
 a.download=(active()?.name||'Courtyard')+'.json';a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
$('upload').onclick=()=>$('picker').click()
$('picker').onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 e.target.value=''
 try{
 const data=JSON.parse(await file.text())
 const {items,owners}=data
 const validOwner=i=>Number.isInteger(i)&&i>=0&&i<owners.length
 if(!Array.isArray(owners)||!owners.length||!owners.every(x=>Array.isArray(x)&&typeof x[0]==='string'&&/^#[a-f0-9]{6}$/i.test(x[1]))||
 !Array.isArray(items)||!items.every(o=>Object.hasOwn(defaults,o.type)&&validOwner(o.owner)&&
 [o.w,o.d,o.h].every(n=>Number.isFinite(n)&&n>=.01&&n<=1000)&&
 [o.x,o.z,o.angle].every(n=>Number.isFinite(n)&&Math.abs(n)<10000)&&
 (!o.split||(['height','length','sides','shared'].includes(o.split)&&validOwner(o.second)))&&
 (o.fraction===undefined||Number.isFinite(o.fraction)&&o.fraction>0&&o.fraction<1)))throw Error()
 switchScene({owners,items,frontFirst:true,guide:!!data.guide},undefined)
 }catch{alert('Choose a valid exported courtyard JSON file.')}
}
document.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){
 e.preventDefault()
 if(!$('naming').open&&!$('library').open){document.activeElement.blur();storeScene()}
 }
})

refresh();resize();fit()
new ResizeObserver(resize).observe(view)
renderer.setAnimationLoop(()=>{if(!drag)controls.update();renderer.render(scene,cam)})

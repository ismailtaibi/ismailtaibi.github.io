// Grinder. The source tessellation is stored in model coordinates, in 0.02 mm increments.
;(()=>{
 const view=$('#viewport'),still=$('#render'),canvas=$('#cad'),ctx=canvas.getContext('2d'),rail=$('#assembly'),list=$('#features'),guide=$('#partguide'),sel=$('#views')
 const [head,parts]=JSON.parse($('#components').textContent)
 const groups=[[15,17],[16],[2],[6,7],[1],[10],[13],[8,9,11,12]]
 const anchors=[[287,-23,25],[231,-14,7],[90,-8,6],[45,0,21],[0,-47,-22],[0,0,76],[112,-73,-67],[135,-32,-24]]
 const shifts={1:[-54,25],10:[-54,25],3:[-98,25],5:[-122,25],2:[0,25],4:[-19,25],6:[0,25],7:[0,25],8:[0,25],9:[0,25],13:[0,-30],15:[92,25],16:[36,25],17:[92,25]}
 const pi=Math.PI,angles={pers:[-.57,.43],iso:[-pi/4,Math.asin(1/Math.sqrt(3))],front:[0,0],side:[-pi/2,0],top:[0,pi/2]}
 let yaw=-.57,pitch=.43,zoom=1,mode='photo',step=40,chosen=-1,playing=0,last=0,dir=-1,pending,mesh,raf=0,timer,returnTo,serial=0
 const points=parts.map((a,i)=>{
 const b=document.createElement('button');b.setAttribute('aria-label',a[0]);b.title=a[0];b.textContent=i+1
 b.onclick=()=>pick(i);list.append(b);return b
 })
 function pick(i){
  chosen=i
  for(const b of all('[data-part]'))b.setAttribute('aria-pressed',+b.dataset.part===i)
  points.forEach((b,n)=>b.setAttribute('aria-pressed',n===i))
  const [title,...spec]=parts[i]
  $('#partcard').innerHTML='<strong>'+title+'</strong>'+spec.map((v,j)=>'<p><b>'+head[j]+'</b> '+v+'</p>').join('')
  render()
 }
 all('[data-part]').forEach(b=>b.onclick=()=>pick(+b.dataset.part))
 function showParts(open){
  guide.hidden=!open;list.hidden=!open;$('#points').setAttribute('aria-expanded',open);$('#points b').textContent=open?'−':'+'
  if(open){if(mode==='photo')switchMode('solid');pick(Math.max(0,chosen));if(!big.open)lab.scrollIntoView({block:'start'})}
  else{chosen=-1;render()}
 }
 list.hidden=true
 $('#points').onclick=()=>showParts(guide.hidden)
 const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
 async function load(){
  if(mesh||pending)return
  try{
   pending=true
   if(!ctx)throw Error('Canvas 2D unavailable')
   $('#cadstatus').textContent=tr('Ouverture du modèle…','Opening model…')
   await script('geometry')
   const buffer=await new Response(new Blob([Uint8Array.from(atob(window.grinderData),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
   delete window.grinderData
   const [n,f,l]=new Uint32Array(buffer,0,3)
   mesh={n,src:new Int16Array(buffer,12,4*n),bytes:new Uint8Array(buffer,12,8*n),faces:new Uint16Array(buffer,12+n*8,3*f),edges:new Uint16Array(buffer,12+n*8+6*f,2*l),x:new Float32Array(n),y:new Float32Array(n),z:new Float32Array(n)}
   $('#cadstatus').textContent='';render()
  }catch{
   const requested=chosen;switchMode("photo");document.getElementById("cadstatus").dataset.lite=1; if(requested>=0)showParts(true)
   $('#cadstatus').textContent=tr('Mode léger actif. Utilisez le curseur de montage et les fiches.','Light mode. Use the assembly slider and component notes.')
   for(const b of all('[data-mode]:not([data-mode=photo])'))b.disabled=true
   for(const o of sel.options)if(!['pers','profile'].includes(o.value))o.disabled=true
  }finally{pending=false}
 }
 // Orthographic projection. Depth is measured towards the camera.
 function draw(fast){
  const {n,src,bytes,faces,edges,x,y,z}=mesh,wire=mode==='wire',cut=mode==='section'
  const w=view.clientWidth,h=view.clientHeight
  if(!w||!h)return
  const d=Math.min(fast?1:Math.max(devicePixelRatio,1.35),Math.sqrt((fast?180000:1150000)/(w*h)))
  const W=Math.round(w*d),H=Math.round(h*d),f=step/40
  if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
  const ca=Math.cos(yaw),sa=Math.sin(yaw),cb=Math.cos(pitch),sb=Math.sin(pitch)
  let x0=1e6,x1=-1e6,y0=1e6,y1=-1e6
  for(let i=0;i<n;i++){
   const shift=shifts[bytes[i*8+6]],u=src[4*i]/50+(shift?shift[0]*f:0),v=src[4*i+1]/50,r=src[4*i+2]/50+(shift?shift[1]*f:0)
   const dep=u*sa-v*ca
   x[i]=u*ca+v*sa;y[i]=dep*sb-r*cb;z[i]=dep*cb+r*sb
   if(x[i]<x0)x0=x[i];if(x[i]>x1)x1=x[i];if(y[i]<y0)y0=y[i];if(y[i]>y1)y1=y[i]
  }
  const k=Math.min(W*.90/(x1-x0),H*.83/(y1-y0))*zoom,ox=(W-k*(x0+x1))/2,oy=(H-k*(y0+y1))/2
  for(let i=0;i<n;i++){x[i]=ox+k*x[i];y[i]=oy+k*y[i];z[i]*=k}
  const img=ctx.createImageData(W,H),pixels=new Uint32Array(img.data.buffer)
  const focus=groups[chosen]||[]
  if(wire){
   ctx.clearRect(0,0,W,H);ctx.lineWidth=Math.max(.7,d*.68)
   for(let pass=0;pass<=(chosen>=0?1:0);pass++){
    ctx.strokeStyle=pass?'#47a1ff':'#dbe4ef78';ctx.beginPath()
    for(let i=0;i<edges.length;i+=2){
     const a=edges[i],b=edges[i+1]
     if(+focus.includes(bytes[8*a+6])!==pass)continue
     ctx.moveTo(x[a],y[a]);ctx.lineTo(x[b],y[b])
    }ctx.stroke()
   }
  }else{
   const depth=new Float32Array(W*H).fill(-Infinity)
   for(let i=0;i<faces.length;i+=3){
    const a=faces[i],b=faces[i+1],c=faces[i+2],g=bytes[a*8+6]
    const ya=src[4*a+1],yb=src[4*b+1],yc=src[4*c+1]
    if(cut&&ya<0&&yb<0&&yc<0)continue
    const ax=x[a],ay=y[a],az=z[a],bx=x[b],by=y[b],bz=z[b],cx=x[c],cy=y[c],cz=z[c]
    const u=bx-ax,v=by-ay,r=bz-az,U=cx-ax,V=cy-ay,R=cz-az
    const det=u*V-v*U
    if(Math.abs(det)<.001)continue
    const left=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),right=Math.min(W-1,Math.floor(Math.max(ax,bx,cx))),top=Math.max(0,Math.ceil(Math.min(ay,by,cy))),bottom=Math.min(H-1,Math.floor(Math.max(ay,by,cy)))
    if(left>right||top>bottom)continue
    const nx=v*R-r*V,ny=r*U-u*R,inv=Math.sign(det)/Math.sqrt(nx*nx+ny*ny+det*det)
    const diffuse=Math.max(0,inv*(-.35*nx-.76*ny+.54*det)),spec=Math.pow(Math.max(0,inv*(-.24*nx-.38*ny+.89*det)),28)
    const base=g===15||g===17||g===10?76:g===1?128:g===2||g===16?208:170
    const level=Math.min(243,base*(.42+.73*diffuse)+123*spec+28*(1-det*inv))|0
    const color=focus.includes(g)?0xff000000|(Math.min(255,level+93)<<16)|(level*.74+28<<8)|level*.18:0xff000000|((level+9)<<16)|((level+3)<<8)|level
    const dx=V/det,ex=-v/det
    for(let py=top;py<=bottom;py++){
     let l=((left-ax)*V-(py-ay)*U)/det,m=((py-ay)*u-(left-ax)*v)/det,j=py*W+left
     for(let px=left;px<=right;px++,j++,l+=dx,m+=ex){
      if(l<-.00001||m<-.00001||l+m>1.00001)continue
      if(cut&&ya+l*(yb-ya)+m*(yc-ya)<0)continue
      const zz=az+l*r+m*R
      if(zz>depth[j]){depth[j]=zz;pixels[j]=color}
     }
    }
   }
   ctx.putImageData(img,0,0)
  }
  if(!guide.hidden){
   const placed=[]
   anchors.forEach(([x,y,z],i)=>{
    const shift=shifts[groups[i][0]];if(shift){x+=f*shift[0];z+=f*shift[1]}
    let a=clamp(w*(ox+k*(x*ca+y*sa))/W,15,w-15),b=clamp(h*(oy+k*((x*sa-y*ca)*sb-z*cb))/H,16,h-16)
    for(let j=0;j<15&&placed.some(([x,y])=>Math.hypot(x-a,y-b)<31);j++)b=(b+33>h-15)?17:b+33
    placed.push([a,b]);points[i].style.left=a+'px';points[i].style.top=b+'px'
   })
  }
 }
 function render(fast=false){
  rail.value=step;rail.style.setProperty('--p',step*2.5+'%')
  $('#dim').hidden=mode!=='photo'||zoom!==1||step!==40||sel.value==='profile'
  if(mode!=='photo'&&!mesh){if(!pending)load();return}
  const phot=mode==='photo'
  canvas.hidden=phot;still.hidden=!phot;list.hidden=phot||guide.hidden
  $('#cadstatus').textContent=mode==='section'?tr('Plan médian ouvert · Les surfaces de coupe ne sont pas rebouchées.','Open centre section · Cut faces are uncapped.'):phot?'':tr('STEP préliminaire · Carter et détails illustratifs.','Preliminary STEP · Illustrative guard and details.')
  cancelAnimationFrame(raf)
  if(phot){
   const file=sel.value==='profile'?'profil':step===40?(big.open||zoom>1?'eclate':'poster'):!step?'machine':'mouvement/'+String(step).padStart(2,'0')
   const token=++serial
   if(still.dataset.frame!==file){
    still.dataset.frame=file
    const next=new Image();next.onload=()=>{if(serial===token)still.src=next.src};next.src=asset('assets/cad/'+file+'.webp')
   }
   still.style.transform='scale('+zoom+')'
  }else{
   raf=requestAnimationFrame(()=>draw(fast))
   clearTimeout(timer);if(fast)timer=setTimeout(()=>render(),125)
  }
 }
 function switchMode(next){
  if(next!=='photo'&&$('#cadstatus').dataset.lite)return
  mode=next
  if(next==='photo'){sel.value='pers';guide.hidden=true;chosen=-1;$('#points').setAttribute('aria-expanded','false');$('#points b').textContent='+'}
  else if(sel.value==='profile')sel.value='pers'
  for(const b of all('[data-mode]'))b.setAttribute('aria-pressed',b.dataset.mode===next)
  render()
 }
 function pause(){
  cancelAnimationFrame(playing);playing=0;last=0;$('#cycle').innerHTML=icon('run');$('#cycle').setAttribute('aria-label',tr('Animer le montage','Animate assembly'))
 }
 function frame(t){
  if(t-last>50){
   last=t;step=clamp(step+dir,0,40);render(true)
   if(step===0||step===40){pause();render();return}
  }playing=requestAnimationFrame(frame)
 }
 function start(){
  if(playing){pause();return}
  if(sel.value==='profile')sel.value='pers'
  dir=step>=20?-1:1
  if(mode==='photo')for(let i=1;i<40;i++)(new Image()).src=asset('assets/cad/mouvement/'+String(i).padStart(2,'0')+'.webp')
  $('#cycle').innerHTML=icon('hold');$('#cycle').setAttribute('aria-label',tr('Pause','Pause'));playing=requestAnimationFrame(frame)
 }
 $('#cycle').onclick=start
 rail.oninput=()=>{pause();step=+rail.value;if(sel.value==='profile')sel.value='pers';render(true)}
 for(const b of all('[data-pos]'))b.onclick=()=>{rail.value=b.dataset.pos;rail.oninput()}
 for(const b of all('[data-mode]'))b.onclick=()=>switchMode(b.dataset.mode)
 sel.onchange=()=>{
  pause();zoom=1
  if(sel.value==='profile'){step=0;switchMode('photo');sel.value='profile';render();return}
  ;[yaw,pitch]=angles[sel.value];switchMode(mode==='photo'?'solid':mode)
 }
 function reset(){pause();[yaw,pitch]=angles.pers;zoom=1;step=40;switchMode('photo')}
 $('#resetCam').onclick=reset
 function magnify(scale){zoom=clamp(zoom*scale,.6,3.5);render(true)}
 $('#plus').onclick=()=>magnify(1.2);$('#minus').onclick=()=>magnify(1/1.2)
 const drag=new Map()
 function turn(dx,dy){
  if(mode==='photo')switchMode('solid')
  yaw+=dx;pitch+=dy;sel.value='pers';render(true)
 }
 view.ondblclick=reset
 view.onpointerdown=e=>{if(e.button!==0)return;view.setPointerCapture(e.pointerId);drag.set(e.pointerId,[e.clientX,e.clientY])}
 function distance(){const [a,b]=drag.values();return Math.hypot(a[0]-b[0],a[1]-b[1])}
 view.onpointermove=e=>{
  if(!drag.has(e.pointerId))return
  const [x,y]=drag.get(e.pointerId),old=drag.size===2?distance():0
  drag.set(e.pointerId,[e.clientX,e.clientY])
  if(old)magnify(distance()/old)
  else if(Math.abs(x-e.clientX)+Math.abs(y-e.clientY)>.1)turn((x-e.clientX)*.011,(e.clientY-y)*.011)
 }
 view.onlostpointercapture=view.onpointerup=view.onpointercancel=e=>{drag.delete(e.pointerId);render()}
 view.onwheel=e=>{if(!$('#big').open&&document.activeElement!==view)return;e.preventDefault();magnify(Math.exp(-e.deltaY*.001)) }
 view.onkeydown=e=>{
  const delta={ArrowLeft:[.15,0],ArrowRight:[-.15,0],ArrowDown:[0,.15],ArrowUp:[0,-.15]}
  if(delta[e.key])turn(...delta[e.key]);else if(e.key==='Home')reset();else if(['+','=','-'].includes(e.key))magnify(e.key==='-'?.88:1.14);else return
  e.preventDefault()
 }
 const big=$('#big'),lab=$('#lab'),dock=$('#dock')
 function size(open){
  pause()
  if(open){returnTo=document.activeElement;dock.style.height=dock.offsetHeight+'px';big.append(lab);big.showModal();view.focus({preventScroll:true})}
  else{dock.append(lab);dock.style.height='';returnTo?.focus({preventScroll:true})}
  const btn=$('#expandCam')
  btn.innerHTML=icon(open?'collapse':'expand');btn.title=open?tr('Fermer','Close'):tr('Plein écran','Full screen');btn.setAttribute('aria-label',btn.title);render()
 }
 $('#expandCam').onclick=()=>big.open?big.close():size(true)
 $('#openlab').onclick=()=>{size(true);switchMode('solid')}
 big.onclose=()=>size(false)
 new ResizeObserver(()=>render()).observe(view)
 new IntersectionObserver(entries=>{if(!entries[0].isIntersecting)pause()}).observe(view)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
 window.addEventListener('motionchange',e=>{if(!e.detail)pause()})
 still.dataset.frame='poster';render()
})()

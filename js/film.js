;(()=>{
 'use strict'
 const hero=$('#thefilm'),frame=$('.cinema'),stage=$('.screening'),screen=$('#screen'),g=screen.getContext('2d',{alpha:false})
 const theater=$('#theater'),seek=$('#reel-time'),switcher=$('#reel-play'),speed=$('#reel-speed'),wide=$('#reel-expand')
 const buttons=Array.from(frame.querySelectorAll('[data-ride]')),motion=matchMedia('(prefers-reduced-motion: reduce)')
 const sin=Math.sin,cos=Math.cos,pi=Math.PI,min=Math.min,max=Math.max,full=pi*2
 let W=1600,H=640,px=1,seed=5009,scene=-1,last=0,elapsed=0,speedIndex=0,paused=quiet(),visible=false,raf=0,ready=false,loading=false
 const rates=[1,1.5,2,.5],labels=fr?['Un avion de ligne survole les montagnes et s’incline au-dessus des nuages.','Un coupé blanc roule devant les lumières de la ville.','Un train à grande vitesse franchit un viaduc entre les sommets.']:['An airliner takes off and banks above the mountains.','A white sports car passes city lights.','A high-speed train crosses a mountain viaduct.']
 const noise=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
 function rect(x,y,w,h,fill){g.fillStyle=fill;g.fillRect(x,y,w,h)}
 function ball(x,y,r,fill){g.beginPath();g.arc(x,y,r,0,full);g.fillStyle=fill;g.fill()}
 function grad(x,y,u,v,cols){const k=g.createLinearGradient(x,y,u,v);cols.forEach((c,i)=>k.addColorStop(i/(cols.length-1),c));return k}
 function halo(x,y,rx,ry,strength){
  g.save();g.translate(x,y);g.scale(1,ry/rx)
  const fill=g.createRadialGradient(0,0,0,0,0,rx)
  fill.addColorStop(0,'rgba(255,255,255,'+strength+')');fill.addColorStop(.22,'rgba(255,255,255,'+strength*.52+')');fill.addColorStop(1,'#ffffff00')
  rect(-rx,-rx,2*rx,2*rx,fill);g.restore()
 }
 function slope(x,y,u,v,l,col){g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.lineWidth=l;g.strokeStyle=col;g.stroke()}
 function layer(img,offset,y,w,h,opacity=1){
  g.globalAlpha=opacity
  for(let x=-(offset%w);x<W;x+=w){
   const st=Math.round(x*px),en=Math.round((x+w)*px)
   g.drawImage(img,st/px,y,(en-st)/px,h)
  }
  g.globalAlpha=1
 }
 // City lights are generated once, independently of the refresh rate.
 function skyline(d){
  const b=document.createElement('canvas');b.width=2400;b.height=460
  const pen=b.getContext('2d')
  let x=-15
  while(x<b.width){
   const w=25+noise()*82,h=54+noise()**2*(d?216:361),y=460-h
   pen.fillStyle=d?'#101010':'#222';pen.fillRect(x,y,w,h)
   pen.fillRect(x+6,y-7,w*.6,8)
   if(h>190){
    pen.fillRect(x+15,y-39,2,36);pen.fillStyle='#aaa';pen.fillRect(x+14,y-40,4,3)
   }
   pen.fillStyle=d?'#1c1c1c':'#333';pen.fillRect(x,y,w*.19,h)
   const size=2+noise()*8
   for(let r=y+8;r<460;r+=9){
    const bright=noise()>.83
    for(let j=x+4;j<x+w-5;j+=size+4){
     const a=noise()
     if(a>.46)continue
     pen.fillStyle=bright?'#ababab':a<.10?'#bbb':'#424242'
     pen.fillRect(j,r,size,2+noise()*2)
    }
   }
   x+=w+noise()*12
  }
  return b
 }
 const stars=[],cars={},planes=[],town=[]
 async function prepare(){
  if(loading)return
  loading=true
  const elements=[]
  for(const [key,source] of Object.entries(VEHICLES)){
   const pic=new Image()
   pic.src=source
   if(key.startsWith('f'))planes[+key.slice(1)]=pic
   else cars[key]=pic
   elements.push(pic)
  }
  for(let i=0;i<290;i++)stars.push([noise(),noise()*.72,noise()*1.1+.2,noise()*full])
  town.push(skyline(false),skyline(true))
  await Promise.all(elements.map(p=>p.decode().catch(()=>{})))
  if(elements.some(p=>!p.naturalWidth)){hero.classList.add('fallback');return}
  ready=true;size();activate()
 }
 function atmosphere(t,night=false,rail=false){
  rect(0,0,W,H,grad(0,0,0,530,night?['#010101','#171717','#656565']:['#070707','#414141','#bbb','#ddd']))
  for(const [x,y,r,p] of stars){
   g.globalAlpha=(.5+.38*sin(t*.54+p))*(1-y)
   ball(x*W,y*H,r,'#fff')
  }
  g.globalAlpha=1
  const moonX=W*(night?.23:rail?.28:.748),moonY=night?135:rail?118:135
  halo(moonX,moonY,night?148:309,night?148:299,night?.23:.44)
  ball(moonX,moonY,night?30:rail?50:58,'#e9e9e9')
  layer(cars.vapeur,470+18*t,-41,1990,388,night?.23:.59)
 }
 const windButton=$('#wind'),windCaption=$('#wind-note')
 let wind=false
 windButton.onclick=()=>{
  wind=!wind;windButton.setAttribute('aria-pressed',String(wind))
  windCaption.hidden=!wind;paint()
 }
 // Illustrative streamlines shaped around each silhouette. No CFD values are inferred.
 function traceFlow(kind,t,x0,y0,span,pitch=0){
  if(!wind)return
  g.save()
  rect(0,0,W,H,'#08080868')
  g.translate(x0,y0);g.rotate(pitch)
  const isPlane=kind===0,train=kind===2
  const shape=isPlane?[.001,.055,.075,.081,.082,.084,.085,.084,.082,.08,.045,.002]:
    train?[.168,.168,.168,.168,.168,.168,.168,.166,.146,.117,.096,.077,.045]:
    [.115,.144,.16,.193,.228,.243,.243,.22,.179,.139,.117,.086,.051]
  const space=max(span*.017,13),maxY=span*(isPlane?.008:.031)
  g.lineCap='round'
  for(let n=isPlane?-7:1;n<=8;n++){
   if(!n)continue
   const outer=Math.abs(n),dir=n<0?1:-1
   const line=new Path2D()
   const ease=q=>q<0?0:q>1?1:q*q*(3-2*q)
   for(let x=-W*1.43;x<W*1.5;x+=min(8,span/60)){
    const p=x/span,k=max(0,min(shape.length-1.0001,p*(shape.length-1))),i=Math.floor(k)
    const r=k-i,b0=shape[max(0,i-1)],b1=shape[i],b2=shape[i+1],b3=shape[min(i+2,shape.length-1)]
    const thickness=(b0*(1-r)**3+b1*(4-6*r*r+3*r**3)+b2*(4-6*(1-r)**2+3*(1-r)**3)+b3*r**3)/6
    const bend=ease((1.29-p)/.47)*(train?1:ease((p+.48)/.55))
    const calm=(isPlane?0:maxY)+space*(outer-.58)*1.21
    const roof=span*thickness+space*(outer-.1)+(isPlane?.004*span:0)
    const wake=(train?0:ease((.12-p)/.53))*sin(p*21+t*4+outer*.85)*space*.45
    const y=dir*(calm+(roof-calm)*bend+wake)+(isPlane?(p-.5)*span*.11*bend:0)
    line.lineTo(x,y)
   }
   const strength=.95-.066*outer
   g.globalAlpha=strength
   g.lineWidth=1.45/px;g.strokeStyle='#ffffff62';g.stroke(line)
   g.setLineDash([span*.033,span*.028,span*.007,span*(.098+.017*(outer%3))])
   g.lineDashOffset=span*(t*(.69+.025*(outer%3))+n*.092)
   g.lineWidth=1.65/px;g.strokeStyle='#ffffffed';g.stroke(line)
   g.setLineDash([])
  }
  g.restore()
 }

 function flight(u,t){
  atmosphere(t)
  const a=full*u
  layer(cars.mont,425+23*t,205+28*sin(a),2350,540,.54)
  layer(cars.vapeur,175+83*t,165,2260,508,.94)
  layer(cars.mont,1410+74*t,402,1970,465,.76)
  layer(cars.vapeur,675+138*t,297,1930,409,.79)
  const sz=min(W*.917,1100)*(1-.091*cos(a)),x=W*(.493+.047*sin(a-.68)),y=H*(.481+.069*cos(a-.29)) + 82*max(0,1-t/3.5)**2
  const k=10-9.97*cos(a),m=Math.floor(k)
  const tilt=(-.113-.093*sin(a-.24)+.046*cos(a))*min(1,t/1.35)
  if(t<3.6){
   const line=y+sz*.095+200*(t/3.6)**2
   rect(0,line,W,270,grad(0,line,0,line+150,['#252930','#08090b']))
   rect(0,line,W,3,'#babfc8')
   for(let i=-((t*320+t*t*100)%320);i<W;i+=320)rect(i,line+40,175,7,'#fff')
   if(t<1.6)for(const off of [-.18,.28]){
    const xx=x+off*sz
    slope(xx,y+.045*sz,xx,line-7,4,'#555')
    ball(xx,line-7,8,'#111')
   }
  }
  traceFlow(0,t,x-.442*sz*cos(tilt),y-.442*sz*sin(tilt)+.036*sz,.89*sz,tilt)
  g.save();g.translate(x,y);g.rotate(tilt)
  // At intermediate angles, blend the neighbouring ray-traced views.
  g.drawImage(planes[m],-sz/2,-sz*.225,sz,sz*.45)
  if(k-m>.025){
   g.globalAlpha=k-m;g.drawImage(planes[m+1],-sz/2,-sz*.225,sz,sz*.45);g.globalAlpha=1
  }
  g.restore()
  layer(cars.vapeur,1049+265*t,398+66*sin(a),2370,405,.66)
 }
 function coupe(u,t){
  const a=u*full,cw=min(W*.86,851)*(1-.065*cos(a)),s=cw/1200,x=W*.496-cw*.5+W*.054*sin(a+.12),y=474
  const travel=1080*t,omega=(travel+x-0.496*W)/(min(W*.86,851)*.092)
  atmosphere(t,true)
  layer(town[0],t*49,18,2370,396,.9)
  layer(town[1],t*106,119,2500,320)
  rect(0,195,W,249,grad(0,195,0,440,['#33333300','#aeaeae4d']))
  // Retaining wall, brushed asphalt and lane markings pass the tracking camera.
  rect(0,390,W,52,grad(0,390,0,442,['#080808','#232323','#080808']))
  for(let i=-(travel*.71%270);i<W;i+=270){rect(i,390,5,50,'#101010');rect(i+8,393,70,2,'#696969')}
  rect(0,403,W,10,'#343434');rect(0,403,W,2,'#aaa')
  rect(0,434,W,206,grad(0,434,0,608,['#141414','#4b4b4b','#171717','#0c0c0c']))
  for(let i=0;i<85;i++){
   const j=435+(i*29)%190,v=travel*(.99+(j-474)*.001)
   for(let xx=-(v+i*435.9)%679;xx<W;xx+=679)rect(xx,j,25+(i*47)%267,.45,i%2?'#0004':'#fff2')
  }
  rect(0,444,W,2,'#9c9c9c');rect(0,523,W,1,'#aaa')
  for(let i=-(travel*1.11%710);i<W;i+=710)rect(i,522,338,9,'#ccc')
  for(let i=-(travel*.72%958);i<W+295;i+=958){
   rect(i,185,6,221,'#141414');slope(i+3,198,i-32,167,4,'#1a1a1a')
   rect(i-88,166,56,6,'#ededed');halo(i-60,174,188,85,.9);halo(i-60,174,49,18,.93);halo(i-62,461,260,14,.35)
  }
  traceFlow(1,t,x,y,cw)
  g.save();g.translate(x,y);g.scale(s,s)
  for(let k=0;k<4;k++){
   g.beginPath();g.ellipse(602,-4,618-k*29,26-k*4,0,0,full);g.fillStyle='#0006';g.fill()
  }
  const bob=1.1*sin(t*8.5)+.62*sin(t*15)
  g.globalAlpha=.15;g.save();g.scale(1,-.38);g.drawImage(cars.coupe,0,-352,1200,352)
  for(const pos of [242,950])g.drawImage(cars.wheel,pos-112,-222,224,224)
  g.restore();g.globalAlpha=1
  g.drawImage(cars.coupe,0,-352+bob,1200,352)
  for(const pos of [242,950]){
   g.save();g.translate(pos,-110);g.rotate(omega);g.drawImage(cars.wheel,-112,-112,224,224);g.restore()
   halo(pos-25,-181,60,19,.23)
  }
  const refl=(travel*.72+x+120)%958
  halo(1149,-157,121,36,.96);halo(1162,-158,368,5,.86);halo(32,-209,214,7,.74)
  halo(38,-207,47,11,.6);halo(1280,-15,275,9,.53)
  g.beginPath();g.moveTo(1155,-160);g.lineTo(1900,-203);g.lineTo(1730,-14);g.closePath()
  g.fillStyle=grad(1155,0,1640,0,['#ffffff77','#ffffff00']);g.fill()
  halo(60+refl,-219,146,10,.43);halo(418+refl*.39,-319+Math.abs(refl-352)*.06,78,8,.7)
  g.restore()
  for(let j=0;j<16;j++)rect(-(1.5*travel+j*173)%(W+420)+W,543+j*5,320,1,'#ddd3')
 }
 function rail(u,t){
  const a=u*full,base=439,s=min(1.035,W/1220)*(.88+.064*sin(a-.72)),delta=t*1260
  atmosphere(t,false,true)
  layer(cars.mont,311+t*19,25,2460,614,1)
  rect(0,0,W,490,grad(0,70,0,435,['#bbbbbb00','#ddd7']))
  layer(cars.vapeur,975+t*85,99,1910,355,.57)
  layer(cars.mont,1350+t*69,176,2030,473,.96)
  layer(cars.vapeur,1110+t*87,236,1990,508,.52)
  const w=1090*s,nose=W*(.819+.089*sin(a-.87)),top=base-226*s,tx=nose-w
  // Cable poles stand on the far side of the bridge.
  for(let x=-(delta%834);x<W+160;x+=834){
   rect(x,top-74,11,base-top+74,'#181818')
   rect(x-62,top-40,115,5,'#242424');slope(x-52,top-38,x,top-69,4,'#222')
   slope(x-55,top-38,x-55,top,2,'#151515')
   g.beginPath();g.moveTo(x,top-67);g.quadraticCurveTo(x+417,top-5,x+834,top-67);g.strokeStyle='#181818';g.lineWidth=2;g.stroke()
  }
  rect(0,top-1,W,2,'#202020')
  traceFlow(2,t,tx,base,w)
  g.drawImage(cars.tgv,tx,top,w,226*s)
  for(let j=tx-w;j>-w-1;j-=w)g.drawImage(cars.voiture,j,top,w+1,226*s)
  halo(nose-94*s,base-81*s,169*s,12*s,.8);halo(nose-92*s,base-82*s,43*s,18*s,.86)
  rect(0,base,W,56,grad(0,base,0,base+56,['#111','#555','#2f2f2f','#141414']))
  rect(0,base+3,W,2,'#cecece');rect(0,base+18,W,6,'#080808')
  for(let i=-(delta%78);i<W;i+=78)rect(i,base+6,16,10,'#131313')
  for(let i=-(delta%722);i<W+147;i+=722){
   rect(i-42,base+51,84,160,grad(i-42,0,i+42,0,['#111','#333','#101010']))
   g.beginPath();g.moveTo(i-157,base+55);g.lineTo(i+157,base+55);g.lineTo(i+41,base+101);g.lineTo(i-41,base+101);g.fillStyle='#141414';g.fill()
  }
  layer(cars.mont,200+t*330,535,1120,287,.86)
 }
 function size(){
  const w=stage.clientWidth,h=stage.clientHeight
  if(!w||!h||!ready)return
  const res=min(2,window.devicePixelRatio||1,2160/w)
  screen.width=Math.ceil(w*res);screen.height=Math.ceil(h*res)
  px=screen.height/H;W=screen.width/px
  paint()
 }
 let exploded=true,previous=-1
 const attr=(id,value)=>document.getElementById(id).setAttribute('transform',value)
 $('#split').onclick=()=>{exploded=!exploded;$('#split').setAttribute('aria-pressed',exploded);paint()}
 function mechanism(which,t){
  if(previous!==which){
   previous=which
   for(const node of document.querySelectorAll('[data-scheme],[data-note]'))node.toggleAttribute('hidden',+(node.dataset.scheme||node.dataset.note)!==which)
  }
  if(which===0){
   attr('flap','rotate('+(10+14*sin(t*1.7))+' 388 119)')
   attr('fan','rotate('+t*172+')')
   $('#currents').setAttribute('stroke-dashoffset',-t*51)
  }else if(which===1){
   const compression=sin(t*3.4)*.12
   attr('spring','translate(0 '+(148*compression)+') scale(1 '+(1-compression)+')')
   attr('tire','translate('+(exploded?143:0)+' 0) rotate('+t*153+')')
   attr('disc','rotate('+t*153+')')
   attr('brake','translate('+(exploded?19:0)+' '+(exploded?-21:0)+')')
  }else{
   for(const a of ['axle1','axle2'])attr(a,'rotate('+t*153+')')
   const dy=3*sin(3*t),lift=42*max(0,cos(t*.76))
   attr('bogie','translate(0 '+dy+')')
   $('#pan').setAttribute('d','M266 '+(105+dy)+'L'+(180-lift*.35)+' '+(58+lift/2)+' 280 '+(20+lift)+' M220 '+(20+lift)+'H334')
  }
 }
 function paint(){
  if(!ready)return
  g.setTransform(px,0,0,px,0,0)
  const pos=min(2,Math.floor(elapsed/12)),t=elapsed-12*pos,u=t/12
  if(scene!==pos){
   scene=pos;buttons.forEach((b,n)=>b.setAttribute('aria-pressed',String(n===scene)))
   screen.setAttribute('aria-label',labels[scene])
   $('#reel-no').textContent='0'+(1+scene)
  }
  mechanism(scene,t)
  ;[flight,coupe,rail][scene](u,t)
  // A short fade bridges the film cuts without interrupting manual scrubbing.
  if(!paused && t>11.62)rect(0,0,W,H,'rgba(8,8,8,'+((t-11.62)/.38)+')')
  if(!paused && t<.24 && elapsed>.001)rect(0,0,W,H,'rgba(8,8,8,'+(1-t/.24)+')')
  seek.value=Math.floor(elapsed*100)
  seek.style.setProperty('--elapsed',elapsed/36*100+'%')
  const clock='00:'+String(Math.floor(elapsed)).padStart(2,'0')
  if($('#reel-clock').textContent!==clock){
   $('#reel-clock').textContent=clock
   seek.setAttribute('aria-valuetext',Math.floor(elapsed)+tr(' secondes sur 36',' seconds of 36'))
  }
 }
 function tick(t){
  raf=0
  if(!last)last=t
  if(t-last>=1000/65){
   elapsed=(elapsed+min(220,t-last)*rates[speedIndex]/1000)%36
   last=t;paint()
  }
  activate()
 }
 function activate(){
  const go=ready && !paused && !document.hidden && (visible||theater.open) && !document.querySelector('dialog[open]:not(#theater)')
  if(go&&!raf)raf=requestAnimationFrame(tick)
  if(!go){if(raf)cancelAnimationFrame(raf);raf=0;last=0}
 }
 function pause(state){
  paused=state;switcher.setAttribute('aria-label',state?tr('Lire les animations','Play animations'):tr('Mettre l’animation en pause','Pause animations'))
  switcher.querySelector('use').setAttribute('href',state?'#run':'#hold')
  paint();activate()
 }
 function jump(n){
  elapsed=(n+3)%3*12+.28
  if(!ready)prepare()
  paint();last=0;activate()
 }
 switcher.onclick=()=>pause(!paused)
 speed.onclick=()=>{
  speedIndex=(speedIndex+1)%rates.length
  speed.textContent=String(rates[speedIndex]).replace('.',fr?',':'.')+'×'
  speed.setAttribute('aria-label',tr('Vitesse de lecture, ','Playback speed, ')+speed.textContent)
 }
 seek.oninput=()=>{elapsed=Number(seek.value)/100;paint();last=0}
 for(const b of buttons)b.onclick=()=>jump(+b.dataset.ride)
 for(const a of document.querySelectorAll('[data-shortcut]'))a.onclick=()=>jump(+a.dataset.shortcut)
 let start
 screen.onpointerdown=e=>{start=[e.clientX,e.clientY];screen.setPointerCapture(e.pointerId)}
 screen.onpointercancel=()=>{start=null}
 screen.onpointerup=e=>{
  if(!start)return
  let x=e.clientX-start[0],y=e.clientY-start[1];start=null
  if(Math.abs(x)>35 && Math.abs(x)>Math.abs(y)*1.4)jump(scene+(x<0?1:-1))
  else if(Math.hypot(x,y)<7)pause(!paused)
 }
 const resetTheater=()=>{
  hero.append(frame);hero.style.height='';hero.classList.remove('opened')
  wide.querySelector('use').setAttribute('href','#expand')
  wide.setAttribute('aria-label',tr('Agrandir les animations','Enlarge animations'))
  size();wide.focus({preventScroll:true});activate()
 }
 wide.onclick=()=>{
  if(theater.open){theater.close();return}
  hero.style.height=hero.offsetHeight+'px';hero.classList.add('opened')
  theater.append(frame);theater.showModal()
  wide.querySelector('use').setAttribute('href','#collapse')
  wide.setAttribute('aria-label',tr('Réduire les animations','Exit full screen'));wide.focus({preventScroll:true})
  size();activate()
 }
 theater.onclose=resetTheater
 theater.onkeydown=e=>{
  if(e.target===seek)return
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();jump(scene+(e.key==='ArrowLeft'?-1:1))}
 }
 new ResizeObserver(size).observe(stage)
 new IntersectionObserver(xs=>{
  if(xs[0].isIntersecting)prepare()
 },{rootMargin:'260px'}).observe(hero)
 new IntersectionObserver(xs=>{
  visible=xs[0].isIntersecting && xs[0].intersectionRatio>.18
  if(visible)prepare()
  activate()
 },{threshold:[0,.18,.3]}).observe(stage)
 for(const el of document.querySelectorAll('dialog'))new MutationObserver(activate).observe(el,{attributes:true,attributeFilter:['open']})
 document.addEventListener('visibilitychange',activate)
 window.addEventListener('motionchange',e=>pause(!e.detail))
 pause(paused)
})()

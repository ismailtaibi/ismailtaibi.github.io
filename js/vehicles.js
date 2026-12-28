;(()=>{
'use strict'
// All vehicles use the same right-handed coordinates: X forward, Y across and Z up.
const {sin,cos,sqrt,max,min,abs,PI:pi,hypot}=Math,tau=2*pi
const add=(p,q)=>[p[0]+q[0],p[1]+q[1],p[2]+q[2]]
const sub=(p,q)=>[p[0]-q[0],p[1]-q[1],p[2]-q[2]]
const mul=(p,t)=>[p[0]*t,p[1]*t,p[2]*t]
const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u]
const unit=p=>mul(p,1/(hypot(...p)||1))
const range=(n,cb)=>Array.from({length:n},(_,i)=>cb(i,i*tau/n))
const white=0,steel=1,chrome=2,carbon=3,glass=4,rubber=5,coal=6,lamp=7,graphite=8,titanium=9
const sides=[-1,1]
function construct(build){
 const vt=[],tri=[],lines=[]
 const point=(p,n,m)=>{vt.push(...p,...n,m);return vt.length/7-1}
 function polygon(pts,m,outline=true){
  const norm=unit(cross(sub(pts[1],pts[0]),sub(pts[2],pts[0])))
  const ids=pts.map(p=>point(p,norm,m))
  for(let i=1;i<ids.length-1;i++)tri.push(ids[0],ids[i],ids[i+1])
  if(outline)for(let j=0;j<ids.length;j++)lines.push(ids[j],ids[(j+1)%ids.length])
 }
 // Parametric strips are indexed once. Only visible design edges are drawn in wire mode.
 function skin(rows,m,wrap=false,step=1,across=1){
  const nr=rows.length,nc=rows[0].length
  const off=vt.length/7
  for(let i=0;i<nr;i++)for(let j=0;j<nc;j++){
   const b=j>0?j-1:wrap?nc-1:0,a=j+1<nc?j+1:wrap?0:j
   const d1=unit(sub(rows[i][a],rows[i][b]))
   const plus=unit(sub(rows[min(i+1,nr-1)][j],rows[i][j]))
   const prev=unit(sub(rows[i][j],rows[max(i-1,0)][j]))
   const norm=unit(cross(d1,add(prev,plus)))
   point(rows[i][j],norm,m)
   const id=off+i*nc+j,next=off+i*nc+(j+1)%nc
   if(i<nr-1&&(j<nc-1||wrap))tri.push(id,next,id+nc,next,next+nc,id+nc)
   if(i<nr-1&&step>0&&(j%step===0||(!wrap&&j===nc-1)))lines.push(id,id+nc)
   if(across>0&&(i%across===0||i===nr-1)&&(j<nc-1||wrap))lines.push(id,next)
  }
 }
 function block(p,d,m){
  const corners=range(8,i=>[p[0]+(i&1?.5:-.5)*d[0],p[1]+(i&2?.5:-.5)*d[1],p[2]+(i&4?.5:-.5)*d[2]])
  for(const row of [[0,1,3,2],[5,4,6,7],[4,0,2,6],[1,5,7,3],[4,5,1,0],[2,3,7,6]])polygon(row.map(i=>corners[i]),m)
 }
 function oval(x,y,z,dx,dy,dz,m,n=10,k=6){
  skin(range(k+1,i=>{
   const a=pi*(i/k-.5)
   return range(n,(j,b)=>[x+dx*cos(a)*cos(b),y+dy*cos(a)*sin(b),z+dz*sin(a)])
  }),m,true,max(2,n>>2),k)
 }
 function rod(p,q,r,m,n=6){
  const axis=unit(sub(q,p)),u=unit(cross(axis,abs(axis[2])>.9?[0,1,0]:[0,0,1])),v=cross(axis,u)
  const rings=[p,q].map(c=>range(n,(i,a)=>add(c,add(mul(u,r*cos(a)),mul(v,r*sin(a))))))
  skin(rings,m,true,Math.ceil(n/2),0)
 }
 function seam(pts,r,m,close=false){
  for(let i=0;i<pts.length-(close?0:1);i++)rod(pts[i],pts[(i+1)%pts.length],r,m,4)
 }
 function lathe(path,cy,cz,m,n=32){
  skin(path.map(([x,r,dz=0])=>range(n,(i,a)=>[x,cy+r*cos(a),cz+dz+r*sin(a)])),m,true,n/4,2)
 }
 function axle(x,y,z,profile,m,n=32){
  skin(profile.map(([h,r])=>range(n,(i,a)=>[x+r*cos(a),y+h,z+r*sin(a)])),m,true,n/4,3)
 }
 build({skin,polygon,block,oval,rod,seam,lathe,axle})
 const data=Float32Array.from(vt)
 let low=[Infinity,Infinity,Infinity],high=low.map(x=>-x)
 for(let i=0;i<data.length;i+=7)for(let j=0;j<3;j++){
   low[j]=min(low[j],data[i+j]);high[j]=max(high[j],data[i+j])
 }
 const size=max(...sub(high,low)),center=mul(add(low,high),.5)
 for(let i=0;i<data.length;i+=7)for(let j=0;j<3;j++)data[i+j]=(data[i+j]-center[j])/size
 return {data,tri:Uint32Array.from(tri),lines:Uint32Array.from(lines)}
}
function aircraft({skin,polygon,block,oval,rod,seam,lathe}){
 lathe([[-20,.01,.95],[-19.5,.19,.94],[-18,.48,.84],[-16,.91,.66],[-14,1.37,.41],[-12,1.72,.15],[-10,1.94,.025],[-8,2],[13.35,2],[14.6,1.975,-.02],[15.3,1.92,-.065],[16.1,1.78,-.15],[17,1.47,-.32],[17.55,1.21,-.43],[18.55,.88,-.53],[19.33,.53,-.63],[19.6,.22,-.66],[19.66,.002,-.66]],0,0,white,48)
 const fin=[[-10.3,1.35],[-12.9,2.55],[-16.86,7.56],[-18.51,7.6],[-18.17,1.4],[-18,.76]]
 skin(sides.map(s=>fin.map(([x,z])=>[x,s*.18,z])),carbon,true)
 for(const s of sides){
  polygon(fin.map(([x,z])=>[x,s*.18,z]),carbon)
  for(let i=0;i<3;i++){
   const z=2.91+i*.55
   polygon([[-17.67,.204*s,z],[-14.23-.44*i,.204*s,z],[-14.47-.44*i,.204*s,z+.265],[-17.75,.204*s,z+.265]],white)
  }
  for(let i=0;i<37;i++){
   const x=-9.55+.62*i
   if(abs(x+.26)<.68||abs(x+8.94)<.56||x>12.16)continue
   polygon(range(12,(j,a)=>[x+.189*cos(a),s*2.012,.29+.26*sin(a)]),glass)
  }
  for(const x of [-8.96,12.8,-.28])seam([[-.38,-.78],[-.46,-.54],[-.46,.77],[-.32,.98],[.32,.98],[.46,.77],[.46,-.54],[.38,-.78]].map(([d,z])=>[x+d,s*sqrt(4.06-z*z),z]),.026,graphite,true)
  for(const st of [[[15.17,1.963,-.055,.915,1.27],[16.06,1.81,-.14,.74,1.14]],[[16.12,1.8,-.15,.694,1.12],[16.97,1.52,-.31,.32,.9]],[[17.02,1.51,-.32,.28,.87],[17.51,1.27,-.42,.027,.51]]])
   skin(st.map(([x,r,z,lo,hi])=>range(6,i=>[x,s*r*sin(lo+(hi-lo)*i/5),z+r*cos(lo+(hi-lo)*i/5)])),glass,false,5)
  for(const tail of [false,true]){
   const sections=tail?[[.22,-17.92,-12.7,1.04],[5.8,-19.6,-18.16,2.08],[6.43,-19.59,-18.73,2.19]]:
    [[1.22,-5,4.35,-1.03],[5.8,-5.65,1.01,-.71],[12.2,-8.43,-4.65,-.13],[16.4,-10.49,-8.58,.67],[17.55,-11.1,-9.71,1.09],[18.04,-11.5,-10.35,1.69],[18.54,-12.1,-11.45,3.31]]
   const foil=[[0,.001],[.17,.043],[.56,.064],[.85,.049],[.977,.027],[1,0],[.975,-.024],[.74,-.033],[.15,-.012]]
   const wing=sections.map(([y,x0,x1,z])=>foil.map(([t,h])=>[x0+(x1-x0)*t,y*s,z+h*(x1-x0)]))
   skin(wing,white,true,3)
   polygon(wing.at(-1),steel)
   if(!tail){
    seam(sections.map(([y,x0,x1,z])=>[x1,s*y,z]),.055,chrome)
    for(const t of [.18,.82])seam(sections.slice(0,-1).map(([y,l,h,z])=>[l+(h-l)*t,s*y,z+(.049+(t>.6?.01:0))*(h-l)]),.023,graphite)
    for(const [y,x0,x1,z] of sections.slice(1,4))oval(x0+.41,y*s,z-.115,1.24,.14,.18,steel)
   }
  }
  const y=6.1*s,z=-2.38
  oval(.16,y,-1.19,2.8,.24,.86,steel,14,8)
  lathe([[-.87,.01],[-.25,.54],[.3,.65],[1,.68]],y,z,graphite)
  lathe([[.4,.61],[-.065,.82],[.28,1.05],[2.15,1.32],[3.58,1.3],[3.89,1.228]],y,z,carbon)
  lathe([[3.85,1.235],[4.04,1.17],[4.08,1.06],[4.028,1.01],[3.8,.984]],y,z,chrome)
  lathe([[3.86,.99],[3.43,.984],[3.39,.001]],y,z,rubber)
  for(let i=0;i<17;i++){
   const a=tau*i/17
   polygon([[3.645,.2,0],[3.69,.98,.18],[3.62,.98,.33],[3.602,.2,.28]].map(([x,r,b])=>[x,y+r*cos(a+b),z+r*sin(a+b)]),titanium)
  }
  oval(3.72,y,z,.25,.22,.22,chrome)
 }
 oval(-.85,0,-1.41,5.58,1.85,.82,steel,22,10)
 rod([-12,0,1.86],[-11,0,2.4],.074,steel)
 oval(9,0,2,.38,.09,.24,white)
}
function sportsCar({skin,polygon,block,oval,rod,seam,axle}){
 const rear=-1.456,front=1.439
 // Transverse body stations with distinct bonnet and fender heights.
 const profile=[
  [-2.38,.742,.651,.65],[-2.29,.897,.772,.747],[-2.02,.991,.78,.798],
  [-1.72,1.013,.83,.87],[-1.42,1.01,.864,.907],[-1.19,1,.861,.876],
  [-.96,.973,.849,.821],[-.62,.951,.833,.789],[.15,.928,.79,.766],[.85,.953,.762,.751],
  [1.16,.989,.729,.818],[1.44,1.001,.712,.87],[1.69,.985,.688,.819],[1.95,.951,.641,.711],
  [2.19,.899,.572,.594],[2.355,.792,.512,.51],[2.412,.621,.435,.449]]
 function station(x){
  let i=1
  while(i<profile.length-1 && profile[i][0]<x)i++
  const a=profile[i-1],b=profile[i],t=(x-a[0])/(b[0]-a[0])
  return [1,2,3].map(j=>a[j]+(b[j]-a[j])*t)
 }
 const xx=profile.map(r=>r[0])
 for(const x of [rear,front])for(let i=0;i<=26;i++)xx.push(x+.415*cos(pi*i/26))
 xx.sort((a,b)=>a-b)
 const sideshell=s=>xx.map(x=>{
  const [w,h,b]=station(x),d=min(abs(x-rear),abs(x-front))
  const base=d<.4151?.36+sqrt(max(0,.415**2-d*d)): (x<-1.82?.24:x>1.86?.14:.15)
  const taper=max(0,1-(base-.155)/.46)
  return [[x,0,h],[x,s*w*.52,h+.008],[x,s*w*.73,h*.32+b*.68],[x,s*w*.896,b+.018],[x,s*w*.972,b-.013],[x,s*w*.998,b-.068],[x,s*w,(b-.068)*.8+base*.2],[x,s*(w-.023*taper),b*.42+base*.58],[x,s*(w-.064*taper),base+.025],[x,s*(w-.082*taper),base]]
 })
 for(const s of sides){
  const shell=sideshell(s)
  skin(shell,steel,false,3,6)
  skin(shell.map(row=>[row.at(-1),add(row.at(-1),[0,-.244*s,0])]),rubber,false,1,0)
  for(const i of [0,shell.length-1]){
   const face=shell[i]
   polygon([...face,[face[0][0],0,face.at(-1)[2]]],graphite)
  }
 }
 block([0,0,.324],[4.5,1.44,.342],coal)
 block([.01,0,.137],[2.01,1.841,.097],carbon)
 // Glazing wraps around the cabin and meets the roof at the pillars.
 const canopy=[[-1.77,.77,.848,.84],[-1.52,.79,.922,.85],[-1.18,.795,1.046,.86],[-.86,.777,1.167,.856],[-.63,.746,1.238,.85],[-.39,.716,1.272,.848],[-.1,.699,1.276,.842],[.146,.712,1.235,.835],[.405,.752,1.121,.821],[.738,.794,.951,.789],[1.012,.78,.791,.75]]
 for(const s of sides){
  const cabin=canopy.map(([x,w,z,b],i)=>{
   const roof=1-.066*max(0,min(i-1,9-i,3))
   return [[x,0,z],[x,w*.49*s,z-.008],[x,w*roof*s,z-.037],[x,w*(roof+.044)*s,z-.068],[x,w*1.04*s,b+.024],[x,w*1.066*s,b-.03]]
  })
  skin(cabin,glass,false,2)
  skin(cabin.slice(3,8).map(row=>row.slice(0,3).map(p=>add(p,[0,0,.009]))),steel,false,2)
  seam(cabin.slice(1,9).map(row=>row[2]),.028,steel)
  for(const i of [2,4,7]){
   const p=cabin[i][2],q=cabin[i==7?10:i-1][4]
   rod(p,q,i==4?.031:.043,i==4?carbon:steel)
  }
  // Sweeping rear shoulder, rocker, cooling duct, door seams and mirror.
  polygon([[-1.7,.74*s,.826],[-.83,.617*s,1.142],[-.922,.87*s,.848],[-1.3,.91*s,.84]],steel)
  seam([[-1.01,.848*s,.864],[-.28,.827*s,.84],[.54,.821*s,.795],[.998,.805*s,.76]],.023,graphite)
  polygon([[-1.01,.95*s,.722],[-.59,.971*s,.652],[-.797,.957*s,.32]],coal)
  polygon([[-1.008,.972*s,.712],[-.603,.976*s,.659],[-.684,.973*s,.61]],chrome)
  polygon([[-.96,.93*s,.132],[.91,.91*s,.136],[.99,.938*s,.283],[-.672,.944*s,.203]],graphite)
  rod([-.973,.947*s,.139],[1.01,.949*s,.158],.022,chrome)
  seam([[-.593,.891*s,.803],[-.565,.958*s,.714],[-.67,.935*s,.314],[-.515,.926*s,.208],[.688,.902*s,.254],[.862,.96*s,.524],[.86,.959*s,.703],[.766,.821*s,.787]],.008,coal)
  rod([-.46,.955*s,.718],[-.282,.953*s,.718],.018,carbon)
  rod([.614,.78*s,.831],[.56,1.042*s,.947],.034,carbon)
  oval(.535,1.056*s,.952,.129,.104,.069,steel,12)
  oval(.462,1.067*s,.951,.061,.088,.053,glass)
  // Front light housings and lower blades.
  const face=[[1.873,.857*s,.757],[2.138,.828*s,.639],[2.34,.667*s,.538],[2.178,.581*s,.627],[2.02,.68*s,.702]]
  polygon(face,glass);seam(face.slice(0,3),.016,lamp)
  seam([[1.958,.786*s,.729],[2.054,.763*s,.688],[2.296,.652*s,.564]],.012,lamp)
  seam([[.952,.497*s,.771],[1.417,.46*s,.732],[1.975,.463*s,.659],[2.29,.396*s,.55]],.008,carbon)
  polygon([[2.429,.45*s,.405],[2.365,.796*s,.44],[2.348,.834*s,.201],[2.43,.403*s,.156]],coal)
  for(let j=0;j<3;j++)rod([2.439,.475*s,.204+j*.058],[2.378,.773*s,.248+j*.058],.011,titanium)
  seam([[2.298,.824*s,.143],[2.428,.648*s,.113],[2.451,.19*s,.116],[2.451,0,.117]],.033,carbon)
  // Tail lights, rear diffuser and integrated lip.
  polygon([[-2.386,.024*s,.647],[-2.372,.721*s,.653],[-2.286,.909*s,.684],[-2.377,.754*s,.527],[-2.39,.02*s,.529]],glass)
  seam([[-2.4,.048*s,.59],[-2.39,.694*s,.597],[-2.27,.916*s,.656]],.016,lamp)
  rod([-2.28,.782*s,.77],[-2.269,0,.79],.037,carbon)
  for(let i=0;i<2;i++)oval(-2.366,(.629-i*.12)*s,.285,.084,.061,.057,coal)
  for(const wx of [front,rear]){
   const wz=.363,cy=s*.876
   const arch=range(23,j=>[wx+.403*cos(pi*j/22),s*(station(wx+.403*cos(pi*j/22))[0]-.007),wz+.406*sin(pi*j/22)])
   seam(arch,.014,steel)
   axle(wx,cy,wz,[[-.157*s,.274],[-.15*s,.335],[-.118*s,.361],[.108*s,.361],[.136*s,.342],[.148*s,.301],[.146*s,.27]],rubber,40)
   axle(wx,cy,wz,[[.137*s,.29],[.155*s,.284],[.157*s,.26],[.113*s,.243],[.11*s,.001]],graphite,38)
   axle(wx,cy,wz,[[.159*s,.279],[.16*s,.265]],chrome,40)
   axle(wx,cy,wz,[[.12*s,.215],[.12*s,.002]],carbon,28)
   const p=(a,r,d=.164)=>[wx+r*cos(a),cy+s*d,wz+r*sin(a)]
   for(let i=0;i<10;i++){
    const a=tau*i/10
    polygon([p(a-.24,.061),p(a+.057,.268),p(a+.195,.268),p(a+.205,.06)],white)
    polygon([p(a+.195,.268),p(a+.205,.06),p(a+.245,.06,.142),p(a+.234,.266,.142)],chrome)
    const v=p(a,.185,.125);polygon(range(7,(i,z)=>[v[0]+.012*cos(z),v[1],v[2]+.012*sin(z)]),carbon,false)
   }
   axle(wx,cy,wz,[[.114*s,.073],[.175*s,.066],[.184*s,.052],[.184*s,.001]],titanium,16)
   polygon(range(18,(i,a)=>p(a,.043,.186)),coal)
  }
 }
 for(const side of sides)polygon([[2.425,0,.158],[2.43,0,.412],[2.429,side*.44,.421],[2.422,side*.337,.172]],rubber)
 for(let i=-6;i<=6;i++)rod([2.431,.054*i,.161],[2.434,.068*i,.411],.007,titanium)
 for(let i=-3;i<=3;i++)block([-2.28,.106*i,.236],[.266,.026,.125],carbon)
}
function express({skin,polygon,block,oval,rod,seam,axle}){
 // The motor cars mirror one another, enclosing the passenger coach.
 for(const unit of [-1,0,1]){
  const cab=unit!==0,D=unit||1
  const pt=(x,y,z)=>[unit*12.56+D*x,y,z]
  const face=(list,m)=>polygon(list.map(p=>pt(...p)),m)
  const box=(x,y,z,w,h,l,m)=>block(pt(x,y,z),[w,h,l],m)
  const trim=(p,r,m)=>seam(p.map(c=>pt(...c)),r,m)
  const stations=cab?[[-6.19,1.482,3.88],[-5.98,1.514,3.94],[-2.6,1.53,3.94],[-.72,1.53,3.93],[.51,1.52,3.82],[1.39,1.501,3.56],[2.4,1.471,3.05],[3.37,1.429,2.506],[4.5,1.31,2.18],[5.56,.998,1.811],[6.04,.61,1.499],[6.23,.14,1.26],[6.25,.01,1.211]]:
    [[-6.19,1.475,3.88],[-6,1.53,3.94],[0,1.53,3.94],[6,1.53,3.94],[6.19,1.475,3.88]]
  for(const s of sides){
   const surface=stations.map(([x,w,h])=>{
    let b=.73+.24*max(0,x-5),r=h-b
    return [[0,1],[.66,.998],[.815,.966],[.944,.886],[.996,.73],[1,.42],[.986,.128],[.958,.03],[.89,.001],[0,0]].map(([y,z])=>pt(x,w*y*s,b+z*r))
   })
   skin(surface,white,false,2)
   polygon(surface[0],graphite)
   polygon(surface.at(-1),graphite)
   const stripe=(a,b,m,v=.02)=>{
    const rows=stations.filter(([x])=>x<6.2).map(([x,w,h])=>{
     const k=min(1,(h-.7)/2.12)
     return [pt(x,(w+v)*s,.73+a*k),pt(x,(w+v)*s,.73+b*k)]
    })
    skin(rows,m)
   }
   stripe(.15,.46,carbon,.017);stripe(.52,.59,graphite)
   if(cab){
    face([[-6.05,1.523*s,3.16],[-2.24,1.552*s,3.16],[-2.24,1.552*s,2.12],[-6.05,1.523*s,2.12]],carbon)
    for(let i=0;i<17;i++)trim([[-5.92+i*.215,1.559*s,2.2],[-5.9+i*.215,1.559*s,3.08]],.023,titanium)
    const cabin=[[.27,1.54*s,3.145],[1.548,1.495*s,3.01],[2.193,1.47*s,2.49],[.265,1.554*s,2.49]]
    face(cabin,glass);trim(cabin,.034,carbon)
    const glassRows=[[1.14,1.5,3.72],[1.46,1.5,3.583],[2.44,1.486,3.081],[3.1,1.443,2.708]]
    skin(glassRows.map(([x,w,h])=>[[0,0],[.66,-.004],[.82,-.089],[.914,-.208]].map(([q,d])=>pt(x,w*s*q,h+d))),glass,false,3)
    trim([[1.18,.02*s,3.742],[1.46,.02*s,3.628],[2.44,.02*s,3.128],[3.108,.02*s,2.737]],.036,graphite)
    for(let j=0;j<3;j++){
     const mid=-1.95+.336*j
     face([[mid,1.54*s,2.16],[mid+.184,1.54*s,2.16],[mid+.47,1.531*s,2.897],[mid+.285,1.531*s,2.897]],carbon)
    }
    const lampBand=[[3.54,1.305*s,2.278],[4.47,1.219*s,2.062],[5.645,.869*s,1.702],[5.12,1.17*s,1.563],[4.48,1.342*s,1.807]]
    face(lampBand,glass)
    trim([[3.92,1.36*s,2.096],[4.49,1.346*s,1.95],[5.46,.985*s,1.701]],.053,lamp)
    trim([[5.45,1.04*s,1.206],[5.954,.706*s,1.179],[6.17,.428*s,1.171],[6.244,0,1.15]],.092,graphite)
   }else{
    box(0,1.54*s,2.602,12.11,.034,1.095,carbon)
    for(let i=-4;i<=4;i++){
     box(i*1.036,1.575*s,2.64,.901,.043,.864,glass)
     box(i*1.036,1.601*s,3.008,.78,.018,.039,steel)
    }
   }
   for(const x of cab?[-.415]:[-5.29,5.29]){
    box(x,1.54*s,2.155,.981,.073,2.44,titanium)
    box(x,1.586*s,2.18,.916,.011,2.345,steel)
    box(x,1.602*s,2.703,.7,.022,.88,glass)
    box(x,1.603*s,1.15,.871,.019,.139,carbon)
   }
   for(const x of [-4.52,cab?2.38:4.52]){
    for(const u of [x-.737,x+.737]){
     axle(unit*12.56+u*D,1.105*s,.486,[[-.1,.02],[-.1,.48],[.17,.484],[.17,.001]],carbon,16)
     axle(unit*12.56+u*D,1.105*s,.486,[[.179*s,.317],[.206*s,.287],[.21*s,.002]],titanium,12)
    }
    box(x,1.32*s,.599,2.3,.17,.248,graphite)
    box(x,1.417*s,.616,1.59,.069,.086,steel)
   }
  }
  box(-.891,0,.876,9,2.47,.61,carbon)
  box(-.94,0,.55,3.8,2.632,.56,graphite)
  if(cab){
   box(-6.29,0,2.275,.366,2.744,2.944,rubber)
   box(-3.597,0,3.99,3.725,1.582,.17,titanium)
   for(const side of sides){
    trim([[-4.3,.63*side,4.061],[-2.29,.532*side,4.842],[-3.999,.39*side,5.361]],.069,carbon)
    trim([[-3.984,side*1.17,5.231],[-3.984,side*.933,5.404],[-3.984,0,5.404]],.071,graphite)
   }
  }else box(.34,0,3.996,6.815,1.193,.189,graphite)
 }
}
// A small software depth buffer keeps rotation available even on devices without WebGL.
const basic=[
 [110,112,42,48],[83,117,93,74],[68,94,159,90],[20,29,48,66],[6,15,44,90],[8,20,6,13],[13,22,18,24],[245,14,14,0],[33,43,58,65],[55,78,110,68]
]
const dimension=224, mats=[]
function paintShop(){
 if(mats.length)return
 for(const [base,light,glint,rim] of basic){
  const map=new Uint8ClampedArray(dimension**2)
  for(let v=0;v<dimension;v++)for(let u=0;u<dimension;u++){
   const x=2*u/(dimension-1)-1,y=2*v/(dimension-1)-1,z=sqrt(max(0,1-x*x-y*y))
   const refx=2*z*x,refy=2*z*y
   const sky=max(0,min(1,.36+.47*y+.34*z-.39*x))
   const diff=.14+sky*.86
   const longBox=max(0,1-abs(refy-.594-.064*refx)/.157)
   const thin=max(0,1-abs(refy-.126-.154*refx)/.049)
   const card=max(0,1-abs(refx-.854)/.23)*max(0,1-abs(refy-.11)/.82)
   const spec=.98*longBox+.21*thin+card*.83+.65*max(0,1-abs(refx+.759)/.185)*max(0,1-abs(refy-.24)/.41)
   const bounce=max(0,1-abs(refy+.677)/.237)
   const floor=max(0,min(1,(-refy+.02)*5))
   map[u+v*dimension]=base*(.99-.44*floor)+light*diff+glint*(spec+.24*bounce)+rim*(1-z)**3
  }
  mats.push(map)
 }
}
function model3D(builder,distance){
 const obj=construct(builder),{data,tri,lines}=obj, count=data.length/7
 const u=new Float32Array(count),v=new Float32Array(count),z=new Float32Array(count),nx=new Float32Array(count),ny=new Float32Array(count)
 let depth
 paintShop()
 function project(w,h,a,b){
  const ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b)
  let l=1e6,r=-l,top=l,bot=-l
  for(let i=0,p=0;i<count;i++,p+=7){
   const x=data[p],y=data[p+1],height=data[p+2],forw=x*sa-y*ca
   z[i]=forw*cb+height*sb
   const k=distance/(distance-z[i])
   u[i]=(x*ca+y*sa)*k
   v[i]=(forw*sb-height*cb)*k
   l=min(l,u[i]);r=max(r,u[i]);top=min(top,v[i]);bot=max(bot,v[i])
   const q=data[p+3],e=data[p+4],f=data[p+5],nn=q*sa-e*ca
   nx[i]=q*ca+e*sa;ny[i]=f*cb-nn*sb
  }
  const scale=min(w*.931/(r-l),h*.89/(bot-top),w*1.84)
  const ox=w/2-(r+l)*scale/2,oy=h/2-(top+bot)*scale/2
  for(let i=0;i<count;i++){u[i]=ox+scale*u[i];v[i]=oy+scale*v[i]}
 }
 function render(pixels,w,h){
  if(!depth||depth.length!==w*h)depth=new Float32Array(w*h)
  depth.fill(-3);pixels.fill(0)
  const mid=(dimension-1)*.5
  for(let t=0;t<tri.length;t+=3){
   const a=tri[t],b=tri[t+1],c=tri[t+2]
   const x0=u[a],x1=u[b],x2=u[c],y0=v[a],y1=v[b],y2=v[c]
   const dx=x1-x0,dy=y1-y0,ex=x2-x0,ey=y2-y0,det=dx*ey-dy*ex
   if(abs(det)<.003)continue
   const left=Math.ceil(min(x0,x1,x2)),right=Math.floor(max(x0,x1,x2)),top=Math.ceil(min(y0,y1,y2)),bottom=Math.floor(max(y0,y1,y2))
   if(right<left||bottom<top)continue
   const k=1/det,db=ey*k,dc=-dy*k,q=det>0?-mid:mid
   const base=z[a],zb=z[b]-base,zc=z[c]-base
   const U=mid+.5+nx[a]*q,V=mid+.5+ny[a]*q,ub=(nx[b]-nx[a])*q,uc=(nx[c]-nx[a])*q,vb=(ny[b]-ny[a])*q,vc=(ny[c]-ny[a])*q
   const table=mats[data[7*a+6]]
   for(let y=top;y<=bottom;y++){
    let ab=((left-x0)*ey-(y-y0)*ex)*k,ac=((y-y0)*dx-(left-x0)*dy)*k
    for(let x=left,p=y*w+left;x<=right;x++,ab+=db,ac+=dc,p++){
     if(ab<-.00002||ac<-.00002||ab+ac>1.00002)continue
     const d=base+ab*zb+ac*zc
     if(d<=depth[p])continue
     const shade=table[((U+ub*ab+uc*ac)|0)+dimension*((V+vb*ab+vc*ac)|0)]
     depth[p]=d
     pixels[p]=0xff000000|shade*65793
    }
   }
  }
 }
 function wire(ctx,r){
  const paths=[new Path2D(),new Path2D(),new Path2D()]
  for(let j=0;j<lines.length;j+=2){
   const a=lines[j],b=lines[j+1],d=(z[a]+z[b])/2
   const path=paths[d<-.033?0:d>.042?2:1]
   path.moveTo(u[a],v[a]);path.lineTo(u[b],v[b])
  }
  ctx.lineWidth=max(.72,r*.81);ctx.lineJoin='round'
  paths.forEach((p,i)=>{ctx.strokeStyle=['#ffffff4a','#ffffff9a','#fffffff2'][i];ctx.stroke(p)})
 }
 return {project,render,wire,count,faces:tri.length/3}
}
const large=document.getElementById('inspect3d')
const names=fr?['Avion de ligne','Coupé sportif','Train à grande vitesse']:['Airliner','Sports car','High-speed train']
const profiles=[[aircraft,2.12,.56,.355],[sportsCar,1.93,.645,.247],[express,1.02,1.088,.173]]
const fleet=document.getElementById('modeles')
const buffers=document.createElement('canvas'),mem=buffers.getContext('2d')
const viewers=[]
function createView(canvas,idx,model){
 const conf=profiles[idx],ctx=canvas.getContext('2d'),renderer=model||model3D(conf[0],conf[1])
 let yaw=conf[2],pitch=conf[3],wire=false
 let drag,clear,scheduled=0,fast=false
 let img,screenData
 function display(coarse){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(w<=0||h<=0)return
  const ratio=min(window.devicePixelRatio||1,2)
  const cssW=Math.round(w*ratio),cssH=Math.round(h*ratio)
  if(canvas.width!==cssW)canvas.width=cssW
  if(canvas.height!==cssH)canvas.height=cssH
  if(wire){
   ctx.clearRect(0,0,cssW,cssH);renderer.project(cssW,cssH,yaw,pitch);renderer.wire(ctx,ratio)
   return
  }
  const scale=coarse?min(1.5,720/w):min(3,2016/w,Math.max(2.3,ratio*1.5))
  const cols=Math.round(w*scale),rows=Math.round(h*scale)
  if(!img||img.width!==cols||img.height!==rows){
   img=mem.createImageData(cols,rows)
   screenData=new Uint32Array(img.data.buffer)
  }
  if(buffers.width!==cols||buffers.height!==rows){buffers.width=cols;buffers.height=rows}
  renderer.project(cols,rows,yaw,pitch)
  renderer.render(screenData,cols,rows)
  mem.putImageData(img,0,0)
  ctx.clearRect(0,0,cssW,cssH)
  ctx.imageSmoothingEnabled=true
  ctx.imageSmoothingQuality=coarse?'low':'high'
  ctx.drawImage(buffers,0,0,cssW,cssH)
 }
 function render(coarse=false){
  fast=coarse
  if(!scheduled)scheduled=requestAnimationFrame(()=>{scheduled=0;display(fast)})
 }
 function restore(){yaw=conf[2];pitch=conf[3];drag=null;render()}
 function toggle(next){wire=next;render()}
 function sync(view){[yaw,pitch,wire]=view.state;render()}
 function turn(x,y){
  yaw=(yaw+x)%tau;pitch=(pitch+y)%tau
  render(true);clearTimeout(clear);clear=setTimeout(()=>render(),95)
 }
 canvas.addEventListener('pointerdown',ev=>{
  if(ev.button!==0||drag)return
  canvas.setPointerCapture(ev.pointerId)
  drag=[ev.pointerId,ev.clientX,ev.clientY]
  if(ev.pointerType==='mouse')canvas.focus({preventScroll:true})
 })
 canvas.addEventListener('pointermove',ev=>{
  if(!drag||drag[0]!==ev.pointerId)return
  const k=pi/max(108,min(canvas.clientWidth*.73,450))
  turn((drag[1]-ev.clientX)*k,(ev.clientY-drag[2])*k)
  drag[1]=ev.clientX;drag[2]=ev.clientY
 })
 function end(ev){if(drag&&ev.pointerId===drag[0]){drag=null;clearTimeout(clear);render()}}
 for(const evt of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(evt,end)
 canvas.addEventListener('dblclick',restore)
 canvas.addEventListener('keydown',ev=>{
  const step=ev.shiftKey?.4:.118
  const mv={ArrowLeft:[step,0],ArrowRight:[-step,0],ArrowUp:[0,-step],ArrowDown:[0,step]}
  if(mv[ev.key]){turn(...mv[ev.key]);ev.preventDefault()}
  if(ev.key==='Home'){restore();ev.preventDefault()}
  if(ev.key==='Enter'&&!large.open){inspect(idx);ev.preventDefault()}
 })
 const sizeObserver=new ResizeObserver(()=>render());sizeObserver.observe(canvas)
 render()
 return {renderer,restore,toggle,sync,get state(){return [yaw,pitch,wire]},release(){sizeObserver.disconnect();cancelAnimationFrame(scheduled);clearTimeout(clear)}}
}
let enlarged,source
const localMode=large.querySelector('.technical')
const collective=fleet.querySelector('.technical')
function inspect(id){
 if(large.open)return
 if(enlarged)releaseView()
 const old=large.querySelector('canvas'),c=old.cloneNode(false)
 source=id;old.replaceWith(c)
 document.getElementById('inspect-title').textContent=names[id]
 c.setAttribute('aria-label',names[id]+tr(' en 3D. Glissez ou utilisez les flèches pour tourner.',' in 3D. Drag or use arrow keys to rotate.'))
 large.showModal()
 enlarged=createView(c,id,viewers[id].renderer)
 enlarged.sync(viewers[id])
 localMode.setAttribute('aria-pressed',String(enlarged.state[2]))
 c.focus({preventScroll:true})
}
large.querySelector('.exit-3d').onclick=()=>large.close()
large.querySelector('.zero').onclick=()=>enlarged?.restore()
localMode.onclick=()=>{
 if(!enlarged)return
 const next=!enlarged.state[2]
 enlarged.toggle(next);localMode.setAttribute('aria-pressed',String(next))
}
function releaseView(){
 if(!enlarged||large.open)return
 const v=viewers[source]
 enlarged.toggle(v.state[2]);v.sync(enlarged)
 enlarged.release();enlarged=null
}
large.addEventListener('close',releaseView)
large.addEventListener('click',event=>{
 if(event.target!==large)return
 const r=large.getBoundingClientRect()
 if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)large.close()
})
for(const el of fleet.querySelectorAll('figure')){
 const idx=Number(el.dataset.unit)
 viewers.push(createView(el.querySelector('canvas'),idx))
 el.querySelector('.unit-zoom').onclick=()=>inspect(idx)
}
collective.onclick=()=>{
 const next=collective.getAttribute('aria-pressed')!=='true'
 collective.setAttribute('aria-pressed',String(next))
 viewers.forEach(v=>v.toggle(next))
}
fleet.querySelector('.zero').onclick=()=>viewers.forEach(v=>v.restore())
})()

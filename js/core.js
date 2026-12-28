'use strict';
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s)),fr=document.documentElement.lang==='fr',tr=(a,b)=>fr?a:b
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
const asset=s=>window.assetMap?.[s]||s
function script(name){
 return new Promise((done,fail)=>{
 const s=document.createElement('script')
 if(window.bundled){s.textContent=window.bundled[name];document.body.append(s);done()}
 else{s.onload=done;s.onerror=fail;s.src='js/'+name+'.js';document.body.append(s)}
 })
}
const root=document.documentElement,save=(key,v)=>{try{localStorage.setItem(key,v)}catch{}}
const quiet=()=>root.classList.contains('quiet')
function motion(state){
 root.classList.toggle('quiet',!state)
 $('#motion').setAttribute('aria-pressed',state)
 $('#motion').innerHTML=icon(state?'hold':'run')
 $('#motion').title=state?tr('Suspendre les animations','Pause animations'):tr('Activer les animations','Enable animations')
 window.dispatchEvent(new CustomEvent('motionchange',{detail:state}))
 if(!state)$('#intro').hidden=true
}
motion(!quiet())
$('#motion').onclick=()=>{save('itMotion',quiet()?'on':'off');motion(quiet())}
matchMedia('(prefers-reduced-motion:reduce)').addEventListener('change',e=>motion(!e.matches))
if(!location.hash&&!quiet()){
 const intro=$('#intro'),frame=new Image()
 frame.onload=()=>{if(quiet()||performance.now()>1600)return
  intro.hidden=false;$('.spinner').append(frame)
  function skip(){intro.hidden=true}
  $('#intro button').onclick=skip
  window.addEventListener('scroll',skip,{once:true,passive:true})
  setTimeout(skip,1500)
 }
 frame.fetchPriority='low';frame.src=asset('assets/design/intro.webp')
}
$('#lang').onclick=e=>{
 e.preventDefault()
 const next=fr?'en':'fr';save('itLang',next)
 location.href=(window.offline?'?lang='+next:(fr?'en.html':'index.html'))+location.hash
}
try{localStorage.itLang=fr?'fr':'en'}catch{}
function menu(open){$('#menu').setAttribute('aria-expanded',open);$('#links').classList.toggle('show',open)}
$('#menu').onclick=()=>{menu(!$('#links').classList.contains('show'));if($('#links').classList.contains('show'))$('nav a').focus()}
document.addEventListener('click',e=>{if(!e.target.closest('#menu'))menu(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#links').classList.contains('show')){menu(false);$('#menu').focus()}})
$('header').addEventListener('focusout',e=>{if(!$('header').contains(e.relatedTarget))menu(false)})
const nav=all('nav a'),dest=nav.map(a=>$(a.hash))
let ticking=false
function scrollState(){
 ticking=false
 const max=root.scrollHeight-innerHeight
 $('#progress').style.transform='scaleX('+(max?scrollY/max:0)+')'
 let i=0
 dest.forEach((s,n)=>{if(s.getBoundingClientRect().top<innerHeight*.32)i=n})
 if(scrollY>=max-3)i=nav.length-1
 nav.forEach((a,n)=>{if(n===i)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')})
 $('#top').hidden=scrollY<innerHeight*.75
}
function track(){if(!ticking){ticking=true;requestAnimationFrame(scrollState)}}
addEventListener('scroll',track,{passive:true});addEventListener('resize',track);scrollState()
all('.filters').forEach(group=>{
 const items=[...group.nextElementSibling.children]
 for(const b of group.children)b.onclick=()=>{
  for(const t of group.children)t.setAttribute('aria-pressed',t===b)
  items.forEach(item=>item.hidden=b.dataset.category!=='all'&&!item.dataset.domain.split(' ').includes(b.dataset.category))
  track()
 }
})
function reveal(hash){
 if(!/^#[a-z0-9-]+$/i.test(hash))return
 const el=$(hash);if(!el)return
 if(el.hidden&&el.matches('[data-domain]'))el.parentElement.previousElementSibling.firstElementChild.click()
 if(el.matches('.jobs details'))el.open=true
 if(el.matches('.project'))el.firstElementChild.open=true
}
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(a)reveal(a.hash)})
reveal(location.hash);addEventListener('hashchange',()=>reveal(location.hash))
const light=$('#light')
all('.photo').forEach(b=>b.onclick=()=>{
 $('#light img').src=asset(b.dataset.large);$('#light img').alt=b.querySelector('img').alt
 $('#cap').textContent=b.textContent;light.showModal()
})
$('#light button').onclick=()=>light.close()
light.onclick=e=>{if(e.target===light)light.close()}
const diameter=$('#diam'),samples=all('[data-stress]')
function update(){
 const v=+diameter.value,c=samples[v-10],sigma=+c.dataset.stress
 $('#mm').textContent=v+' mm';$('#stress').textContent=sigma.toFixed(2).replace('.',fr?',':'.')+' MPa'
 $('#decision').textContent=sigma>66.67?tr('Limite dépassée','Above design limit'):v===15?tr('Sous la limite · Portée retenue','Below limit · Selected journal'):tr('Sous la limite','Below design limit')
 $('#dot').setAttribute('cx',c.getAttribute('cx'));$('#dot').setAttribute('cy',c.getAttribute('cy'))
 $('#mark').setAttribute('d','M'+c.getAttribute('cx')+' '+c.getAttribute('cy')+'V235')
 diameter.style.setProperty('--p',(v-10)*12.5+'%')
}
diameter.oninput=update;update()
$('#chart').onclick=e=>{const svg=$('#chart'),p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());diameter.value=10+Math.round((p.x-52)/49);update()}
$('#copy').onclick=async()=>{
 const email=$('#email');let done=false
 try{await navigator.clipboard.writeText(email.textContent);done=true}catch{
 const range=document.createRange();range.selectNodeContents(email);getSelection().removeAllRanges();getSelection().addRange(range)
 try{done=document.execCommand('copy')}catch{}
 }
 $('#copied').textContent=done?tr('Adresse copiée','Email copied'):tr('Adresse sélectionnée · Ctrl/Cmd + C','Address selected · Ctrl/Cmd + C')
 setTimeout(()=>$('#copied').textContent='',4500)
}
function near(element,start){
 const io=new IntersectionObserver(entries=>{if(entries[0].isIntersecting){io.disconnect();start()}},{rootMargin:'550px'})
 io.observe(element)
}
const VEHICLES=Object.fromEntries(['mont','vapeur','coupe','voiture','wheel','tgv',...Array.from({length:21},(_,i)=>'f'+String(i).padStart(2,'0'))].map(k=>[k,asset('assets/cinema/'+k+'.webp')]))
if(!document.createElement('canvas').getContext('2d')){
 $('#modeles').classList.add('fallback');$('#thefilm').classList.add('fallback')
}else near($('#modeles'),()=>script('vehicles').catch(()=>$('#modeles').classList.add('fallback')))
if(!$('#thefilm').classList.contains('fallback'))near($('#thefilm'),()=>script('film').catch(()=>$('#thefilm').classList.add('fallback')))

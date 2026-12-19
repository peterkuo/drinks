'use strict';

const el=id=>document.getElementById(id);
const cup=el('cup'), main=document.querySelector('main'), language=el('language');
const picker=el('picker'), guide=el('guideBox'), motion=el('motion');
const drinks=['water','beer','cola','coffee','milk'];
const storageKey='webDrinks.language';
let choice=matchLanguage(new URLSearchParams(location.search).get('lang'));
let soundOn=true,kind='water',t,noticeTimer;
try{
  choice ||= matchLanguage(localStorage.getItem(storageKey));
  soundOn=localStorage.getItem('webDrinks.sound')!=='off';
  const last=localStorage.getItem('webDrinks.drink');
  if(drinks.includes(last))kind=last;
}catch{}
function remember(key,value){
  try{localStorage.setItem('webDrinks.'+key,value)}catch{}
}

const view=Glass.create(cup), s=Liquid.create();
const audio=glassAudio(()=>notice('audioNote'));
const settings={armed:false,side:1};
let drag=null, key=0, target=0, force=0, enabled=false, tick=0;
let lastSample=0, sensorTimer, available=false, lastTarget=0;
const paused=()=>document.hidden||picker.open||guide.open;
el('version').textContent=RELEASE;
audio.set(soundOn);
el('sound').setAttribute('aria-pressed',String(soundOn));
language.add(new Option('','auto'));
for(const [code,text] of Object.entries(messages))language.add(new Option(text.name,code));

function notice(field,duration=4200){
  clearTimeout(noticeTimer);
  el('notice').textContent=field?t[field]:'';
  if(field)noticeTimer=setTimeout(()=>notice(),duration);
}
function label(){
  el('pick').setAttribute('aria-label',t.choose+' · '+t[kind]);
  for(const b of el('drinks').children)b.setAttribute('aria-pressed',String(b.dataset.kind===kind));
}
function translate(){
  const code=choice||detectLanguage(navigator.languages,navigator.language);
  t=messages[code];
  document.documentElement.lang=code;
  document.documentElement.dir=code==='ar'?'rtl':'ltr';
  language.options[0].textContent=t.auto;
  language.value=choice||'auto';
  for(const id of ['language','help','close','sound','refill','motion']){
    el(id).setAttribute('aria-label',t[id]);
    el(id).title=t[id];
  }
  el('dismiss').setAttribute('aria-label',t.close);
  cup.setAttribute('aria-label',t.controls);
  for(const node of document.querySelectorAll('[data-text]')) node.textContent=t[node.dataset.text];
  label();
}
language.onchange=()=>{
  choice=matchLanguage(language.value);
  try{
    if(choice)localStorage.setItem(storageKey,choice);
    else localStorage.removeItem(storageKey);
  }catch{}
  if(location.protocol!=='file:'){
    const url=new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null,'',url);
  }
  translate();
};
window.addEventListener('languagechange',()=>{if(!choice)translate()});

function refill(){
  if(s.filling)return;
  if(s.amount>=Liquid.full-.001){
    s.stir=.6;
    return;
  }
  // Set the cup upright while a fresh serving pours in.
  s.filling=true;s.stir=.32;
  el('refill').classList.add('busy');
  setTimeout(()=>el('refill').classList.remove('busy'),980);
}
el('refill').onclick=refill;
for(const type of drinks){
  const b=document.createElement('button'),icon=document.createElement('canvas'),name=document.createElement('span');
  icon.width=76;icon.height=88;icon.setAttribute('aria-hidden','true');
  Glass.miniature(icon,type);
  b.dataset.kind=type;name.dataset.text=type;
  b.append(icon,name);el('drinks').append(b);
  b.onclick=()=>{
    picker.close();
    if(type===kind)return;
    kind=type;remember('drink',kind);main.dataset.drink=kind;
    Object.assign(s,Liquid.create(),{amount:0});
    view.resize(kind);label();refill();
  };
}
el('sound').onclick=()=>{
  soundOn=!soundOn;audio.set(soundOn);
  remember('sound',soundOn?'on':'off');
  el('sound').setAttribute('aria-pressed',String(soundOn));
  if(soundOn)audio.unlock();
};
function resetInput(){
  drag=null;key=0;target=0;force=0;lastTarget=0;settings.armed=false;
  audio.hush();tick=0;main.classList.remove('pouring');
}
// Like webDice, keep sensor readings in the device's portrait frame.
// A browser rotation only changes how that frame maps to the viewport.
const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0 && !matchMedia('(hover:hover)').matches;
let portrait,turn=0;
function orient(){
  if(touch){
    const info=screen.orientation;
    const frame=Liquid.orientation(info?.angle??window.orientation??0,info?.type,portrait);
    portrait=frame.portrait;
    if(turn!==frame.turn)drag=null;
    turn=frame.turn;
  }
  const root=document.documentElement;
  root.dataset.turn=turn;
  const sideways=turn===90||turn===270;
  const w=sideways?document.body.clientHeight:root.clientWidth;
  const h=sideways?root.clientWidth:document.body.clientHeight;
  root.toggleAttribute('data-short',h<=600);
  root.toggleAttribute('data-wide',h<=430&&w>=480);
  root.toggleAttribute('data-landscape',w>h);
  if(picker.open)positionPicker();
}
function positionPicker(){
  const button=el('pick'),header=button.offsetParent;
  const width=turn%180?document.body.clientHeight:document.documentElement.clientWidth;
  const x=(width-main.clientWidth)/2+header.offsetLeft+button.offsetLeft+button.offsetWidth/2;
  picker.style.setProperty('--anchor',x+'px');
  picker.style.setProperty('--menu-top',(header.offsetTop+button.offsetTop+button.offsetHeight+4)+'px');
}
el('pick').onclick=()=>{
  resetInput();
  positionPicker();
  picker.showModal();
  el('pick').setAttribute('aria-expanded','true');
  picker.querySelector('[aria-pressed=true]').focus();
};
picker.onclose=()=>el('pick').setAttribute('aria-expanded','false');
screen.orientation?.addEventListener?.('change',orient);
window.addEventListener('orientationchange',orient);
window.addEventListener('resize',orient);
el('help').onclick=()=>{
  resetInput();
  el('motionGuide').hidden=motion.hidden;
  guide.showModal();
};
for(const box of [picker,guide])box.addEventListener('click',e=>{
  if(e.target!==box)return;
  const r=box.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)box.close();
});
document.addEventListener('pointerdown',e=>{
  notice();
  if(!paused()&& !el('sound').contains(e.target))audio.unlock();
},{passive:true});
cup.onpointerdown=e=>{
  if(drag||e.button!==0)return;
  cup.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:performance.now(),value:0};
};
cup.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const {x:dx,y:dy}=Liquid.toCup(e.clientX-drag.x,e.clientY-drag.y,turn);
  const k=Math.min(cup.clientWidth,cup.clientHeight);
  const v=Math.abs(dx)>Math.abs(dy)?dx:-dy;
  const next=Liquid.clamp(v/k*4.6,-2.38,2.38);
  force=Math.max(force,Math.min(1,Math.abs(next-drag.value)*3));
  drag.value=next;
};
cup.onlostpointercapture=e=>{
  if(drag?.id!==e.pointerId)return;
  if(Math.abs(drag.value)<.08 && performance.now()-drag.start<320){
    const r=cup.getBoundingClientRect();
    const point=Liquid.toCup(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2,turn);
    force=1;s.speed+=point.x<0?-2.85:2.85;
  }
  drag=null;
};
const arrows={ArrowLeft:-1,ArrowRight:1,ArrowUp:1,ArrowDown:-1};
window.addEventListener('keydown',e=>{
  if(paused()||e.altKey||e.ctrlKey||e.metaKey||!(e.key in arrows))return;
  e.preventDefault(); if(!e.repeat){key=arrows[e.key];audio.unlock()}
});
window.addEventListener('keyup',e=>{if(e.key in arrows)key=0});
window.addEventListener('blur',resetInput);
document.addEventListener('visibilitychange',resetInput);

function onOrientation(e){
  if(!enabled||paused()||!Number.isFinite(e.beta)||!Number.isFinite(e.gamma))return;
  const g=Liquid.gravity(e.beta,e.gamma,portrait??0);
  const now=performance.now();
  if(!available){
    available=true;clearTimeout(sensorTimer);
    motion.setAttribute('aria-pressed','true');notice();
  }
  const next=Liquid.tilt(settings,g);
  if(now-lastSample<150)force=Math.max(force,Math.min(1,Math.abs(next-lastTarget)*2));
  lastSample=now;lastTarget=next;target=next;
}
function acceleration(e){
  if(!enabled||paused())return;
  const a=e.acceleration;
  if(a)force=Math.max(force,Liquid.clamp((Math.hypot(a.x||0,a.y||0,a.z||0)-1.1)/9,0,1));
}
function stopMotion(){
  enabled=available=false;clearTimeout(sensorTimer);
  window.removeEventListener('deviceorientation',onOrientation);
  window.removeEventListener('devicemotion',acceleration);
  motion.setAttribute('aria-pressed','false');resetInput();
}
motion.onclick=async()=>{
  if(enabled){stopMotion();return}
  motion.disabled=true;
  try{
    const orientation=window.DeviceOrientationEvent,movement=window.DeviceMotionEvent;
    if(!isSecureContext||!orientation)throw Error();
    const [ok,motionOK]=await Promise.all([
      orientation.requestPermission?.()??'granted',
      movement?.requestPermission?.()?.catch(()=> 'denied')??'granted'
    ]);
    if(ok!=='granted')throw Error();
    startMotion(motionOK==='granted');
  }catch{stopMotion();notice('fallback')}
  finally{motion.disabled=false}
};
function startMotion(shake){
  enabled=true;
  window.addEventListener('deviceorientation',onOrientation);
  if(shake)window.addEventListener('devicemotion',acceleration);
  sensorTimer=setTimeout(()=>{if(!available){stopMotion();notice('fallback')}},2800);
}
function draw(now){
  if(!paused()){
    // Let quiet glasses rest at 24 fps. Interactions resume at display speed.
    const quiet=!drag&&!key&&!s.filling&&!s.flow&&force<.01&&s.stir<.01&&
      Math.abs(s.angle-target)<.002&&Math.abs(s.speed)<.005&&s.wave<.004;
    if(quiet&&tick&&now-tick<40){requestAnimationFrame(draw);return}
    const dt=tick?Math.min(.08,(now-tick)/1000):0;
    tick=now;
    const angle=s.filling?0:drag?.value??(key?key*1.95:target);
    Liquid.step(s,dt,view.aspect,angle,force);
    force*=Math.exp(-dt*8);
    const impact=view.render(s,dt);
    audio.step(s,kind,impact);
    main.classList.toggle('pouring',s.flow>.006&&!s.filling);
  }
  requestAnimationFrame(draw);
}
translate(); main.dataset.drink=kind;
orient();
view.resize(kind);
new ResizeObserver(()=>{view.resize(kind);view.render(s,0)}).observe(cup);
if(touch){
  motion.hidden=false;
  if(isSecureContext && window.DeviceOrientationEvent && !window.DeviceOrientationEvent.requestPermission)startMotion(true);
  else if(!isSecureContext||!window.DeviceOrientationEvent){motion.hidden=true;notice('fallback')}
}
requestAnimationFrame(draw);

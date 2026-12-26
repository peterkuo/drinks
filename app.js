'use strict';

const el=id=>document.getElementById(id);
const cup=el('cup'), main=document.querySelector('main'), language=el('language');
const picker=el('picker'), guide=el('guideBox'), motion=el('motion'), emptyActions=el('emptyActions');
const classicDrinks=['water','beer','cola','coffee','milk'];
const wildDrinks=['bee','scorpion','egg','octopus','eyeball','roach','clock','galaxy','lava','glitch','fairy','puffer','storm','cilantro','duck','ice'];
const drinks=[...classicDrinks,...wildDrinks];
const dryKinds=new Set(['fairy','storm','ice']);
const darkDrinks=new Set(['galaxy','lava','glitch','fairy','storm']);
const storageKey='webDrinks.language';
const metaKey='webDrinks.meta';
const schemaVersion=1;
const shareUrl='https://peterkuo.github.io/drinks/';
const urlParams=new URLSearchParams(location.search);
let choice=matchLanguage(urlParams.get('lang'));
const requestedDrink=urlParams.get('drink');
let soundOn=true,kind='water',t,noticeTimer,toastTimer,errShown=false;
function readStore(key){
  try{return localStorage.getItem(key)}catch{return null}
}
function remember(key,value){
  try{localStorage.setItem('webDrinks.'+key,value)}catch{}
}
function dropStore(key){
  try{localStorage.removeItem(key)}catch{}
}
function syncSchema(){
  const raw=readStore(metaKey);
  let valid=false;
  if(raw){
    try{
      const parsed=JSON.parse(raw);
      valid=parsed && typeof parsed==='object' && parsed.schemaVersion===schemaVersion;
    }catch{valid=false}
  }
  if(!valid){
    try{localStorage.setItem(metaKey,JSON.stringify({schemaVersion}))}catch{}
  }
}
function showEscape(){
  if(errShown)return;
  errShown=true;
  const banner=el('errorBanner');
  if(!banner)return;
  if(t){
    el('errorTitle').textContent=t.errorTitle;
    el('errorBody').textContent=t.errorBody;
    el('errorReload').textContent=t.errorReload;
    el('errorReset').textContent=t.errorReset;
  }
  banner.hidden=false;
}
window.addEventListener('error',e=>{
  if(e.message==='Script error.'&&!e.error)return;
  showEscape();
});
window.addEventListener('unhandledrejection',e=>{
  if(e.reason?.name==='AbortError')return;
  showEscape();
});
el('errorReload').onclick=()=>location.replace(location.href);
el('errorReset').onclick=()=>{
  for(const k of [storageKey,'webDrinks.sound','webDrinks.drink',metaKey])dropStore(k);
  location.replace(location.href);
};
syncSchema();
choice ||= matchLanguage(readStore(storageKey));
soundOn=readStore('webDrinks.sound')!=='off';
const lastDrink=readStore('webDrinks.drink');
if(drinks.includes(requestedDrink))kind=requestedDrink;
else if(drinks.includes(lastDrink))kind=lastDrink;

const view=Glass.create(cup), s=Liquid.create();
const audio=glassAudio(()=>notice('audioNote'));
const settings={armed:false,side:1};
let drag=null, tap=null, key=0, target=0, force=0, enabled=false, tick=0;
let lastSample=0, sensorTimer, lastTarget=0, emptySince=0;
const paused=()=>document.hidden||picker.open||guide.open;
el('version').textContent=RELEASE;
audio.set(soundOn);
el('sound').setAttribute('aria-pressed',String(soundOn));
language.add(new Option('','auto'));
for(const [code,text] of Object.entries(messages))language.add(new Option(text.name,code));

function notice(field,duration=4200){
  clearTimeout(noticeTimer);
  el('notice').textContent=field?t[field]:'';
  el('notice').classList.toggle('ready',field==='active');
  if(field)noticeTimer=setTimeout(()=>notice(),duration);
}
function label(){
  el('pickLabel').textContent=t[kind];
  el('pick').setAttribute('aria-label',t.choose+' · '+t[kind]);
  el('shareBtnLabel').textContent=t.shareDrink+' · '+t[kind];
  for(const b of el('drinks').children)b.setAttribute('aria-pressed',String(b.dataset.kind===kind));
}
function hideMainToast(){
  const node=el('mainToast');
  if(!node)return;
  node.classList.remove('show');
  try{if(node.matches(':popover-open'))node.hidePopover()}catch{}
}
function toast(text,duration=1800){
  clearTimeout(toastTimer);
  const inDialog=guide.open;
  const node=el(inDialog?'toast':'mainToast');
  if(!node)return;
  if(inDialog){
    hideMainToast();
    node.textContent=text;
    node.classList.add('show');
    toastTimer=setTimeout(()=>node.classList.remove('show'),duration);
  }else{
    el('toast')?.classList.remove('show');
    node.textContent=text;
    node.classList.add('show');
    try{if(typeof node.showPopover==='function'&&!node.matches(':popover-open'))node.showPopover()}catch{}
    toastTimer=setTimeout(hideMainToast,duration);
  }
}
function currentShareUrl(){
  return shareUrl+'?drink='+encodeURIComponent(kind);
}
async function copyText(text){
  if(navigator.clipboard?.writeText){
    try{await navigator.clipboard.writeText(text);return true}catch{}
  }
  try{
    const box=document.createElement('textarea');
    box.value=text;box.setAttribute('readonly','');
    box.style.position='fixed';box.style.opacity='0';box.style.inset='0 auto auto 0';
    (guide.open?guide:document.body).append(box);
    box.select();
    const ok=document.execCommand('copy');
    box.remove();
    return ok;
  }catch{return false}
}
async function shareCurrentDrink(){
  const url=currentShareUrl();
  if(typeof navigator.share==='function'){
    try{
      await navigator.share({title:document.title+' · '+t[kind],url});
      return;
    }catch(err){
      if(err?.name==='AbortError')return;
    }
  }
  const ok=await copyText(url);
  toast(ok?t.copied:t.shareFailed+url,ok?1800:2800);
}
el('shareBtn').onclick=shareCurrentDrink;
el('emptyShare').onclick=shareCurrentDrink;
el('emptyRefill').onclick=()=>refill();
el('emptyPick').onclick=()=>el('pick').click();
function translate(){
  const code=choice||detectLanguage(navigator.languages,navigator.language);
  t=messages[code];
  document.documentElement.lang=code;
  updateInstallName(code);
  document.documentElement.dir=code==='ar'?'rtl':'ltr';
  language.options[0].textContent=t.auto;
  language.value=choice||'auto';
  for(const id of ['language','help','close','sound','refill','motion']){
    el(id).setAttribute('aria-label',t[id]);
    el(id).title=t[id];
  }
  el('dismiss').setAttribute('aria-label',t.close);
  el('moreApps').setAttribute('aria-label',t.moreAppsLabel);
  el('errorTitle').textContent=t.errorTitle;
  el('errorBody').textContent=t.errorBody;
  el('errorReload').textContent=t.errorReload;
  el('errorReset').textContent=t.errorReset;
  cup.setAttribute('aria-label',t.controls);
  for(const node of document.querySelectorAll('[data-text]')) node.textContent=t[node.dataset.text];
  el('tabClassic').textContent=`${t.tabClassic} (${classicDrinks.length})`;
  el('tabWild').textContent=`${t.tabWild} (${wildDrinks.length})`;
  label();showMotion(state);
}
language.onchange=()=>{
  choice=matchLanguage(language.value);
  if(choice)remember('language',choice);
  else dropStore(storageKey);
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
  if(s.amount>=Liquid.full-.001 && kind!=='octopus' && kind!=='ice' && kind!=='fairy'){
    s.stir=.6;
    return;
  }
  // Set the cup upright while a fresh serving pours in.
  if(kind==='ice' || kind==='fairy')s.amount=0;
  emptySince=0;emptyActions.hidden=true;
  s.filling=true;s.stir=.32;
  el('refill').classList.add('busy');
  setTimeout(()=>el('refill').classList.remove('busy'),980);
}
el('refill').onclick=refill;
let activeTab='classic';
function showTab(tab){
  activeTab=tab;
  for(const btn of el('pickerTabs').children)btn.setAttribute('aria-selected',String(btn.dataset.tab===tab));
  for(const b of el('drinks').children)b.hidden=b.dataset.group!==tab;
}
for(const btn of el('pickerTabs').children)btn.onclick=()=>showTab(btn.dataset.tab);
function syncTheme(){
  main.dataset.drink=kind;
  main.toggleAttribute('data-dark',darkDrinks.has(kind));
}
for(const type of drinks){
  const b=document.createElement('button'),icon=document.createElement('canvas'),name=document.createElement('span');
  icon.width=76;icon.height=88;icon.setAttribute('aria-hidden','true');
  Glass.miniature(icon,type);
  b.dataset.kind=type;b.dataset.group=classicDrinks.includes(type)?'classic':'wild';
  name.dataset.text=type;
  b.append(icon,name);el('drinks').append(b);
  b.onclick=()=>{
    picker.close();
    if(type===kind)return;
    kind=type;remember('drink',kind);syncTheme();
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
  drag=null;tap=null;key=0;target=0;force=0;lastTarget=0;settings.armed=false;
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
  el('pick').classList.remove('hint');
  resetInput();
  showTab(classicDrinks.includes(kind)?'classic':'wild');
  positionPicker();
  picker.showModal();
  el('pick').setAttribute('aria-expanded','true');
  picker.querySelector('[aria-pressed=true]')?.focus();
};
picker.onclose=()=>el('pick').setAttribute('aria-expanded','false');
screen.orientation?.addEventListener?.('change',orient);
window.addEventListener('orientationchange',orient);
window.addEventListener('resize',orient);
el('help').onclick=()=>{
  resetInput();
  el('motionGuideItem').hidden=motion.hidden;
  el('lockGuideItem').hidden=motion.hidden;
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
  if(enabled){
    tap={id:e.pointerId,x:e.clientX,y:e.clientY,start:performance.now(),moved:false};
    return;
  }
  showMotion('off');
  cup.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:performance.now(),value:0};
};
cup.onpointermove=e=>{
  if(tap&&tap.id===e.pointerId){
    if(Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>8)tap.moved=true;
    return;
  }
  if(!drag||drag.id!==e.pointerId)return;
  const {x:dx,y:dy}=Liquid.toCup(e.clientX-drag.x,e.clientY-drag.y,turn);
  const k=Math.min(cup.clientWidth,cup.clientHeight);
  const v=Math.abs(dx)>Math.abs(dy)?dx:-dy;
  const next=Liquid.clamp(v/k*4.6,-2.38,2.38);
  force=Math.max(force,Math.min(1,Math.abs(next-drag.value)*3));
  drag.value=next;
};
function triggerTapSplash(e){
  const r=cup.getBoundingClientRect();
  const point=Liquid.toCup(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2,turn);
  force=1;s.speed+=point.x<0?-2.85:2.85;s.stir=Math.max(s.stir,.55);
}
cup.onpointerup=e=>{
  if(!tap||tap.id!==e.pointerId)return;
  if(!tap.moved && performance.now()-tap.start<260)triggerTapSplash(e);
  tap=null;
};
cup.onpointercancel=e=>{
  if(tap?.id===e.pointerId)tap=null;
};
cup.onlostpointercapture=e=>{
  if(drag?.id!==e.pointerId)return;
  if(Math.abs(drag.value)<.08 && performance.now()-drag.start<320)triggerTapSplash(e);
  drag=null;
};
const arrows={ArrowLeft:-1,ArrowRight:1,ArrowUp:1,ArrowDown:-1};
window.addEventListener('keydown',e=>{
  if(e.key==='?'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&
      !/^(INPUT|SELECT|TEXTAREA)$/.test(e.target?.tagName||'')){
    if(!guide.open){
      e.preventDefault();
      if(picker.open)picker.close();
      resetInput();
      el('motionGuideItem').hidden=motion.hidden;
      el('lockGuideItem').hidden=motion.hidden;
      guide.showModal();
    }
    return;
  }
  if(paused()||e.altKey||e.ctrlKey||e.metaKey||!(e.key in arrows))return;
  e.preventDefault(); if(!e.repeat){key=arrows[e.key];audio.unlock()}
});
window.addEventListener('keyup',e=>{if(e.key in arrows)key=0});
window.addEventListener('blur',()=>{drag=null;tap=null;key=0;audio.hush()});
const setup=el('motionSetup'), start=el('startMotion');
const hasMotion=!!window.DeviceMotionEvent;
const sensorAPI=window.DeviceMotionEvent||window.DeviceOrientationEvent;
let state='off',sample={},lockFailed=typeof screen.orientation?.lock!=='function';
let lockHeld=false,session=0;
function showMotion(next){
  state=next;
  const ready=state==='active',waiting=state==='waiting'||state==='upright';
  motion.setAttribute('aria-pressed',String(ready));
  motion.disabled=state==='waiting';
  const label=ready?'disable':state==='retry'?'retry':waiting?state:'enable';
  motion.title=t[label];
  motion.setAttribute('aria-label',t[label]);
  start.textContent=t[label];
  start.disabled=waiting;
  setup.hidden=motion.hidden||ready||state==='off'||state==='blocked';
  el('lockTip').hidden=!lockFailed||waiting;
  el('lockGuideItem').hidden=motion.hidden;
  el('motionGuideItem').hidden=motion.hidden;
}
function watchSignal(){
  clearTimeout(sensorTimer);
  if(!enabled||paused())return;
  sensorTimer=setTimeout(()=>{
    if(paused()||!enabled)return;
    const age=performance.now()-lastSample;
    if(age>=3400)stopMotion('retry');
    else watchSignal();
  },Math.max(100,3500-(performance.now()-lastSample)));
}
function resumeSensor(){
  if(!enabled||paused())return;
  sample={sign:sample.sign};lastSample=performance.now();
  showMotion('upright');watchSignal();
}
function acceptGravity(g,shake=0){
  const now=performance.now();
  if(!settings.armed){
    if(!g||g.y<.86){
      lastSample=now;
      if(state!=='upright')showMotion('upright');
      return;
    }
    showMotion('active');
    if(!el('notice').textContent)notice('active',850);
  }
  const next=Liquid.tilt(settings,g);
  if(now-lastSample<150)force=Math.max(force,Math.min(1,Math.abs(next-lastTarget)*2));
  force=Math.max(force,shake);
  lastSample=now;lastTarget=target=next;
}
function onMotion(e){
  if(!enabled||paused())return;
  const reading=Liquid.sampleMotion(sample,e,portrait??0,performance.now());
  if(reading)acceptGravity(reading.g,reading.shake);
}
function onOrientation(e){
  if(!enabled||paused()||!Number.isFinite(e.beta)||!Number.isFinite(e.gamma))return;
  acceptGravity(Liquid.gravity(e.beta,e.gamma,portrait??0));
}
function stopMotion(next='off'){
  session++;
  enabled=false;
  clearTimeout(sensorTimer);
  window.removeEventListener('devicemotion',onMotion);
  window.removeEventListener('deviceorientation',onOrientation);
  if(lockHeld){screen.orientation?.unlock?.();lockHeld=false}
  resetInput();notice();showMotion(next);
}
async function lockPortrait(id){
  if(!screen.orientation?.lock)return;
  try{
    await screen.orientation.lock('portrait-primary');
    if(id!==session){if(!enabled)screen.orientation.unlock?.();return}
    lockHeld=true;lockFailed=false;
  }catch{
    if(id!==session)return;
    lockFailed=true;
    notice('lockTip',4200);
  }
}
async function enableMotion(){
  if(enabled){stopMotion();return}
  if(motion.disabled||motion.hidden)return;
  const id=++session;
  resetInput();notice();showMotion('waiting');
  try{
    const ok=await (sensorAPI.requestPermission?.()??'granted');
    if(id!==session)return;
    if(ok!=='granted')throw Error();
    enabled=true;sample={};lastSample=performance.now();
    if(hasMotion)window.addEventListener('devicemotion',onMotion);
    else window.addEventListener('deviceorientation',onOrientation);
    showMotion('upright');watchSignal();
    lockPortrait(id);
  }catch{stopMotion('blocked');notice('fallback')}
}
motion.onclick=start.onclick=enableMotion;
for(const box of [picker,guide])box.addEventListener('close',resumeSensor);
document.addEventListener('visibilitychange',()=>{
  resetInput();
  if(document.hidden)clearTimeout(sensorTimer);
  else resumeSensor();
});
function draw(now){
  if(!paused()){
    // A frozen sensor must not drain the rest of a glass.
    if(enabled&&settings.armed&&now-lastSample>450){
      resetInput();showMotion('upright');
    }
    // Let quiet classic glasses rest at 24 fps. Active or animated wild cups run full speed.
    const isEmpty=!s.filling&&!drag&&!key&&(view.empty||(!dryKinds.has(kind)&&s.amount<=.002&&s.flow<=.004));
    if(isEmpty){
      if(!emptySince)emptySince=now;
      if(now-emptySince>=400 && emptyActions.hidden)emptyActions.hidden=false;
    }else{
      emptySince=0;
      if(!emptyActions.hidden)emptyActions.hidden=true;
    }
    const quiet=classicDrinks.includes(kind)&&!drag&&!key&&!s.filling&&!s.flow&&force<.01&&s.stir<.01&&
      !(emptySince&&emptyActions.hidden)&&Math.abs(s.angle-target)<.002&&Math.abs(s.speed)<.005&&s.wave<.004;
    if(quiet&&tick&&now-tick<40){requestAnimationFrame(draw);return}
    const dt=tick?Math.min(.08,(now-tick)/1000):0;
    tick=now;
    const angle=s.filling?0:drag?.value??(key?key*1.95:target);
    Liquid.step(s,dt,view.aspect,angle,force);
    force*=Math.exp(-dt*8);
    const impact=view.render(s,dt);
    audio.step(s,kind,impact,view.fx);
    main.classList.toggle('pouring',s.flow>.006&&!s.filling);
  }
  requestAnimationFrame(draw);
}
translate(); syncTheme(); showTab(classicDrinks.includes(kind)?'classic':'wild');
orient();
view.resize(kind);
new ResizeObserver(()=>{view.resize(kind);view.render(s,0)}).observe(cup);
if(touch){
  motion.hidden=!isSecureContext||!sensorAPI;
  if(motion.hidden)notice('fallback');
  else showMotion('enable');
}else{
  notice('desktopHint',2200);
}
el('pick').classList.add('hint');
requestAnimationFrame(draw);

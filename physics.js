'use strict';

// Coordinates are measured in glass widths, with y increasing down the screen.
const Liquid = (() => {
  const clamp = (v,lo,hi) => Math.min(hi, Math.max(lo,v));
  const full = .795;
  function create() {
    return {amount:full, filling:false, angle:0, speed:0, wave:.012, phase:0,
            flow:0, stir:0, foam:0, time:0};
  }

  // Area below a line through a rectangle = tail of a sum of two uniform
  // distributions. Invert the triangle / trapezoid pieces without sampling.
  function plane(h, angle, amount) {
    const x = Math.sin(angle), y = Math.cos(angle);
    const a = Math.abs(x), b = h*Math.abs(y);
    const long = Math.max(a,b), short = Math.min(a,b);
    const f = Math.min(amount,1-amount);
    const depth = 2*f*long < short ? Math.sqrt(2*f*long*short) : f*long+short/2;
    const d = (x+y*h)/2 + Math.sign(.5-amount)*((a+b)/2-depth);
    return {x,y,d};
  }

  function step(s,dt,h,target,shake=0) {
    // Integrate a damped angular spring in bounded substeps at all frame rates.
    let remaining = Math.min(.08,dt);
    while (remaining>0) {
      const t = Math.min(1/120,remaining);
      remaining -= t;
      s.time += t;
      s.speed += ((target-s.angle)*120 - 13*s.speed)*t;
      s.angle = clamp(s.angle + s.speed*t,-2.82,2.82);
      s.stir = Math.max(shake, s.stir*Math.exp(-3.2*t));
      s.phase += t*(5.8+2*s.stir);
      const disturbance = Math.abs(s.speed)*.035 + s.stir*.42 + (s.filling?.22:0);
      s.wave = Math.min(.095, s.wave*Math.exp(-2.4*t) + t*disturbance);
      s.foam = Math.min(1,s.foam*Math.exp(-.32*t)+t*s.stir*1.4);
      s.flow = 0;
      if (s.filling) {
        s.amount = Math.min(full,s.amount+t*.52);
        if (s.amount>=full) s.filling=false;
      } else if (s.amount>0) {
        const p = plane(h,s.angle,s.amount);
        // Hydrostatic head above the lower lip. Waving alone never drains a cup.
        const spill = Math.max(0,Math.max(0,p.x)-p.d);
        const rawFlow = Math.min(.76,1.12*Math.sqrt(spill)*Math.min(1,spill*22));
        s.flow = s.blocked ? rawFlow*.06 : rawFlow;
        s.amount = Math.max(0,s.amount-s.flow*t);
        if (s.amount<.0001) s.amount=0;
      }
    }
  }

  // Some tablets use landscape as zero. Remember their primary portrait
  // angle across changes so the liquid never follows a browser rotation.
  function orientation(angle,type,portrait) {
    const a=(angle+360)%360;
    if(portrait===undefined||type?.startsWith('portrait')){
      const nativeLandscape=type && (type.startsWith('landscape')===(a%180===0));
      portrait=0;
      if(nativeLandscape){
        portrait=type==='portrait-primary'?a:type==='portrait-secondary'?(a+180)%360:90;
      }
    }
    return {portrait,turn:(a-portrait+360)%360};
  }

  // Undo the CSS counter-rotation for touch gestures (+y down).
  function toCup(x,y,turn){
    if(turn===90)return {x:-y,y:x};
    if(turn===180)return {x:-x,y:-y};
    if(turn===270)return {x:y,y:-x};
    return {x,y};
  }

  // DeviceMotion reports acceleration along hardware axes. Infer the sign
  // while upright because browsers differ in accelerometer polarity.
  function sampleMotion(state,event,portrait,now) {
    const valid=v=>v && [v.x,v.y,v.z].every(Number.isFinite);
    const raw=event.accelerationIncludingGravity;
    if(!valid(raw))return;
    const a=valid(event.acceleration)?event.acceleration:null;
    const X=raw.x-(a?.x??0),Y=raw.y-(a?.y??0),Z=raw.z-(a?.z??0);
    const size=Math.hypot(X,Y,Z);
    if(size<2||size>24)return;
    const angle=portrait*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
    const x=X*c-Y*s,y=Y*c+X*s;
    if(!state.sign){
      if(Math.abs(y)<.86*size||size<7||size>13)return {upright:false};
      state.sign=Math.sign(y);
    }
    const scale=state.sign/size;
    const next={x:-x*scale,y:y*scale,z:Z*scale};
    const elapsed=now-state.last;
    const k=state.g&&elapsed<400?1-Math.exp(-Math.max(1,elapsed)/65):1;
    const g=state.g??next;
    for(const axis of ['x','y','z'])g[axis]+=(next[axis]-g[axis])*k;
    state.g=g;state.last=now;
    const shake=a?clamp((Math.hypot(a.x,a.y,a.z)-1.1)/9,0,1):0;
    return {g,shake};
  }

  function gravity(beta,gamma,rotation) {
    const r = Math.PI/180, b=beta*r, g=gamma*r, a=rotation*r;
    const x = Math.cos(b)*Math.sin(g), y=Math.sin(b);
    return {x:x*Math.cos(a)+y*Math.sin(a), y:y*Math.cos(a)-x*Math.sin(a), z:Math.cos(b)*Math.cos(g)};
  }

  // A device resting flat at startup should not immediately empty. Arm a sip
  // by holding it upright first. Forward pitch is mapped to a visible side pour.
  function tilt(input,g) {
    if (g.y>.69) input.armed=true;
    if (!input.armed) return 0;
    if (Math.abs(g.x)>Math.max(.055,.4*Math.abs(g.z))) input.side = Math.sign(g.x);
    const side = input.side || 1;
    const roll = Math.atan2(Math.abs(g.x)<.025 ? 0 : Math.abs(g.x),Math.max(.05,g.y));
    // Pitch toward the mouth should start pouring at a similar angle to side tilt.
    const pitch = Math.atan2(Math.abs(g.z),Math.max(0,g.y));
    const sip = clamp(Math.max(pitch-.06,(.65-g.y)*2.57),0,2.6);
    if (g.y<0) return side*Math.max(sip,Math.PI/2);
    return side*Math.max(roll, sip);
  }
  return {clamp, full, create, plane, step, orientation, toCup, sampleMotion, gravity, tilt};
})();
if (typeof module !== 'undefined') module.exports = Liquid;

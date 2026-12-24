'use strict';

// Short, locally synthesized sounds. No microphone, network or sample files.
function glassAudio(warn) {
  let context, master, noise, enabled=true, lastClink=0, nextGlug=0, nextFizz=0, nextFx=0, rushing;
  function unlock(){
    if(!enabled)return;
    try{
      if(!context){
        context=new (window.AudioContext||window.webkitAudioContext)();
        master=context.createGain();master.gain.value=.37;master.connect(context.destination);
        noise=context.createBuffer(1,context.sampleRate,context.sampleRate);
        const samples=noise.getChannelData(0);
        for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
      }
      if(context.state!=='running')context.resume().catch(warn);
    }catch{warn()}
  }
  function tone(f,to,peak,len,type='sine'){
    const c=context,now=c.currentTime,o=c.createOscillator(),v=c.createGain();
    o.type=type;
    o.frequency.setValueAtTime(Math.max(30,f),now);o.frequency.exponentialRampToValueAtTime(Math.max(30,to),now+len*.65);
    v.gain.setValueAtTime(.0001,now);
    v.gain.exponentialRampToValueAtTime(peak,now+.005);
    v.gain.exponentialRampToValueAtTime(.0001,now+len);
    o.connect(v).connect(master);o.start();o.stop(now+len+.01);
  }
  function burst(freq,q,peak,len){
    const c=context,now=c.currentTime,source=c.createBufferSource(),b=c.createBiquadFilter(),v=c.createGain();
    source.buffer=noise;b.type='bandpass';b.frequency.value=freq;b.Q.value=q;
    v.gain.setValueAtTime(.0001,now);
    v.gain.exponentialRampToValueAtTime(peak,now+.01);
    v.gain.exponentialRampToValueAtTime(.0001,now+len);
    source.connect(b).connect(v).connect(master);source.start();source.stop(now+len+.02);
  }
  function hush(){
    if(!rushing)return;
    const {noiseSource,volume}=rushing;
    const now=context.currentTime;
    volume.gain.setTargetAtTime(.0001,now,.025);noiseSource.stop(now+.2);rushing=null;
  }
  const dryKinds=new Set(['fairy','storm','ice']);
  function step(s,kind,impact,fx){
    if(!enabled||context?.state!=='running')return;
    const c=context,now=c.currentTime;
    if(impact>105 && now>lastClink+.095 && (kind==='water'||kind==='cola'||kind==='ice'||kind==='clock'||kind==='scorpion')){
      const f=(kind==='ice'?1200:kind==='clock'?1750:1400)+Math.random()*850;
      const gain=Math.min(.22,impact*(kind==='ice'?.00055:.00036));
      tone(f,f*.985,gain,.21);tone(1.58*f,1.58*f,.4*gain,.14);lastClink=now;
    }
    if(impact>130 && now>lastClink+.14 && kind==='eyeball'){
      tone(290,520,.14,.09);lastClink=now;
    }
    if(!dryKinds.has(kind) && (s.filling || s.flow>.01 || s.stir>.32 && s.amount>.06)){
      if(!rushing){
        const noiseSource=c.createBufferSource(),band=c.createBiquadFilter(),volume=c.createGain();
        noiseSource.buffer=noise;noiseSource.loop=true;
        band.type='bandpass';band.frequency.value=940;band.Q.value=.72;
        volume.gain.value=.0001;
        noiseSource.connect(band).connect(volume).connect(master);noiseSource.start();rushing={noiseSource,volume,band};
      }
      rushing.volume.gain.setTargetAtTime(s.filling?.22:.18*s.flow+.08*s.stir,now,.04);
      rushing.band.frequency.setTargetAtTime((kind==='egg'||kind==='bee'?320:500)+s.amount*950,now,.03);
      if(now>nextGlug){
        const f=(s.filling?340:kind==='egg'?115:145)+Math.random()*170;
        tone(f,f*(kind==='egg'?1.35:1.75),s.filling?.12:.19,.12);
        nextGlug=now+(s.filling?.035:kind==='egg'?.14:.08)+Math.random()*.075;
      }
    }else hush();
    if((kind==='beer'||kind==='cola'||kind==='lava')&&s.amount>0 && now>nextFizz){
      const f=kind==='lava'?160+Math.random()*140:850+Math.random()*980;
      tone(f,f*1.4,kind==='lava'?.035:.018,kind==='lava'?.14:.045);
      nextFizz=now+Math.random()*(kind==='lava'?.7:.55)/(1+s.foam*3);
    }
    // Wild drink signature audio cues.
    if(fx && now>nextFx){
      if(fx.quack){ tone(680,460,.16,.11,'sawtooth'); tone(520,390,.12,.12,'triangle'); nextFx=now+.28; }
      else if(fx.thunder){ burst(110,.6,.35,.65); tone(95,42,.24,.55,'sawtooth'); nextFx=now+.6; }
      else if(fx.puff){ tone(220,560,.18,.18,'sine'); burst(600,1.5,.12,.14); nextFx=now+.45; }
      else if(fx.ink){ burst(320,1.1,.24,.32); tone(180,85,.15,.26); nextFx=now+.7; }
      else if(fx.snap){ tone(1900,900,.17,.06,'square'); burst(2200,2,.14,.05); nextFx=now+.22; }
      else if(fx.fairy){ const f=1150+Math.random()*650; tone(f,f*1.32,.11,.13,'sine'); tone(f*1.5,f*1.9,.07,.16,'triangle'); nextFx=now+.2; }
      else if(fx.glitch){ tone(180+Math.random()*1400,90+Math.random()*900,.11,.05,'square'); nextFx=now+.09; }
      else if(fx.buzz){ tone(195+Math.random()*45,215,.065,.09,'sawtooth'); nextFx=now+.1; }
      else if(fx.tick){ tone(1450,900,.06,.03,'triangle'); nextFx=now+.16; }
    }
  }
  function set(on){
    enabled=on;
    if(!on)hush();
    if(master)master.gain.setTargetAtTime(on?.37:.0001,context.currentTime,.01);
  }
  return {step,unlock,hush,set};
}

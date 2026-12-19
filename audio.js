'use strict';

// Short, locally synthesized sounds. No microphone, network or sample files.
function glassAudio(warn) {
  let context, master, noise, enabled=true, lastClink=0, nextGlug=0, nextFizz=0, rushing;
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
  function tone(f,to,peak,len){
    const c=context,now=c.currentTime,o=c.createOscillator(),v=c.createGain();
    o.frequency.setValueAtTime(f,now);o.frequency.exponentialRampToValueAtTime(to,now+len*.65);
    v.gain.setValueAtTime(.0001,now);
    v.gain.exponentialRampToValueAtTime(peak,now+.005);
    v.gain.exponentialRampToValueAtTime(.0001,now+len);
    o.connect(v).connect(master);o.start();o.stop(now+len+.01);
  }
  function hush(){
    if(!rushing)return;
    const {noiseSource,volume}=rushing;
    const now=context.currentTime;
    volume.gain.setTargetAtTime(.0001,now,.025);noiseSource.stop(now+.2);rushing=null;
  }
  function step(s,kind,impact){
    if(!enabled||context?.state!=='running')return;
    const c=context,now=c.currentTime;
    if(impact>112 && now>lastClink+.105 && (kind==='water'||kind==='cola')){
      const f=1400+Math.random()*800, gain=Math.min(.16,impact*.00036);
      tone(f,f*.995,gain,.21);tone(1.58*f,1.58*f,.38*gain,.15);lastClink=now;
    }
    if(s.filling || s.flow>.01 || s.stir>.32 && s.amount>.06){
      if(!rushing){
        const noiseSource=c.createBufferSource(),band=c.createBiquadFilter(),volume=c.createGain();
        noiseSource.buffer=noise;noiseSource.loop=true;
        band.type='bandpass';band.frequency.value=940;band.Q.value=.72;
        volume.gain.value=.0001;
        noiseSource.connect(band).connect(volume).connect(master);noiseSource.start();rushing={noiseSource,volume,band};
      }
      rushing.volume.gain.setTargetAtTime(s.filling?.22:.18*s.flow+.08*s.stir,now,.04);
      rushing.band.frequency.setTargetAtTime(500+s.amount*950,now,.03);
      if(now>nextGlug){
        const f=(s.filling?340:145)+Math.random()*170;
        tone(f,f*1.75,s.filling?.12:.19,.12);
        nextGlug=now+(s.filling?.035:.08)+Math.random()*.075;
      }
    }else hush();
    if((kind==='beer'||kind==='cola')&&s.amount>0 && now>nextFizz){
      const f=850+Math.random()*980;
      tone(f,f*1.4,.018,.045);nextFizz=now+Math.random()*.55/(1+s.foam*3);
    }
  }
  function set(on){
    enabled=on;
    if(!on)hush();
    if(master)master.gain.setTargetAtTime(on?.37:.0001,context.currentTime,.01);
  }
  return {step,unlock,hush,set};
}

'use strict';

// Optics are painted in local glass coordinates. Cache the intricate stationary
// glass, droplets and ice facets at display resolution, animate only their poses.
const Glass = (() => {
  const {clamp} = Liquid;
  const tau = Math.PI*2;
  const colors = {
    water:['#e7fcff','#c9f2fa','#95d9eb','#65bbc9','#247e9b','#ecffff'],
    beer:['#fff7bd','#ffd24b','#e98b06','#bc4b05','#862a02','#fff8df'],
    cola:['#ab4819','#592012','#300e0c','#18090a','#080606','#e3ab74'],
    coffee:['#8a431f','#52210c','#2f1006','#1d0b06','#0f0404','#cb8a51'],
    milk:['#f8dbad','#eec799','#d59d6c','#b57950','#975638','#ffedcb'],
    bee:['#fff0a8','#ffd24d','#eb9b12','#b86906','#7d3d02','#fff7d6'],
    scorpion:['#f7d08a','#d89232','#9c5412','#692d07','#3b1602','#fbe6be'],
    egg:['#fffef4','#f6f4dc','#e6e2be','#d2cc9e','#b4ac7b','#ffffff'],
    octopus:['#d5f6ff','#9ce2f7','#52b7dd','#2780ab','#144d70','#eefcff'],
    eyeball:['#dcfae6','#b2ebc7','#75cc98','#429c68','#21633e','#effff4'],
    roach:['#f8dbad','#eec799','#d59d6c','#b57950','#975638','#ffedcb'],
    clock:['#ffffff','#e5ebf2','#b6c2cf','#7f8e9e','#4d5966','#ffffff'],
    galaxy:['#8b6cff','#3e2680','#1c1245','#0e0929','#060414','#c5b3ff'],
    lava:['#5f48c9','#321f7d','#1d114d','#120a33','#08051a','#ff8ce0'],
    glitch:['#35ffe8','#142430','#0c131c','#070b12','#030508','#ff36c6'],
    fairy:['#d8c7ff','#6242a8','#2b1a59','#170e36','#0a061c','#f4ebff'],
    puffer:['#d9f7ff','#a2e4f8','#58bce0','#2b85b0','#165275','#effcff'],
    storm:['#a4b7cc','#4d5f75','#2a3545','#171e29','#0b0f17','#dbe8f5'],
    cilantro:['#c8f78e','#8cd64b','#4ca624','#2c7513','#174707','#dffcb8'],
    duck:['#dff7ff','#aee6fa','#6ec4e8','#3e97c2','#22688f','#ffffff'],
    ice:['#e7fcff','#c9f2fa','#95d9eb','#65bbc9','#247e9b','#ecffff']
  };
  const dryKinds = new Set(['fairy','storm','ice']);
  const coldDrinks = new Set(['water','beer','cola','milk','octopus','eyeball','roach','puffer','cilantro','duck','ice']);
  const wildCache = Object.create(null);
  function wildImg(key, onReady) {
    let entry = wildCache[key];
    if (!entry) {
      const uri = typeof window !== 'undefined' && window.WILD_ASSETS && window.WILD_ASSETS[key];
      if (!uri) return null;
      const img = new Image();
      entry = { img, ready: false, cbs: [] };
      wildCache[key] = entry;
      img.onload = () => {
        entry.ready = true;
        const q = entry.cbs; entry.cbs = [];
        for (const fn of q) fn(img);
      };
      img.setAttribute('src', uri);
      if (img.complete && img.naturalWidth > 0) entry.ready = true;
    }
    if (entry.ready) return entry.img;
    if (onReady) entry.cbs.push(onReady);
    return null;
  }
  function drawPhoto(c, img, maxW, maxH, shadowAlpha=.26, mode='source-over') {
    const ar = img.naturalWidth / (img.naturalHeight || 1);
    let w = maxW, h = maxW / ar;
    if (h > maxH) { h = maxH; w = maxH * ar; }
    c.save();
    if (mode !== 'source-over') c.globalCompositeOperation = mode;
    if (shadowAlpha > 0 && mode === 'source-over') {
      c.shadowColor = 'rgba(0,0,0,' + shadowAlpha + ')';
      c.shadowBlur = 12;
      c.shadowOffsetY = 5;
    }
    c.drawImage(img, -w / 2, -h / 2, w, h);
    c.restore();
    return { w, h };
  }
  function random(seed) {
    return () => ((seed = Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  }
  function surface(w,h) {
    const c=document.createElement('canvas');
    c.width=Math.ceil(w); c.height=Math.ceil(h);
    return c.getContext('2d');
  }
  function gradient(g,stops) {
    stops.forEach((v,i)=>Array.isArray(v)?g.addColorStop(...v):g.addColorStop(i/(stops.length-1),v));
    return g;
  }
  const linear=(c,x,y,u,v,...stops)=>gradient(c.createLinearGradient(x,y,u,v),stops);
  const spot=(c,x,y,r,...stops)=>gradient(c.createRadialGradient(x,y,0,x,y,r),stops);
  function paint(c,fill,stroke,width=1) {
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
  }
  function oval(c,x,y,rx,ry,fill,stroke,width=1,angle=0) {
    c.beginPath(); c.ellipse(x,y,rx,ry,angle,0,tau);
    paint(c,fill,stroke,width);
  }
  function polygon(c,points,fill,ink,w=1,r=0) {
    c.beginPath();
    const last=points[points.length-1];
    c.moveTo((last[0]+points[0][0])/2,(last[1]+points[0][1])/2);
    points.forEach(([x,y],i)=>{
      const b=points[(i+1)%points.length];
      if (r) c.arcTo(x,y,...b,r); else c.lineTo(x,y);
    });
    c.closePath();paint(c,fill,ink,w);
  }
  function bubble(c,x,y,r) {
    oval(c,x,y,r,r,linear(c,x,y-r,x,y+r,'#13445a42','#ffffff08','#ffffffb0'),'#ffffff84',.55);
    oval(c,x-r*.26,y-r*.48,.37*r,.19*r,'#fff',null,0,-.48);
  }

  function ice(seed) {
    const rand=random(seed),c=surface(400,400);
    c.scale(2,2);c.translate(100,100);
    const a=[-78,-46],b=[26+rand()*12,-78],d=[78,-40],e=[70,51],
      f=[-27,78],g=[-74,51],m=[-30+rand()*14,-12],outline=[a,b,d,e,f,g];
    const white='#ffffffeb', tint='#367d9557',clear='#ffffff00';
    polygon(c,outline,linear(c,-48,-75,44,71,'#ffffffeb','#e0ffff88','#89c4d194','#edffffbd'),white,2,16);
    c.save();c.clip();
    polygon(c,[a,b,d,m],linear(c,-20,-67,6,-19,'#ffffffeb','#bce1e3ba','#ffffffc9'),white,2,11);
    polygon(c,[a,m,f,g],linear(c,-75,2,-23,12,'#86b2c585','#ffffffc9','#6fa1b2c9','#dbffffbc'),white,1,10);
    polygon(c,[d,e,f,m],linear(c,0,-25,23,70,'#599bab93','#f9ffff83','#7eb9cf96','#e8fffff5'),white,2,13);
    // Refracted, irregular bands behind each bevel.
    for(const face of [[a,b,d,m],[a,m,f,g],[m,d,e,f]]){
      const mid=face.reduce((v,p)=>[v[0]+p[0]/4,v[1]+p[1]/4],[0,0]);
      for(let i=0;i<4;i++) {
        const edge=face[i],next=face[(i+1)%4];
        const point=(k,z)=>edge.map((v,j)=>v+(next[j]-v)*k+(mid[j]-v)*z);
        for(let k=0;k<16;k++){
          const t=rand()*.92,z=.04+rand()*.3;
          polygon(c,[point(t,.02),point(t+rand()*.38,.05),point(t+.03,z),point(t-.09,z*.6)],
            rand()<.55?'#ffffff62':'#23617a26',null,0,1);
        }
        polygon(c,[edge,next,point(.84,.14),point(.43,.08),point(.06,.21)],'#ffffff5e',null,0,4);
      }
    }
    for(let i=0;i<34;i++){
      const x=rand()*135-70,y=rand()*128-65,r=rand()*25+6;
      oval(c,x,y,r,r,spot(c,x,y,r,rand()>.5?'#ffffff7c':'#5496b42c',clear));
    }
    for(let i=0;i<10;i++){
      const x=rand()*125-63,y=rand()*128-64;
      c.beginPath();c.moveTo(x,y);
      for(let j=1;j<6;j++)c.lineTo(x+j*4+rand()*7,y-j*6+rand()*8);
      paint(c,null,'#ffffff90',rand()*1.5);
      for(let j=0;j<32;j++) {
        const xx=x+(rand()-.5)*32,yy=y+(rand()-.5)*23;
        if (j%12===0)bubble(c,xx,yy,rand()*2.6+.7);
        else oval(c,xx,yy,rand()*1.4,rand()*1.1,'#ffffffa8');
      }
    }
    // The edges facing the window catch a nearly white reflection.
    for(const [p,q] of [[a,m],[m,d],[m,f],[a,b],[d,e],[g,f]]){
      const [x,y]=p,[u,v]=q;
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo((x+u)/2+4,(y+v)/2-1,u,v);
      paint(c,null,linear(c,x,y,u,v,clear,white,'#ffffff7c',white,clear),3.6);
    }
    c.restore();
    polygon(c,outline,null,linear(c,-20,-72,20,74,white,tint,white,'#579aada1'),2,16);
    return c.canvas;
  }

  function drop(c,x,y,r) {
    const k=1+r*.024;
    oval(c,x+.32*r,y+.6*r,r*1.22,r*k,spot(c,x,y+r*.35,r*1.5,'#1238405c','#18384200'));
    oval(c,x,y,r,r*k,linear(c,x,y-r,x,y+r,'#0e314d70','#ffffff08','#efffff8a'),'#ffffff5c',.5);
    oval(c,x-.3*r,y-.52*r,r*.36,r*.18,'#ffffffec',null,0,-.55);
    oval(c,x+.28*r,y+.6*r,r*.41,r*.16,'#ffffffa6',null,0,-.46);
  }
  function vessel(c,h) {
    c.beginPath(); c.moveTo(-4,0);
    const rim=-17*Math.min(1,h/612);
    c.bezierCurveTo(-4,rim,404,rim,404,0);
    c.lineTo(397,h-26); c.quadraticCurveTo(397,h-4,366,h);
    c.bezierCurveTo(274,h+11,126,h+11,34,h);
    c.quadraticCurveTo(3,h-4,3,h-26);c.closePath();
  }
  function glassLayers(h,scale,kind,thickness) {
    const rand=random(612),cold=coldDrinks.has(kind);
    const wall=surface(452*scale,(h+88)*scale);
    wall.scale(scale,scale);wall.translate(26,30);
    const c=wall;
    const shine=linear(c,0,0,400,0,[0,'#50757dad'],[.012,'#f7ffffcd'],[.025,'#63777d7c'],
      [.034,'#ffffffa0'],[.08,'#ffffff22'],[.11,'#ffffff66'],[.18,'#ffffff12'],
      [.30,'#ffffff00'],[.71,'#ffffff00'],[.85,'#52606516'],[.9,'#ffffff2b'],
      [.95,'#ffffff04'],[.97,'#36535c61'],[.983,'#ffffff86'],[1,'#183439ba']);
    const silver=linear(c,0,0,400,0,'#46606a','#e9ffff','#92adb2','#ffffff','#8ea5a7','#f9ffff','#52656a');
    // Thick, polished foot.
    c.save();c.translate(0,h);c.scale(1,thickness);c.translate(0,-h);
    c.beginPath();c.moveTo(4,h-25/thickness);c.quadraticCurveTo(3,h+16,28,h+20);
    c.bezierCurveTo(88,h+31,312,h+31,372,h+20);c.quadraticCurveTo(397,h+16,396,h-25/thickness);
    c.lineTo(390,h-25/thickness);c.quadraticCurveTo(388,h-2,345,h-1);c.lineTo(55,h-1);c.quadraticCurveTo(12,h-2,10,h-25/thickness);
    c.closePath();paint(c,linear(c,0,h-15,0,h+28,'#49636855','#ffffff60','#6a8888cc','#f8ffffdb','#50656bd4'),silver,3);
    for (let i=0;i<4;i++) oval(c,200,h+5+i*4,191-i*5,11-i,null,i%2?'#ffffffbc':'#39596142',1.8);
    c.restore();
    vessel(c,h);paint(c,shine,silver,2);
    c.save();c.clip();
    for (const [x,w,y,len] of [[17,3,12,.76],[30,6,52,.44],[39,1,48,.51],[370,3,14,.9],[362,1,110,.38]]) {
      c.fillStyle=linear(c,x,y,x,y+h*len,'#ffffff05','#ffffff98','#ffffff61','#ffffff00');
      c.fillRect(x,y,w,h*len);
    }
    if (cold) {
      for(let i=0;i<h*.36;i++) {
        const x=rand()*398,y=rand()*h;
        if(y<.16*h || Math.abs(x-200)<115 && rand()>.22)continue;
        drop(c,x,y,.7+Math.pow(rand(),4)*5);
      }
    } else {
      c.fillStyle=linear(c,0,0,0,h*.24,'#ffffff00','#ffffff6a','#ffffff00');
      c.fillRect(0,0,400,h*.24);
    }
    c.restore();
    // Elliptical mouth. Keep the inside clear so the stream meets the lip.
    c.scale(1,thickness);
    oval(c,200,0,205,14,null,'#29424988',2.2);
    oval(c,200,1,203,14,null,silver,5.5);
    oval(c,200,-1,204,14,null,'#ffffffea',1.8);
    oval(c,200,3,199,12,null,'#657f8277',1);
    oval(c,200,2,201,13,null,'#ffffffc7',1.7);
    return c.canvas;
  }
  function contents(kind,h) {
    const pearl=kind==='milk'||kind==='roach';
    const rand=random(48),items=[];
    if(pearl){
      const rows=Math.min(5,Math.max(2,Math.ceil(h/145)));
      const n=rows*10;
      for(let i=0;i<n;i++){
        const radius=Math.min(h*.059,14+rand()*5);
        items.push({r:radius,x:31+i%10*37+rand()*11,y:h-radius*(1.35+2.2*Math.floor(i/10)),
          a:rand()*2-1,vx:0,vy:0,spin:0,depth:0,role:'pearl'});
      }
      if(kind==='roach'){
        items.push({r:Math.min(h*.075,32),x:200,y:h-45,a:.2,vx:0,vy:0,spin:0,depth:.5,role:'roach'});
      }
      return items;
    }
    if(kind==='water'||kind==='cola'||kind==='ice'){
      const n=kind==='ice'?12:kind==='water'?6:4;
      for(let i=0;i<n;i++){
        const radius=kind==='ice'?Math.min(h*.1,40+(i%3)*5):Math.min(h*.13,[55,49,58,51,48,44][i]);
        items.push({r:radius,x:kind==='ice'?55+(i%4)*94+rand()*14:[85,212,322,136,269,64][i],
          y:kind==='ice'?h-radius*(1.15+2.05*Math.floor(i/4)):h*.205+radius*[.66,.53,.68,2.46,2.36,4.2][i],
          a:rand()*2-1,vx:0,vy:0,spin:0,depth:kind==='ice'?0:[.75,.58,.66,1.38,1.68,2.04][i],role:'ice',sprite:i%6});
      }
      return items;
    }
    if(kind==='eyeball'){
      for(let i=0;i<3;i++){
        const radius=Math.min(h*.095,44+i*3);
        items.push({r:radius,x:100+i*100,y:h*(.35+i*.15),a:rand()*6,vx:0,vy:0,spin:0,depth:.55+i*.25,role:'eyeball',hue:i===0?'#2e78a8':i===1?'#3b8c59':'#7a4b2b'});
      }
      return items;
    }
    if(kind==='cilantro'){
      for(let i=0;i<24;i++){
        const radius=Math.min(h*.055,20+rand()*11);
        items.push({r:radius,x:40+rand()*320,y:h*.25+rand()*h*.68,a:rand()*tau,vx:0,vy:0,spin:0,depth:.4+rand()*1.4,role:'cilantro',stick:0});
      }
      return items;
    }
    if(kind==='egg'){
      items.push({r:Math.min(h*.12,56),x:200,y:h*.48,a:0,vx:0,vy:0,spin:0,depth:.95,role:'egg',stretch:0});
      return items;
    }
    if(kind==='bee'){
      items.push({r:Math.min(h*.075,30),x:210,y:h*.4,a:0,vx:0,vy:0,spin:0,depth:.55,role:'bee',stuck:false});
      return items;
    }
    if(kind==='scorpion'){
      items.push({r:Math.min(h*.11,48),x:200,y:h-68,a:0,vx:0,vy:0,spin:0,depth:0,role:'scorpion',angry:0});
      return items;
    }
    if(kind==='octopus'){
      items.push({r:Math.min(h*.11,48),x:200,y:h*.68,a:0,vx:0,vy:0,spin:0,depth:0,role:'octopus',cling:0});
      return items;
    }
    if(kind==='puffer'){
      items.push({r:Math.min(h*.09,38),baseR:Math.min(h*.09,38),x:200,y:h*.45,a:0,vx:0,vy:0,spin:0,depth:.7,role:'puffer',puff:0,calm:0});
      return items;
    }
    if(kind==='duck'){
      items.push({r:Math.min(h*.11,46),x:200,y:h*.24,a:0,vx:0,vy:0,spin:0,depth:.22,role:'duck',hop:0});
      return items;
    }
    if(kind==='fairy'){
      items.push({r:Math.min(h*.08,32),x:200,y:h*.45,a:0,vx:0,vy:0,spin:0,depth:0,role:'fairy',panic:0,dizzy:0});
      return items;
    }
    if(kind==='clock'){
      for(let i=0;i<2;i++){
        items.push({r:Math.min(h*.105,46-i*8),x:135+i*130,y:h*(.38+i*.22),a:i*.8-.4,vx:0,vy:0,spin:0,depth:.6+i*.5,role:'clock'});
      }
      return items;
    }
    if(kind==='galaxy'){
      for(let i=0;i<3;i++){
        items.push({r:Math.min(h*.08,24+i*9),x:95+i*105,y:h*(.32+i*.18),a:i*.6,vx:0,vy:0,spin:0,depth:.5+i*.4,role:'planet',hue:['#58e0ff','#ff78d4','#ffcf6b'][i]});
      }
      return items;
    }
    if(kind==='lava'){
      for(let i=0;i<6;i++){
        items.push({r:Math.min(h*.085,26+(i%3)*12),x:75+(i%3)*125,y:h*(.3+Math.floor(i/3)*.4),a:rand()*tau,vx:0,vy:0,spin:0,depth:0,role:'lava',phase:i*1.1,hue:i%2?'#ff3b9a':'#ff9a2e'});
      }
      return items;
    }
    return items;
  }

  function move(items,kind,h,p,s,dt,wild,fx) {
    const pearl=kind==='milk'||kind==='roach';
    let impact=0;
    s.blocked=false;
    for(let t=dt;t>0;t-=1/90) {
      const step=Math.min(t,1/90);
      for(const [i,b] of items.entries()){
        if(b.leaving)continue;
        if(b.role==='fairy'){
          const tilt=Math.abs(s.angle);
          if(s.stir>.42){ b.dizzy=Math.min(1,b.dizzy+step*2.4); fx.fairy=true; }
          else b.dizzy=Math.max(0,b.dizzy-step*.55);
          if(tilt>.35){
            b.panic=Math.min(1,b.panic+step*4);
            const safeX=s.angle>0?56:344, safeY=h*.45+Math.sin(s.time*26)*14;
            b.vx+=(safeX-b.x)*14*step; b.vy+=(safeY-b.y)*14*step;
            if(Math.random()<step*4)fx.fairy=true;
            if(tilt>.65 && !s.filling){
              b.resist=(b.resist||0)+step;
              if(b.resist>1.45){ b.leaving=Math.sign(s.angle)||1; fx.fairy=true; }
            }else b.resist=Math.max(0,(b.resist||0)-step*1.5);
          }else{
            b.panic=Math.max(0,b.panic-step*2.5);
            b.resist=Math.max(0,(b.resist||0)-step*2);
            const tx=200+Math.sin(s.time*2.1)*105, ty=h*.44+Math.cos(s.time*3.2)*h*.18;
            b.vx+=(tx-b.x)*4.5*step; b.vy+=(ty-b.y)*4.5*step;
          }
          const d=Math.exp(-step*4.2);
          b.vx*=d; b.vy*=d; b.x+=b.vx*step; b.y+=b.vy*step;
          b.a=b.dizzy>0?b.a+step*14:clamp(b.vx*.002,-.35,.35);
          continue;
        }
        if(b.role==='puffer'){
          const trigger=s.stir>.28||Math.abs(s.angle)>.38;
          if(trigger){
            if(b.puff<.25)fx.puff=true;
            b.puff=Math.min(1,b.puff+step*4.2); b.calm=0;
          }else{
            b.calm+=step;
            if(b.calm>2.2)b.puff=Math.max(0,b.puff-step*.75);
          }
          b.r=b.baseR*(1+b.puff*1.45);
          if(Math.abs(s.angle)>.52 && !s.filling){
            b.resist=(b.resist||0)+step;
            if(b.resist>1.35){
              s.blocked=false; b.leaving=Math.sign(s.angle)||1; fx.puff=true;
              continue;
            }
          }else b.resist=Math.max(0,(b.resist||0)-step*1.8);
          if(b.puff>.55){
            s.blocked=true;
            const plugX=200+Math.sign(s.angle||1)*45*Math.min(1,Math.abs(s.angle));
            const plugY=Math.min(h*.26,b.r+14);
            b.vx=(plugX-b.x)*7; b.vy=(plugY-b.y)*7;
            b.x+=b.vx*step; b.y+=b.vy*step; b.a=Math.sin(s.time*18)*.08;
            continue;
          }
        }
        if(b.role==='octopus'){
          const pouring=Math.abs(s.angle)>.4;
          if(pouring && !s.filling){
            b.resist=(b.resist||0)+step;
            if(b.resist>1.25){
              b.leaving=Math.sign(s.angle)||1; fx.ink=true;
              continue;
            }
            if(s.amount>.05){
              b.cling=Math.min(1,b.cling+step*2.5);
              b.vx=(200-b.x)*8; b.vy=(h-b.r-12-b.y)*8;
              b.x+=b.vx*step; b.y+=b.vy*step; b.a=Math.sin(s.time*16)*.12;
              if(b.cling>.72 && wild.ink<.2){ wild.ink=1; fx.ink=true; }
              continue;
            }
          }else{
            b.cling=Math.max(0,b.cling-step*2);
            b.resist=Math.max(0,(b.resist||0)-step*1.8);
          }
          if(s.stir>.5 && wild.ink<.2){ wild.ink=1; fx.ink=true; }
        }
        if(b.role==='scorpion'){
          const pouring=Math.abs(s.angle)>.52 && !s.filling;
          const provoked=s.stir>.35||pouring||(s.amount<.4 && s.amount>0);
          if(provoked){
            if(b.angry<.25){ b.vy-=420; fx.snap=true; }
            b.angry=Math.min(1,b.angry+step*3);
          }else b.angry=Math.max(0,b.angry-step*.8);
          if(pouring){
            b.resist=(b.resist||0)+step;
            if(b.resist>1.2){ b.leaving=Math.sign(s.angle)||1; fx.snap=true; continue; }
          }else b.resist=Math.max(0,(b.resist||0)-step*1.8);
        }
        if(b.role==='bee'){
          if(s.stir>.2||Math.abs(s.angle)>.35)fx.buzz=true;
          if(Math.abs(s.angle)>.52 && !s.filling){
            b.resist=(b.resist||0)+step;
            if(b.resist>1.2){ b.leaving=Math.sign(s.angle)||1; fx.buzz=true; continue; }
          }else b.resist=Math.max(0,(b.resist||0)-step*1.8);
          if(s.amount<.08){
            b.stuck=true;
            const wallX=b.x<200?b.r+6:400-b.r-6;
            b.x+=(wallX-b.x)*step*8; b.y+=Math.sin(s.time*32)*1.2;
            continue;
          }else b.stuck=false;
        }
        if(b.role==='lava'){
          const targetY=h*(.5+.34*Math.sin(s.time*.55+b.phase));
          const flowPull=s.flow>.035&&!s.filling?Math.sign(p.x||s.angle||1):0;
          b.vx=(b.vx+step*(Math.sin(s.time*.9+b.phase)*80+s.stir*1800*Math.sin(i*5+s.phase)+flowPull*900))*Math.exp(-step*2.5);
          b.vy=(b.vy+step*((targetY-b.y)*3.5+p.y*220-(flowPull?650:0)))*Math.exp(-step*2.5);
          b.x+=b.vx*step; b.y+=b.vy*step; b.a+=step*.5;
          continue;
        }
        const depth=b.x*p.x+b.y*p.y-p.d;
        const sink=b.role==='pearl'||b.role==='scorpion'||b.role==='octopus'||b.role==='ice';
        const buoyant=b.role==='roach'?((s.stir>.24||s.amount<.65)?clamp((.65*b.r-depth)*40,-1800,1800):1400):
          sink?1600:clamp((b.depth*b.r-depth)*52,-2400,2500);
        const viscous=kind==='bee'||kind==='egg';
        const swirl=Math.sin(i*8+s.phase)*s.stir*(viscous?1100:2700);
        const drag=Math.exp(-step*(viscous?5.6:pearl?2.7:3.8));
        b.vx=(b.vx+step*(buoyant*p.x+swirl+s.speed*110))*drag;
        b.vy=(b.vy+step*(buoyant*p.y+swirl*.65))*drag;
        b.x+=b.vx*step;b.y+=b.vy*step;
        if(b.role==='egg')b.stretch=clamp(Math.hypot(b.vx,b.vy)/420,0,.55);
        if(b.role==='duck' && (s.stir>.34||Math.abs(s.speed)>.9)){ b.hop=1; fx.quack=true; }
        if(b.role==='duck')b.hop=Math.max(0,b.hop-step*3.2);
        if(b.role==='cilantro' && s.stir>.35)b.stick=Math.min(1,b.stick+step*2.5);
        else if(b.role==='cilantro')b.stick=Math.max(0,b.stick-step*.35);
        b.spin=b.spin*drag+step*(b.vx*.023+s.speed*1.6);
        b.a+=step*b.spin;
      }
      for(let pass=0;pass<3;pass++) for(const [i,b] of items.entries()){
        if(b.leaving)continue;
        for(let j=0;j<i;j++){
          if(items[j].leaving)continue;
          const a=items[j],x=b.x-a.x,y=b.y-a.y,limit=(b.r+a.r)*(pearl?.99:1.01);
          const d2=x*x+y*y;
          if(d2>=limit*limit)continue;
          const d=Math.sqrt(d2)||.01, nx=x/d,ny=y/d;
          const overlap=(limit-d)*.5;
          b.x+=nx*overlap;b.y+=ny*overlap;a.x-=nx*overlap;a.y-=ny*overlap;
          const impulse=Math.max(0,(a.vx-b.vx)*nx+(a.vy-b.vy)*ny)*.64;
          impact=Math.max(impact,impulse);
          b.vx+=nx*impulse;b.vy+=ny*impulse;a.vx-=nx*impulse;a.vy-=ny*impulse;
          b.spin+=ny*impulse*.001;
        }
        for(const [axis,v,size] of [['x','vx',400],['y','vy',h]]){
          const bound=clamp(b[axis],b.r+4,size-b.r-4);
          if(bound!==b[axis]){
            impact=Math.max(impact,Math.abs(b[v]));
            b[axis]=bound;b[v]*=-.34;
          }
        }
      }
    }
    if(kind==='ice' && Math.abs(s.angle)>.82 && !s.filling){
      const side=Math.sign(s.angle)||1;
      for(const b of items){
        if(!b.leaving && b.y<h*.38 && Math.random()<dt*2.4)b.leaving=side;
      }
    }
    // Wild liquid drinks sweep items near the pouring lip straight into the mouth while sipping.
    const isWild=!['water','beer','cola','coffee','milk'].includes(kind);
    const critter=new Set(['bee','fairy','octopus','puffer','scorpion']);
    const pourSide=Math.sign(p.x)||Math.sign(s.angle)||1;
    for(const b of items) {
      if(isWild && !dryKinds.has(kind) && !critter.has(b.role) && !s.filling && !b.leaving && s.flow>.035){
        // Gentle suction toward the pouring rim while drinking
        if(b.y<h*.65){
          const rimX=pourSide>0?385:15;
          b.vx+=(rimX-b.x)*dt*4.2*Math.min(1,s.flow*6);
          b.vy+=(-b.y-40)*dt*3.4*Math.min(1,s.flow*6);
        }
        const nearLip=b.y<Math.max(h*.3,b.r*2.4) && (pourSide>0?b.x>185:b.x<215);
        if(nearLip)b.leaving=pourSide;
      }
      if(s.amount===0 && !s.filling && !b.leaving && !critter.has(b.role) && !dryKinds.has(kind))b.leaving=pourSide;
      if(!b.leaving)continue;
      const lip=200+180*b.leaving;
      b.x+=(lip-b.x)*Math.min(1,dt*10);
      b.y-=Math.max(450,h*1.8)*dt;
    }
    for(let i=items.length-1;i>=0;i--)if(items[i].y < -items[i].r*2)items.splice(i,1);
    return kind==='milk'||kind==='roach'?0:impact;
  }

  function drawItems(c,items,kind,s,sprites,p) {
    const t=s.time;
    for(const [i,b] of items.entries()) {
      const {x,y,r,a}=b;
      const role=b.role||(kind==='milk'?'pearl':'ice');
      if(role==='pearl'){
        const depth=x*p.x+y*p.y-p.d;
        const inTea=clamp(depth/150,0,1);
        oval(c,x+r*.15,y+r*.28,r*1.2,r*1.1,'#41130650');
        oval(c,x,y,r,r,spot(c,x-r*.27,y-r*.38,r*1.4,'#754635','#390f0c','#190807','#472113'),'#f7c99d70',.9);
        oval(c,x-r*.38,y-r*.51,r*.29,r*.105,'#fff6e7a0',null,0,-.56);
        oval(c,x,y,r,r,'rgba(225,170,114,'+inTea*(.08+i%5*.05)+')');
      } else if(role==='ice'){
        c.save(); c.translate(x,y);c.rotate(a+s.wave*Math.sin(s.phase+i));
        const photoIce = kind==='ice' && wildImg('ice');
        if(photoIce){
          if(i%2)c.scale(-1,1);
          drawPhoto(c,photoIce,r*2.45,r*2.45,.22);
        }else{
          c.globalAlpha=kind==='cola'?.54:.94;
          const size=r*2.68;
          c.drawImage(sprites[b.sprite??(i%6)],-size/2,-size/2,size,size);
        }
        c.restore();
      } else if(role==='bee'){
        const depth=x*p.x+y*p.y-p.d, inLiq=clamp(depth/190,0,1);
        c.save(); c.translate(x,y);
        const buzz=(s.stir>.15||Math.abs(s.angle)>.3||b.stuck)?Math.sin(t*52)*.09:Math.sin(t*14)*.03;
        c.rotate(a*.35+buzz);
        const img=wildImg('bee');
        if(img){
          if(inLiq>.02 && s.amount>0)c.globalAlpha=1-inLiq*.18;
          drawPhoto(c,img,r*3.05,r*3.05,.24);
        }else{
          oval(c,0,0,r*.92,r*.6,'#ffd138','#2a1a05',2);
        }
        c.restore();
      } else if(role==='scorpion'){
        const depth=x*p.x+y*p.y-p.d, inLiq=clamp(depth/180,0,1);
        c.save(); c.translate(x,y);
        c.rotate(a*.28+(b.angry>0?Math.sin(t*30)*.14:Math.sin(t*3)*.02));
        const img=wildImg('scorpion');
        if(img){
          const sc=1+b.angry*.09;
          c.scale(sc,sc);
          if(inLiq>.02 && s.amount>0)c.globalAlpha=1-inLiq*.22;
          drawPhoto(c,img,r*3.35,r*3.35,.32);
        }else{
          oval(c,0,0,r*.78,r*.36,'#1f0c05','#4d2511',1.5);
        }
        c.restore();
      } else if(role==='egg'){
        // Translucent albumen strings
        c.save();
        c.beginPath(); c.moveTo(x,y); c.quadraticCurveTo(x-b.vx*.06,y-r*1.3,x-b.vx*.1,Math.max(10,y-r*2.2));
        paint(c,null,'rgba(255,254,242,.44)',12);
        c.beginPath(); c.moveTo(x+r*.18,y-r*.2); c.quadraticCurveTo(x-b.vx*.04,y-r*1.1,x-b.vx*.08+10,Math.max(14,y-r*1.9));
        paint(c,null,'rgba(255,255,255,.58)',4);
        c.translate(x,y); c.rotate(Math.atan2(b.vy,b.vx||1));
        const sx=1+b.stretch*.65, sy=1/(1+b.stretch*.45);
        c.scale(sx,sy);
        const img=wildImg('egg');
        if(img){
          drawPhoto(c,img,r*2.85,r*2.85,.18);
        }else{
          oval(c,0,0,r*.88,r*.84,spot(c,-r*.24,-r*.26,r*1.15,'#ffe96b','#ffae19','#e06f00'),'#ff9c0888',1.5);
        }
        c.restore();
      } else if(role==='octopus'){
        const depth=x*p.x+y*p.y-p.d, inLiq=clamp(depth/200,0,1);
        c.save(); c.translate(x,y); c.rotate(a*.22);
        const breath=Math.sin(t*3.8)*.035;
        c.scale(1+b.cling*.26+breath, 1-b.cling*.14-breath);
        const img=wildImg('octopus');
        if(img){
          if(inLiq>.02 && s.amount>0)c.globalAlpha=1-inLiq*.14;
          drawPhoto(c,img,r*3.25,r*3.1,.3);
        }else{
          oval(c,0,-r*.15,r*.82,r*.78,'#f27457','#b83821',1.8);
        }
        c.restore();
      } else if(role==='eyeball'){
        const depth=x*p.x+y*p.y-p.d, inLiq=clamp(depth/200,0,1);
        c.save(); c.translate(x,y);
        const baseImg=wildImg('eyeball_base'), irisImg=wildImg('eyeball_iris');
        if(baseImg && irisImg){
          drawPhoto(c,baseImg,r*2.12,r*2.12,.28);
          // Clip iris inside eyeball sphere & track upward against gravity (staring at holder)
          c.save();
          c.beginPath(); c.arc(0,0,r*.92,0,tau); c.clip();
          const lx=-p.x*r*.34, ly=-p.y*r*.34;
          c.translate(lx,ly);
          const irisSz=r*.96;
          c.drawImage(irisImg,-irisSz/2,-irisSz/2,irisSz,irisSz);
          c.restore();
          // Crisp wet corneal studio highlight stays fixed to light direction
          oval(c,-r*.28,-r*.32,r*.18,r*.11,'rgba(255,255,255,.78)',null,0,-.52);
        }else{
          oval(c,0,0,r,r,'#f4f7f2','#8ca393',1.6);
        }
        c.restore();
      } else if(role==='roach'){
        const depth=x*p.x+y*p.y-p.d, inTea=clamp(depth/175,0,1);
        c.save(); c.translate(x,y);
        c.rotate(a+Math.sin(t*22)*.035);
        const img=wildImg('roach');
        if(img){
          // Naturally veiled in deep milk tea, crystal-clear scary when rising to glass!
          if(inTea>.02 && s.amount>0)c.globalAlpha=1-inTea*.32;
          drawPhoto(c,img,r*3.05,r*3.75,.34);
        }else{
          oval(c,0,0,r*.48,r*.92,'#54260d','#210c03',1.6);
        }
        c.restore();
      } else if(role==='clock'){
        c.save(); c.translate(x,y); c.rotate(a*.35);
        const melt=1+.08*Math.sin(t*2.4+i);
        c.scale(1/Math.sqrt(melt),melt);
        const img=wildImg('clock');
        if(img){
          const sz=drawPhoto(c,img,r*2.65,r*3.15,.26);
          // Real animated backward clock hands over the antique dial center pin
          const spin=t*(3.6+s.stir*26)*(i%2?-1:1);
          const cy=sz.h*.06;
          c.strokeStyle='#1b1814'; c.lineCap='round';
          c.lineWidth=3.2; c.beginPath(); c.moveTo(0,cy); c.lineTo(Math.cos(spin*.25)*r*.44,cy+Math.sin(spin*.25)*r*.44); c.stroke();
          c.lineWidth=2.1; c.beginPath(); c.moveTo(0,cy); c.lineTo(Math.cos(spin)*r*.68,cy+Math.sin(spin)*r*.68); c.stroke();
          oval(c,0,cy,3.4,3.4,'#3a2c14','#d8b55a',1);
        }else{
          oval(c,0,r*.1,r*1.05,r*melt,'#e5bc53','#876319',3.5);
        }
        c.restore();
      } else if(role==='planet'){
        c.save(); c.translate(x,y); c.rotate(a*.35+.18);
        const img=wildImg('planet');
        if(img){
          drawPhoto(c,img,r*3.6,r*2.4,.18);
        }else{
          oval(c,0,0,r*1.75,r*.42,null,b.hue+'bb',4);
          oval(c,0,0,r,r,spot(c,-r*.3,-r*.3,r*1.2,'#ffffff',b.hue,'#1d134a'),null,0);
        }
        c.restore();
      } else if(role==='lava'){
        c.save(); c.translate(x,y);
        const sx=1+.14*Math.sin(t*1.9+b.phase), sy=1-.12*Math.sin(t*1.9+b.phase);
        c.scale(sx,sy);
        const img=wildImg('lava');
        if(img){
          drawPhoto(c,img,r*2.65,r*2.65,0,'screen');
        }else{
          oval(c,0,0,r,r,spot(c,-r*.2,-r*.25,r*1.3,'#fff0fa',b.hue,'#6e0a52'));
        }
        c.restore();
      } else if(role==='fairy'){
        c.save(); c.translate(x,y); c.rotate(b.a);
        const img=wildImg('fairy');
        if(img){
          const pulse=1+.06*Math.sin(t*18)+(b.panic*.12);
          c.scale(pulse,pulse);
          drawPhoto(c,img,r*4.6,r*4.6,0,'screen');
        }else{
          oval(c,0,0,r*.48,r*.6,'#fff5c4','#f2be42',1.8);
        }
        if(b.panic>.3){
          // Subtle glass-tap ripple ring when tilted
          oval(c,s.angle>0?-r*1.05:r*1.05,0,r*.38*(1+.3*Math.sin(t*24)),r*.38*(1+.3*Math.sin(t*24)),null,'rgba(255,246,196,.72)',2);
        }
        if(b.dizzy>.2){
          for(let k=0;k<3;k++){
            const da=t*8+k*tau/3;
            oval(c,Math.cos(da)*r*.95,-r*1.05+Math.sin(da)*r*.24,4.5,4.5,'rgba(255,238,138,.92)');
          }
        }
        c.restore();
      } else if(role==='puffer'){
        const depth=x*p.x+y*p.y-p.d, inLiq=clamp(depth/200,0,1);
        c.save(); c.translate(x,y); c.rotate(a*.18);
        const calmImg=wildImg('puffer_calm'), puffImg=wildImg('puffer_puff');
        if(calmImg && puffImg){
          if(b.puff<.98){
            c.globalAlpha=1-b.puff;
            drawPhoto(c,calmImg,r*3.0,r*2.15,.24);
          }
          if(b.puff>.02){
            c.globalAlpha=b.puff;
            drawPhoto(c,puffImg,r*2.45,r*2.45,.28);
          }
          c.globalAlpha=1;
        }else{
          oval(c,0,0,r,r*.92,'#e8b85a','#7a5214',1.8);
        }
        c.restore();
      } else if(role==='cilantro'){
        const depth=x*p.x+y*p.y-p.d, inLiq=clamp(depth/190,0,1);
        c.save(); c.translate(x,y); c.rotate(a);
        const img=wildImg('cilantro');
        if(img){
          c.globalAlpha=.84+b.stick*.16-(inLiq*.12*(1-b.stick));
          drawPhoto(c,img,r*2.65,r*2.65,.18);
        }else{
          oval(c,0,0,r*.5,r*.5,'#36941f');
        }
        c.restore();
      } else if(role==='duck'){
        c.save(); c.translate(x,y-b.hop*14); c.rotate(a*.24);
        const img=wildImg('duck');
        if(img){
          drawPhoto(c,img,r*2.75,r*2.85,.24);
        }else{
          oval(c,r*.08,r*.2,r*.95,r*.65,'#ffd82b','#c99408',2);
        }
        c.restore();
      }
    }
  }

  function optics(h,kind,scale) {
    const c=surface(406*scale,(h+14)*scale);
    c.scale(scale,scale);
    const [light,top,mid,base,dark]=colors[kind];
    const rand=random(15);
    c.fillStyle=linear(c,0,0,75,h,light,top,mid,mid,base);
    c.fillRect(0,0,406,h+14);
    c.fillStyle=linear(c,0,0,400,0,[0,dark+'cd'],[.06,base+'a3'],[.26,light+'47'],
      [.64,light+'09'],[.84,base+'7c'],[.97,dark+'a4'],[1,light+'e0']);
    c.fillRect(0,0,406,h+14);
    c.save();c.globalCompositeOperation='screen';
    if(kind==='water'){
      c.fillStyle=spot(c,125,h*.42,h*.58,'#ebffff9e','#ffffff00');
      c.fillRect(0,0,406,h);
      for(let i=0;i<22;i++){
        const x=rand()*520,y=h*.14,w=rand()*65;
        polygon(c,[[x,y],[x+w,y],[x-95+w,h],[x-230,h]],linear(c,0,y,0,h,'#fff0','#ffffff17','#fff0'));
      }
    }
    // Luminous caustics near the bottom of the glass.
    for(let i=0;i<32;i++){
      const x=rand()*400,y=h-Math.pow(rand(),3)*h*.28;
      c.beginPath();c.moveTo(x-82,y-5);c.bezierCurveTo(x-20,y-22,x+32,y+15,x+86,y-3);
      paint(c,null,linear(c,x-82,0,x+86,0,'#fff0',light+(kind==='water'?'53':'25'),'#fff0'),rand()*5);
    }
    c.restore();
    return c.canvas;
  }

  function foamStrip(kind) {
    const c=surface(1200,200),rand=random(822);
    const milk=kind==='beer',cream=colors[kind][5];
    const height=milk?64:kind==='coffee'?14:5;
    c.translate(600,110);
    for(let x=-600;x<600;x++){
      const size=height*(1+.08*Math.sin(.08*x)+.065*Math.cos(.16*x)+.07*rand());
      c.fillStyle=linear(c,0,-size,0,6,'#ffffff',cream,cream,colors[kind][1]+'bc');
      c.fillRect(x,-size,1,size+6);
    }
    for(let i=0;i<(milk?3900:1800);i++){
      const x=rand()*1200-600,y=8-rand()*(height+8),r=.5+Math.pow(rand(),3)*3.6;
      oval(c,x,y,r,r,i%3?'#ffffff50':'#98431726','#fff8dd77',.5);
    }
    return c.canvas;
  }
  function stream(c,start,end,width,palette,clock) {
    const [x,y]=start,[u,v]=end;
    const bend=Math.sin(clock*17)*2;
    const fill=linear(c,x-width,y,x+width,y,palette[3]+'b8',palette[1],palette[0],palette[2]+'cb');
    c.beginPath(); c.moveTo(x-width,y);
    c.quadraticCurveTo((x+u)*.5-width*.69+bend,(y+v)*.5,u-width*.7,v);
    c.lineTo(u+width*.7,v);
    c.quadraticCurveTo((x+u)*.5+width*.69+bend,(y+v)*.5,x+width,y);
    c.closePath();paint(c,fill,'#ffffffa8',1.2);
    for(let i=0;i<12;i++){
      const k=(i*.23+clock*1.4)%1;
      oval(c,x+(u-x)*k+Math.sin(i)*width*.4,y+(v-y)*k,1.4,4,'#ffffff8c');
    }
  }
  function create(canvas) {
    const c=canvas.getContext('2d'), sprites=Array.from({length:6},(_,i)=>ice(i+29));
    let h,scale,wall,drink,head,kind,items,fullCount=0,margin,wild={ink:0,bolt:0,boltX:200},lastFx={};
    const rand=random(904);
    const beads=Array.from({length:175},()=>[rand(),rand(),rand(),rand()]);
    function resize(type) {
      const width=canvas.clientWidth, height=canvas.clientHeight;
      const pixel=Math.min(devicePixelRatio||1,2,1700/Math.max(width,height));
      canvas.width=Math.max(1,Math.round(width*pixel));canvas.height=Math.max(1,Math.round(height*pixel));
      scale=canvas.width/440;
      const previous=h;
      const thickness=Math.min(1,canvas.height/scale/690);
      margin=30*thickness;
      h=Math.max(88,canvas.height/scale-78*thickness);
      if(kind!==type || !items || Math.abs(h-previous)>100){
        const empty=kind===type && items?.length===0;
        const fresh=contents(type,h);
        fullCount=fresh.length;
        items=empty?[]:fresh;
        if(kind!==type)wild={ink:0,bolt:0,boltX:200};
      }
      else for(const b of items)b.y*=h/previous;
      kind=type;
      wall=glassLayers(h,scale,kind,thickness);
      drink=optics(h,kind,scale);
      head=(kind==='beer'||kind==='coffee'||kind==='cola'||kind==='duck')?foamStrip(kind==='duck'?'beer':kind):null;
    }

    function render(s,dt) {
      const p=Liquid.plane(h/400,s.angle,s.amount);
      p.d*=400;
      const fx={};
      if(s.filling){
        wild.ink=Math.max(0,wild.ink-dt*1.8);
        if(items.length<fullCount||items.some(b=>b.leaving)){
          items=contents(kind,h);
          fullCount=items.length;
          for(const b of items)b.y=Math.max(b.r,h-b.r-(b.y-h*.2)*.7);
        }
      }
      const impact=move(items,kind,h,p,s,dt,wild,fx);
      const palette=colors[kind], [light,top,mid,base,dark]=palette;
      const {time:t,phase}=s;
      if(kind==='clock' && (s.stir>.2||Math.abs(s.speed)>.3))fx.tick=true;
      if(kind==='glitch' && (s.stir>.18||Math.abs(s.angle)>.3||s.flow>.01))fx.glitch=true;
      if(kind==='storm'){
        wild.bolt=Math.max(0,wild.bolt-dt*3.4);
        if((s.stir>.26||Math.abs(s.angle)>.55) && wild.bolt<=0 && Math.random()<dt*5+s.stir*.3){
          wild.bolt=1; wild.boltX=95+Math.random()*210; fx.thunder=true;
        }
      }
      lastFx=fx;
      const amp=Math.min(h*.08,400*s.wave+1.65)*Math.min(1,s.amount*24);
      const wave=x=>amp*(.65*Math.sin(x*.017+phase)+.31*Math.cos(x*.032-phase*1.31)+.13*Math.sin(x*.065+phase*.6));
      const ox=200+p.x*(p.d-200*p.x-h*p.y/2),oy=h/2+p.y*(p.d-200*p.x-h*p.y/2);
      const length=240+h*.5;
      c.setTransform(scale,0,0,scale,20*scale,margin*scale);
      c.clearRect(-22,-31,445,h+82);
      c.save();
      vessel(c,h);paint(c,linear(c,0,0,400,0,'#71868b50','#ffffff3b','#ffffff6a','#ffffff18','#5a787f48'));
      c.clip();
      if(kind==='fairy'||kind==='storm'){
        c.fillStyle=linear(c,0,0,0,h,kind==='storm'?'#151d2b88':'#23144a66','#0a0d1a99');
        c.fillRect(0,0,400,h);
      }
      if(!dryKinds.has(kind) && s.amount>0){
        c.save();
        c.translate(ox,oy); c.rotate(-s.angle);
        function edge(offset) {
          c.beginPath();
          for(let x=-length;x<=length+5;x+=5)c.lineTo(x,wave(x)+offset);
        }
        edge(-5);c.lineTo(length,2*length);c.lineTo(-length,2*length);c.closePath();c.clip();
        c.rotate(s.angle);c.translate(-ox,-oy);
        c.drawImage(drink,-3,0,406,h+14);
        const texKey=kind==='bee'||kind==='scorpion'?'tex_honey':kind==='galaxy'?'tex_galaxy':kind==='cilantro'?'tex_cilantro':null;
        const texImg=texKey&&wildImg(texKey);
        if(texImg){
          c.save();
          c.globalAlpha=kind==='scorpion'?.52:.86;
          c.drawImage(texImg,-6,0,412,h+14);
          if(kind==='scorpion'){
            c.fillStyle='rgba(74,24,4,.48)';
            c.fillRect(0,0,400,h+14);
          }
          // Cylindrical glass optical shading over macro liquid photo
          c.globalAlpha=1;
          c.fillStyle=linear(c,0,0,400,0,[0,'rgba(0,0,0,.38)'],[.1,'rgba(0,0,0,.1)'],[.28,'rgba(255,255,255,.16)'],[.72,'rgba(255,255,255,0)'],[.92,'rgba(0,0,0,.22)'],[1,'rgba(255,255,255,.22)']);
          c.fillRect(0,0,400,h+14);
          c.restore();
        }
        if(kind==='octopus' && wild.ink>.01){
          c.fillStyle='rgba(8,10,18,'+(wild.ink*.86)+')';
          c.fillRect(0,0,400,h);
        }
        if(kind==='glitch'){
          // Macro CRT RGB subpixel scanline & interference matrix
          c.fillStyle='rgba(0,0,0,.18)';
          for(let sy=0;sy<h;sy+=4)c.fillRect(0,sy,400,1.5);
          for(let k=0;k<22;k++){
            const gy=((k*37+t*(95+s.stir*260))%h);
            const gx=(Math.sin(k*9+Math.floor(t*14))*190)+150;
            c.fillStyle=k%3===0?'rgba(0,255,229,.34)':k%3===1?'rgba(255,43,198,.34)':'rgba(166,255,0,.28)';
            c.fillRect(gx,gy,55+(k%5)*32,3+(k%3)*4);
          }
        }
        if(kind==='lava' && s.stir>.25){
          for(const [a,b,f] of beads.slice(0,36)){
            oval(c,a*400,b*h,4+f*8,4+f*8,'#ff6ae077');
          }
        }
        if(kind==='clock'){
          c.fillStyle='#2a334045'; c.font='bold 22px serif';
          for(const [idx,num] of ['XII','III','VI','IX'].entries()){
            c.fillText(num,55+idx*88+Math.sin(t*1.5+idx)*16,h*(.3+idx*.16)+Math.cos(t+idx)*12);
          }
        }
        // Travelling highlights along the surface and a refracted shadow below.
        c.save();c.translate(ox,oy);c.rotate(-s.angle);
        for(const [offset,stroke,w] of [[12,dark+'49',5],[5,'#ffffff70',11],[20,light+'68',4]]){
          edge(offset);paint(c,null,stroke,w);
        }
        c.restore();

        if(kind!=='milk' && kind!=='coffee' && kind!=='roach' && kind!=='egg' && kind!=='bee' && kind!=='galaxy' && kind!=='glitch') {
          const soda=kind!=='water';
          for(const [i,[a,b,f,l]] of beads.entries()){
            if(!soda && i>79)break;
            const rise=(t*(soda?37:9)*(1+f+s.foam*2));
            const x=((a*400+Math.sin(b*88+t*1.8)*4-rise*p.x)%400+400)%400;
            const y=((b*h-rise*p.y)%h+h)%h;
            if(p.x*x+p.y*y-p.d>0)bubble(c,x,y,.45+Math.pow(l,4)*3.6);
            if(soda && i<120){
              const travel=(t*(74+i%4*13)+b*h)%h;
              const u=54+(i%4)*97+Math.sin(f*9+t*3)*3-p.x*travel;
              const v=h-p.y*travel;
              if(u>0&&u<400&&p.x*u+p.y*v-p.d>0){
                const r=.45+l*(.6+1.35*travel/h);
                oval(c,u,v,r,r,'#fff6ce91');
              }
            }
          }
        }
        c.restore();
      }
      if(kind==='storm'){
        // Rain & thundercloud inside the glass
        for(const [a,b,f] of beads.slice(0,55)){
          const ry=((b*h+t*(280+f*180))%h);
          const rx=(a*400+p.x*ry*.3+400)%400;
          c.beginPath(); c.moveTo(rx,ry); c.lineTo(rx+p.x*10,ry+14);
          paint(c,null,'#a8d4ff88',1.6);
        }
        if(wild.bolt>.02){
          c.fillStyle='rgba(230,245,255,'+(wild.bolt*.35)+')';
          c.fillRect(0,0,400,h);
          c.beginPath(); c.moveTo(wild.boltX,h*.22);
          let bx=wild.boltX;
          for(let seg=1;seg<=6;seg++){
            bx+=(seg%2?26:-28)+Math.sin(t*40+seg)*12;
            c.lineTo(bx,h*(.22+seg*.12));
          }
          paint(c,null,'#ffffff',4.5*wild.bolt+1.5);
          paint(c,null,'#8ce0ff88',12*wild.bolt);
        }
        const cy=h*.19+Math.sin(t*1.6)*6;
        const cloudImg=wildImg('storm');
        if(cloudImg){
          c.save(); c.translate(200+Math.sin(t*.7)*14,cy);
          drawPhoto(c,cloudImg,345,210,.25);
          if(wild.bolt>.05){
            c.globalCompositeOperation='screen';
            c.globalAlpha=wild.bolt*.65;
            drawPhoto(c,cloudImg,345,210,0);
          }
          c.restore();
        }else{
          for(const [cx,cr] of [[115,48],[175,58],[238,54],[292,44]]){
            oval(c,cx,cy,cr,cr*.72,spot(c,cx,cy-12,cr,'#7d8fa6','#3c495c','#212a38'));
          }
        }
      }
      drawItems(c,items,kind,s,sprites,p);
      if(kind==='glitch' && (s.stir>.15||Math.abs(s.angle)>.25)){
        for(let k=0;k<6;k++){
          const sy=((k*97+Math.floor(t*24)*37)%h);
          c.fillStyle=k%2?'#ff009d55':'#00ffe155';
          c.fillRect(0,sy,400,4+k%5*3);
        }
      }
      if(!dryKinds.has(kind) && s.amount>0){
        c.save();c.translate(ox,oy);c.rotate(-s.angle);
        const shine=linear(c,-220,0,220,0,light,mid,'#ffffff',light,mid,'#ffffff',light);
        for(const [offset,width,color] of [[2,11,base+'84'],[-3,4,shine],[4,2,'#ffffffcd'],[8,.9,light]]) {
          c.beginPath();
          for(let x=-length;x<=length+5;x+=5)c.lineTo(x,wave(x)+offset+Math.sin(x*.042-t)*offset*.28);
          paint(c,null,color,width);
        }
        if(head){
          const mult=((kind==='beer'||kind==='duck')?Math.min(1,h/520):1)*(1+s.foam)*Math.min(1,s.amount*10);
          c.globalAlpha=(kind==='beer'||kind==='duck')?.99:kind==='coffee'?.69:.55;
          for(let x=-length;x<length;x+=3){
            const u=Math.floor(x+600+Math.sin(t*.7)*6+1200)%1200;
            c.drawImage(head,u,0,3,200,x,wave(x)-110*mult,4.4,200*mult);
          }
          c.globalAlpha=1;
        }
        if(kind==='water'||kind==='cola'){
          for(const [a,b,f,l] of beads){
            const x=(a-.5)*442;
            if(l>.55)bubble(c,x,wave(x)+4+f*13,b*2.7+.5);
          }
        }
        if(kind==='coffee'){
          for(let i=0;i<7;i++){
            const k=(t*.225+i*.3)%1;
            const x=Math.sin(i*9)*131+k*Math.cos(k*5+i)*24;
            c.beginPath();c.moveTo(x,2);
            c.bezierCurveTo(x+42,-40*k,x-50,-100*k,x+Math.sin(i+t)*32,-180*k);
            c.globalAlpha=Math.sin(k*Math.PI);
            const steam=linear(c,0,0,0,-180*k,'#ffffff05','#ffffff38','#ffffff00');
            for(const width of [5,12,24])paint(c,null,steam,width*(.45+k));
            c.globalAlpha=1;
          }
        }
        c.restore();
      }
      if(!dryKinds.has(kind) && s.filling){
        const end=clamp((p.d-p.x*200)/Math.max(.05,p.y),10,h);
        stream(c,[200,-30],[200,end+15],13,palette,t);
        for(const [a,b,f] of beads.slice(0,24)){
          const k=(t*2+a)%1;
          bubble(c,200+(b-.5)*78*k,end+9+Math.sin(k*Math.PI)*50*f,3*(1-k)+.4);
        }
      }
      c.restore();
      c.drawImage(wall,-26,-30,452,h+88);
      if(coldDrinks.has(kind)){
        const k=(t*.039+.37)%1;
        drop(c,347+Math.sin(k*17)*2,h*(.17+.72*k),5.3*Math.sin(k*Math.PI));
      }
      if(!dryKinds.has(kind) && s.flow>.004){
        const side=p.x>0?1:-1;
        const wet=(Math.max(0,400*p.x)-p.d)/Math.max(.01,Math.abs(p.x));
        const width=Math.min(5+wet*.45,5+46*s.flow);
        const x=200+side*(198-width);
        stream(c,[x,12],[x+side*14,-42],width,palette,t);
        oval(c,x,2,width*1.06,4+3*s.flow,light+'55','#ffffffab',1.1);
      }
      return impact;
    }
    return {resize,render,get aspect(){return h/400},get fx(){return lastFx},get empty(){return dryKinds.has(kind)?(fullCount>0&&items.length===0):false}};
  }

  function miniature(canvas,kind) {
    const c=canvas.getContext('2d');
    const [light,top,mid,base,dark]=colors[kind];
    c.clearRect(0,0,76,88);
    polygon(c,[[10,9],[66,9],[60,80],[16,80]],dryKinds.has(kind)&&kind!=='ice'?'#1b1d33':'#edf6f5','#6e8387',2.5,6);
    if(!dryKinds.has(kind))polygon(c,[[14,24],[62,24],[56,76],[20,76]],linear(c,11,22,56,76,top,mid,base,dark),null,0,4);
    const photoMap={bee:'bee',scorpion:'scorpion',egg:'egg',octopus:'octopus',eyeball:'eyeball_base',roach:'roach',clock:'clock',galaxy:'planet',lava:'lava',fairy:'fairy',puffer:'puffer_puff',storm:'storm',cilantro:'cilantro',duck:'duck',ice:'ice'};
    const pKey=photoMap[kind];
    const pImg=pKey&&wildImg(pKey,()=>miniature(canvas,kind));
    if(kind==='water'||kind==='cola')for(const [x,y,a] of [[27,34,.24],[46,41,-.24],[33,58,-.35]]){
      c.save();c.translate(x,y);c.rotate(a);c.beginPath();c.roundRect(-8,-8,16,16,3.5);
      paint(c,'#ffffff78','#ffffffed',1.5);c.restore();
    }
    if(kind==='milk'||kind==='roach')for(let i=0;i<8;i++)oval(c,25+i%4*9+(i%3)*2,69-10*Math.floor(i/4),4.5,4.5,'#352118');
    if(kind==='beer'||kind==='duck')oval(c,38,21,24,9,'#fffbe4','#ecc67a',1);
    if(pImg){
      c.save();
      c.translate(38,kind==='storm'?38:50);
      const mode=(kind==='fairy'||kind==='lava')?'screen':'source-over';
      drawPhoto(c,pImg,kind==='storm'?44:38,kind==='storm'?30:40,0,mode);
      if(kind==='eyeball'){
        const iris=wildImg('eyeball_iris',()=>miniature(canvas,kind));
        if(iris)c.drawImage(iris,-9,-9,18,18);
      }
      c.restore();
    } else if(kind==='glitch'){
      c.fillStyle='#00ffe5'; c.fillRect(20,34,24,6); c.fillStyle='#ff2bc6'; c.fillRect(30,48,26,6); c.fillStyle='#a6ff00'; c.fillRect(22,60,20,5);
    } else if(kind==='ice'){
      for(const [x,y,a] of [[27,32,.2],[46,35,-.2],[29,52,-.3],[47,54,.2],[36,68,.1]]){
        c.save();c.translate(x,y);c.rotate(a);c.beginPath();c.roundRect(-8,-8,16,16,3.5);
        paint(c,'#ffffff78','#ffffffed',1.5);c.restore();
      }
    }
    oval(c,38,10,28,4,null,'#84979a',2);
    c.beginPath();c.moveTo(19,16);c.lineTo(23,62);paint(c,null,'#ffffffad',3);
  }
  return {create,miniature};
})();

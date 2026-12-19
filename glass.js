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
    milk:['#f8dbad','#eec799','#d59d6c','#b57950','#975638','#ffedcb']
  };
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
    const rand=random(612),cold=kind!=='coffee';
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
    const pearl=kind==='milk';
    const rand=random(48),items=[];
    const rows=Math.min(5,Math.max(2,Math.ceil(h/145)));
    const n=pearl?rows*10:kind==='water'?6:kind==='cola'?4:0;
    for(let i=0;i<n;i++){
      const radius=pearl?Math.min(h*.059,14+rand()*5):Math.min(h*.13,[55,49,58,51,48,44][i]);
      items.push({r:radius,x:pearl?31+i%10*37+rand()*11:[85,212,322,136,269,64][i],
        y:pearl?h-radius*(1.35+2.2*Math.floor(i/10)):h*.205+radius*[.66,.53,.68,2.46,2.36,4.2][i],
        a:rand()*2-1, vx:0,vy:0, spin:0,depth:pearl?0:[.75,.58,.66,1.38,1.68,2.04][i]});
    }
    return items;
  }

  function move(items,kind,h,p,s,dt) {
    const pearl=kind==='milk';
    let impact=0;
    for(let t=dt;t>0;t-=1/90) {
      const step=Math.min(t,1/90);
      for(const [i,b] of items.entries()){
        if(b.leaving)continue;
        const depth=b.x*p.x+b.y*p.y-p.d;
        const gravity=pearl?1600:clamp((b.depth*b.r-depth)*52,-2400,2500);
        const swirl=Math.sin(i*8+s.phase)*s.stir*2700;
        const drag=Math.exp(-step*(pearl?2.7:3.8));
        b.vx=(b.vx+step*(gravity*p.x+swirl+s.speed*110))*drag;
        b.vy=(b.vy+step*(gravity*p.y+swirl*.65))*drag;
        b.x+=b.vx*step;b.y+=b.vy*step;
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
    // Once the drink runs out, the last solids follow the stream out of the lip.
    for(const b of items) {
      if(s.amount===0 && !s.filling && !b.leaving)b.leaving=Math.sign(p.x)||1;
      if(!b.leaving)continue;
      const lip=200+180*b.leaving;
      b.x+=(lip-b.x)*Math.min(1,dt*10);
      b.y-=Math.max(450,h*1.8)*dt;
    }
    for(let i=items.length-1;i>=0;i--)if(items[i].y < -items[i].r*2)items.splice(i,1);
    return pearl?0:impact;
  }

  function drawItems(c,items,kind,s,sprites,p) {
    for(const [i,b] of items.entries()) {
      const {x,y,r,a}=b;
      if(kind==='milk'){
        const depth=x*p.x+y*p.y-p.d;
        const inTea=clamp(depth/150,0,1);
        oval(c,x+r*.15,y+r*.28,r*1.2,r*1.1,'#41130650');
        oval(c,x,y,r,r,spot(c,x-r*.27,y-r*.38,r*1.4,'#754635','#390f0c','#190807','#472113'),'#f7c99d70',.9);
        oval(c,x-r*.38,y-r*.51,r*.29,r*.105,'#fff6e7a0',null,0,-.56);
        oval(c,x,y,r,r,'rgba(225,170,114,'+inTea*(.08+i%5*.05)+')');
      } else {
        c.save(); c.translate(x,y);c.rotate(a+s.wave*Math.sin(s.phase+i));
        c.globalAlpha=kind==='cola'?.54:.94;
        const size=r*2.68;
        c.drawImage(sprites[i],-size/2,-size/2,size,size);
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
    let h,scale,wall,drink,head,kind,items,margin;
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
        items=empty?[]:contents(type,h);
      }
      else for(const b of items)b.y*=h/previous;
      kind=type;
      wall=glassLayers(h,scale,kind,thickness);
      drink=optics(h,kind,scale);
      head=kind==='water'?null:foamStrip(kind);
    }

    function render(s,dt) {
      const p=Liquid.plane(h/400,s.angle,s.amount);
      p.d*=400;
      if(s.filling && (!items.length||items.some(b=>b.leaving))){
        items=contents(kind,h);
        for(const b of items)b.y=Math.max(b.r,h-b.r-(b.y-h*.2)*.7);
      }
      const impact=move(items,kind,h,p,s,dt);
      const palette=colors[kind], [light,top,mid,base,dark]=palette;
      const {time:t,phase}=s;
      const amp=Math.min(h*.08,400*s.wave+1.65)*Math.min(1,s.amount*24);
      const wave=x=>amp*(.65*Math.sin(x*.017+phase)+.31*Math.cos(x*.032-phase*1.31)+.13*Math.sin(x*.065+phase*.6));
      const ox=200+p.x*(p.d-200*p.x-h*p.y/2),oy=h/2+p.y*(p.d-200*p.x-h*p.y/2);
      const length=240+h*.5;
      c.setTransform(scale,0,0,scale,20*scale,margin*scale);
      c.clearRect(-22,-31,445,h+82);
      c.save();
      vessel(c,h);paint(c,linear(c,0,0,400,0,'#71868b50','#ffffff3b','#ffffff6a','#ffffff18','#5a787f48'));
      c.clip();
      if(s.amount>0){
        c.save();
        c.translate(ox,oy); c.rotate(-s.angle);
        function edge(offset) {
          c.beginPath();
          for(let x=-length;x<=length+5;x+=5)c.lineTo(x,wave(x)+offset);
        }
        edge(-5);c.lineTo(length,2*length);c.lineTo(-length,2*length);c.closePath();c.clip();
        c.rotate(s.angle);c.translate(-ox,-oy);
        c.drawImage(drink,-3,0,406,h+14);
        // Travelling highlights along the surface and a refracted shadow below.
        c.save();c.translate(ox,oy);c.rotate(-s.angle);
        for(const [offset,stroke,w] of [[12,dark+'49',5],[5,'#ffffff70',11],[20,light+'68',4]]){
          edge(offset);paint(c,null,stroke,w);
        }
        c.restore();

        if(kind!=='milk' && kind!=='coffee') {
          const soda=kind!=='water';
          for(const [i,[a,b,f,l]] of beads.entries()){
            if(!soda && i>79)break;
            const rise=(t*(soda?37:9)*(1+f+s.foam*2));
            const x=((a*400+Math.sin(b*88+t*1.8)*4-rise*p.x)%400+400)%400;
            const y=((b*h-rise*p.y)%h+h)%h;
            if(p.x*x+p.y*y-p.d>0)bubble(c,x,y,.45+Math.pow(l,4)*3.6);
            if(soda && i<120){
              // A few fine trails nucleate at the same points on the glass.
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
      drawItems(c,items,kind,s,sprites,p);
      if(s.amount>0){
        c.save();c.translate(ox,oy);c.rotate(-s.angle);
        const shine=linear(c,-220,0,220,0,light,mid,'#ffffff',light,mid,'#ffffff',light);
        for(const [offset,width,color] of [[2,11,base+'84'],[-3,4,shine],[4,2,'#ffffffcd'],[8,.9,light]]) {
          c.beginPath();
          for(let x=-length;x<=length+5;x+=5)c.lineTo(x,wave(x)+offset+Math.sin(x*.042-t)*offset*.28);
          paint(c,null,color,width);
        }
        if(head){
          const mult=(kind==='beer'?Math.min(1,h/520):1)*(1+s.foam)*Math.min(1,s.amount*10);
          c.globalAlpha=kind==='beer'?.99:kind==='coffee'?.69:.55;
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
      if(s.filling){
        const end=clamp((p.d-p.x*200)/Math.max(.05,p.y),10,h);
        stream(c,[200,-30],[200,end+15],13,palette,t);
        for(const [a,b,f] of beads.slice(0,24)){
          const k=(t*2+a)%1;
          bubble(c,200+(b-.5)*78*k,end+9+Math.sin(k*Math.PI)*50*f,3*(1-k)+.4);
        }
      }
      c.restore();
      c.drawImage(wall,-26,-30,452,h+88);
      if(kind!=='coffee'){
        const k=(t*.039+.37)%1;
        drop(c,347+Math.sin(k*17)*2,h*(.17+.72*k),5.3*Math.sin(k*Math.PI));
      }
      if(s.flow>.004){
        // Spread the stream along the wetted portion of the lower lip.
        const side=p.x>0?1:-1;
        const wet=(Math.max(0,400*p.x)-p.d)/Math.max(.01,Math.abs(p.x));
        const width=Math.min(5+wet*.45,5+46*s.flow);
        const x=200+side*(198-width);
        stream(c,[x,12],[x+side*14,-42],width,palette,t);
        oval(c,x,2,width*1.06,4+3*s.flow,light+'55','#ffffffab',1.1);
      }
      return impact;
    }
    return {resize,render,get aspect(){return h/400}};
  }

  function miniature(canvas,kind) {
    const c=canvas.getContext('2d');
    const [light,top,mid,base,dark]=colors[kind];
    c.clearRect(0,0,76,88);
    polygon(c,[[10,9],[66,9],[60,80],[16,80]],'#edf6f5','#6e8387',2.5,6);
    polygon(c,[[14,24],[62,24],[56,76],[20,76]],linear(c,11,22,56,76,top,mid,base,dark),null,0,4);
    if(kind==='water'||kind==='cola')for(const [x,y,a] of [[27,34,.24],[46,41,-.24],[33,58,-.35]]){
      c.save();c.translate(x,y);c.rotate(a);c.beginPath();c.roundRect(-9,-9,18,18,4);
      paint(c,'#ffffff78','#ffffffed',1.6);c.restore();
    }
    if(kind==='milk')for(let i=0;i<8;i++)oval(c,25+i%4*9+(i%3)*2,69-10*Math.floor(i/4),4.5,4.5,'#352118');
    if(kind==='beer')oval(c,38,21,24,9,'#fffbe4','#ecc67a',1);
    oval(c,38,10,28,4,null,'#84979a',2);
    c.beginPath();c.moveTo(19,16);c.lineTo(23,62);paint(c,null,'#ffffffad',3);
  }
  return {create,miniature};
})();

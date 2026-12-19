import { test } from 'node:test';
import assert from 'node:assert/strict';
import Liquid from '../physics.js';

function run(s,angle,seconds,h=1.86,rate=60,shake=0) {
  for(let n=0;n<Math.round(seconds*rate);n++)Liquid.step(s,1/rate,h,angle,shake);
}

test('tilting conserves the cross-sectional area in portrait and landscape',()=>{
  for(const h of [.36,1,1.9]) for(const angle of [-2.3,-1.57,-.63,0,1,2.63]){
    for(const amount of [.03,.25,.5,.795]){
      const {x,y,d}=Liquid.plane(h,angle,amount);
      let n=0;
      for(let i=0;i<160;i++)for(let j=0;j<160;j++)
        if(x*(i+.5)/160+y*h*(j+.5)/160>d)n++;
      assert(Math.abs(n/25600-amount)<.004);
    }
  }
});

test('sway and shaking make waves without losing liquid under the rim',()=>{
  const s=Liquid.create();
  run(s,.17,1,1.86,60,.8);
  assert.equal(s.amount,Liquid.full);
  assert(s.wave>.04&&s.foam>.2);
  run(s,0,4);
  assert(s.wave<.001&&Math.abs(s.angle)<.001);
  assert.equal(s.amount,Liquid.full);
});

test('left and right pours agree, stop when upright and never go negative',()=>{
  const results=[];
  for(const k of [-1,1]) {
    const s=Liquid.create();
    run(s,1.16*k,.55);run(s,0,2);
    assert(s.amount>0&&s.amount<Liquid.full);
    results.push(s.amount);
    run(s,0,2);
    assert.equal(s.amount,results.at(-1));
    run(s,2.1*k,3);
    assert.equal(s.amount,0);assert.equal(s.flow,0);
    s.filling=true; run(s,0,3);
    assert.equal(s.amount,Liquid.full);assert.equal(s.filling,false);
  }
  assert(Math.abs(results[0]-results[1])<1e-9);
});

test('a steady partial tilt settles without draining the rest',()=>{
  for(const rate of [24,60,120]){
    const s=Liquid.create();
    run(s,.86,5,1.86,rate);
    const expected=1-Math.tan(.86)/(2*1.86);
    assert(Math.abs(s.amount-expected)<.025);
  }
});

test('arming requires upright orientation and forward pitch supports sipping',()=>{
  const input={};
  assert.equal(Liquid.tilt(input,Liquid.gravity(0,0,0)),0);
  assert.equal(Liquid.tilt(input,Liquid.gravity(90,0,0)),0);
  assert(input.armed);
  assert(Liquid.tilt(input,Liquid.gravity(15,0,0))>.9);
  assert(Liquid.tilt(input,Liquid.gravity(65,-90,0))<0);
  assert(Liquid.tilt(input,Liquid.gravity(65,90,0))>0);
  for(const rotation of [90,-90,270]){
    const state={};
    const flat=Liquid.gravity(0,rotation===90?-90:90,rotation);
    assert.equal(Liquid.tilt(state,flat),0);
    assert(state.armed);
  }
});

test('long background gaps cannot drain a full drink on resume',()=>{
  const s=Liquid.create();
  Liquid.step(s,120,1.9,2);
  assert(s.amount>.74);
});

test('screen rotation keeps the same portrait gravity and pouring direction',()=>{
  for(const portrait of [0,90,270]){
    const input={},s=Liquid.create();
    const upright=portrait===0?[90,0]:[0,portrait===90?-90:90];
    const right=portrait===0?[0,90]:[portrait===90?90:-90,0];
    let frame=Liquid.orientation(portrait,'portrait-primary');
    assert.deepEqual(frame,{portrait,turn:0});
    assert.equal(Liquid.tilt(input,Liquid.gravity(...upright,frame.portrait)),0);
    assert.ok(input.armed);
    for(const [turn,type] of [[90,'landscape-primary'],[180,'portrait-secondary'],[270,'landscape-secondary'],[0,'portrait-primary']]){
      frame=Liquid.orientation((portrait+turn)%360,type,frame.portrait);
      assert.deepEqual(frame,{portrait,turn});
      const tilt=Liquid.tilt(input,Liquid.gravity(...right,frame.portrait));
      assert.ok(tilt>1.5);
      const before=s.amount;
      run(s,tilt,.2);
      assert.ok(s.amount<before);
    }
    run(s,Liquid.tilt(input,Liquid.gravity(...upright,portrait)),1);
    assert.equal(s.flow,0);
  }
  assert.deepEqual(Liquid.orientation(0,'landscape-primary'),{portrait:90,turn:270});
  assert.deepEqual(Liquid.orientation(-90),{portrait:0,turn:270});
});

test('dragging toward the right wall works at every screen angle',()=>{
  for(const [turn,x,y] of [[0,3,2],[90,2,-3],[180,-3,-2],[270,-2,3]]){
    assert.deepEqual(Liquid.toCup(x,y,turn),{x:3,y:2});
  }
});

test('motion must include usable gravity and a first upright sample',()=>{
  const sample={};
  const read=(x,y,z)=>Liquid.sampleMotion(sample,{accelerationIncludingGravity:{x,y,z}},0,100);
  assert.equal(read(null,null,null),undefined);
  assert.equal(read(0,0,0),undefined);
  assert.equal(read(0,NaN,1),undefined);
  assert.equal(read(0,0,9.8).g,undefined);
  assert.equal(read(9.8,0,0).g,undefined);
  assert.equal(sample.sign,undefined);
  assert.equal(read(0,-9.8,0).g.y,1);
  assert.equal(sample.sign,-1);
});

test('a gradual sip empties through the lip and stops upright on either sensor polarity',()=>{
  for(const sign of [1,-1])for(const portrait of [0,90,270])for(const axis of ['side','pitch']){
    const s=Liquid.create(),input={},sample={};
    let now=0;
    const hold=(angle,frames)=>{
      const r=angle*Math.PI/180,a=portrait*Math.PI/180;
      const x=axis==='side'?-Math.sin(r):0,y=Math.cos(r),z=axis==='pitch'?Math.sin(r):0;
      for(let i=0;i<frames;i++){
        const raw={x:(x*Math.cos(a)+y*Math.sin(a))*sign*9.81,
          y:(y*Math.cos(a)-x*Math.sin(a))*sign*9.81,z:z*sign*9.81};
        const {g}=Liquid.sampleMotion(sample,{accelerationIncludingGravity:raw},portrait,now+=1000/60);
        Liquid.step(s,1/60,2.15,Liquid.tilt(input,g));
      }
    };
    hold(0,15);
    for(let i=1;i<=65;i++)hold(i,1);
    hold(65,12);
    assert.ok(s.angle>0&&s.flow>0&&s.amount>0&&s.amount<Liquid.full);
    hold(0,75);
    const left=s.amount;
    hold(0,45);
    assert.equal(s.amount,left);
    assert.equal(s.flow,0);
    hold(-115,160);
    assert.equal(s.amount,0);
  }
});

test('linear acceleration stirs without becoming a false tilt',()=>{
  const event={accelerationIncludingGravity:{x:8,y:9.81,z:0},acceleration:{x:8,y:0,z:0}};
  const {g,shake}=Liquid.sampleMotion({},event,0,50);
  assert.ok(shake>.5);
  assert.equal(Liquid.tilt({},g),0);
});

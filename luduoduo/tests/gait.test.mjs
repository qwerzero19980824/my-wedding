import test from 'node:test';
import assert from 'node:assert/strict';
import {WalkCycle,walkPart} from '../gait.mjs';
import {legOffset,gaitAdvance} from '../action-library.mjs';
import {groundStep} from '../physics.mjs';

test('paw contact curves match position, velocity and acceleration at lift, touch and wrap',()=>{
 const e=1e-5,velocity=(t,k)=>(legOffset(t+e)[k]-legOffset(t-e)[k])/(2*e);
 const acceleration=(t,k)=>(velocity(t+e,k)-velocity(t-e,k))/(2*e);
 for(const boundary of [0,.62,1])for(const key of ['x','y']){
  assert(Math.abs(legOffset(boundary-e)[key]-legOffset(boundary+e)[key])<.00001);
  assert(Math.abs(velocity(boundary-e,key)-velocity(boundary+e,key))<.00001);
  assert(Math.abs(acceleration(boundary-e,key)-acceleration(boundary+e,key))<.03);
 }
 assert.equal(legOffset(.5).y,0);assert(legOffset(.8).y<0);
});

test('the four photographed paws have independent owners below a fixed body attachment band',()=>{
 assert.equal(walkPart(.2208,.8877),1);assert.equal(walkPart(.3659,.9509),3);
 assert.equal(walkPart(.6396,.9509),2);assert.equal(walkPart(.8987,.9509),4);
 for(let x=0;x<=1;x+=.01)assert.equal(walkPart(x,.63),0);
 for(let y=.64;y<=1;y+=.01)assert.equal(walkPart(.525,y),0);
 for(let y=0;y<=1;y+=.01)for(let x=0;x<=1;x+=.01)assert([0,1,2,3,4].includes(walkPart(x,y)));
});

test('a walk fades through start and stop on the same source, with no arbitrary rest phase reset',()=>{
 const rig=new WalkCycle();let phase=.381,previous=0;
 for(let i=0;i<90;i++){
  phase=gaitAdvance(phase,100/60,230,'walk');rig.step({phase,speed:100,vx:100,vy:0,walking:true},1/60);
  assert(rig.blend.value>=previous);assert(rig.blend.value-previous<.09);previous=rig.blend.value;
 }
 assert(previous>.99);const heldPhase=rig.phase;
 for(let i=0;i<90;i++){
  rig.step({phase:heldPhase,speed:0,vx:0,vy:0,walking:false},1/60);
  assert(rig.blend.value<=previous);assert(previous-rig.blend.value<.09);assert.equal(rig.phase,heldPhase);previous=rig.blend.value;
 }
 assert.equal(rig.blend.value,0);assert.equal(rig.snapshot().sourceFrame,2);
});

test('ground heading changes smoothly while texture facing remains independent, including vertical travel',()=>{
 const r=new WalkCycle();for(let i=0;i<90;i++)r.step({phase:i/90,speed:100,vx:100,vy:0,walking:true},1/60);
 const before=r.pose(-1);r.step({phase:1,speed:100,vx:0,vy:100,walking:true},1/60);const next=r.pose(-1);
 assert.equal(before.facing,-1);assert.equal(next.facing,-1);assert(Math.abs(next.x-before.x)<.02);assert(next.y>0&&next.y<.02);
 for(let i=0;i<120;i++)r.step({phase:1+i/90,speed:100,vx:0,vy:100,walking:true},1/60);
 assert(Math.abs(r.pose(-1).x)<.001);assert(r.pose(-1).y>.999);assert.equal(r.pose(-1).facing,-1);
});

test('navigation brakes before arrival with a bounded acceleration instead of a high-speed final cut',()=>{
 for(const fps of [24,60,144])for(const maxSpeed of [105,285]){
  let p={x:100,y:100},v={x:0,y:0},arrived=false,phase=.43,lastSpeed=0;
  const rig=new WalkCycle();
  for(let i=0;i<fps*12;i++){
   const n=groundStep(p,v,{x:650,y:330},maxSpeed,1/fps),speed=Math.hypot(n.vx,n.vy);
   if(n.arrived){assert(lastSpeed<5);arrived=true;break;}
   assert(Math.hypot(n.vx-v.x,n.vy-v.y)<=Math.max(240,maxSpeed*2)/fps+1e-8);
   phase=gaitAdvance(phase,Math.hypot(n.x-p.x,n.y-p.y),230,'walk');rig.step({phase,speed,vx:n.vx,vy:n.vy,walking:true},1/fps);
   p=n;v={x:n.vx,y:n.vy};lastSpeed=speed;
  }
  assert(arrived);
 }
});

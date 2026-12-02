import test from 'node:test';
import assert from 'node:assert/strict';
import {ActionDirector,ACTIONS,IDLE_ACTIONS,gaitAdvance,legOffset,nuzzlePose,tonguePose,chooseIdle} from '../action-library.mjs';
test('jump remains atomic through repeated toy, pet and movement requests',()=>{
 const d=new ActionDirector();assert(d.request('jump'));
 for(let i=0;i<30;i++){assert(!d.request('paw'));assert(!d.request('jump'));assert(!d.request('nuzzle'));assert(!d.allowsState('walk'));d.tick(.02);}
 assert.equal(d.active.name,'jump');assert.equal(d.tick(.6),'jump');assert(!d.request('jump'));d.tick(.66);assert(d.request('jump'));
});
test('higher priority jump can replace interruptible grooming but nuzzle plays through',()=>{
 const d=new ActionDirector();assert(d.request('groom'));assert(d.request('jump'));d.tick(2);assert(d.request('nuzzle'));assert(!d.request('jump'));assert.equal(d.tick(ACTIONS.nuzzle.duration),'nuzzle');
});
test('distance-driven gait is frame-rate independent and stance counters root travel',()=>{
 const a=gaitAdvance(0,100,260,'walk');let b=0;for(let i=0;i<100;i++)b=gaitAdvance(b,1,260,'walk');assert(Math.abs(a-b)<1e-10);
 const width=260*1.15*527/543,delta=.1,root=width*.21*delta;
 const paw=(legOffset(.2+delta).x-legOffset(.2).x)*width;
 assert(Math.abs(root+paw)<.1);assert.equal(legOffset(.3).y,0);assert(legOffset(.8).y<0);
});
test('nuzzle has neutral boundaries and a staged soft expression',()=>{
 assert.equal(nuzzlePose(0).push,0);assert(nuzzlePose(.55).expression>.8);assert(Math.abs(nuzzlePose(1).tilt)<1e-10);assert(Math.abs(nuzzlePose(1).expression)<1e-10);
});
test('cheek rub eases through contact and returns with no discontinuity',()=>{
 for(const key of ['tilt','push','sway','bow']){
  assert(Math.abs(nuzzlePose(0)[key])<1e-9);assert(Math.abs(nuzzlePose(1)[key])<1e-9);
  let previous=0;for(let i=0;i<=1000;i++){const value=nuzzlePose(i/1000)[key];assert(Math.abs(value-previous)<.012);previous=value;}
 }
 assert(nuzzlePose(.6).tilt>.25);assert(nuzzlePose(.6).blink>.9);
});
test('tongue extends, holds then retracts independently of cheek rub',()=>{
 assert.equal(tonguePose(0),0);assert.equal(tonguePose(.5),1);assert.equal(tonguePose(1),0);
 assert(tonguePose(.25)>0&&tonguePose(.25)<1);
});
test('idle choices vary and exclude the previous action',()=>{
 const choices=new Set();for(let i=0;i<100;i++){const name=chooseIdle('glance',()=>i/100);assert.notEqual(name,'glance');choices.add(name);}assert.equal(choices.size,IDLE_ACTIONS.length-1);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {GazeRig} from '../physics.mjs';
import {tongueGesture} from '../action-library.mjs';

test('fixation reaches the eyes before the neck, including a full reversal',()=>{
 const r=new GazeRig();r.reset({x:-1,y:0},true);
 const start={eye:r.x.value,head:r.headX.value};
 for(let i=0;i<10;i++)r.step({x:1,y:0},1/60);
 assert(r.x.value>start.eye+.15);assert.equal(r.headX.value,start.head);
 let previous=r.headX.value;
 for(let i=0;i<180;i++){
  r.step({x:1,y:0},1/60);assert(r.headX.value>=previous);assert(r.headX.value-previous<.03);
  assert(Math.abs(r.x.value)<=1);previous=r.headX.value;
 }
 assert(r.headX.value>.76);assert(r.x.value>.60&&r.x.value<.66);
});

test('brief alternating targets do not whip the neck; sustained targets do',()=>{
 const r=new GazeRig();
 for(let i=0;i<60;i++)r.step({x:Math.floor(i/6)%2?1:-1,y:0},1/60);
 assert.equal(r.headX.value,0);
 for(let i=0;i<180;i++)r.step({x:1,y:0},1/60);
 assert(r.headX.value>.68);
});

test('disabled cursor tracking settles both eyes and neck, then re-enables eye-first acquisition',()=>{
 const r=new GazeRig();r.reset({x:1,y:.5},false);
 for(let i=0;i<180;i++)r.step({x:1,y:.5},1/60,false);
 assert.equal(r.headX.value,0);assert.equal(r.x.value,0);
 for(let i=0;i<180;i++)r.step({x:1,y:.5},1/60,true);
 assert(r.headX.value>.75);assert(r.x.value>.6);
 for(let i=0;i<240;i++)r.step({x:-1,y:-.5},1/60,false);
 assert(Math.abs(r.headX.value)<.001);assert(Math.abs(r.headY.value)<.001);
 assert(Math.abs(r.x.value)<.001);assert(Math.abs(r.y.value)<.001);
});

test('the complete gaze controller behaves consistently across refresh rates',()=>{
 const outcomes=[];
 for(const fps of [24,60,144]){
  const r=new GazeRig();r.reset({x:-1,y:.3},true);
  for(let i=0;i<fps*3;i++)r.step({x:.8,y:-.5},1/fps);
  outcomes.push([r.x.value,r.y.value,r.headX.value,r.headY.value]);
 }
 for(let axis=0;axis<4;axis++)assert(Math.max(...outcomes.map(x=>x[axis]))-Math.min(...outcomes.map(x=>x[axis]))<.004);
});

test('lips prepare before tongue emergence and close after withdrawal with neutral endpoints',()=>{
 assert.equal(tongueGesture(.13).extension,0);assert(tongueGesture(.13).mouth>.5);
 assert.equal(tongueGesture(.87).extension,0);assert(tongueGesture(.87).mouth>.5);
 for(const key of ['extension','mouth','bow','blink']){
  assert.equal(tongueGesture(0)[key],0);assert.equal(tongueGesture(1)[key],0);
  assert(Math.abs(tongueGesture(.0001)[key])<.00001);
  assert(Math.abs(tongueGesture(.9999)[key])<.00001);
  let previous=0;
  for(let i=0;i<=1000;i++){
   const value=tongueGesture(i/1000)[key];assert(value>=-1e-12&&value<=1+1e-12);assert(Math.abs(value-previous)<.014);previous=value;
  }
 }
});

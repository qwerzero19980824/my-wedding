import test from 'node:test';
import assert from 'node:assert/strict';
import {bodyView,legacyFrame,jumpPose,sideMuzzle} from '../appearance.mjs';

test('one body view wins through transitions, expression actions and held landings',()=>{
 assert.equal(bodyView({posture:{name:'sit'},action:'paw'}),'posture');
 assert.equal(bodyView({bodyPose:'side',state:'arrive'}),'walk');
 assert.equal(bodyView({bodyPose:'side',state:'jump',action:'jump'}),'walk');
 assert.equal(bodyView({bodyPose:'front',state:'tongue',action:'tongue'}),'portrait');
 assert.equal(bodyView({bodyPose:'front',state:'paw',action:'paw'}),'legacy');
 assert.equal(bodyView({bodyPose:'front',state:'arrive',action:null}),'portrait');
});
test('paw and grooming sequences finish at their neutral frame without a raised-paw cut',()=>{
 for(const name of ['paw','groom']){assert.equal(legacyFrame(name,0),0);assert.equal(legacyFrame(name,1),0);assert.equal(legacyFrame(name,2),0);assert(legacyFrame(name,.4)>0);}
 assert.equal(legacyFrame('paw',.50),3);
});
test('same-body jump has a quiet preparation, smooth flight and a settled endpoint',()=>{
 for(const t of [0,.16,.8,1])assert.equal(jumpPose(t).height,0);
 assert(jumpPose(.48).height>75);assert(jumpPose(.10).crouch>0);
 assert.equal(jumpPose(1).crouch,0);assert.equal(jumpPose(1).landing,0);
 const derivative=t=>(jumpPose(t+.00001).height-jumpPose(t-.00001).height)/.00002;
 assert(Math.abs(derivative(.16))<.1);assert(Math.abs(derivative(.8))<.1);
 for(const key of ['crouch','landing']){
  assert(Math.abs(jumpPose(.79999)[key]-jumpPose(.80001)[key])<.00001);
  let previous=jumpPose(0)[key];for(let i=1;i<=1000;i++){const value=jumpPose(i/1000)[key];assert(Math.abs(value-previous)<.015);previous=value;}
 }
});

test('mouth contacts mirror around the body and scale with the actual mesh',()=>{
 for(const height of [160,230,300]){
  const b={x:100,y:200,w:height*1.1,h:height*.6};
  const right=sideMuzzle(b,{side:1,pickup:1,crouch:1.65});
  const left=sideMuzzle(b,{side:-1,pickup:1,crouch:1.65});
  assert(Math.abs(right.x+left.x-2*(b.x+b.w/2))<1e-9);assert.equal(right.y,left.y);
  assert(right.y>sideMuzzle(b).y);assert(Number.isFinite(right.x));
 }
});

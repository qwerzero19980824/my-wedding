import test from 'node:test';
import assert from 'node:assert/strict';
import {RestPlayer,REST_CLIPS} from '../rest.mjs';
import {bodyView} from '../appearance.mjs';
const stepFor=(rest,seconds,options={})=>{const events=[];for(let i=0;i<Math.ceil(seconds*60);i++){const event=rest.step(1/60,options);if(event)events.push(event);}return events;};

test('nest reaches a yawn and curled sleep; high platform rests remain alert',()=>{
 const nest=new RestPlayer(()=>0);nest.begin('nest');const events=stepFor(nest,35);
 assert(events.some(x=>x.name==='yawn'));assert(events.some(x=>x.name==='curl'));assert(nest.sleeping);assert.equal(nest.frame,11);
 const tree=new RestPlayer(()=>0);tree.begin('tree');const high=stepFor(tree,35);
 assert(high.some(x=>x.name==='inspect'));assert(high.some(x=>x.name==='stretch'));assert(!high.some(x=>x.name==='curl'));assert(!tree.sleeping);
 const manual=new RestPlayer(()=>0);manual.begin('bed');stepFor(manual,2);manual.perform('stretch');const named=stepFor(manual,20).filter(x=>x.type==='clip').map(x=>x.name);assert.equal(named[0],'stretch');assert.notEqual(named[1],'stretch');
});
test('every visible rest frame can exit through registered poses, and repeat requests cannot stall waking',()=>{
 for(const [name,clip]of Object.entries(REST_CLIPS))for(let index=0;index<clip.frames.length;index++){
  const rest=new RestPlayer(()=>0);rest.begin('bed');rest.play(name);rest.active.elapsed=(index+.05)/clip.frames.length*clip.duration;
  const visible=rest.frame;rest.exit();assert.equal(rest.frame,visible);
  let exited=false;for(let i=0;i<600;i++){rest.exit();const event=rest.step(1/60);if(event?.type==='exit'){exited=true;break;}}
  assert(exited,`${name}/${index}`);assert(!rest.visible);
 }
});
test('touching sleeping cat wakes in place and can replace an obsolete exit without replaying it',()=>{
 const rest=new RestPlayer(()=>0);rest.begin('nest');stepFor(rest,25);assert(rest.sleeping);
 rest.exit();stepFor(rest,.3);rest.wake();assert(!rest.leaving);stepFor(rest,4,{attending:true});
 assert.equal(rest.frame,3);assert(rest.visible);assert(!rest.sleeping);
 const elapsed=rest.total;rest.step(0);assert.equal(rest.total,elapsed);
});
test('floor rest resumes activity, while reduced-motion rest is static and exits synchronously',()=>{
 const floor=new RestPlayer(()=>0);floor.begin('floor');assert(stepFor(floor,40).some(x=>x.type==='exit'));assert(!floor.visible);
 const reduced=new RestPlayer(()=>0);reduced.begin('nest',{still:true});assert(reduced.sleeping);stepFor(reduced,100);assert.equal(reduced.total,0);
 reduced.wake();assert.equal(reduced.frame,3);assert.equal(reduced.exit(),true);assert(!reduced.visible);
 const quiet=new RestPlayer(()=>0);quiet.begin('floor',{autoResume:false});stepFor(quiet,80);assert(quiet.visible);
});
test('resting body owns the frame through gesture or posture requests; no full-body blend',()=>{
 assert.equal(bodyView({rest:true,posture:{name:'sit'},action:'groom',state:'run'}),'rest');
 assert.equal(bodyView({rest:false,bodyPose:'side'}),'walk');
});

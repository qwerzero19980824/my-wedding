import test from 'node:test';
import assert from 'node:assert/strict';
import {CompanionBehavior,clearGround,clearPath,roamTarget,recallTarget} from '../behavior.mjs';

const space={width:1440,height:1000,catWidth:320,catHeight:270,minFloor:300,obstacles:[{left:1100,right:1360,top:250,bottom:930},{left:200,right:1050,top:90,bottom:230}]};
function random(seed=7){return ()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};}
test('roaming routes keep the whole cat in view and avoid controls along the path',()=>{
 const rng=random();let position={x:620,y:760},previous=null;
 for(let i=0;i<80;i++){
  const goal=roamTarget(position,space,previous,rng);assert(goal);
  assert(clearGround(goal,space));assert(clearPath(position,goal,space));
  assert(Math.abs(goal.y-position.y)<=Math.abs(goal.x-position.x)*.55+18);
  previous=position;position=goal;
 }
 assert(!clearPath({x:600,y:700},{x:1280,y:700},space));
 assert(clearGround(recallTarget(space),space));
});
test('recall waits for arrival and settling, greets once, and leaves time for interaction',()=>{
 const b=new CompanionBehavior(random());const available={available:true,position:{x:620,y:760},space};
 b.depart('recall');assert.equal(b.step(5,{...available,available:false}),null);
 b.arrive('recall',6);assert.equal(b.step(6.7,available),null);
 assert.deepEqual(b.step(6.8,available),{type:'greet',action:'nuzzle'});
 assert.equal(b.step(7,available),null);assert.equal(b.step(19,available),null);
 assert.equal(b.step(22,available).type,'walk');
});
test('direct input and a new destination cancel the old arrival reaction',()=>{
 const b=new CompanionBehavior(random()),args={available:true,position:{x:620,y:760},space};
 b.arrive('recall',2);b.interact(2.3);assert.equal(b.step(4,args),null);assert(!b.snapshot(4).pendingGreeting);
 b.arrive('recall',5);b.depart('manual');assert.equal(b.step(6,{...args,available:false}),null);assert(!b.snapshot(6).pendingGreeting);
});
test('roam toggle does not disable explicit recall; unavailable simulation cannot start behavior',()=>{
 const b=new CompanionBehavior(random()),args={available:true,position:{x:620,y:760},space};
 b.toggle(false,1);assert.equal(b.step(100,args),null);
 b.arrive('recall',101);assert.equal(b.step(102,{...args,available:false}),null);
 assert.equal(b.step(102,args).type,'greet');
 b.toggle(true,103);assert.equal(b.step(104,args),null);assert.equal(b.step(118,args).type,'walk');
 b.arrive('recall',120);b.toggle(false,120.2);assert.equal(b.step(121,args).type,'greet');
});
test('small blocked viewports return no route without forcing movement through a panel',()=>{
 const small={width:320,height:568,catWidth:190,catHeight:160,minFloor:190,obstacles:[{left:0,right:320,top:0,bottom:568}]};
 assert.equal(roamTarget({x:160,y:240},small,null,random()),null);
});
test('occasional longer rests preserve idle variety and are cancelled by user input',()=>{
 const b=new CompanionBehavior(random()),args={available:true,position:{x:620,y:760},space};
 for(let i=0;i<3;i++)b.arrive('roam',i*10);
 assert.equal(b.step(21,args),null);assert.equal(b.step(22.9,args),null);assert.equal(b.step(23.3,args).type,'observe');assert.equal(b.step(23.8,args),null);
 b.observeAt=30;b.interact(29);assert.equal(b.step(31,args),null);assert.equal(b.observeAt,null);
});

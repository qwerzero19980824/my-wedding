import test from 'node:test';
import assert from 'node:assert/strict';
import {spring,gazeTarget,blinkEnvelope,frameAt,CLIPS,groundStep,GAZE_RESPONSE} from '../physics.mjs';

test('head spring settles without overshoot at 24, 60 and 144 Hz',()=>{
  const outcomes=[];
  for(const fps of [24,60,144]){
    let value=-1,velocity=0;
    for(let frame=0;frame<fps;frame++){
      ({value,velocity}=spring(value,velocity,1,9,1/fps));
      assert(value>=-1&&value<=1);
    }
    outcomes.push(value);assert(value>.995);
  }
  assert(Math.max(...outcomes)-Math.min(...outcomes)<1e-10);
});
test('eye response leads head response, including sudden reversals',()=>{
  const eye=spring(0,0,1,GAZE_RESPONSE.eyeX,.08),head=spring(0,0,1,GAZE_RESPONSE.headX,.08);
  assert(eye.value<.15&&head.value<.08);assert(eye.value>head.value*1.5);
  const reverse=spring(eye.value,eye.velocity,-1,GAZE_RESPONSE.eyeX,2);
  assert(Number.isFinite(reverse.value)&&Math.abs(reverse.value+1)<.01);
});
test('neck remains slow through target reversals while both eyes retain a visible residual',()=>{
 const early=spring(-.7,0,.7,GAZE_RESPONSE.headX,.14);assert(Math.abs(early.value+.7)<.1);
 const head=spring(0,0,.7,GAZE_RESPONSE.headX,2.4);assert(head.value>.66);
 const eye=spring(0,0,1-head.value*.22,GAZE_RESPONSE.eyeX,2.4);assert(eye.value>.8);
});
test('paired gaze shares a finite target inside the anatomical limit',()=>{
  for(const point of [{x:0,y:0},{x:100000,y:100000},{x:-1e5,y:0},{x:0,y:1e5}]){
    const target=gazeTarget(point,{x:0,y:0},{x:300,y:200});
    assert(Number.isFinite(target.x)&&Number.isFinite(target.y));assert(Math.hypot(target.x,target.y)<=1+1e-12);
    if(point.x!==0)assert.equal(Math.sign(target.x),Math.sign(point.x));
  }
});
test('blink closes once and returns fully open without a negative scale',()=>{
  assert.equal(blinkEnvelope(-1),0);assert.equal(blinkEnvelope(0),0);assert.equal(blinkEnvelope(.115),1);
  assert(blinkEnvelope(1)<1e-20);
  for(let t=0;t<.4;t+=.005){const value=blinkEnvelope(t);assert(value>=0&&value<=1);}
});
test('one-shot jump holds its last valid frame and walk wraps',()=>{
  assert.equal(frameAt(CLIPS.jump,-1,false),0);assert.equal(frameAt(CLIPS.jump,50,false),4);
  assert.equal(frameAt(CLIPS.walkRight,1),0);assert.equal(frameAt(CLIPS.walkRight,1.125),1);
});

test('ground navigation arrives in both axes and stops without overshooting',()=>{
  for(const fps of [24,60,144]){
    let p={x:100,y:200},v={x:0,y:0};const goal={x:640,y:470};let arrived=false;
    for(let i=0;i<fps*8;i++){
      const n=groundStep(p,v,goal,125,1/fps);p={x:n.x,y:n.y};v={x:n.vx,y:n.vy};
      assert(p.x<=goal.x&&p.y<=goal.y);assert(Math.hypot(v.x,v.y)<=125+1e-8);
      if(n.arrived){arrived=true;break;}
    }
    assert(arrived);assert.deepEqual(p,goal);assert.deepEqual(v,{x:0,y:0});
  }
});
test('ground navigation accepts a new destination while moving',()=>{
 let p={x:500,y:500},v={x:240,y:0};const goal={x:100,y:280};let arrived=false;
 for(let i=0;i<900;i++){const n=groundStep(p,v,goal,285,1/60);p={x:n.x,y:n.y};v={x:n.vx,y:n.vy};assert(Number.isFinite(p.x)&&Number.isFinite(p.y));if(n.arrived){arrived=true;break;}}
 assert(arrived);assert.deepEqual(p,goal);
});

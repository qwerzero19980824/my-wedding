import test from 'node:test';
import assert from 'node:assert/strict';
import {GazeRig} from '../physics.mjs';
import {performancePose,vocalPose,dozePose} from '../performance.mjs';
import {mediaKind} from '../media-store.mjs';
import {ActionDirector} from '../action-library.mjs';

test('sustained pointer travel carries the head without requiring a stationary cursor',()=>{
 const rig=new GazeRig();rig.reset({x:-.9,y:0},true);
 let first=0;
 for(let frame=0;frame<120;frame++){
  rig.step({x:-.9+1.8*frame/120,y:.2*Math.sin(frame/40)},1/60);
  if(frame===90)first=rig.headX.value;
 }
 assert(first>-.3);assert(rig.headX.value>.1);
});

test('mouth and sleepy channels return to a neutral boundary',()=>{
 for(const name of ['meow','mouth','yawn','doze']){
  for(const value of Object.values(performancePose(name,0)))assert(Math.abs(value)<1e-10);
  for(const value of Object.values(performancePose(name,1)))assert(Math.abs(value)<1e-10);
  let previous=performancePose(name,0);
  for(let i=1;i<=1000;i++){
   const next=performancePose(name,i/1000);
   for(const key of Object.keys(next)){assert(Number.isFinite(next[key]));assert(Math.abs(next[key]-(previous[key]||0))<.025);}
   previous=next;
  }
 }
 assert(vocalPose(.5,'yawn').vocal>.9);assert(dozePose(.6).bow>.02);assert(dozePose(.6).blink>.9);
});

test('long imported meows open the mouth at the sound cue and close after the excerpt',()=>{
 const timing={elapsed:.3,cue:.28,duration:5};
 assert(vocalPose(.04,'meow',.8,timing).vocal>.6);
 assert(vocalPose(.8,'meow',.4,{...timing,elapsed:5}).vocal>.4);
 assert(vocalPose(1,'meow',.2,{...timing,elapsed:5.8}).vocal<1e-10);
 const d=new ActionDirector();assert(d.request('meow',{duration:5.9}));d.tick(3);assert(d.busy);assert(!d.request('jump'));d.tick(3);assert(!d.busy);
});

test('the local library accepts image, audio and video but rejects empty/unsupported/oversized files',()=>{
 for(const [name,type,kind]of [['cat.png','image/png','image'],['meow.ogg','audio/ogg','audio'],['doze.mp4','video/mp4','video'],['mew.wav','','audio']])assert.equal(mediaKind({name,type,size:500}),kind);
 assert.throws(()=>mediaKind({name:'empty.png',type:'image/png',size:0}));
 assert.throws(()=>mediaKind({name:'page.html',type:'text/html',size:100}));
 assert.throws(()=>mediaKind({name:'long.mp4',type:'video/mp4',size:201*1024*1024}));
});

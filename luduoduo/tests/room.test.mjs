import test from 'node:test';
import assert from 'node:assert/strict';
import {RoomClock,RoomRoutine,dailyRhythm,roomLayout,roomRoute,furnitureFootprints,transferPose} from '../room.mjs';

test('day clock wraps midnight, previews at explicit speed, and manual time stays fixed',()=>{
 const c=new RoomClock(1439.5);c.mode='preview';c.step(1);assert.equal(c.minutes,5.5);assert.equal(c.day,1);
 c.set(720);c.step(500);assert.equal(c.minutes,720);assert.equal(c.label,'12:00');
 c.mode='natural';c.step(60);assert.equal(c.minutes,721);assert(c.light>.99);
 c.set(1380);assert.equal(c.light,0);assert.equal(c.label,'23:00');assert(c.rhythm.rest);
 for(const n of [-1,0,1439,1440,3000]){c.set(n);assert(c.minutes>=0&&c.minutes<1440);}
});
test('daily preferences change destination without overwriting stamina or forcing a running action',()=>{
 const r=new RoomRoutine();assert.equal(r.choose(5,dailyRhythm(720),.8),null);
 assert.equal(r.choose(20,dailyRhythm(720),.8),'nest');r.begin('nest',20,'routine');assert.equal(r.choose(100,dailyRhythm(360),.8),null);
 r.cancel(100);assert.equal(r.choose(125,dailyRhythm(540),.8),'tree');r.begin('tree',125);r.cancel(126);
 assert.equal(r.choose(160,dailyRhythm(540),.8,false),null);assert.equal(r.choose(160,dailyRhythm(540),.1),'nest');
});
test('furniture supports stay inside the same rendered bounds at desktop and mobile sizes',()=>{
 for(const width of [320,390,768,1024,1440,1920]){
  const layout=roomLayout(width,900,width<=800?650:null);
  for(const f of Object.values(layout))for(const p of f.steps){assert(p.x>=f.rect.x&&p.x<=f.rect.x+f.rect.w);assert(p.y>=f.rect.y&&p.y<=f.rect.y+f.rect.h);assert(p.x>0&&p.x<width);}
  assert.equal(layout.tree.steps.length,2);assert(layout.tree.steps[0].y>layout.tree.steps[1].y);
 }
});
test('room path detours around furniture footprints and avoids a blocked destination',()=>{
 const layout={bed:{id:'bed',rect:{x:250,y:180,w:260,h:260}}},space={width:900,height:800,minFloor:200,catWidth:140,catHeight:140,obstacles:[]};
 const route=roomRoute({x:120,y:390},{x:700,y:390},layout,space);assert(route.length>1);
 const blocks=furnitureFootprints(layout,8);let from={x:120,y:390};
 for(const to of route){for(let i=0;i<=30;i++){const p=transferPose(from,to,i/30);assert(!blocks.some(b=>p.x>b.left&&p.x<b.right&&p.y>b.top&&p.y<b.bottom));}from=to;}
 const changed=roomRoute({x:120,y:500},{x:350,y:390},layout,space);assert(changed.length);assert.notDeepEqual(changed.at(-1),{x:350,y:390});
});
test('furniture transfers have anchored endpoints, a visible arc and no extrapolation',()=>{
 const a={x:100,y:600},b={x:180,y:420};assert.deepEqual(transferPose(a,b,0,40),a);const end=transferPose(a,b,1,40);assert(Math.abs(end.y-b.y)<1e-8);assert.equal(end.x,b.x);
 assert.equal(transferPose(a,b,.5,40).y,470);assert.deepEqual(transferPose(a,b,-4),a);assert.deepEqual(transferPose(a,b,4),b);
});

import test from 'node:test';import assert from 'node:assert/strict';
import {Temperament,HuntSequence} from '../temperament.mjs';
import {PosturePlayer,POSTURES} from '../posture.mjs';
test('running consumes stamina, recovery changes actual speed/rest/notice decisions',()=>{
 const c=new Temperament(),speed=c.speedScale,notice=c.noticeDelay;
 for(let i=0;i<500;i++)c.step(.1,{speed:260});
 assert(c.energy<.25);assert(c.speedScale<speed);assert(c.noticeDelay>notice);assert(c.restScale>2);
 for(let i=0;i<400;i++)c.step(.1,{resting:true});assert(c.energy>.6);
});
test('gentle petting changes greeting choices and identical stimulation loses novelty',()=>{
 const c=new Temperament();assert.equal(c.greeting(),'sniff');
 for(let i=0;i<8;i++)c.stimulate('pet');assert(c.trust>.7);assert.equal(c.greeting(),'nuzzle');assert.notEqual(c.greeting('nuzzle'),'nuzzle');
 const before=c.interest;for(let i=0;i<15;i++)c.stimulate('pet');assert(c.interest<before);c.stimulate('ball');assert(c.interest>0);
});
test('a moving prey is tracked; a stable nearby target earns crouch then one strike',()=>{
 const h=new HuntSequence(),p={x:100,y:100};assert.equal(h.observe(p,200,.1,{moving:true}),'approach');
 assert.equal(h.observe(p,30,.1,{moving:true}),'watch');assert.equal(h.observe(p,30,.45),'crouch');assert.equal(h.observe(p,30,.3),'strike');
 h.strike(p);for(let i=0;i<100;i++)assert.equal(h.observe(p,0,.1),'watch');assert.equal(h.catches,1);
 assert.equal(h.observe({x:140,y:100},30,.1),'watch');assert.equal(h.observe({x:140,y:100},30,.8),'strike');
});
test('a caught ball is not grabbed repeatedly until thrown away again',()=>{
 const h=new HuntSequence();h.strike({x:100,y:100});assert.equal(h.observe({x:140,y:100},30,2,{repeatRadius:80}),'watch');
 h.reset();assert.equal(h.observe({x:140,y:100},30,1,{repeatRadius:80}),'strike');
});
test('posture sequences share a clock, reverse for sitting, and visit every frame',()=>{
 const p=new PosturePlayer();p.play('rise');const frames=new Set();for(let i=0;i<80;i++){frames.add(p.frame);assert(p.box(300,500,285).y<500);p.tick(POSTURES.rise.duration/81);}assert.equal(frames.size,8);assert(p.tick(1));
 p.play('sit',-1);assert.equal(p.frame,7);p.tick(1.2);assert.equal(p.frame,0);p.cancel();assert.equal(p.active,null);
});

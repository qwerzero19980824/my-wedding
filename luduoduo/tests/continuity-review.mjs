import {CatRenderer} from '../rig-renderer.js?v=12';
import {ASSETS,ACTIONS,LOCOMOTION,nuzzlePose,tongueGesture} from '../action-library.mjs?v=12';
import {SPRITE_CLIPS} from '../action-library.mjs?v=12';
import {GazeRig} from '../physics.mjs?v=12';
import {POSTURES,PosturePlayer} from '../posture.mjs?v=11';
import {performancePose} from '../performance.mjs?v=11';
import {legacyFrame,jumpPose} from '../appearance.mjs?v=11';

const surface=document.createElement('canvas'),renderer=new CatRenderer(surface);renderer.resize(430,320,2);
const asset=p=>new URL(`../${p}`,import.meta.url).href,textures={};
await Promise.all(Object.entries(ASSETS).map(async([name,p])=>textures[name]=await renderer.load(asset(p))));
renderer.closedTexture=textures.closed;renderer.tongueTexture=textures.tongue;renderer.mouthTexture=textures.mouth;
const sheets=Object.fromEntries(await Promise.all(Object.entries(POSTURES).map(async([name,m])=>[name,await renderer.load(asset(m.file),{regions:m.rects})])));
const select=document.querySelector('#clip'),range=document.querySelector('#time'),play=document.querySelector('#play'),current=document.querySelector('#current'),ctx=current.getContext('2d');
if(!textures.legacy)for(const name of ['paw','groom'])select.querySelector(`option[value="${name}"]`)?.remove();
let playing=false,raf=0,last=0;const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const duration=()=>POSTURES[select.value==='sit'?'rise':select.value]?.duration||(['walk','run'].includes(select.value)?1.5:select.value==='gaze'?4:ACTIONS[select.value].duration);
function draw(time){
 const name=select.value,p=Math.min(1,time/duration()),h=230,x=215,floor=291;
 const pose={x:0,y:0,breath:0,ear:0},eyes={x:0,y:0,blink:0,pupil:0},react={time,pet:0,startle:0,sleep:0};let gesture={};renderer.clear();
 const perf=performancePose(name,p);Object.assign(react,{vocal:perf.vocal||0,pickup:perf.pickup||0});eyes.blink=perf.blink||0;gesture={bow:perf.bow||0,tilt:perf.tilt||0,sway:perf.sway||0};
 if(name==='gaze'){const rig=new GazeRig();rig.reset({x:-.95,y:0},true);for(let t=0;t<time;t+=1/120)rig.step({x:.95,y:0},Math.min(1/120,time-t));pose.x=rig.headX.value;pose.y=rig.headY.value;eyes.x=rig.x.value;eyes.y=rig.y.value;}
 if(name==='nuzzle'){gesture=nuzzlePose(p);eyes.blink=gesture.blink;}
 if(name==='tongue'){const t=tongueGesture(p);react.tongue=t.extension;react.mouth=t.mouth;eyes.blink=t.blink;gesture.bow=t.bow;}
 if(['rise','sit','turn'].includes(name)){
  const player=new PosturePlayer();player.play(name,1);player.active.elapsed=Math.min(time,duration()-.00001);const m=POSTURES[player.active.sheet],i=player.frame,r=m.rects[i],sheet=sheets[player.active.sheet];
  renderer.draw(sheet.texture,player.box(x,floor,h),pose,eyes,react,{sprite:true,tile:[(r[0]+.5)/m.width,(r[1]+.5)/m.height,(r[2]-1)/m.width,(r[3]-1)/m.height],region:{texture:sheet.region,id:i+1}});
 }else if(['walk','run','catch','jump'].includes(name)){
  const movement=['walk','run'].includes(name),meta=LOCOMOTION[name==='run'?'run':'walk'],phase=movement?p:0,frame=meta.sourceFrame??Math.min(7,Math.floor(p*8)),r=meta.rects[frame],jump=name==='jump'?jumpPose(p,82):{height:0,crouch:0,landing:0},scale=h*(1-jump.landing*.04)*meta.scale/meta.cellW;
  react.crouch=name==='catch'?perf.crouch:jump.crouch;react.sniff=name==='catch'?1:0;
  renderer.draw(textures[name==='run'?'run':'walk'],{x:x-r[2]*scale/2,y:floor-(meta.baseline(frame)-r[1])*scale-jump.height,w:r[2]*scale,h:r[3]*scale},pose,eyes,react,{sprite:true,tile:[(r[0]+.5)/2172,(r[1]+.5)/724,(r[2]-1)/2172,(r[3]-1)/724],gait:meta.proceduralLegs?{phase,x:1,y:0,facing:1,weight:movement?1:0}:null});
 }else if(['paw','groom'].includes(name)){
  const height=h*.98,w=height*192/208;renderer.draw(textures.legacy,{x:x-w/2,y:floor-height*202/208,w,h:height},pose,eyes,react,{sprite:true,row:SPRITE_CLIPS[name].row,frame:legacyFrame(name,p)});
 }else renderer.draw(textures.portrait,{x:x-h*1070/1470/2,y:floor-h*.96,w:h*1070/1470,h},pose,eyes,react,{gesture});
 return renderer.metrics;
}
function copy(target){const c=target.getContext('2d');c.clearRect(0,0,target.width,target.height);c.drawImage(surface,0,0,target.width,target.height);c.save();c.strokeStyle='#80916a88';c.setLineDash([5,5]);c.beginPath();c.moveTo(0,291*target.height/320);c.lineTo(target.width,291*target.height/320);c.stroke();c.restore();}
function render(){const t=Number(range.value),metrics=draw(t);copy(current);document.querySelector('#stamp').textContent=`${t.toFixed(2)} s`;document.querySelector('#status').textContent=`角色实体绘制 ${metrics.drawCalls} 次 / 帧 · alpha ${metrics.alpha.join(', ')} · ${metrics.invalid.length?'发现无效姿态':'坐标有效'}`;}
function strip(){range.max=duration();document.querySelector('#frames').replaceChildren();for(const p of [0,.16,.34,.55,.78,1]){draw(p*duration());const f=document.createElement('figure'),c=document.createElement('canvas'),caption=document.createElement('figcaption');c.width=430;c.height=320;copy(c);caption.textContent=`${(p*duration()).toFixed(2)} s`;f.append(c,caption);document.querySelector('#frames').append(f);}render();}
function stop(){playing=false;last=0;cancelAnimationFrame(raf);play.textContent='播放';}
function tick(now){if(!playing)return;if(last)range.value=Math.min(duration(),Number(range.value)+(now-last)/1000*Number(document.querySelector('#speed').value));last=now;render();if(Number(range.value)>=duration()){stop();return;}raf=requestAnimationFrame(tick);}
play.disabled=reduced.matches;play.addEventListener('click',()=>{if(playing){stop();return;}if(Number(range.value)>=duration())range.value=0;playing=true;last=0;play.textContent='暂停';raf=requestAnimationFrame(tick);});
range.addEventListener('input',()=>{stop();render();});select.addEventListener('change',()=>{stop();range.value=0;strip();});document.querySelector('#background').addEventListener('change',e=>{const el=document.querySelector('.stage');el.style.backgroundColor=e.target.value==='dark'?'#242835':e.target.value==='white'?'#fff':'#eee9dd';el.style.backgroundImage=e.target.value==='checker'?'':'none';});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});reduced.addEventListener('change',()=>{stop();play.disabled=reduced.matches;});window.addEventListener('pagehide',()=>{stop();renderer.destroy();},{once:true});strip();

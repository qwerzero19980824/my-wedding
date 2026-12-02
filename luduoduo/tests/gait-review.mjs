import {CatRenderer} from '../rig-renderer.js?v=12';
import {LOCOMOTION,ASSETS,gaitAdvance} from '../action-library.mjs?v=12';
import {groundStep} from '../physics.mjs?v=12';
import {WalkCycle} from '../gait.mjs?v=12';

const width=1100,height=500,catHeight=210,duration=10.8,surface=document.createElement('canvas'),renderer=new CatRenderer(surface);
renderer.resize(width,height,1.2);const texture=await renderer.load(new URL(`../${ASSETS.walk}`,import.meta.url).href);
const current=document.querySelector('#current'),range=document.querySelector('#time'),route=document.querySelector('#route'),button=document.querySelector('#play'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
const cases={right:{from:{x:210,y:365},to:{x:890,y:365},side:1},left:{from:{x:890,y:365},to:{x:210,y:365},side:-1},diagonal:{from:{x:210,y:310},to:{x:890,y:415},side:1},vertical:{from:{x:550,y:415},to:{x:550,y:280},side:1}};
let frames=[],playing=false,last=0,raf=0;
function simulate(){
 const c=cases[route.value],rig=new WalkCycle();let p={...c.from},velocity={x:0,y:0},phase=.381,arrived=false;frames=[];
 for(let i=0;i<=duration*120;i++){
  const time=i/120,old=p;
  if(time>.6&&!arrived){const n=groundStep(p,velocity,c.to,LOCOMOTION.walk.maxSpeed,1/120);p={x:n.x,y:n.y};velocity={x:n.vx,y:n.vy};arrived=n.arrived;phase=gaitAdvance(phase,Math.hypot(p.x-old.x,p.y-old.y),catHeight,'walk');}
  const speed=Math.hypot(velocity.x,velocity.y);rig.step({phase,speed,vx:velocity.x,vy:velocity.y,walking:time>.6&&!arrived},1/120);
  frames.push({time,p:{...p},speed,arrived,gait:rig.pose(c.side)});
 }
}
function draw(time,target){
 const c=cases[route.value],f=frames[Math.min(frames.length-1,Math.round(time*120))],meta=LOCOMOTION.walk,r=meta.rects[meta.sourceFrame],scale=catHeight*meta.scale/meta.cellW;
 renderer.clear();let tile=[(r[0]+.5)/2172,(r[1]+.5)/724,(r[2]-1)/2172,(r[3]-1)/724];if(c.side<0)tile=[tile[0]+tile[2],tile[1],-tile[2],tile[3]];
 renderer.draw(texture,{x:f.p.x-r[2]*scale/2,y:f.p.y-(meta.baseline(2)-r[1])*scale,w:r[2]*scale,h:r[3]*scale},{x:0,y:0,breath:0,ear:0},{x:0,y:0,blink:0,pupil:0},{time,pet:0,startle:0,sleep:0},{sprite:true,tile,gait:f.gait});
 const ctx=target.getContext('2d');ctx.clearRect(0,0,target.width,target.height);ctx.save();ctx.scale(target.width/width,target.height/height);
 ctx.strokeStyle='#9aa18b';ctx.lineWidth=1;ctx.setLineDash([5,6]);ctx.beginPath();ctx.moveTo(c.from.x,c.from.y);ctx.lineTo(c.to.x,c.to.y);ctx.stroke();ctx.setLineDash([]);
 for(let x=100;x<=1000;x+=50){ctx.strokeStyle='#c5c7b8';ctx.beginPath();ctx.moveTo(x,460);ctx.lineTo(x,467);ctx.stroke();}
 ctx.fillStyle='#514d4220';ctx.beginPath();ctx.ellipse(f.p.x,f.p.y+2,90,6,0,0,Math.PI*2);ctx.fill();ctx.drawImage(surface,0,0,width,height);ctx.restore();return f;
}
function render(){const time=Number(range.value),f=draw(time,current);document.querySelector('#stamp').textContent=`${time.toFixed(2)} s`;document.querySelector('#status').textContent=`${f.arrived?'停步 / 收步':time<.6?'站立':'行走'} · ${f.speed.toFixed(1)} px/s · 连续步态 ${f.gait.weight.toFixed(3)} · 同一源帧 2 · 身体绘制 ${renderer.metrics.drawCalls} 次`;}
function strip(){document.querySelector('#frames').replaceChildren();const stop=frames.find(f=>f.arrived)?.time||8;for(const time of [.60,.78,(.6+stop)*.5,stop-.12,stop+.10,Math.min(duration,stop+.8)]){const f=document.createElement('figure'),canvas=document.createElement('canvas'),caption=document.createElement('figcaption'),whole=document.createElement('canvas');whole.width=1100;whole.height=500;const state=draw(time,whole);canvas.width=430;canvas.height=260;canvas.getContext('2d').drawImage(whole,Math.max(0,Math.min(670,state.p.x-215)),state.p.y-200,430,260,0,0,430,260);caption.textContent=`${time.toFixed(2)} s`;f.append(canvas,caption);document.querySelector('#frames').append(f);}render();}
function stop(){playing=false;last=0;cancelAnimationFrame(raf);button.textContent='播放';}
function tick(now){if(!playing)return;if(last)range.value=Math.min(duration,Number(range.value)+(now-last)/1000*Number(document.querySelector('#speed').value));last=now;render();if(Number(range.value)>=duration)stop();else raf=requestAnimationFrame(tick);}
button.disabled=reduced.matches;button.addEventListener('click',()=>{if(playing){stop();return;}if(Number(range.value)>=duration)range.value=0;playing=true;button.textContent='暂停';raf=requestAnimationFrame(tick);});range.addEventListener('input',()=>{stop();render();});route.addEventListener('change',()=>{stop();range.value=0;simulate();strip();});document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});reduced.addEventListener('change',()=>{stop();button.disabled=reduced.matches;});window.addEventListener('pagehide',()=>{stop();renderer.destroy();},{once:true});simulate();strip();

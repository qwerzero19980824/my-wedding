import {CatRenderer} from '../rig-renderer.js?v=12';
import {RestPlayer,REST_CLIPS} from '../rest.mjs?v=13';
import {REST_SHEET,REST_STRETCH,restSource,restBox} from '../rest-frames.mjs?v=13';
const surface=document.createElement('canvas'),renderer=new CatRenderer(surface);renderer.resize(600,250,2);
const [sheet,stretch]=await Promise.all([renderer.load(new URL(`../${REST_SHEET.file}`,import.meta.url),{regions:REST_SHEET.rects}),renderer.load(new URL(`../${REST_STRETCH.file}`,import.meta.url))]);
const select=document.querySelector('#clip'),range=document.querySelector('#time'),button=document.querySelector('#play'),current=document.querySelector('#current'),side=document.querySelector('#side'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
let playing=false,last=0,raf=0,sequence;
function configure(){const p=new RestPlayer(()=>0);p.begin('floor');if(select.value==='wake'){p.active=null;p.pose=11;p.exit();sequence={frames:p.active.frames,duration:p.active.duration};}else sequence=REST_CLIPS[select.value];range.max=sequence.duration;range.value=0;}
function draw(t,target){
 const i=Math.min(sequence.frames.length-1,Math.floor(t/sequence.duration*sequence.frames.length)),frame=sequence.frames[i],meta=restSource(frame),r=meta.rect,s=Number(side.value),b=restBox(frame,300,220,245,s);
 let tile=[(r[0]+.5)/meta.width,(r[1]+.5)/meta.height,(r[2]-1)/meta.width,(r[3]-1)/meta.height];if(s<0)tile=[tile[0]+tile[2],tile[1],-tile[2],tile[3]];
 renderer.clear();renderer.draw(frame===14?stretch:sheet.texture,b,{x:0,y:0,ear:0,breath:0},{x:0,y:0,blink:0,pupil:0},{time:t,pet:0,startle:0,sleep:0},{sprite:true,tile,region:frame===14?null:{texture:sheet.region,id:frame+1}});
 const c=target.getContext('2d');c.clearRect(0,0,target.width,target.height);c.save();c.scale(target.width/600,target.height/250);c.strokeStyle='#99a18c';c.setLineDash([4,5]);c.beginPath();c.moveTo(40,220);c.lineTo(560,220);c.stroke();c.drawImage(surface,0,0,600,250);c.restore();return frame;
}
function render(){const t=Number(range.value),frame=draw(t,current);document.querySelector('#stamp').textContent=`${t.toFixed(2)}s`;document.querySelector('#status').textContent=`源姿态 ${frame} · 一只不透明身体 · ${select.selectedOptions[0].textContent}`;}
function strip(){document.querySelector('#frames').replaceChildren();for(let i=0;i<6;i++){const t=sequence.duration*i/5,f=document.createElement('figure'),c=document.createElement('canvas'),caption=document.createElement('figcaption');c.width=600;c.height=250;draw(t,c);caption.textContent=`${t.toFixed(2)}s`;f.append(c,caption);document.querySelector('#frames').append(f);}render();}
function stop(){playing=false;last=0;cancelAnimationFrame(raf);button.textContent='播放';}
function tick(now){if(!playing)return;if(last)range.value=Math.min(sequence.duration,Number(range.value)+(now-last)/1000*Number(document.querySelector('#speed').value));last=now;render();if(Number(range.value)>=sequence.duration)stop();else raf=requestAnimationFrame(tick);}
button.disabled=reduced.matches;button.addEventListener('click',()=>{if(playing){stop();return;}if(Number(range.value)>=sequence.duration)range.value=0;playing=true;button.textContent='暂停';raf=requestAnimationFrame(tick);});
range.addEventListener('input',()=>{stop();render();});select.addEventListener('change',()=>{stop();configure();strip();});side.addEventListener('change',()=>{stop();strip();});document.querySelector('#background').addEventListener('change',e=>document.body.className=e.target.value);document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});reduced.addEventListener('change',()=>{stop();button.disabled=reduced.matches;});window.addEventListener('pagehide',()=>{stop();renderer.destroy();},{once:true});configure();strip();

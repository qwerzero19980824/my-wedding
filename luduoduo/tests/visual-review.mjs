import {CatRenderer} from '../rig-renderer.js?v=12';
import {GazeRig} from '../physics.mjs?v=12';
import {ASSETS,ACTIONS,tongueGesture,nuzzlePose} from '../action-library.mjs?v=12';
import {performancePose} from '../performance.mjs?v=11';

const surface=document.createElement('canvas');surface.width=1070;surface.height=1470;
const renderer=new CatRenderer(surface);renderer.resize(1070,1470,1);
const asset=path=>new URL(`../${path}`,import.meta.url).href;
const [portrait,closed,tongue,mouth]=await Promise.all([ASSETS.portrait,ASSETS.closed,ASSETS.tongue,ASSETS.mouth].map(path=>renderer.load(asset(path))));
renderer.closedTexture=closed;renderer.tongueTexture=tongue;renderer.mouthTexture=mouth;
const canvas=document.querySelector('#current'),ctx=canvas.getContext('2d');
const range=document.querySelector('#time'),select=document.querySelector('#clip'),play=document.querySelector('#play');
let playing=false,previous=0,raf=0;
const duration=()=>select.value==='gaze'?4:ACTIONS[select.value].duration;
const requested=new URLSearchParams(location.search).get('clip');if([...select.options].some(option=>option.value===requested))select.value=requested;range.max=duration();

function draw(time){
 const rig=new GazeRig();rig.reset({x:-.95,y:0},true);
 // Advance the real controller at a fixed cadence for reproducible scrubbing.
 if(select.value==='gaze')for(let t=0;t<time;t+=1/120)rig.step({x:.95,y:0},Math.min(1/120,time-t),true);
 if(select.value==='nuzzle')for(let t=0;t<time;t+=1/120)rig.step({x:0,y:0},Math.min(1/120,time-t),false);
 const pose={x:rig.headX.value,y:rig.headY.value,breath:0,ear:0};
 const eyes={x:rig.x.value,y:rig.y.value,blink:0,pupil:0};
 const react={time:0,pet:0,startle:0,sleep:0,tongue:0,mouth:0};
 let gesture=null;
 if(select.value==='tongue'){
  const p=tongueGesture(time/duration());react.tongue=p.extension;react.mouth=p.mouth;eyes.blink=p.blink;gesture={bow:p.bow};
 }else if(select.value==='nuzzle'){
  gesture=nuzzlePose(time/duration());eyes.blink=gesture.blink;pose.x*=1-gesture.push;pose.y*=1-gesture.push;
 }
 const performance=performancePose(select.value,time/duration());
 react.vocal=performance.vocal||0;eyes.blink=Math.max(eyes.blink,performance.blink||0);
 gesture||={};gesture.bow=(gesture.bow||0)+(performance.bow||0);gesture.tilt=(gesture.tilt||0)+(performance.tilt||0);gesture.sway=(gesture.sway||0)+(performance.sway||0);
 pose.ear+=performance.ear||0;pose.breath+=(performance.breath||0)*Math.sin(time*1.25);
 renderer.clear();renderer.draw(portrait,{x:0,y:0,w:1070,h:1470},pose,eyes,react,{gesture});
}
function face(context,x,y,w,h){context.drawImage(surface,180,110,680,580,x,y,w,h);}
function render(){
 const time=Number(range.value);draw(time);ctx.clearRect(0,0,1120,400);
 ctx.fillStyle='#8b8578';ctx.font='14px system-ui';ctx.fillText('网页尺寸 · 高 285 px',35,32);ctx.fillText('面部放大 · 检查瞳孔、唇线与舌尖',450,32);
 ctx.drawImage(surface,115,80,285*1070/1470,285);face(ctx,460,60,374,319);
 document.querySelector('#stamp').textContent=`${time.toFixed(2)} s`;
}
function strip(){
 document.querySelector('#frames').replaceChildren();
 const times=select.value==='gaze'?[0,.18,.45,.9,1.8,3.6]:select.value==='tongue'?[0,.55,1.3,2.1,2.65,3.4]:select.value==='nuzzle'?[0,.55,1.4,2.4,3.5,4.2]:[0,.15,.32,.52,.76,1].map(p=>p*duration());
 for(const time of times){
  draw(time);const figure=document.createElement('figure'),image=document.createElement('canvas');image.width=340;image.height=290;
  face(image.getContext('2d'),0,0,340,290);const caption=document.createElement('figcaption');caption.textContent=`${time.toFixed(2)} s`;
  figure.append(image,caption);document.querySelector('#frames').append(figure);
 }
 render();
}
function tick(now){
 if(!playing)return;
 if(previous)range.value=Math.min(duration(),Number(range.value)+(now-previous)/1000);
 previous=now;render();
 if(Number(range.value)>=duration()){playing=false;play.textContent='重播';previous=0;return;}
 raf=requestAnimationFrame(tick);
}
play.addEventListener('click',()=>{playing=!playing;play.textContent=playing?'暂停':'播放';previous=0;cancelAnimationFrame(raf);if(playing){if(Number(range.value)>=duration())range.value=0;raf=requestAnimationFrame(tick);}});
range.addEventListener('input',()=>{playing=false;play.textContent='播放';previous=0;cancelAnimationFrame(raf);render();});
select.addEventListener('change',()=>{range.max=duration();range.value=0;playing=false;play.textContent='播放';cancelAnimationFrame(raf);strip();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){playing=false;play.textContent='播放';previous=0;cancelAnimationFrame(raf);}});
window.addEventListener('pagehide',()=>{cancelAnimationFrame(raf);renderer.destroy();},{once:true});
strip();

import {CatRenderer} from '../rig-renderer.js?v=12';
import {POSTURES,PosturePlayer} from '../posture.mjs?v=11';
const surface=document.createElement('canvas'),renderer=new CatRenderer(surface);renderer.resize(1000,360,1);
const sheets=Object.fromEntries(await Promise.all(Object.entries(POSTURES).map(async([name,m])=>[name,await renderer.load(new URL(`../${m.file}`,import.meta.url),{regions:m.rects})])));
const portrait=await renderer.load('../library/generated/duoduo-portrait-v1.png'),walk=await renderer.load('../library/generated/duoduo-walk-v3.png');
const player=new PosturePlayer(),clip=document.querySelector('#clip'),side=document.querySelector('#side'),time=document.querySelector('#time'),current=document.querySelector('#current'),ctx=current.getContext('2d');
let playing=false,last=0,raf=0;
function draw(t){
 player.play(clip.value,Number(side.value));player.active.elapsed=Math.min(t,player.active.duration);
 const a=player.active,m=POSTURES[a.sheet],frame=player.frame,r=m.rects[frame],sheet=sheets[a.sheet];
 let tile=[(r[0]+.5)/m.width,(r[1]+.5)/m.height,(r[2]-1)/m.width,(r[3]-1)/m.height];if(a.side<0)tile=[tile[0]+tile[2],tile[1],-tile[2],tile[3]];
 renderer.clear();renderer.draw(sheet.texture,player.box(500,320,285),{x:0,y:0,breath:0,ear:0},{x:0,y:0,blink:0,pupil:0},{pet:0,startle:0,sleep:0,time:0},{sprite:true,tile,region:{texture:sheet.region,id:frame+1}});
}
function render(){draw(Number(time.value));ctx.clearRect(0,0,1000,360);ctx.drawImage(surface,0,0);ctx.strokeStyle='#b6b99f';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(150,320);ctx.lineTo(850,320);ctx.moveTo(500,302);ctx.lineTo(500,335);ctx.stroke();document.querySelector('#stamp').textContent=`${Number(time.value).toFixed(2)}s · ${player.frame+1}/8`;}
function endpoints(){
 const s=Number(side.value),name=clip.value,items=name==='turn'?[['walk',s],['turn',s,0],['turn',s,7],['walk',-s]]:name==='sit'?[['walk',s],['rise',s,7],['rise',s,0],['portrait',1]]:[['portrait',1],['rise',s,0],['rise',s,7],['walk',s]];
 const target=document.querySelector('#endpoints'),c=target.getContext('2d'),pose={x:0,y:0,breath:0,ear:0},eyes={x:0,y:0,blink:0,pupil:0},react={pet:0,startle:0,sleep:0,time:0},h=240,floor=300;
 renderer.resize(1200,360,1);renderer.clear();
 items.forEach(([kind,direction,frame],index)=>{
  const x=150+index*300;
  if(kind==='portrait')renderer.draw(portrait,{x:x-h*1070/1470/2,y:floor-h*.96,w:h*1070/1470,h},pose,eyes,react,{photo:true});
  else if(kind==='walk'){
   const scale=h*1.15/543,box={x:x-527*scale/2,y:floor-272*scale,w:527*scale,h:285*scale};let tile=[1094.5/2172,32.5/724,526/2172,284/724];if(direction<0)tile=[tile[0]+tile[2],tile[1],-tile[2],tile[3]];
   renderer.draw(walk,box,pose,eyes,react,{sprite:true,tile,gait:{phase:0,x:direction,y:0,standing:true}});
  }else{
   const p=new PosturePlayer();p.play(kind,direction);p.active.elapsed=(frame+.1)/8*p.active.duration;const m=POSTURES[kind],r=m.rects[frame],sheet=sheets[kind];let tile=[(r[0]+.5)/m.width,(r[1]+.5)/m.height,(r[2]-1)/m.width,(r[3]-1)/m.height];if(direction<0)tile=[tile[0]+tile[2],tile[1],-tile[2],tile[3]];
   renderer.draw(sheet.texture,p.box(x,floor,h),pose,eyes,react,{sprite:true,tile,region:{texture:sheet.region,id:frame+1}});
  }
 });
 c.clearRect(0,0,1200,360);c.drawImage(surface,0,0);c.strokeStyle='#b6b99f';c.beginPath();c.moveTo(0,floor);c.lineTo(1200,floor);c.stroke();c.fillStyle='#676453';c.font='14px system-ui';c.textAlign='center';['前一常规姿态','过渡首帧','过渡尾帧','后一常规姿态'].forEach((text,i)=>c.fillText(text,150+i*300,340));renderer.resize(1000,360,1);
}
function strip(){
 player.play(clip.value,Number(side.value));time.max=player.active.duration;time.value=0;document.querySelector('#frames').replaceChildren();
 for(let i=0;i<8;i++){
  draw((i+.1)/8*Number(time.max));const f=document.createElement('figure'),c=document.createElement('canvas');c.width=440;c.height=340;
  c.getContext('2d').drawImage(surface,280,0,440,340,0,0,440,340);const caption=document.createElement('figcaption');caption.textContent=`${i+1} · ${(i/8*Number(time.max)).toFixed(2)}s`;f.append(c,caption);document.querySelector('#frames').append(f);
 }
 render();endpoints();
}
function tick(now){if(!playing)return;if(last)time.value=Math.min(Number(time.max),Number(time.value)+(now-last)/1000);last=now;render();if(Number(time.value)>=Number(time.max)){playing=false;document.querySelector('#play').textContent='重播';last=0;return;}raf=requestAnimationFrame(tick);}
document.querySelector('#play').addEventListener('click',()=>{playing=!playing;last=0;cancelAnimationFrame(raf);document.querySelector('#play').textContent=playing?'暂停':'播放';if(playing){if(Number(time.value)>=Number(time.max))time.value=0;raf=requestAnimationFrame(tick);}});
for(const e of [clip,side])e.addEventListener('change',()=>{playing=false;cancelAnimationFrame(raf);strip();});
time.addEventListener('input',()=>{playing=false;cancelAnimationFrame(raf);render();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){playing=false;last=0;cancelAnimationFrame(raf);}});
window.addEventListener('pagehide',()=>{cancelAnimationFrame(raf);renderer.destroy();},{once:true});
document.querySelector('#ready').textContent=`已加载两组各 8 帧，独立区域 ${Object.values(sheets).map(s=>s.counts.length).join(' / ')}；原图 alpha 未修改。`;
strip();

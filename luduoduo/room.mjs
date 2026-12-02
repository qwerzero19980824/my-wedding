// Room time, daily preferences and furniture visits share the cat simulation clock.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
export const FURNITURE=Object.freeze({
 nest:{name:'猫窝',verb:'回猫窝',description:'趴下打个哈欠，再蜷起来睡',crop:[0,0,650,595],stay:48},
 tree:{name:'猫爬架',verb:'爬猫爬架',description:'跳上平台，趴着观察，伸伸爪',crop:[650,0,604,595],stay:30},
 bed:{name:'人的床',verb:'去床上',description:'趴在被子上，伸展后慢慢休息',crop:[0,595,700,659],stay:54},
 wardrobe:{name:'衣柜',verb:'探索衣柜',description:'走进打开的下层，闻闻衣物',crop:[700,595,554,659],stay:17}
});
export function dailyRhythm(minutes){
 const hour=((minutes/60)%24+24)%24;
 if(hour<5||hour>=23)return {key:'night',label:'夜深了',note:'多多更愿意回软垫休息，叫它仍会回应。',activity:.22,rest:true};
 if(hour<8)return {key:'dawn',label:'清晨',note:'多多醒来巡一巡，也想追追玩具。',activity:1,rest:false};
 if(hour<11)return {key:'morning',label:'上午',note:'找个高处看看，再探索一下房间。',activity:.72,rest:false};
 if(hour<16)return {key:'afternoon',label:'午后',note:'多多想找个柔软的地方打个盹。',activity:.28,rest:true};
 if(hour<21)return {key:'evening',label:'傍晚',note:'多多精神起来了，愿意走动和陪你玩。',activity:1,rest:false};
 return {key:'late',label:'晚间',note:'先整理一下自己，再找个地方慢慢安静下来。',activity:.48,rest:true};
}
export class RoomClock {
 constructor(minutes=Date.now()/60000){this.minutes=((minutes%1440)+1440)%1440;this.mode='natural';this.day=0;}
 set(minutes,mode='manual'){if(!Number.isFinite(minutes))return;this.minutes=((minutes%1440)+1440)%1440;this.mode=mode;}
 step(dt){if(this.mode==='manual')return;const next=this.minutes+Math.max(0,dt)*(this.mode==='preview'?6:1/60);this.day+=Math.floor(next/1440);this.minutes=next%1440;}
 get rhythm(){return dailyRhythm(this.minutes);}
 get light(){const h=this.minutes/60;return smooth((h-5.5)/2)*(1-smooth((h-17)/2.5));}
 get label(){return `${String(Math.floor(this.minutes/60)).padStart(2,'0')}:${String(Math.floor(this.minutes%60)).padStart(2,'0')}`;}
 snapshot(){return {minutes:this.minutes,mode:this.mode,day:this.day,light:this.light,label:this.label,rhythm:this.rhythm};}
}

// No timers, DOM or cat mutation. The coordinator performs navigation and actions.
export class RoomRoutine {
 constructor(){this.visit=null;this.nextAt=14;this.previous=null;}
 defer(now,delay=22){this.nextAt=now+delay;}
 choose(now,rhythm,energy,enabled=true){
  if(!enabled||this.visit||now<this.nextAt)return null;
  const choices=rhythm.rest||energy<.3?['nest','bed']:rhythm.key==='morning'?['tree','wardrobe','bed']:['tree','wardrobe','nest'];
  const id=choices.find(id=>id!==this.previous)||choices[0];this.nextAt=now+45;return id;
 }
 begin(id,now,origin='user'){if(!FURNITURE[id])return false;this.visit={id,phase:'approach',elapsed:0,origin,step:0};this.previous=id;this.defer(now,45);return true;}
 enter(phase){if(this.visit){this.visit.phase=phase;this.visit.elapsed=0;}}
 tick(dt){if(this.visit)this.visit.elapsed+=dt;}
 cancel(now){this.visit=null;this.defer(now);}
 snapshot(){return this.visit?{...this.visit}:null;}
}

export function transferPose(from,to,progress,arc=0){
 const t=clamp(progress),e=smooth(t);return {x:from.x+(to.x-from.x)*e,y:from.y+(to.y-from.y)*e-Math.sin(Math.PI*t)*arc};
}

export function furnitureFootprints(layout,padding=12){
 return Object.values(layout).map(({id,rect:r})=>({left:r.x+r.w*(id==='tree'?.10:.08)-padding,right:r.x+r.w*.92+padding,top:r.y+r.h*(id==='bed'?.65:.78)-padding,bottom:r.y+r.h*.90+padding}));
}
export function roomRoute(from,to,layout,space){
 const blocks=furnitureFootprints(layout,8),cell=24;
 const clear=p=>p.x>=35&&p.x<=space.width-35&&p.y>=space.minFloor&&p.y<=space.height-26&&!blocks.some(b=>p.x>b.left&&p.x<b.right&&p.y>b.top&&p.y<b.bottom)&&!(space.obstacles||[]).some(b=>p.x+space.catWidth*.45>b.left&&p.x-space.catWidth*.45<b.right&&p.y>b.top&&p.y-space.catHeight*.85<b.bottom);
 const line=(a,b)=>{let escaped=clear(a);for(let i=1;i<=24;i++){const p={x:a.x+(b.x-a.x)*i/24,y:a.y+(b.y-a.y)*i/24},ok=clear(p);if(escaped&&!ok)return false;escaped ||= ok;}return escaped;};
 let target={...to};if(!clear(target)){
  let best=null,score=Infinity;for(let y=space.minFloor;y<space.height-26;y+=cell)for(let x=35;x<space.width-35;x+=cell){const p={x,y},d=Math.hypot(x-to.x,y-to.y);if(d<score&&clear(p)){best=p;score=d;}}
  if(!best)return [];target={...to,...best};
 }
 if(line(from,target))return [target];
 // Visibility graph around expanded furniture and UI rectangles.
 const nodes=[from,target];for(const b of [...blocks,...(space.obstacles||[]).map(b=>({left:b.left-space.catWidth*.45,right:b.right+space.catWidth*.45,top:b.top,bottom:b.bottom+space.catHeight*.85}))]){
  for(const p of [{x:b.left-3,y:b.top-3},{x:b.right+3,y:b.top-3},{x:b.left-3,y:b.bottom+3},{x:b.right+3,y:b.bottom+3}])if(clear(p))nodes.push(p);
 }
 const costs=nodes.map(()=>Infinity),previous=[],seen=new Set();costs[0]=0;
 while(seen.size<nodes.length){let n=-1;for(let i=0;i<nodes.length;i++)if(!seen.has(i)&&(n<0||costs[i]<costs[n]))n=i;if(n<0||!Number.isFinite(costs[n]))break;if(n===1){const route=[];for(let k=1;k!==0;k=previous[k])route.unshift(nodes[k]);return route;}seen.add(n);
  for(let j=1;j<nodes.length;j++)if(!seen.has(j)&&line(nodes[n],nodes[j])){const c=costs[n]+Math.hypot(nodes[n].x-nodes[j].x,nodes[n].y-nodes[j].y);if(c<costs[j]){costs[j]=c;previous[j]=n;}}
 }
 return []; // An inaccessible point must not make the cat walk through furniture.
}

// Furniture bounds, usable surfaces and floor approaches derive from the same layout.
export function roomLayout(width,height,panelTop=null){
 const mobile=width<=800,left=mobile?8:28,right=mobile?width-8:width-Math.min(310,width*.23),span=right-left;
 const bottom=mobile?Math.min(height-200,panelTop===null?height*.68:panelTop-30):height-60;
 const top=mobile?178:205,depth=Math.max(160,bottom-top);
 const unit=Math.min(span,mobile?depth*1.9:depth*2.65,mobile?Infinity:1100);
 const definitions=mobile?{
  bed:{cx:.25,fy:.43,w:.49},wardrobe:{cx:.78,fy:.40,w:.43},tree:{cx:.73,fy:.88,w:.43},nest:{cx:.23,fy:1,w:.43}
 }:{
  bed:{cx:.22,fy:.54,w:.43},wardrobe:{cx:.82,fy:.40,w:.29},tree:{cx:.57,fy:.69,w:.28},nest:{cx:.19,fy:1,w:.25}
 };
 return Object.fromEntries(Object.entries(definitions).map(([id,d])=>{
  const w=unit*d.w,x=left+span*d.cx-w/2,y=top+depth*d.fy-w*.88;
  const rect={x,y,w,h:w},surface={
   nest:{x:x+w*.51,y:y+w*.70},bed:{x:x+w*.54,y:y+w*.62},
   tree:{x:x+w*.64,y:y+w*.21},wardrobe:{x:x+w*.51,y:y+w*.79}
  }[id];
  const approach={x:surface.x+(id==='tree'?-w*.20:0),y:Math.min(bottom,y+w*.94+12)};
  const steps=id==='tree'?[{x:x+w*.28,y:y+w*.57},surface]:[surface];
  return [id,{id,rect,surface,approach,steps,ground:y+w*.90}];
 }));
}

export class RoomView {
 constructor(root){
  this.root=root;this.front=document.querySelector('#room-front');this.elements=new Map();this.layout={};this.lastMinute=-1;
  for(const [id,meta]of Object.entries(FURNITURE)){
   const el=document.createElement('button');el.type='button';el.className=`furniture furniture-${id}`;el.dataset.furniture=id;el.setAttribute('aria-label',`${meta.verb}：${meta.description}`);
   el.innerHTML=`<span class="furniture-art" aria-hidden="true"></span><span class="furniture-caption">${meta.name}<small>${meta.description}</small></span>`;
   root.append(el);this.elements.set(id,el);
  }
 }
 resize(w,h,panelTop){
  this.layout=roomLayout(w,h,panelTop);for(const [id,{rect:r}]of Object.entries(this.layout)){
   Object.assign(this.elements.get(id).style,{left:`${r.x}px`,top:`${r.y}px`,width:`${r.w}px`,height:`${r.h}px`});this.spriteStyle(this.elements.get(id).querySelector('.furniture-art'),id,r);
  }
 }
 spriteStyle(el,id,r){const [x,y,w,h]=FURNITURE[id].crop;el.style.backgroundSize=`${1254*r.w/w}px ${1254*r.h/h}px`;el.style.backgroundPosition=`${-x*r.w/w}px ${-y*r.h/h}px`;}
 update(clock,visit){
  const minute=Math.floor(clock.minutes);if(minute!==this.lastMinute){
   this.lastMinute=minute;const light=clock.light;
   document.documentElement.style.setProperty('--daylight',light.toFixed(3));
   const palette=(day,night)=>`rgb(${day.map((v,i)=>Math.round(v*light+night[i]*(1-light))).join(' ')})`;
   document.documentElement.style.setProperty('--room-wall',palette([241,235,223],[35,42,60]));
   document.documentElement.style.setProperty('--room-floor',palette([221,206,184],[58,57,64]));
   document.documentElement.style.setProperty('--ink',palette([80,75,62],[231,225,213]));
   document.documentElement.style.setProperty('--muted',palette([128,119,101],[184,183,185]));
   document.documentElement.style.setProperty('--panel-bg',palette([248,245,238],[43,49,63]));
   const output=document.querySelector('#room-time');output.textContent=clock.label;
   const slider=document.querySelector('#time-slider');if(document.activeElement!==slider)slider.value=String(minute);slider.setAttribute('aria-valuetext',`${clock.label}，${clock.rhythm.label}`);
   document.querySelector('#rhythm-label').textContent=`${clock.rhythm.label} · ${clock.mode==='preview'?'一天 / 4 分钟':clock.mode==='manual'?'时间已停住':'自然流逝'}`;
   document.querySelector('#rhythm-note').textContent=clock.rhythm.note;
   document.querySelectorAll('[data-time-mode]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.timeMode===clock.mode)));
   document.querySelectorAll('[data-hour]').forEach(el=>el.setAttribute('aria-pressed',String((el.dataset.hour==='9')===(clock.light>=.5))));
  }
  const key=`${visit?.id||''}/${visit?.phase||''}`;
  if(this.lastVisit===key)return;this.lastVisit=key;
  this.root.dataset.visit=visit?.id||'';
  for(const [id,el]of this.elements)el.setAttribute('aria-pressed',String(id===visit?.id));
  // The basket's near rim and wardrobe sides occlude the cat at the same coordinates.
  const id=visit?.id,r=id&&this.layout[id]?.rect;
  this.front.hidden=!r||!['nest','wardrobe'].includes(id)||visit.phase==='approach';
  if(!this.front.hidden){this.front.className=`furniture-occlusion ${id}`;this.spriteStyle(this.front,id,r);Object.assign(this.front.style,{left:`${r.x}px`,top:`${r.y}px`,width:`${r.w}px`,height:`${r.h}px`});}
 }
 invalidate(){this.lastMinute=-1;this.lastVisit=null;}
}

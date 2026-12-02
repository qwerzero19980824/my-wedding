// Autonomous intent uses the same simulation clock as movement/actions. No timers,
// audio, DOM or rendering here; direct input always replaces a pending greeting.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const between=(a,b,random)=>a+(b-a)*random();

export function clearGround(point,space){
 const {width,height,catWidth,catHeight,minFloor,obstacles=[]}=space;
 if(point.x<catWidth/2+12||point.x>width-catWidth/2-12||point.y<minFloor||point.y>height-24)return false;
 return !obstacles.some(r=>point.x+catWidth/2+10>r.left&&point.x-catWidth/2-10<r.right&&point.y+12>r.top&&point.y-catHeight-10<r.bottom);
}

export function clearPath(from,to,space){
 // A cat already underneath a control may leave it. Never route back into it.
 let escaped=clearGround(from,space);
 for(let i=1;i<=16;i++){
  const p={x:from.x+(to.x-from.x)*i/16,y:from.y+(to.y-from.y)*i/16};
  const clear=clearGround(p,space);
  if(escaped&&!clear)return false;
  escaped ||= clear;
 }
 return escaped;
}

export function roamTarget(position,space,previous=null,random=Math.random){
 const margin=space.catWidth/2+12,span=space.width-2*margin;
 if(span<35)return null;
 const minimum=Math.min(150,Math.max(35,span*.22));
 const candidates=[];
 for(let i=0;i<64;i++){
  const p={x:between(margin,space.width-margin,random),y:between(space.minFloor,space.height-24,random)};
  const dx=p.x-position.x,dy=p.y-position.y,distance=Math.hypot(dx,dy);
  // Current footage is side-on. Favor lateral routes over sliding backwards
  // up the screen, and avoid an immediate return to the last stopping place.
  if(distance<minimum||Math.abs(dy)>Math.abs(dx)*.55+18||!clearPath(position,p,space))continue;
  if(previous&&Math.hypot(p.x-previous.x,p.y-previous.y)<minimum*.6)continue;
  candidates.push(p);
 }
 return candidates.length?candidates[Math.floor(random()*candidates.length)]:null;
}

export function recallTarget(space,point=null){
 // A stable open landing area near the viewer, rather than the button itself.
 const desired=point||{x:space.width*(space.width<800?.5:.45),y:space.height*(space.width<800?.50:.77)};
 if(clearGround(desired,space))return {...desired};
 const candidates=[];
 for(let y=space.minFloor;y<=space.height-24;y+=16)for(let x=space.catWidth/2+12;x<space.width-space.catWidth/2-12;x+=16){
  if(clearGround({x,y},space))candidates.push({x,y});
 }
 candidates.sort((a,b)=>Math.hypot(a.x-desired.x,a.y-desired.y)-Math.hypot(b.x-desired.x,b.y-desired.y));
 return candidates[0]||{x:clamp(desired.x,space.catWidth/2+12,space.width-space.catWidth/2-12),y:clamp(desired.y,space.minFloor,space.height-24)};
}

export class CompanionBehavior {
 constructor(random=Math.random){this.random=random;this.enabled=true;this.phase='rest';this.nextMove=1.2;this.reactionAt=null;this.observeAt=null;this.previous=null;this.trips=0;this.nextRestTrip=3;}
 interact(now,delay=12){this.phase='attending';this.reactionAt=null;this.observeAt=null;this.nextMove=now+delay;}
 depart(kind){this.phase=kind;this.reactionAt=null;this.observeAt=null;}
 arrive(kind,now,from){
  if(kind==='roam'){
   this.previous=from;this.trips++;this.phase='watching';this.nextMove=now+between(3,5.5,this.random);
   if(this.trips>=this.nextRestTrip){this.observeAt=now+3.2;this.nextRestTrip=this.trips+3+Math.floor(this.random()*3);}
  }
  else if(kind==='recall'){this.phase='settling';this.reactionAt=now+.75;this.nextMove=Infinity;}
  else this.interact(now);
 }
 toggle(enabled,now){this.enabled=enabled;if(!['recall','settling','greeting'].includes(this.phase))this.interact(now,enabled?1.2:12);}
 step(now,{available,position,space}){
  if(!available)return null;
  if(this.reactionAt!==null&&now>=this.reactionAt){this.reactionAt=null;this.phase='greeting';this.nextMove=now+15;return {type:'greet',action:'nuzzle'};}
  if(this.enabled&&this.observeAt!==null&&now>=this.observeAt){this.observeAt=null;this.phase='resting';this.nextMove=now+12;return {type:'observe'};}
  if(!this.enabled||now<this.nextMove)return null;
  const target=roamTarget(position,space,this.previous,this.random);
  if(!target){this.nextMove=now+3;return null;}
  this.depart('roam');return {type:'walk',target};
 }
 snapshot(now){return {enabled:this.enabled,phase:this.phase,trips:this.trips,nextMoveIn:Number.isFinite(this.nextMove)?Math.max(0,this.nextMove-now):null,pendingGreeting:this.reactionAt!==null};}
}

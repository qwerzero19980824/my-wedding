// Resting has one body owner and the same simulation clock as navigation.
// Source frame registration is measured separately; this controller owns no DOM,
// timers, sound or rendering, and can be frozen by simply not calling step().
export const REST_CLIPS=Object.freeze({
 lower:{frames:[0,1,2,3],duration:1.9},
 yawn:{frames:[3,4,5,6,5,7,3],duration:4.8},
 curl:{frames:[3,8,9,10,11],duration:3.1},
 stretch:{frames:[3,12,13,14,13,12,3],duration:4.6},
 inspect:{frames:[3,8,9,8,3],duration:3.3}
});
export const REST_PROFILES=Object.freeze({
 nest:{label:'猫窝',program:['yawn','curl'],delay:2.8},
 bed:{label:'床上',program:['stretch','yawn','curl'],delay:3.8},
 tree:{label:'高台',program:['inspect','stretch','inspect'],delay:5.2},
 floor:{label:'客厅',program:['stretch','inspect','yawn'],delay:4.0}
});
const edges=new Map();
for(const clip of Object.values(REST_CLIPS))for(let i=1;i<clip.frames.length;i++){
 const a=clip.frames[i-1],b=clip.frames[i];
 if(!edges.has(a))edges.set(a,new Set());if(!edges.has(b))edges.set(b,new Set());
 edges.get(a).add(b);edges.get(b).add(a);
}
function pathTo(from,to){
 const queue=[[from]],seen=new Set([from]);
 while(queue.length){const path=queue.shift(),last=path.at(-1);if(last===to)return path;
  for(const next of edges.get(last)||[])if(!seen.has(next)){seen.add(next);queue.push([...path,next]);}
 }
 throw new Error(`Unregistered rest transition ${from} → ${to}`);
}
export class RestPlayer {
 constructor(random=Math.random){this.random=random;this.clear();}
 clear(){this.context=null;this.active=null;this.pose=0;this.total=0;this.nextAt=Infinity;this.requested=null;this.leaving=false;this.attentive=0;this.program=[];this.previous=null;this.static=false;}
 begin(context='floor',{side=1,still=false,restful=false,autoResume=true}={}){
  this.clear();this.context=REST_PROFILES[context]?context:'floor';this.side=side<0?-1:1;this.static=still;
  this.program=[...REST_PROFILES[this.context].program];
  this.stay=this.context==='floor'&&autoResume?(restful?30:19)+this.random()*7:Infinity;
  if(still)this.pose=['nest','bed'].includes(context)?11:3;
  else this.play('lower');
 }
 get visible(){return this.context!==null;}
 get frame(){if(!this.active)return this.pose;const a=this.active;return a.frames[Math.min(a.frames.length-1,Math.floor(a.elapsed/a.duration*a.frames.length))];}
 get sleeping(){return this.frame===11&&!this.active;}
 get state(){
  if(this.leaving)return 'rest-wake';
  return {lower:'rest-lie',yawn:'rest-yawn',curl:'rest-curl',stretch:'rest-stretch',wake:'rest-awake',inspect:'rest-look'}[this.active?.name]||(this.sleeping?'rest-sleep':'rest-loaf');
 }
 play(name){const clip=REST_CLIPS[name];if(!clip)return false;this.active={name,frames:[...clip.frames],duration:clip.duration,elapsed:0};this.previous=name;return true;}
 transition(to,name){
  const frames=pathTo(this.frame,to);this.active={name,frames,duration:Math.max(.32,(frames.length-1)*.34+.22),elapsed:0};
 }
 exit(){
  if(!this.visible||this.leaving)return;
  this.requested=null;this.leaving=true;
  if(this.static){this.clear();return true;}
  else this.transition(0,'exit');
 }
 wake(){
  if(!this.visible)return;
  this.leaving=false;
  this.attentive=12;this.nextAt=this.total+12;this.requested=null;
  if(this.context==='floor'&&Number.isFinite(this.stay))this.stay=this.total+24;
  if(this.static){this.pose=3;return;}
  // Close the mouth/return paws or uncurl from the currently visible frame.
  // Repeated stroking must not restart this transition forever.
  if(this.active?.name!=='wake'&&(this.frame!==3||this.active))this.transition(3,'wake');
 }
 perform(name){
  const clip={loaf:'inspect',doze:'curl',sleep:'curl',settle:'stretch'}[name]||name;
  if(!REST_CLIPS[clip]||!this.visible||this.leaving)return false;
  this.attentive=0;this.requested=clip;
  if(this.context==='floor'&&Number.isFinite(this.stay))this.stay=this.total+26;
  if(this.static){this.pose=clip==='curl'?11:3;this.requested=null;return true;}
  if(!this.active&&this.pose===3){this.requested=null;this.play(clip);}
  else if(this.active?.name!=='lower')this.transition(3,'wake');
  return true;
 }
 step(dt,{attending=false}={}){
  if(!this.visible||this.static||dt<=0)return null;
  this.total+=dt;this.attentive=Math.max(0,this.attentive-dt);if(attending)this.attentive=Math.max(this.attentive,2);
  if(this.active){
   this.active.elapsed+=dt;
   if(this.active.elapsed<this.active.duration)return null;
   const finished=this.active;this.pose=finished.frames.at(-1);this.active=null;
   if(finished.name==='exit'){const context=this.context;this.clear();return {type:'exit',context};}
   this.nextAt=this.total+REST_PROFILES[this.context].delay+this.random()*2.5;
   if(this.requested&&this.pose===3){const next=this.requested;this.requested=null;this.play(next);}
   return {type:'clip',name:finished.name};
  }
  if(this.context==='floor'&&this.total>this.stay&&!attending&&!this.attentive){this.exit();return null;}
  if(this.attentive||this.total<this.nextAt||this.pose===11)return null;
  let next=this.program.shift();
  while(next===this.previous)next=this.program.shift();
  if(!next){
   const choices=this.context==='tree'?['inspect','stretch']:['inspect','yawn','stretch'];
   const pool=choices.filter(name=>name!==this.previous);next=pool[Math.floor(this.random()*pool.length)];
  }
  this.play(next);return null;
 }
 snapshot(){return this.visible?{context:this.context,frame:this.frame,state:this.state,clip:this.active?.name||null,progress:this.active?Math.min(1,this.active.elapsed/this.active.duration):null,sleeping:this.sleeping,leaving:this.leaving,total:this.total,side:this.side,static:this.static}:null;}
}

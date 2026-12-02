import {Axis,GazeRig,CLIPS,clamp,mix,gazeTarget,blinkEnvelope,groundStep} from './physics.mjs?v=12';
import {CatRenderer} from './rig-renderer.js?v=14';
import {WalkCycle} from './gait.mjs?v=12';
import {bodyView,legacyFrame,jumpPose,sideMuzzle} from './appearance.mjs?v=13';
import {ASSETS,ACTIONS,LOCOMOTION,ActionDirector,nuzzlePose,tongueGesture,chooseIdle,IDLE_ACTIONS,gaitAdvance} from './action-library.mjs?v=14';
import {RestPlayer,REST_PROFILES} from './rest.mjs?v=13';
import {REST_SHEET,REST_STRETCH,restSource,restBox} from './rest-frames.mjs?v=13';

import {performancePose} from './performance.mjs?v=11';
import {VoiceEngine} from './voice-engine.mjs?v=7';
import {VOICE_EVENT} from './media-store.mjs?v=7';
import {CompanionBehavior,recallTarget} from './behavior.mjs?v=13';
import {Temperament,HuntSequence} from './temperament.mjs?v=9';
import {POSTURES,PosturePlayer} from './posture.mjs?v=11';
import {RoomClock,RoomRoutine,RoomView,FURNITURE,transferPose,roomRoute} from './room.mjs?v=13';

const MOODS={
 'rest-lie':['多多慢慢趴下来','先把爪子收好。','先放低前身，再把后腿收进来。'],
 'rest-loaf':['多多趴着陪你','这样也能看着你。','轻摸它会回应；点地面，它会先起身再过来。'],
 'rest-look':['多多趴着低头看看','下面有什么？','趴稳后低头看看，再慢慢抬起头。'],
 'rest-yawn':['多多趴着打哈欠','有一点困了。','哈欠慢慢张开、合上，再回到趴卧。'],
 'rest-stretch':['多多伸了个懒腰','爪子伸远一点。','前爪向前伸展，胸口放低，再慢慢收回来。'],
 'rest-curl':['多多把自己蜷起来','找个舒服的位置。','头慢慢靠近爪子，尾巴收在身边。'],
 'rest-sleep':['多多蜷着睡着了','陪我安静一会儿。','轻轻摸摸会醒来；点地面，它会起身过来。'],
 'rest-wake':['多多准备起身','伸展一下，这就来。','先抬头、展开身体，再站起来。'],
 'rest-awake':['多多慢慢醒过来','抬起头，看看你的手。','轻轻摸摸，多多会展开身体，继续趴着陪你。'],
 idle:['多多在看着你','多多，过来呀。','轻点网页空地，多多会走过去。手停一会儿，多多才慢慢看向你。'],
 happy:['多多舒服地眯起眼','嗯，就是这里。','轻轻抚摸额头，多多会低头、闭眼，再慢慢睁开。'],
 alert:['多多耳朵动了动','刚才是什么？','动作放慢一点，多多会重新安心。'],
 curious:['多多好奇地闻一闻','再靠近一点。','多多发现你的手靠近鼻尖，正在闻一闻。'],
 play:['多多盯住了玩具','多多认真起来了。','晃动羽毛，或把毛球滚远一点，多多会追过去。'],
 walk:['多多慢慢走过来','等我一下。','步子跟随地面距离，临近目标时会慢下来。'],
 standing:['多多停下看看','这里也要闻一闻。','多多歇一小会儿，还会继续逛。把手放在身上，它会停下来陪你。'],
 notice:['多多注意到你了','看见你的手了。','多多先注意点击的位置，再转身走过去。'],
 rising:['多多站起身','这就过来。','前爪承重，后腿站起，再迈出脚步。'],
 sitting:['多多慢慢坐下','就在这里陪你。','先停稳脚步，再降低重心坐好。'],
 turning:['多多转过身','换个方向。','先收住脚步，再挪动爪子转身。'],
 sniff:['多多凑近闻闻','让我认识一下你的手。','多多轻轻探头，闻一闻，再放松下来。'],
 greet:['多多安心地眨眨眼','我在这里。','多多慢慢眯起眼回应你，然后安静地陪一会儿。'],
 catch:['多多低头试探毛球','先闻一闻。','多多走近后慢慢伏低，够到毛球才会叼起它。'],
 roomjump:['多多轻轻跳上去','上去看看。','先压低身体，再分段跳到稳稳的平台上。'],
 run:['多多跑起来了','再陪多多跑一会儿。','随时再点一处空地改变方向；双击地面也可以奔跑。'],
 arrive:['多多来到你身边','我过来啦。','先收住脚步，再坐好。现在可以摸摸多多的头。'],
 jump:['多多轻轻一跃','抓到啦。','起跳、腾空和落地后，多多会重新坐稳。'],
 nuzzle:['多多蹭蹭你','把脸颊靠过来。','先探探头，再侧脸蹭蹭你的手，最后慢慢坐稳。'],
 tongue:['多多吐吐舌头','诶，忘记收回去了。','小舌头探出来，停一会儿，再慢慢收回去。'],
 meow:['多多轻轻喵了一声','喵，听见了吗？','张开小嘴叫你一声，再慢慢合上。可以在动作库换成多多自己的录音。'],
 mouth:['多多张张嘴','想说点什么呢。','轻轻张开，再合上。这次没有声音。'],
 yawn:['多多打了个哈欠','有一点困啦。','眯起眼、慢慢张嘴，再把下巴收回来。'],
 glance:['多多看看四周','那边有什么？','多多安静地转头看看，过一会儿就看回来。'],
 doze:['多多有点困了','眯一小会儿。','慢慢合眼，轻轻点头，再醒过来。'],
 settle:['多多换个坐姿','这样舒服一点。','重心挪一挪，抖抖肩，再坐好。'],
 ear:['多多听听动静','好像有声音。','耳朵转一转，尾巴轻轻动一下。'],
 pounce:['多多扑向红点','刚刚就在这里！','让激光点停一会儿，多多会低下身，扑过去看看。'],
 paw:['多多伸爪试探','让我碰一下。','多多先看看，再伸出爪子。'],
 groom:['多多舔舔爪子','整理一下自己。','给多多一点时间，清理完就继续陪你。'],
 sleep:['多多坐着打盹','嘘，轻一点。','多多慢慢合上眼；轻点头部就能唤醒。'],
 hidden:['多多回窝休息','待会儿再见。','点一下“显示”，多多就回来。'],
 paused:['多多暂停休息','把这一刻留下。','点击“继续”，目光、脚步和道具一起恢复。']
};
const isControl=target=>target instanceof Element&&Boolean(target.closest('button,a,input,select,textarea,summary,details,.panel,.masthead,.heading,[data-ui]'));

export class DuoDuo {
 constructor(stage){
  this.stage=stage;this.canvas=stage.querySelector('#cat');this.overlay=stage.querySelector('#props');this.ctx=this.overlay.getContext('2d');this.shadow=stage.querySelector('.shadow');
  this.renderer=new CatRenderer(this.canvas);this.voice=new VoiceEngine();this.events=new AbortController();this.hitElement=stage.querySelector('#cat-hit');
  this.ready=false;this.destroyed=false;this.paused=false;this.hidden=false;this.contextLost=false;
  this.tool='hand';this.state='idle';this.age=0;this.time=0;
  this.behavior=new CompanionBehavior();this.navigationFrom=null;this.spaceDirty=true;
  this.rest=new RestPlayer();this.restIntent=null;this.pendingRestStart=null;
  const local=new Date();this.clock=new RoomClock(local.getHours()*60+local.getMinutes()+local.getSeconds()/60);this.room=new RoomRoutine();this.roomView=new RoomView(document.querySelector('#room-furniture'));this.roomTransfer=null;this.afterRoom=null;this.roomWaypoints=[];this.lastRhythm=this.clock.rhythm.key;
  this.temperament=new Temperament();this.hunt=new HuntSequence();this.posture=new PosturePlayer();this.bodyPose='front';this.navigationCue=null;this.pendingAction=null;this.previousGreeting=null;this.crouch=new Axis();
  this.portraitHeight=new Axis(260);this.spriteBlend=new Axis();this.facing=new Axis(1);this.tongueBlend=new Axis();
  this.director=new ActionDirector();this.history=[];this.pendingNavigation=null;this.lastBodyTap=null;this.lastGroundTap=null;this.nuzzleSign=1;this.lookMode=false;this.hoverSince=null;this.hoverTimer=0;this.hoverBlocked=false;this.suppressDoubleUntil=0;this.lastInteraction=0;this.previousIdle=null;this.idleSign=1;
  this.gazeRig=new GazeRig();this.gazeX=this.gazeRig.x;this.gazeY=this.gazeRig.y;this.headX=this.gazeRig.headX;this.headY=this.gazeRig.headY;this.affection=new Axis();this.lid=new Axis();
  this.pointer={x:0,y:0,active:false,lastTime:0};this.eyeTarget={x:0,y:0};this.attention={x:0,y:0};this.nextLook=.25;this.lastLook=0;this.lastPointerMove=-5;
  this.petStrength=0;this.startle=0;this.drag=null;this.destination=null;this.route=[];this.velocity={x:0,y:0};this.forceRun=false;this.stride=0;this.walkCycle=new WalkCycle();this.postureWait=null;
  this.jumpV=0;this.jumpOffset=0;this.landing=0;this.nextBlink=3.2;this.blinkStart=-10;this.nextEar=4;this.earStart=-10;this.nextIdle=18;this.lastPounce=-10;this.lastStartle=-10;this.lastTouchTime=-10;
  this.ball={active:false,x:0,y:0,vx:0,vy:0};this.feather={x:0,y:0,oldX:0,oldY:0,active:false};
  this.featherArmed=true;this.featherJumps=0;this.laser={active:false,x:0,y:0,changed:-10};this.lastLaserPounce=-10;
  this.media=matchMedia('(prefers-reduced-motion: reduce)');this.reduced=this.media.matches;
  const on=(target,name,fn)=>target.addEventListener(name,fn,{signal:this.events.signal});
  // Observe blank-page input without covering or cancelling existing controls.
  on(document,'pointermove',e=>this.pointerMove(e));on(document,'pointerdown',e=>this.pointerDown(e));on(document,'pointerup',e=>this.pointerUp(e));on(document,'pointercancel',()=>this.release());on(this.canvas,'lostpointercapture',()=>this.release());
  on(document,'dblclick',e=>{
   if(isControl(e.target)||this.tool!=='hand'||performance.now()<this.suppressDoubleUntil)return;
   if(this.zone(this.point(e))||e.target===this.hitElement||e.target===this.canvas){this.action('nuzzle');}
   else this.summon(this.point(e),true);
  });
  on(document,'pointerout',e=>{if(e.pointerType==='mouse'&&e.relatedTarget===null){this.pointer.active=false;this.clearHover();this.hoverBlocked=false;if(this.reduced){this.updateGaze(0,true);this.render();}}});
  on(document,'keydown',e=>{if(!isControl(e.target))this.key(e);});on(document,'visibilitychange',()=>{if(document.hidden){this.clearHover();this.voice.suspend();}else if(!this.paused&&!this.hidden)this.voice.resume();this.schedule();});
  on(window,'storage',e=>{if(e.key===VOICE_EVENT){this.voice.stop();this.voice.load().then(()=>this.notifyVoice());}});
  on(this.media,'change',()=>{this.reduced=this.media.matches;this.rest.clear();this.voice.stop();this.director.cancel();this.clearQueuedIntent();this.walkCycle.reset();this.releaseBall();this.ball.active=false;this.posture.cancel();this.bodyPose='front';this.behavior.interact(this.time,1.2);this.stop();this.room.cancel(this.time);this.roomTransfer=null;this.jumpOffset=0;this.jumpV=0;this.floor=clamp(this.floor,this.minFloor,this.h-30);this.setState('idle');this.roomView.update(this.clock,null);this.updateRoamLabel();this.schedule();});
  on(this.canvas,'webglcontextlost',e=>{e.preventDefault();this.contextLost=true;this.schedule();const el=document.querySelector('#loading');el.hidden=false;el.textContent='图形已暂停，恢复后会重新加载多多。';});
  on(this.canvas,'webglcontextrestored',()=>location.reload());
  this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(stage);this.resize();
  this.layoutObserver=new ResizeObserver(()=>{this.spaceDirty=true;});
  document.querySelectorAll('.panel,.heading,.masthead,.time-panel').forEach(el=>this.layoutObserver.observe(el));
  on(window,'scroll',()=>{this.spaceDirty=true;});
 }
 async load(){
  const textures=await Promise.all([ASSETS.portrait,ASSETS.legacy,ASSETS.closed,ASSETS.walk,ASSETS.run,ASSETS.tongue,ASSETS.mouth].map(path=>path?this.renderer.load(path):null));
  if(this.destroyed)return;
  [this.portrait,this.atlas,this.renderer.closedTexture,this.walkTexture,this.runTexture,this.renderer.tongueTexture,this.renderer.mouthTexture]=textures;
  if(!this.atlas)document.querySelectorAll('[data-action="paw"], [data-action="groom"]').forEach(button=>button.hidden=true);
  this.postureSheets=Object.fromEntries(await Promise.all(Object.entries(POSTURES).map(async([name,meta])=>[name,await this.renderer.load(meta.file,{regions:meta.rects})])));
  this.restSheet=await this.renderer.load(REST_SHEET.file,{regions:REST_SHEET.rects});
  this.restStretch=await this.renderer.load(REST_STRETCH.file);
  if(this.destroyed)return;
  await this.voice.load();if(this.destroyed)return;this.notifyVoice();
  if(!this.reduced){this.lastLocomotion='walk';this.lastMotionFrame=2;this.spriteBlend.reset(1);this.state='standing';this.bodyPose='side';}
  this.ready=true;this.stage.setAttribute('aria-busy','false');document.querySelector('#loading').hidden=true;this.notify();this.updateRoamLabel();this.render();this.schedule();
 }
 resize(){
  const r=this.stage.getBoundingClientRect(),oldW=this.w,oldH=this.h,rx=oldW?this.x/oldW:.43,ry=oldH?this.floor/oldH:(r.width<800?.52:.76);
  this.w=r.width;this.h=r.height;this.baseHeight=clamp(Math.min(this.h*.24,this.w*.32),96,205);
  const panel=document.querySelector('.panel').getBoundingClientRect();this.roomView.resize(this.w,this.h,this.w<=800?panel.top:null);
  this.spaceDirty=true;
  this.x=clamp(rx*this.w,65,this.w-65);this.floor=clamp(ry*this.h,this.minFloor,this.h-30);this.portraitHeight.reset(this.restHeight);
  const dpr=Math.min(devicePixelRatio||1,2);this.renderer.resize(this.w,this.h,dpr);this.overlay.width=Math.round(this.w*dpr);this.overlay.height=Math.round(this.h*dpr);this.ctx.setTransform(dpr,0,0,dpr,0,0);
  if(!oldW){this.pointer.x=this.x;this.pointer.y=this.floor-this.baseHeight*.7;Object.assign(this.feather,{x:this.w*.6,y:this.h*.5,oldX:this.w*.6,oldY:this.h*.5});}
  this.stop();if(this.ready&&['walk','run'].includes(this.state))this.setState('idle');
  if(oldW&&this.room.visit){this.rest.clear();this.restIntent=null;this.pendingRestStart=null;this.bodyPose="side";const id=this.room.visit.id;this.roomTransfer=null;this.room.cancel(this.time);this.afterRoom=null;this.x=this.roomView.layout[id].approach.x;this.floor=clamp(this.roomView.layout[id].approach.y,this.minFloor,this.h-30);this.jumpOffset=0;this.director.cancel();this.posture.cancel();this.setState('standing');}
  if(this.ball.active){this.ball.floor=clamp(this.ball.floor,this.minFloor,this.h-24);this.ball.x=clamp(this.ball.x,12,this.w-12);this.ball.y=Math.min(this.ball.y,this.ball.floor-12);}
  this.render();
 }
 get minFloor(){return Math.max(this.baseHeight+20,this.h*(this.w<=800?.38:.50));}
 get restHeight(){const depth=this.room.visit?this.roomView.layout[this.room.visit.id].approach.y:this.floor;return this.baseHeight*(.83+.17*depth/this.h);}
 get box(){const h=this.portraitHeight.value*(1-this.landing*.04),w=h*1070/1470;return {x:this.x-w*.5,y:this.floor-h*.96-this.jumpOffset,w,h};}
 get face(){
  if(this.rest.visible){const b=this.interactionBox;return {x:b.x+b.w*(this.rest.side<0?.18:.82),y:b.y+b.h*.35};}
  if(this.sideVisible){const b=this.locomotionBox;return {x:b.x+b.w*(this.facing.value<0?.17:.83),y:b.y+b.h*.25};}
  const b=this.box;return {x:b.x+b.w*(.48+.18*Math.sin(this.headX.value*.56)),y:b.y+b.h*(.27+.18*.728*Math.sin(this.headY.value*.32))};
 }
 get muzzle(){
  return sideMuzzle(this.locomotionBox,{side:this.facing.value<0?-1:1,pickup:this.state==='catch'?this.performance.pickup||0:0,crouch:this.crouch.value,sniff:this.state==='catch'?1:0,time:this.reduced?0:this.time,headX:this.headX.value});
 }
 toyGoal(point,type){
  const side=Math.abs(point.x-this.x)>20?Math.sign(point.x-this.x):(this.facing.value<0?-1:1),width=this.portraitHeight.value*LOCOMOTION.walk.scale*527/543;
  if(type==='ball'){
   const m=LOCOMOTION.walk,r=m.rects[2],scale=this.portraitHeight.value*m.scale/m.cellW;
   const mouth=sideMuzzle({x:-r[2]*scale/2,y:-(m.baseline(2)-r[1])*scale,w:r[2]*scale,h:r[3]*scale},{side,pickup:1,crouch:1.65});
   return {x:clamp(point.x-mouth.x,65,this.w-65),y:clamp(point.y-24-mouth.y,this.minFloor,this.h-30),facing:side};
  }
  return {x:clamp(point.x-side*width*(type==='ball'?.455:.30),65,this.w-65),y:clamp(point.y,this.minFloor,this.h-30),facing:side};
 }
 get locomotionBox(){
  const meta=LOCOMOTION[this.bodyView==='run'?'run':'walk'],frame=this.lastMotionFrame||0,rect=meta.rects[frame],scale=this.box.h*meta.scale/meta.cellW;
  return {x:this.x-rect[2]*scale*.5,y:this.floor-(meta.baseline(frame)-rect[1])*scale-this.jumpOffset,w:rect[2]*scale,h:rect[3]*scale};
 }
 get bodyView(){return bodyView({rest:this.rest.visible,posture:this.posture.active,state:this.state,bodyPose:this.bodyPose,action:this.director.active?.name});}
 get sideVisible(){return ['walk','run'].includes(this.bodyView);}
 get legacyBox(){const h=this.box.h*.98,w=h*192/208;return {x:this.x-w*.5,y:this.floor-h*202/208-this.jumpOffset,w,h};}
 get interactionBox(){return this.rest.visible?restBox(this.rest.frame,this.x,this.floor,this.portraitHeight.value,this.rest.side):this.posture.active?this.posture.box(this.x,this.floor,this.portraitHeight.value):this.sideVisible?this.locomotionBox:this.bodyView==='legacy'?this.legacyBox:this.box;}
 groundSpace(){
  if(this.spaceDirty||!this.space){
   const obstacles=[...document.querySelectorAll('.panel,.heading,.masthead,.time-panel')].filter(el=>el.getBoundingClientRect().height>0).map(el=>{const r=el.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom};});
   this.space={width:this.w,height:this.h,catWidth:this.baseHeight*1.15,catHeight:this.baseHeight*.95,minFloor:this.minFloor,obstacles};this.spaceDirty=false;
  }
  return this.space;
 }
 point(e){return {x:e.clientX,y:e.clientY};}
 zone(p){
  if(this.rest.visible){const b=this.interactionBox,u=(p.x-b.x)/b.w,v=(p.y-b.y)/b.h;return u>.05&&u<.96&&v>.08&&v<.97?((this.rest.side<0?u<.35:u>.65)?'head':'body'):null;}
  if(this.posture.active){const b=this.interactionBox,u=(p.x-b.x)/b.w,v=(p.y-b.y)/b.h;return u>.1&&u<.9&&v>.05&&v<.95?(v<.35?'head':'body'):null;}
  if(this.sideVisible){
   const b=this.locomotionBox,u=(p.x-b.x)/b.w,v=(p.y-b.y)/b.h,head=this.facing.value<0?.17:.83;
   if(((u-head)/.17)**2+((v-.25)/.28)**2<1)return 'head';
   if(((u-.5)/.42)**2+((v-.55)/.44)**2<1)return 'body';
   return null;
  }
  const b=this.box,u=(p.x-b.x)/b.w,v=(p.y-b.y)/b.h;
  if(((u-.48)/.32)**2+((v-.25)/.20)**2<1)return 'head';
  if(((u-.48)/.37)**2+((v-.68)/.33)**2<1)return 'body';
  if(u>.68&&u<.98&&v>.74&&v<.95)return 'tail';return null;
 }
 pointerMove(e){
  if(e.pointerType==='mouse'&&this.time-this.lastTouchTime<.6)return;
  const p=this.point(e),now=performance.now()/1000;
  const speed=this.pointer.lastTime?Math.hypot(p.x-this.pointer.x,p.y-this.pointer.y)/Math.max(.008,now-this.pointer.lastTime):0;
  this.pointer={...p,active:true,lastTime:now};if(speed>35)this.lastPointerMove=this.time;
  if(this.hidden||this.paused)return;
  if(isControl(e.target)&&!this.drag){this.clearHover();if(this.reduced){this.updateGaze(0,true);this.render();}return;}
  if(this.zone(p)||this.drag||this.tool!=='hand')this.lastInteraction=this.time;
  if(this.tool==='hand'&&this.zone(p)&&this.destination?.kind==='roam'){
   this.stop();this.behavior.interact(this.time);this.setState('standing');
  }
  this.updateHover(e);
  if(this.tool==='laser'&&!isControl(e.target))this.moveLaser(p);
  if(this.director.busy){if(this.reduced){this.updateGaze(0,true);this.render();}return;}
  if(this.drag?.id===e.pointerId){
   const distance=Math.hypot(p.x-this.drag.start.x,p.y-this.drag.start.y);
   if(this.drag.zone==='head'){
    const delta=Math.hypot(p.x-this.drag.previous.x,p.y-this.drag.previous.y);
    if(this.zone(p)==='head'&&delta>.5){this.petStrength=clamp(this.petStrength+delta*.02,0,1);this.setState('happy');}
   }else if(distance>10||this.drag.moved){this.drag.moved=true;this.goTo({x:p.x-this.drag.offset.x,y:p.y-this.drag.offset.y},false,false);}
   this.drag.previous=p;e.preventDefault();
  }
  if(speed>2400&&Math.hypot(p.x-this.face.x,p.y-this.face.y)<85&&this.time-this.lastStartle>4&&!this.drag){this.lastStartle=this.time;this.startle=.65;this.temperament.startle();this.setState('alert');}
  if(this.reduced){this.updateGaze(0,true);this.render();}
 }
 pointerDown(e){
  if(this.lookMode){this.exitLook();this.hoverBlocked=true;this.suppressDoubleUntil=performance.now()+600;return;}
  if(isControl(e.target)||!e.isPrimary||e.button!==0||!this.ready||this.paused||this.hidden)return;
  this.lastInteraction=this.time;this.clearHover();this.cancelIdle();
  this.behavior.interact(this.time);this.pendingNavigation=null;
  if(e.pointerType==='mouse')e.preventDefault();
  const p=this.point(e);this.pointer={...p,active:true,lastTime:performance.now()/1000};if(e.pointerType==='touch')this.lastTouchTime=this.time;
  const zone=this.zone(p);
  if(this.tool==='laser'){this.moveLaser(p);this.render();return;}
  if(this.director.busy){if(!zone&&this.tool==='hand')this.summon(p,this.forceRun||e.shiftKey);return;}
  if(zone&&this.tool==='hand'){
   if(this.roomTransfer||this.room.visit&&this.room.visit.phase!=='rest'){this.action('happy');return;}
   if(this.room.visit?.phase==='rest'){this.room.visit.awakeUntil=this.time+12;this.room.visit.elapsed=0;}
   if(e.pointerType==='touch'&&this.lastBodyTap&&this.time-this.lastBodyTap.time<.4&&Math.hypot(p.x-this.lastBodyTap.x,p.y-this.lastBodyTap.y)<28){this.lastBodyTap=null;this.action('nuzzle');return;}
   this.lastBodyTap={...p,time:this.time};
   e.preventDefault();this.stop();this.canvas.focus({preventScroll:true});this.drag={id:e.pointerId,start:p,previous:p,zone,offset:{x:p.x-this.x,y:p.y-this.floor},moved:false};this.canvas.setPointerCapture(e.pointerId);
   if(zone==='head'||zone==='body'){
    this.petStrength=zone==='head'?.7:.4;this.temperament.stimulate('pet');
    if(this.rest.visible){this.restIntent=null;this.pendingRestStart=null;this.afterRoom=null;if(this.room.visit?.phase==='rest')this.room.visit.leaving=false;this.rest.wake();this.updateLookLabel();this.notify();}
    else if(!this.reduced&&(this.bodyPose==='side'||this.posture.active)){this.pendingAction={name:'happy',origin:'user'};if(!this.posture.active)this.startPosture('sit');}
    else this.setState('happy');
   }else{this.startle=.35;this.setState('alert');}
  }else if(this.tool==='ball'){
   this.temperament.stimulate('ball');
   this.hunt.reset();this.ball={active:true,x:clamp(p.x,15,this.w-15),y:clamp(p.y,20,this.h-45),floor:clamp(p.y+90,this.minFloor,this.h-24),vx:(this.x-p.x)*.6,vy:-100};this.setState('play');
  }else if(this.tool==='feather'){
   Object.assign(this.feather,{active:true,x:p.x,y:p.y+50,oldX:p.x,oldY:p.y+50});this.setState('play');
  }else{
   const doubleTouch=e.pointerType==='touch'&&this.lastGroundTap&&this.time-this.lastGroundTap.time<.42&&Math.hypot(p.x-this.lastGroundTap.x,p.y-this.lastGroundTap.y)<32;
   if(e.pointerType==='touch'){this.lastGroundTap=doubleTouch?null:{...p,time:this.time};this.suppressDoubleUntil=performance.now()+650;}
   this.summon(p,Boolean(doubleTouch)||this.forceRun||e.shiftKey);
  }
  this.updateGaze(0,this.reduced);this.render();
 }
 pointerUp(e){if(this.drag?.id===e.pointerId)this.release();}
 release(){const drag=this.drag;this.drag=null;if(drag&&this.canvas.hasPointerCapture(drag.id))this.canvas.releasePointerCapture(drag.id);}
 clearHover(){clearTimeout(this.hoverTimer);this.hoverTimer=0;this.hoverSince=null;}
 exitLook(){if(this.lookMode)this.behavior.interact(this.time);this.lookMode=false;this.clearHover();this.updateLookLabel();}
 updateLookLabel(){const label=document.querySelector('#gaze-mode');if(label){label.textContent=this.lookMode?'目光跟随已解锁 · 点击任意位置退出':this.restIntent?.type==='look'?'多多先起身，再慢慢看向你的手':'鼠标停在多多身上 5 秒，解锁目光跟随';label.classList.toggle('active',this.lookMode);}}
 updateHover(e){
  if(e.pointerType!=='mouse'||isControl(e.target)||this.tool!=='hand'||this.drag||this.roomTransfer||this.posture.active||this.postureWait||!this.zone(this.pointer)){this.clearHover();this.hoverBlocked=false;return;}
  if(this.lookMode||this.hoverBlocked||this.hoverTimer)return;
  this.hoverSince=performance.now();this.hoverTimer=setTimeout(()=>{
   this.hoverTimer=0;if(this.destroyed||this.paused||this.hidden||document.hidden||this.tool!=='hand'||!this.pointer.active||!this.zone(this.pointer))return;
   if(this.director.busy||this.posture.active||this.roomTransfer)return;
   this.cancelIdle();this.behavior.interact(this.time);this.stop();
   if(this.rest.visible){this.requestRestExit({type:'look'});return;}
   this.lookMode=true;if(this.bodyPose==='side'&&!this.reduced)this.startPosture('sit');else this.setState('idle');this.updateLookLabel();this.render();
  },5000);
 }
 cancelIdle(){if([...IDLE_ACTIONS,'sniff','greet','catch'].includes(this.director.active?.name)){const name=this.director.active.name;this.director.cancel();if(name==='catch')this.releaseBall();this.setState('idle');}}
 releaseBall(){if(this.ball.held){this.ball.held=false;this.ball.vx=0;this.ball.vy=0;}}
 clearQueuedIntent(){this.pendingNavigation=null;this.pendingAction=null;this.pendingPlace=null;this.afterRoom=null;this.postureWait=null;this.restIntent=null;this.pendingRestStart=null;this.updateLookLabel();}
 stop(){this.destination=null;this.route=[];this.roomWaypoints=[];this.velocity={x:0,y:0};this.navigationCue=null;}
 moveLaser(point){const x=clamp(point.x,45,this.w-45),y=clamp(point.y,this.minFloor,this.h-32);if(Math.hypot(x-this.laser.x,y-this.laser.y)>5)this.laser.changed=this.time;Object.assign(this.laser,{x,y,active:true});}
 goTo(point,run=false,clearRoute=true,kind='manual'){
  this.postureWait=null;this.pendingRestStart=null;
  if(kind==='manual'||kind==='recall'){this.pendingPlace=null;this.pendingAction=null;}
  if(this.room.visit&&kind!=='furniture'){this.afterRoom={type:'navigate',point:{...point},run,kind};this.leaveRoom();return;}
  if(!this.ready||this.paused||this.hidden)return;this.cancelIdle();if(kind!=='roam')this.lastInteraction=this.time;if(clearRoute)this.route=[];
  if(this.rest.visible){this.requestRestExit({type:'navigate',point:{...point},run,kind});return;}
  if(kind==='manual')this.behavior.interact(this.time);
  else this.behavior.depart(kind);
  if(this.director.busy){this.pendingNavigation={point:{...point},run,kind};return;}
  let target={x:clamp(point.x,65,this.w-65),y:clamp(point.y,this.minFloor,this.h-30),run,kind,facing:point.facing};
  {
   const path=roomRoute({x:this.x,y:this.floor},target,this.roomView.layout,this.groundSpace());
   if(!path.length){if(kind==='furniture'){this.room.cancel(this.time);this.notify();}return;}
   this.roomWaypoints=path.map(p=>({...target,...p}));target=this.roomWaypoints.shift();
  }
  if(this.reduced){const final=this.roomWaypoints.at(-1)||target;this.stop();this.x=final.x;this.floor=final.y;this.portraitHeight.reset(this.restHeight);this.behavior.interact(this.time);this.setState(kind==='recall'?'happy':'arrive');this.render();return;}
  this.navigationFrom={x:this.x,y:this.floor};this.destination=target;
  this.pendingAction=null;
  this.navigationCue={elapsed:0,delay:kind==='recall'?this.temperament.noticeDelay:.12,side:point.facing||(Math.abs(target.x-this.x)>15?Math.sign(target.x-this.x):(this.facing.value<0?-1:1))};
  if(kind==='manual'||kind==='recall')this.marker={x:target.x,y:target.y,created:this.time};
  this.setState(Math.hypot(this.velocity.x,this.velocity.y)>10?(run?'run':'walk'):'notice');this.notify();
 }
 summon(point=null,run=false){
  if(!this.ready||this.paused||this.hidden)return;
  if(this.tool!=='hand')this.setTool('hand');this.cancelIdle();this.clearQueuedIntent();this.temperament.stimulate('call');
  document.querySelectorAll('[data-tool]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tool==='hand')));
  this.goTo(recallTarget(this.groundSpace(),point),run,true,'recall');
 }
 setRoomTime(minutes,mode='manual'){
  this.clock.set(minutes,mode);this.roomView.invalidate();this.roomView.update(this.clock,this.room.visit);this.room.nextAt=this.time+1.5;
  if(this.destination?.kind==='roam'){this.stop();this.setState('standing');}
  this.behavior.interact(this.time,3);
  if(this.room.visit?.phase==='rest'&&!this.clock.rhythm.rest)this.leaveRoom();
  this.render();
 }
 visitFurniture(id,origin='user'){
  if(!FURNITURE[id]||!this.ready||this.paused||this.hidden)return;
  this.clearQueuedIntent();
  if(this.room.visit?.id===id&&this.room.visit.phase==='rest'){this.room.visit.elapsed=0;return;}
  if(this.room.visit){this.afterRoom={type:'place',id,origin};this.leaveRoom();return;}
  if(this.director.busy){this.pendingPlace={id,origin};return;}
  this.setTool('hand');this.pendingNavigation=null;this.pendingAction=null;this.release();this.exitLook();this.room.begin(id,this.time,origin);this.behavior.interact(this.time,120);
  if(this.reduced){const p=this.roomView.layout[id].surface;this.x=p.x;this.floor=p.y;this.bodyPose='side';this.lastLocomotion='walk';this.spriteBlend.reset(1);this.portraitHeight.reset(this.restHeight);this.room.enter('rest');if(REST_PROFILES[id])this.beginRest(id);else this.setState('standing');this.notify();this.render();return;}
  this.goTo(this.roomView.layout[id].approach,false,true,'furniture');this.notify();
 }
 leaveRoom(){
  const visit=this.room.visit;if(!visit){this.resumeAfterRoom();return;}
  if(this.paused||this.hidden)return;
  if(this.director.busy&&!this.director.active.definition.interruptible){visit.leaving=true;return;}
  if(this.roomTransfer||visit.phase==='exit-prepare'){visit.leaving=true;return;}
  if(this.rest.visible){visit.leaving=true;this.requestRestExit();return;}
  if(visit.phase==='prepare'&&visit.landedStep===undefined){this.room.cancel(this.time);this.stop();this.resumeAfterRoom();return;}
  this.cancelIdle();this.pendingAction=null;this.posture.cancel();this.stop();
  if(visit.phase==='approach'){this.room.cancel(this.time);this.resumeAfterRoom();return;}
  if(this.reduced){const p=this.roomView.layout[visit.id].approach;this.x=p.x;this.floor=p.y;this.room.cancel(this.time);this.setState('idle');this.portraitHeight.reset(this.restHeight);this.resumeAfterRoom();this.render();return;}
  this.room.enter('exit-prepare');this.room.visit.step=visit.landedStep??Math.max(0,this.roomView.layout[visit.id].steps.length-1);if(this.bodyPose==='front')this.startPosture('rise');else this.setState('standing');this.notify();
 }
 resumeAfterRoom(){
  const next=this.afterRoom;this.afterRoom=null;this.room.defer(this.time,25);this.behavior.interact(this.time,8);
  if(next?.type==='navigate')this.goTo(next.point,next.run,true,next.kind);
  else if(next?.type==='place')this.visitFurniture(next.id,next.origin);
  else if(next?.type==='action')this.action(next.name);
 }
 startRoomTransfer(to,exit=false){
  const v=this.room.visit;if(!v)return;const hop=['bed','tree'].includes(v.id);
  this.roomTransfer={from:{x:this.x,y:this.floor},to:{...to},elapsed:0,duration:hop?ACTIONS.roomjump.duration:1.05,arc:hop?Math.min(48,Math.abs(this.floor-to.y)*.23+22):0,exit};
  this.room.enter(exit?'leaving':'entering');this.bodyPose='side';this.lastLocomotion='walk';this.lastMotionFrame=2;this.spriteBlend.reset(1);this.facing.reset(to.x<this.x?-1:1);this.setState(hop?'roomjump':'walk');
 }
 updateRoom(dt){
  this.clock.step(dt);this.room.tick(dt);this.roomView.update(this.clock,this.room.visit);
  if(this.clock.rhythm.key!==this.lastRhythm){this.lastRhythm=this.clock.rhythm.key;this.room.nextAt=this.time+2;if(this.room.visit?.phase==='rest'&&!this.clock.rhythm.rest)this.leaveRoom();}
  const v=this.room.visit;if(!v)return;
  const layout=this.roomView.layout[v.id];
  if(this.roomTransfer){
   const t=this.roomTransfer;t.elapsed+=dt;const p=clamp(t.elapsed/t.duration,0,1),old={x:this.x,y:this.floor},pos=transferPose(t.from,t.to,p);
   this.x=pos.x;this.floor=pos.y;this.jumpOffset=Math.sin(p*Math.PI)*t.arc;
   this.stride=gaitAdvance(this.stride,Math.hypot(this.x-old.x,this.floor-old.y),this.portraitHeight.value,'walk');
   if(p<1)return;
   this.roomTransfer=null;this.jumpOffset=0;this.landing=.5;
   if(t.exit){
    if(v.step>0){v.step--;this.room.enter('exit-prepare');}
    else{this.room.cancel(this.time);this.setState('standing');this.resumeAfterRoom();}
   }else{
    v.landedStep=v.step;
    if(v.leaving){this.room.enter('rest');this.leaveRoom();}
    else if(v.step<layout.steps.length-1){v.step++;this.room.enter('prepare');}
    else{this.room.enter('settle');this.setState('standing');}
   }
   this.notify();return;
  }
  if(this.posture.active||this.postureWait||this.director.busy)return;
  if(['prepare','exit-prepare'].includes(v.phase)&&!this.walkCycle.settled)return;
  if(v.phase==='prepare'&&v.elapsed>.5){this.startRoomTransfer(layout.steps[v.step]);return;}
  if(v.phase==='exit-prepare'&&v.elapsed>.5){this.startRoomTransfer(v.step>0?layout.steps[v.step-1]:layout.approach,true);return;}
  if(v.phase==='settle'&&v.elapsed>1.6){
   if(v.leaving){this.leaveRoom();return;}
   if(!this.walkCycle.settled)return;
   this.room.enter('rest');if(REST_PROFILES[v.id])this.beginRest(v.id);else this.setState('standing');this.notify();
  }
  if(v.phase==='rest'){
   if(v.leaving){this.leaveRoom();return;}
   if(this.drag||this.lookMode)v.awakeUntil=this.time+8;
   // RestPlayer owns the visible resting pose. The wardrobe remains standing.
   if(v.elapsed>FURNITURE[v.id].stay*(this.clock.rhythm.rest?1.5:1)){this.leaveRoom();return;}
  }
 }
 beginRest(context='floor',requested=null){
  if(!REST_PROFILES[context])return;
  this.stop();this.exitLook();this.voice.stop();this.releaseBall();
  if(!this.reduced&&(this.posture.active||this.director.busy||!this.walkCycle.settled||this.bodyPose==='front')){
   this.pendingRestStart={context,requested};
   if(!this.posture.active&&!this.director.busy){if(this.bodyPose==='front')this.startPosture('rise');else this.setState('standing');}
   return;
  }
  this.pendingRestStart=null;this.bodyPose='side';this.walkCycle.reset();this.rest.begin(context,{side:this.facing.value,still:this.reduced,restful:this.clock.rhythm.rest,autoResume:this.behavior.enabled});
  if(requested&&requested!=='loaf')this.rest.perform(requested);
  this.behavior.interact(this.time,60);this.room.defer(this.time,28);this.nextIdle=this.time+35;this.setState(this.rest.state);this.notify();
 }
 requestRestExit(intent=null){
  if(intent)this.restIntent=intent;
  this.updateLookLabel();
  if(this.rest.exit())this.finishRest();
  else if(this.rest.visible)this.setState(this.rest.state);
 }
 finishRest(){
  this.bodyPose=this.reduced?'front':'side';this.lastLocomotion=this.reduced?null:'walk';this.lastMotionFrame=LOCOMOTION.walk.sourceFrame;this.spriteBlend.reset(this.reduced?0:1);this.walkCycle.reset();this.setState(this.reduced?'idle':'standing');
  const next=this.restIntent;this.restIntent=null;this.behavior.interact(this.time,3.2);
  if(this.room.visit?.leaving){if(next&&['navigate','action','place'].includes(next.type))this.afterRoom=next;this.leaveRoom();return;}
  if(next?.type==='navigate')this.goTo(next.point,next.run,true,next.kind);
  else if(next?.type==='action')this.action(next.name,next.origin);
  else if(next?.type==='posture')this.startPosture(next.name,next.side);
  else if(next?.type==='look'){this.lookMode=true;this.startPosture('sit');this.updateLookLabel();}
  this.notify();
 }
 updateRest(dt){
  if(this.pendingRestStart&&!this.posture.active&&!this.director.busy&&this.walkCycle.settled){const next=this.pendingRestStart;this.beginRest(next.context,next.requested);}
  if(!this.rest.visible)return;
  const result=this.rest.step(dt,{attending:Boolean(this.drag||this.lookMode)});
  if(result?.type==='exit'){this.finishRest();return;}
  this.setState(this.rest.state);
 }
 startPosture(name,side=this.facing.value<0?-1:1){
  if(this.reduced)return;
  if(this.rest.visible){this.requestRestExit({type:'posture',name,side});return;}
  if(!this.walkCycle.settled){this.postureWait={name,side};this.velocity={x:0,y:0};this.setState('standing');return;}
  this.postureWait=null;this.walkCycle.reset();
  this.velocity={x:0,y:0};this.posture.play(name,side);this.setState(name==='rise'?'rising':name==='sit'?'sitting':'turning');
 }
 updatePosture(dt){
  if(this.rest.visible)return;
  if(this.postureWait&&this.walkCycle.settled){const next=this.postureWait;this.startPosture(next.name,next.side);}
  const finished=this.posture.tick(dt);if(!finished)return;
  if(finished.name==='sit'){
   this.bodyPose='front';this.lastLocomotion=null;this.spriteBlend.reset(0);
   if(this.behavior.reactionAt!==null)this.behavior.reactionAt=this.time+.3;
  }else{
   this.bodyPose='side';this.facing.reset(finished.name==='turn'?-finished.side:finished.side);this.lastLocomotion='walk';this.lastMotionFrame=2;this.spriteBlend.reset(1);
  }
  this.setState(this.destination?'notice':this.bodyPose==='front'?'arrive':'standing');
  if(this.pendingAction&&!this.destination){const next=this.pendingAction;this.pendingAction=null;if(next.name==='happy'){this.petStrength=.8;this.setState('happy');}else this.action(next.name,next.origin);}
 }
 updateNavigationCue(dt){
  const cue=this.navigationCue;if(!cue||this.posture.active||this.director.busy)return;
  cue.elapsed+=dt;
  const decay=Math.exp(-dt*13);this.velocity.x*=decay;this.velocity.y*=decay;
  const dx=this.velocity.x*dt,dy=this.velocity.y*dt;this.x+=dx;this.floor+=dy;
  this.stride=gaitAdvance(this.stride,Math.hypot(dx,dy),this.portraitHeight.value,'walk');
  if(cue.elapsed<cue.delay||Math.hypot(this.velocity.x,this.velocity.y)>10)return;
  if(this.bodyPose==='front'){this.startPosture('rise',cue.side);return;}
  if((this.facing.value<0?-1:1)!==cue.side){this.startPosture('turn',this.facing.value<0?-1:1);return;}
  this.navigationCue=null;this.setState(this.destination?.run?'run':'walk');
 }
 updateRoamLabel(){
  const button=document.querySelector('#roam');if(!button)return;
  button.disabled=this.reduced;button.setAttribute('aria-pressed',String(this.behavior.enabled&&!this.reduced));
  button.textContent=this.reduced?'自由闲逛：减少动态已停用':`自由闲逛：${this.behavior.enabled?'开':'关'}`;
  document.querySelector('[data-time-mode="preview"]').disabled=this.reduced;
 }
 setRoaming(value){
  this.behavior.toggle(value,this.time);
  if(this.rest.context==='floor')this.rest.stay=value?this.rest.total+24:Infinity;
  if(this.destination?.kind==='roam'){this.stop();this.setState('standing');}
  this.updateRoamLabel();this.render();
 }
 runCircuit(){
  if(this.paused||this.hidden)return;this.setTool('hand');
  const mobile=this.w<800;
  this.route=[{x:this.w*.18,y:this.h*(mobile?.60:.69)},{x:this.w*.68,y:this.h*(mobile?.66:.87)},{x:this.w*.26,y:this.h*(mobile?.40:.48)},{x:this.w*.48,y:this.h*(mobile?.52:.76)}];
  const first=this.route.shift();this.goTo(first,true,false);
 }
 setState(state){if(this.state===state||!this.director.allowsState(state))return false;this.state=state;this.age=0;if(state==='standing'){this.lastLocomotion='walk';this.lastMotionFrame=2;}this.history.push({state,time:this.time});if(this.history.length>80)this.history.shift();this.notify();return true;}
 notify(){
  let mood=MOODS[this.hidden?'hidden':this.paused?'paused':this.state]||MOODS.idle;
  if(!this.hidden&&!this.paused&&this.state==='catch'&&this.ball.contactDistanceAtPickup)mood=this.ball.held?['多多叼住小毛球','碰到啦。','它把毛球带近一点，再轻轻放下。']:['多多放下小毛球','再玩一会儿。','毛球落回地面，换个位置还可以继续逗它。'];
  if(!this.hidden&&!this.paused&&!this.posture.active&&this.destination?.kind==='roam')mood=['多多在四处逛逛','去那边看看。','轻点地面，多多就会到点击处来陪你。'];
  if(!this.hidden&&!this.paused&&!this.posture.active&&this.destination?.kind==='recall')mood=['多多注意到你点击的位置','来啦，等我一下。','多多会走到这里，停下来闻闻或亲近你。再点地面就能换个位置。'];
  if(!this.hidden&&!this.paused&&this.room.visit){
   const v=this.room.visit,name=FURNITURE[v.id].name,rest=v.phase==='rest',sleepy=['sleep','doze'].includes(this.state);
   const restingMood=this.rest.visible?MOODS[this.rest.state]:null;
   mood=[rest?(restingMood?`${restingMood[0]} · ${name}`:`多多在${name}${sleepy?'打盹':'陪你'}`):`多多${['leaving','exit-prepare'].includes(v.phase)?'准备回到地面':`去${name}`}`,rest?(restingMood?.[1]||(sleepy?'这里软软的。':'我在这里。')):'慢慢来，踩稳一点。',rest?(restingMood?.[2]||'点地面叫它下来，或轻轻摸摸它。'):FURNITURE[v.id].description];
  }
  const feeling=document.querySelector('#temperament-note');if(feeling)feeling.textContent=this.temperament.description;
  document.querySelector('#state-label').textContent=mood[0];document.querySelector('#mood-title').textContent=mood[1];document.querySelector('#mood-note').textContent=mood[2];
 }
 notifyVoice(){const label=document.querySelector('#voice-status');if(label)label.textContent=this.voice.error?'声音暂时无法播放，张嘴动作仍可使用。':`当前声音：${this.voice.label}`;}
 action(name,origin='user'){
  if(this.paused||this.hidden||!this.ready)return false;
  if(!this.atlas&&(name==='paw'||name==='groom'))return false;
  if(this.director.busy&&!this.director.active.definition.interruptible)return false;
  if(this.rest.visible){
   if(origin==='user'){this.clearQueuedIntent();this.lastInteraction=this.time;this.behavior.interact(this.time);if(this.room.visit){this.room.visit.elapsed=0;this.room.visit.awakeUntil=this.time+12;}}
   if(['loaf','curl','stretch','yawn','doze','sleep','settle'].includes(name)){if(this.rest.leaving){this.rest.wake();if(this.room.visit?.phase==='rest')this.room.visit.leaving=false;}this.rest.perform(name);this.setState(this.rest.state);this.notify();this.render();return true;}
   this.requestRestExit({type:'action',name,origin});return true;
  }
  if(['loaf','curl','stretch'].includes(name)){
   if(origin==='user'){this.clearQueuedIntent();this.lastInteraction=this.time;}
   if(this.room.visit&&this.room.visit.phase!=='rest'){this.afterRoom={type:'action',name};this.leaveRoom();return true;}
   this.beginRest(REST_PROFILES[this.room.visit?.id]?this.room.visit.id:'floor',name);this.render();return true;
  }
  if(origin==='user'){
   this.room.defer(this.time,25);this.clearQueuedIntent();
   if(this.roomTransfer||this.room.visit&&this.room.visit.phase!=='rest'){this.afterRoom={type:'action',name};this.leaveRoom();return true;}
   if(this.room.visit){this.room.visit.elapsed=0;this.room.visit.awakeUntil=name==='sleep'?0:this.time+12;}
  }
  this.cancelIdle();this.lastInteraction=this.time;
  if(origin==='user'){this.behavior.interact(this.time);this.pendingNavigation=null;}
  if(!this.reduced&&name==='jump'&&(this.posture.active||this.bodyPose==='front')){
   this.stop();this.pendingAction={name,origin};if(!this.posture.active)this.startPosture('rise');return true;
  }
  if(!this.reduced&&!this.director.busy&&['happy','sniff','greet','nuzzle','tongue','meow','mouth','yawn','glance','doze','settle','ear','groom','paw','sleep'].includes(name)&&(this.bodyPose==='side'||this.posture.active)){
   this.stop();this.pendingAction={name,origin};if(!this.posture.active)this.startPosture('sit');return true;
  }
  if(this.reduced)this.director.cancel();
  if(name==='run'){this.runCircuit();return;}if(name==='jump'&&this.jumpOffset>0)return;
  if(ACTIONS[name]?.locked&&!this.director.request(name,{duration:name==='meow'&&this.voice.ready?this.voice.duration+.9:undefined}))return false;
  if(this.director.busy&&this.director.active.name!==name)return false;
  if(name==='jump'){this.pendingAction=null;}
  this.release();
  if(origin==='user')this.temperament.stimulate(name==='happy'?'pet':name);
  this.voice.stop();if(name==='meow')this.voice.play(ACTIONS.meow.cue);
  this.stop();if(name==='jump'){this.jumpV=0;this.lastPounce=this.time;}
  if(name==='pounce'){this.pouncePath={from:{x:this.x,y:this.floor},to:this.toyGoal(this.laser,'laser')};this.lastLaserPounce=this.time;}
  if(['tongue','meow','mouth','yawn'].includes(name)){
   this.actionLook={...this.attention};
   this.actionEyeFollow=this.lookMode||this.tool!=='hand'||Math.hypot(this.gazeX.value,this.gazeY.value)>.04;
  }
  if(name==='nuzzle'){this.nuzzleSign=this.pointer.x<this.face.x?-1:1;this.petStrength=0;}
  if(name==='happy')this.petStrength=.8;if(['paw','groom'].includes(name)){this.lastClip=CLIPS[name];this.lastClipAge=0;this.lastLocomotion=null;}
  if(name==='pounce'||name==='catch'){this.bodyPose='side';this.lastLocomotion='walk';this.lastMotionFrame=name==='pounce'?4:2;this.spriteBlend.reset(1);this.lastClip=null;}
  this.setState(name);if(this.reduced)this.director.cancel();this.render();return true;
 }
 setTool(tool){
  this.clearQueuedIntent();this.cancelIdle();this.releaseBall();
  if(this.room.visit&&tool!=='hand')this.leaveRoom();
  else if(this.rest.visible&&tool!=='hand')this.requestRestExit();
  this.room.defer(this.time,25);
  this.behavior.interact(this.time);
  if(tool!==this.tool)this.temperament.stimulate(tool);
  this.hunt.reset();this.pendingAction=null;
  this.exitLook();this.hoverBlocked=false;this.lastInteraction=this.time;this.tool=tool;this.release();this.stop();this.pendingNavigation=null;this.ball.active=false;this.laser.active=false;this.feather.active=tool==='feather';this.featherArmed=true;
  if(this.bodyPose==='side'&&!this.posture.active){this.lastLocomotion='walk';this.lastMotionFrame=2;}
  if(this.feather.active)Object.assign(this.feather,{x:clamp(this.pointer.x,20,this.w-20),y:clamp(this.pointer.y+50,20,this.h-30),oldX:this.pointer.x,oldY:this.pointer.y+50});
  this.setState(tool==='hand'?'idle':'play');this.notify();this.render();
 }
 key(e){
  if(e.key==='c'||e.key==='C'){e.preventDefault();this.summon();return;}
  if(this.hidden||this.paused)return;const actions={' ':'happy',j:'jump',J:'jump',r:'run',R:'run',n:'nuzzle',N:'nuzzle',t:'tongue',T:'tongue',m:'meow',M:'meow',d:'doze',D:'doze',y:'yawn',Y:'yawn'};
  if(actions[e.key]){e.preventDefault();this.action(actions[e.key]);}
  const directions={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  if(directions[e.key]){e.preventDefault();const [dx,dy]=directions[e.key];this.goTo({x:this.x+dx*110,y:this.floor+dy*100},e.shiftKey||this.forceRun);}
  if(e.key==='Escape')document.querySelector('[data-tool=hand]').click();
 }
 updateGaze(dt,immediate=false){
  let point=this.pointer;if(this.tool==='feather'&&this.feather.active)point=this.feather;else if(this.tool==='ball'&&this.ball.active)point=this.ball;else if(this.tool==='laser'&&this.laser.active)point=this.laser;else if(this.destination)point=this.destination;
  let desired=gazeTarget(point,this.face,{x:this.w*(this.lookMode?.25:.46),y:this.h*(this.lookMode?.30:.50)});
  if(!this.pointer.active&&this.tool==='hand'&&!this.destination)desired={x:0,y:0};if(this.state==='sleep')desired={x:0,y:.15};
  if(this.state==='nuzzle')desired={x:0,y:0};
  if(this.state==='greet')desired={x:0,y:0};
  if(['tongue','meow','mouth','yawn'].includes(this.state))desired=this.actionLook||this.attention;
  if(this.state==='glance'){const p=this.director.progress;desired={x:Math.sin(p*Math.PI*2)*.8*this.idleSign,y:-.12*Math.sin(p*Math.PI)};}
  if(this.state==='doze')desired={x:0,y:.35*Math.sin(this.director.progress*Math.PI)};
  if(immediate){const follow=this.lookMode||this.tool!=='hand';this.attention=desired;this.gazeRig.reset(desired,follow);return;}
  // Hold a fixation during cursor sweeps; reconsider only after a brief pause
  // or sustained movement. Eyes no longer chase each pointer event.
  if(this.time>=this.nextLook&&(this.time-this.lastPointerMove>.16||this.time-this.lastLook>.8||this.tool!=='hand'||this.destination||this.lookMode||this.state==='glance')){
   if(Math.hypot(desired.x-this.attention.x,desired.y-this.attention.y)>.085)this.attention=desired;
   this.lastLook=this.time;this.nextLook=this.time+.32;
  }
  if(this.lookMode)this.attention=desired;
  this.eyeTarget={...this.attention};
  // Only the residual angle is carried by the eyes after neck follow-through.
  const follow=this.lookMode||Boolean(this.destination)||this.tool!=='hand'||this.state==='glance'||(['tongue','meow','mouth','yawn'].includes(this.state)&&this.actionEyeFollow);
  this.gazeRig.step(this.attention,dt,follow);
 }
 updateProps(dt){
  const f=this.feather;
  if(f.active){
   const a={x:clamp(this.pointer.x,25,this.w-25)+12,y:clamp(this.pointer.y,40,this.h-50)-36};
   const vx=(f.x-f.oldX)*Math.exp(-dt*2.2),vy=(f.y-f.oldY)*Math.exp(-dt*2.2);f.oldX=f.x;f.oldY=f.y;f.x+=vx;f.y+=vy+780*dt*dt;
   const dx=f.x-a.x,dy=f.y-a.y,d=Math.hypot(dx,dy)||1;if(d>82){f.x=a.x+dx/d*82;f.y=a.y+dy/d*82;}
   f.y=Math.min(f.y,this.h-20);f.x=clamp(f.x,12,this.w-12);this.anchor=a;
  }
  const b=this.ball;
  if(b.active){
   if(this.state==='catch'&&this.director.progress>.22&&this.director.progress<.73){
    const f=this.muzzle,distance=Math.hypot(b.x-f.x,b.y-f.y);
    // A mouth gesture alone cannot pick up a ball that has not made contact.
    if(b.held||distance<=20){
     if(!b.held){b.contactDistanceAtPickup=distance;b.held=true;this.notify();}
     const k=1-Math.exp(-dt*13);b.x=mix(b.x,f.x,k);b.y=mix(b.y,f.y+10,k);b.vx=0;b.vy=0;return;
    }
   }
   if(b.held){b.held=false;b.vx=(this.facing.value<0?-1:1)*38;b.vy=-55;this.notify();}
   b.vy+=880*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;
   if(b.y>b.floor-12){b.y=b.floor-12;b.vy=-Math.abs(b.vy)*.61;if(Math.abs(b.vy)<25)b.vy=0;b.vx*=Math.exp(-dt*3.5);}
   if(b.x<12||b.x>this.w-12){b.x=clamp(b.x,12,this.w-12);b.vx*=-.72;}
  }
 }
 updateTools(dt){
  if(this.room.visit||this.roomTransfer||this.rest.visible||this.pendingRestStart)return;
  if(this.tool==='feather'&&this.feather.active){
   const contact=Boolean(this.zone(this.pointer)||this.zone(this.feather));
   if(!this.director.busy&&!this.posture.active&&this.pendingAction?.name!=='jump'&&!contact&&this.time-this.lastPounce>.65)this.featherArmed=true;
   if(contact&&this.featherArmed&&this.action('jump')){this.featherArmed=false;this.featherJumps++;}
   return;
  }
  if(this.director.busy||this.state==='sleep'||this.drag||this.posture.active)return;
  if(this.bodyPose==='front'&&((this.tool==='laser'&&this.laser.active)||(this.tool==='ball'&&this.ball.active))){
   const p=this.tool==='laser'?this.laser:{x:this.ball.x,y:this.ball.floor};
   const goal=this.toyGoal(p,this.tool);if(!this.destination&&!this.navigationCue)this.goTo(goal,Math.hypot(goal.x-this.x,goal.y-this.floor)>250,true,'toy');return;
  }
  if(this.tool==='laser'&&this.laser.active){
   const goal=this.toyGoal(this.laser,'laser');
   const distance=Math.hypot(goal.x-this.x,goal.y-this.floor);
   const decision=this.hunt.observe(this.laser,distance,dt,{moving:this.time-this.laser.changed<.12,interest:this.temperament.interest});
   if(decision==='approach'){
    const aim=this.roomWaypoints.at(-1)||this.destination;
    if(!aim||Math.hypot(goal.x-aim.x,goal.y-aim.y)>12)this.goTo(goal,distance>250,true,'toy');
    else this.destination.run=distance>250;
   }else{
    this.settleForHunt();
    if(decision==='strike'&&!this.destination&&this.time-this.lastLaserPounce>1.9&&this.action('pounce','toy')){this.temperament.stimulate('pounce');this.hunt.strike(this.laser);}
   }
  }else if(this.tool==='ball'&&this.ball.active){
   const prey={x:this.ball.x,y:this.ball.floor},goal=this.toyGoal(prey,'ball');
   const distance=Math.hypot(goal.x-this.x,goal.y-this.floor);
   const decision=this.hunt.observe(prey,distance,dt,{moving:Math.abs(this.ball.vx)>55||Math.abs(this.ball.vy)>85,interest:this.temperament.interest,repeatRadius:80,nearRange:6});
   if(decision==='approach'){
    const aim=this.roomWaypoints.at(-1)||this.destination;
    if(!aim||Math.hypot(goal.x-aim.x,goal.y-aim.y)>12)this.goTo(goal,distance>280,true,'toy');
    else this.destination.run=distance>280;
   }else{
    this.settleForHunt(goal);
    if(decision==='strike'&&!this.destination&&this.ball.y>this.ball.floor-45&&this.action('catch','toy')){this.hunt.strike(prey);this.temperament.stimulate('pounce');}
   }
  }
 }
 settleForHunt(contactGoal=null){
  if(this.destination&&!this.destination.huntStop){this.destination={...(contactGoal||{x:this.x+this.velocity.x*.12,y:this.floor+this.velocity.y*.12}),run:false,kind:'toy',huntStop:true};this.navigationCue=null;}
  else if(!this.destination)this.setState(this.bodyPose==='side'?'standing':'play');
 }
 update(dt){
  const frameFrom={x:this.x,y:this.floor};
  this.time+=dt;this.age+=dt;this.startle=Math.max(0,this.startle-dt*1.2);this.petStrength=Math.max(0,this.petStrength-dt*.22);this.landing=Math.max(0,this.landing-dt*4);
  this.updateRoom(dt);
  this.updateRest(dt);
  this.temperament.step(dt,{speed:Math.hypot(this.velocity.x,this.velocity.y),toy:this.tool!=='hand',resting:this.rest.visible&&!this.rest.leaving||['sleep','doze'].includes(this.state),petting:Boolean(this.drag&&this.petStrength>.3)});
  const finished=this.director.tick(dt);
  if(finished){
   if(finished==='meow')this.voice.stop();
   this.jumpOffset=0;this.jumpV=0;
   if(finished==='pounce'&&this.pouncePath){this.x=this.pouncePath.to.x;this.floor=this.pouncePath.to.y;this.landing=.6;}
   this.setState(this.tool==='hand'?(finished==='nuzzle'?'happy':'arrive'):'play');
   if(this.pendingNavigation){const next=this.pendingNavigation;this.pendingNavigation=null;this.goTo(next.point,next.run,true,next.kind);}
   if(this.pendingPlace){const next=this.pendingPlace;this.pendingPlace=null;this.visitFurniture(next.id,next.origin);}
  }
  this.updatePosture(dt);this.updateProps(dt);this.updateGaze(dt);
  this.updateTools(dt);this.updateNavigationCue(dt);
  if(this.destination&&!this.navigationCue&&!this.posture.active&&!this.director.busy&&this.jumpOffset===0&&this.state!=='sleep'){
   const run=this.destination.run,old={x:this.x,y:this.floor};const next=groundStep(old,this.velocity,this.destination,(run?LOCOMOTION.run.maxSpeed:LOCOMOTION.walk.maxSpeed)*this.temperament.speedScale,dt);
   this.x=next.x;this.floor=next.y;this.velocity={x:next.vx,y:next.vy};
   if(this.destination.facing)this.facing.reset(this.destination.facing);else if(Math.abs(next.vx)>3)this.facing.step(next.vx>0?1:-1,12,dt);
   const gait=run&&Math.hypot(next.vx,next.vy)>155?'run':'walk';
   this.stride=gaitAdvance(this.stride,Math.hypot(this.x-old.x,this.floor-old.y),this.portraitHeight.value,gait);this.setState(gait);
   if(next.arrived){
    const waypoint=this.roomWaypoints.shift(),nextPoint=!waypoint&&this.route.shift();
    if(waypoint){this.destination=waypoint;this.navigationCue={elapsed:0,delay:.08,side:Math.abs(waypoint.x-this.x)>15?Math.sign(waypoint.x-this.x):(this.facing.value<0?-1:1)};}
    else if(nextPoint)this.goTo(nextPoint,true,false);
    else{
     const kind=this.destination.kind;this.destination=null;this.velocity={x:0,y:0};
     this.behavior.arrive(kind,this.time,this.navigationFrom);
     if(kind==='furniture'){this.room.enter('prepare');this.setState('standing');this.behavior.interact(this.time,120);}
     else if(kind==='roam'){this.behavior.nextMove=this.time+Math.max(3,(this.behavior.nextMove-this.time)*this.temperament.restScale/this.clock.rhythm.activity);this.room.defer(this.time,Math.min(6,this.behavior.nextMove-this.time));this.lastMotionFrame=2;this.setState('standing');}
     else if(kind==='toy'||this.drag)this.setState('standing');
     else {this.setState('arrive');this.startPosture('sit');}
    }
   }
  }
  if(this.state==='pounce'&&this.pouncePath){
   const p=this.director.progress,t=Math.min(1,p/.90),ease=t*t*(3-2*t);
   this.x=mix(this.pouncePath.from.x,this.pouncePath.to.x,ease);this.floor=mix(this.pouncePath.from.y,this.pouncePath.to.y,ease);this.jumpOffset=Math.sin(Math.PI*t)*38;
  }else if(this.state==='jump'&&this.director.active?.name==='jump'){
   const jump=jumpPose(this.director.progress,Math.min(82,this.baseHeight*.42));this.jumpOffset=jump.height;this.landing=jump.landing;
  }
  if(this.state==='arrive'&&this.age>.8)this.setState('idle');
  if(['happy','alert','curious'].includes(this.state)&&this.age>(this.state==='happy'?3:1.2)&&!this.drag)this.setState('idle');
  if(this.state==='idle'&&!this.drag&&this.pointer.active&&Math.hypot(this.pointer.x-this.face.x,this.pointer.y-(this.face.y+this.box.h*.07))<this.box.w*.12){this.petStrength=.1;this.setState('curious');}
  if(this.time>this.nextBlink){this.blinkStart=this.time;this.nextBlink=this.time+3.7+Math.random()*4.2;}
  if(this.time>this.nextEar){this.earStart=this.time;this.nextEar=this.time+5+Math.random()*7;}
  let available=this.tool==='hand'&&!this.room.visit&&!this.rest.visible&&!this.pendingRestStart&&!this.drag&&!this.lookMode&&!this.hoverTimer&&!this.posture.active&&!this.postureWait&&!this.navigationCue&&!this.director.busy&&!this.destination&&!this.jumpOffset&&['idle','standing','arrive'].includes(this.state);
  if(available&&this.time-this.lastInteraction>7&&(this.clock.rhythm.rest||this.temperament.energy<.3||this.behavior.trips%3===0)){const place=this.room.choose(this.time,this.clock.rhythm,this.temperament.energy,this.behavior.enabled);if(place){this.visitFurniture(place,'routine');available=false;}}
  const intent=this.behavior.step(this.time,{available,position:{x:this.x,y:this.floor},space:this.groundSpace()});
  if(intent?.type==='walk')this.goTo(intent.target,false,true,'roam');
  if(intent?.type==='observe'){
   this.beginRest('floor');
  }
  if(intent?.type==='greet'){
   const name=this.temperament.greeting(this.previousGreeting);this.previousGreeting=name;this.behavior.nextMove=this.time+15*this.temperament.restScale;
   if(!this.action(name,'recall')){this.behavior.interact(this.time,12);this.petStrength=.6;this.setState('happy');}
  }
  if(!this.room.visit&&this.time>this.nextIdle&&this.time-this.lastInteraction>8&&this.tool==='hand'&&this.state==='idle'&&!this.drag&&!this.lookMode&&!this.hoverTimer&&!this.director.busy&&!['settling','greeting','recall'].includes(this.behavior.phase)){const name=chooseIdle(this.previousIdle);this.previousIdle=name;this.idleSign=Math.random()<.5?-1:1;this.action(name,'idle');this.nextIdle=this.time+12+Math.random()*14;}
  this.affection.step(this.petStrength,6,dt);this.lid.step(this.state==='sleep'?1:this.state==='happy'?.82:0,6,dt);
  // Gesture curves already ease to rest; a second spring would leave the
  // tongue visible beyond the action boundary and overlap the next action.
  this.tongueBlend.reset(this.state==='tongue'?tongueGesture(this.director.progress).extension:0);
  const sideAction=['pounce','catch','roomjump','jump'].includes(this.state),sideRest=this.bodyPose==='side'&&['standing','idle','alert','curious','happy','play','notice','turning','rising'].includes(this.state);
  const moving=['walk','run'].includes(this.state),sprite=moving||sideRest||sideAction||Boolean(CLIPS[this.state]);this.spriteBlend.step(sprite?1:0,17,dt);
  if(moving){const meta=LOCOMOTION[this.state];this.lastLocomotion=this.state;this.lastMotionFrame=meta.sourceFrame??Math.floor(this.stride*meta.count)%meta.count;this.lastClip=null;}
  else if(sideAction){this.lastLocomotion='walk';this.lastMotionFrame=LOCOMOTION.walk.sourceFrame;this.lastClip=null;}
  else if(['paw','groom'].includes(this.state)){this.lastClip=CLIPS[this.state];this.lastClipAge=this.age;this.lastLocomotion=null;}
  const preparing=['prepare','exit-prepare'].includes(this.room.visit?.phase);const crouchTarget=this.state==='jump'?jumpPose(this.director.progress).crouch:preparing?.5:this.tool!=='hand'&&this.hunt.phase==='waiting'?.7:this.state==='catch'?this.performance.crouch||0:0;this.crouch.step(crouchTarget,8,dt);
  this.portraitHeight.step(this.restHeight,7,dt);
  const walkVX=dt?(this.x-frameFrom.x)/dt:0,walkVY=dt?(this.floor-frameFrom.y)/dt:0,walkSpeed=Math.hypot(walkVX,walkVY);
  this.walkCycle.step({phase:this.stride,speed:walkSpeed,vx:walkVX,vy:walkVY,walking:this.state==='walk'&&!this.posture.active&&walkSpeed>.1},dt);
 }
 schedule(){
  cancelAnimationFrame(this.raf);this.raf=0;this.lastFrame=0;
  if(this.ready&&!this.destroyed&&!this.contextLost&&!this.paused&&!this.hidden&&!this.reduced&&!document.hidden)this.raf=requestAnimationFrame(t=>this.frame(t));else this.render();
 }
 frame(t){
  if(this.destroyed||this.paused||this.hidden||this.contextLost||document.hidden)return;
  const dt=this.lastFrame?clamp((t-this.lastFrame)/1000,0,.04):0;this.lastFrame=t;this.update(dt);this.render();this.raf=requestAnimationFrame(time=>this.frame(time));
 }
 render(){
  this.roomView.update(this.clock,this.hidden?null:this.room.visit);
  if(!this.ready||this.contextLost||this.destroyed)return;const r=this.renderer,c=this.ctx;r.clear();c.clearRect(0,0,this.w,this.h);this.shadow.hidden=this.hidden;this.hitElement.hidden=this.hidden;if(this.hidden)return;
  const b=this.box,blink=Math.max(this.reduced?(this.state==='sleep'?1:0):this.lid.value,this.reduced?0:blinkEnvelope(this.time-this.blinkStart,.34)),phase=this.reduced?0:this.time;
  const hit=this.interactionBox;
  Object.assign(this.hitElement.style,{left:`${hit.x+hit.w*.06}px`,top:`${hit.y+hit.h*.04}px`,width:`${hit.w*.88}px`,height:`${hit.h*.93}px`});
  const eyes={x:this.gazeX.value,y:this.gazeY.value,blink,pupil:clamp(this.startle+(1-this.clock.light)*.35+(this.tool!=='hand'?.2:0),0,1)};
  const pose={x:this.headX.value,y:this.headY.value,breath:this.reduced?0:Math.sin(phase*1.7),ear:0};
  if(!this.reduced&&this.time-this.earStart<1)pose.ear=Math.sin((this.time-this.earStart)*20)*Math.exp(-Math.max(0,this.time-this.earStart)*7);
  // The two legacy views have different silhouettes. Select one opaque view;
  // crossfading the full images creates two heads, extra legs and transparency.
  const react={pet:this.affection.value,startle:this.startle,sleep:this.state==='sleep'?1:0,time:phase};
  const view=this.bodyView;
  const gesture=this.state==='nuzzle'?nuzzlePose(this.reduced?.52:this.director.progress):{tilt:0,push:0,sway:0,bow:0};
  gesture.tilt*=this.nuzzleSign;gesture.sway*=this.nuzzleSign;
  if(this.state==='nuzzle'){eyes.blink=Math.max(eyes.blink,gesture.blink);pose.x*=1-gesture.push;pose.y*=1-gesture.push;pose.ear*=1-gesture.push;}
  const p=this.director.progress;
  react.crouch=this.crouch.value;react.sniff=this.state==='catch'?1:0;react.leap=this.state==='pounce'?Math.sin(p*Math.PI):0;react.pickup=this.state==='catch'?this.performance.pickup:0;
  if(this.room.visit?.id==='wardrobe'&&this.room.visit.phase==='rest'){const t=this.room.visit.elapsed%12;react.sniff=t<3?Math.sin(Math.PI*t/3)**2:0;}
  if(this.state==='settle'){const e=Math.sin(Math.PI*p)**2;gesture.sway=Math.sin(p*Math.PI*2)*.035*this.idleSign*e;gesture.bow=.014*e;gesture.tilt=.045*Math.sin(p*Math.PI*2)*e;}

  if(this.state==='ear')pose.ear=Math.sin(p*25)*Math.sin(Math.PI*p)**2*.8;
  react.tongue=this.reduced?(this.state==='tongue'?1:0):this.tongueBlend.value;
  if(this.state==='tongue'){
   const tongue=tongueGesture(this.reduced?.5:p);react.mouth=tongue.mouth;
   gesture.bow+=tongue.bow;eyes.blink=Math.max(eyes.blink,tongue.blink);
  }
  const performance=this.performance;
  react.vocal=performance.vocal||0;gesture.bow+=performance.bow||0;gesture.tilt+=performance.tilt||0;gesture.sway+=performance.sway||0;
  eyes.blink=Math.max(eyes.blink,performance.blink||0);pose.ear+=performance.ear||0;pose.breath+=(performance.breath||0)*Math.sin(phase*1.25);
  if(view==='rest'){
   const frame=this.rest.frame,meta=restSource(frame),rect=meta.rect,box={...this.interactionBox};
   if(!this.reduced){const breath=1+Math.sin(phase*1.65)*.003;box.y+=box.h*(1-breath);box.h*=breath;}
   let tile=[(rect[0]+.5)/meta.width,(rect[1]+.5)/meta.height,(rect[2]-1)/meta.width,(rect[3]-1)/meta.height];
   if(this.rest.side<0)tile=[tile[0]+tile[2],tile[1],-tile[2],tile[3]];
   r.draw(frame===14?this.restStretch:this.restSheet.texture,box,pose,eyes,react,{sprite:true,tile,region:frame===14?null:{texture:this.restSheet.region,id:frame+1}});
  }else if(view==='portrait')r.draw(this.portrait,b,pose,eyes,react,{gesture});
  else if(view==='posture'){
   const a=this.posture.active,meta=POSTURES[a.sheet],frame=this.posture.frame,rect=meta.rects[frame],sheet=this.postureSheets[a.sheet];
   let tile=[(rect[0]+.5)/meta.width,(rect[1]+.5)/meta.height,(rect[2]-1)/meta.width,(rect[3]-1)/meta.height];
   if(a.side<0)tile=[tile[0]+tile[2],tile[1],-tile[2],tile[3]];
   r.draw(sheet.texture,this.interactionBox,pose,eyes,react,{sprite:true,tile,region:{texture:sheet.region,id:frame+1}});
  }else if(view==='walk'||view==='run'){
   const name=view,meta=LOCOMOTION[name],frame=this.lastMotionFrame||0,rect=meta.rects[frame];
   const scale=b.h*meta.scale/meta.cellW,width=rect[2]*scale,height=rect[3]*scale;
   let tile=[(rect[0]+.5)/2172,(rect[1]+.5)/724,(rect[2]-1)/2172,(rect[3]-1)/724];
   if(this.facing.value<0)tile=[tile[0]+tile[2],tile[1],-tile[2],tile[3]];
   const box={x:this.x-width*.5,y:this.floor-(meta.baseline(frame)-rect[1])*scale-this.jumpOffset,w:width,h:height};
   const gait=meta.proceduralLegs?this.walkCycle.pose(this.facing.value):null;
   r.draw(name==='walk'?this.walkTexture:this.runTexture,box,pose,eyes,react,{sprite:true,tile,gait});
  }else if(view==='legacy'){
   const box=this.legacyBox,clip=CLIPS[this.director.active.name];
   r.draw(this.atlas,box,pose,eyes,react,{sprite:true,row:clip.row,frame:legacyFrame(this.director.active.name,this.director.progress)});
  }
  const shadowWidth=this.rest.visible?this.interactionBox.w*.8:this.posture.active?this.interactionBox.w*.7:this.sideVisible?this.locomotionBox.w*.78:b.h*.58;this.shadow.style.left=`${this.x-shadowWidth/2}px`;this.shadow.style.width=`${shadowWidth}px`;this.shadow.style.top=`${this.floor-8}px`;this.shadow.style.transform=`scale(${1-this.jumpOffset/700},${1-this.jumpOffset/350})`;this.shadow.style.opacity=String(1-this.jumpOffset/250);
  this.paintProps();
  if(document.querySelector('#inspect').open){document.querySelector('#eye-value').textContent=`${eyes.x.toFixed(2)}, ${eyes.y.toFixed(2)}`;document.querySelector('#head-value').textContent=`${pose.x.toFixed(2)}, ${pose.y.toFixed(2)}`;document.querySelector('#motion-value').textContent=`${this.state} · ${Math.hypot(this.velocity.x,this.velocity.y).toFixed(0)}px/s`;document.querySelector('#blink-value').textContent=blink>.7?'闭眼':'睁眼';document.querySelector('#hunt-value').textContent=this.hunt.phase;}
 }
 paintProps(){
  const c=this.ctx;
  if(this.laser.active){const l=this.laser;c.save();c.shadowColor='#fa363b';c.shadowBlur=13;c.fillStyle='#ff4146';c.beginPath();c.ellipse(l.x,l.y,4,2.7,0,0,Math.PI*2);c.fill();c.shadowBlur=0;c.fillStyle='#fff1ea';c.beginPath();c.arc(l.x-.5,l.y-.5,1.3,0,Math.PI*2);c.fill();c.restore();}
  if(this.marker&&this.time-this.marker.created<2.2){c.save();c.globalAlpha=Math.max(0,.65-(this.time-this.marker.created)*.25);c.strokeStyle='#8d9779';c.lineWidth=1;c.beginPath();c.ellipse(this.marker.x,this.marker.y,12,5,0,0,Math.PI*2);c.stroke();c.restore();}
  const f=this.feather;
  if(f.active){const a=this.anchor||{x:f.x+15,y:f.y-82};c.save();c.lineCap='round';c.strokeStyle='#aa8b68';c.lineWidth=4;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(a.x+38,a.y-60);c.stroke();c.strokeStyle='#a99c8e';c.lineWidth=1;c.beginPath();c.moveTo(a.x,a.y);c.quadraticCurveTo((a.x+f.x)*.5+10,(a.y+f.y)*.5,f.x,f.y);c.stroke();c.translate(f.x,f.y);c.rotate(Math.atan2(f.y-a.y,f.x-a.x)-Math.PI*.5);c.fillStyle='#b67d6d';c.beginPath();c.ellipse(0,9,7,19,-.2,0,Math.PI*2);c.fill();c.fillStyle='#cfaa8c';c.beginPath();c.ellipse(8,5,5,16,.35,0,Math.PI*2);c.fill();c.restore();}
  const b=this.ball;
  if(b.active){c.save();c.translate(b.x,b.y);const g=c.createRadialGradient(-4,-5,1,0,0,13);g.addColorStop(0,'#c7c9af');g.addColorStop(1,'#858b70');c.fillStyle=g;c.beginPath();c.arc(0,0,12,0,Math.PI*2);c.fill();c.strokeStyle='#d9d9bf';c.lineWidth=.8;for(let i=0;i<6;i++){c.beginPath();c.ellipse(0,0,5+i,11,i*.5+this.time,0,Math.PI*2);c.stroke();}c.restore();}
 }
 setPaused(value){this.exitLook();this.paused=value;this.release();if(value)this.voice.suspend();else if(!this.hidden)this.voice.resume();this.notify();this.schedule();}
 setHidden(value){this.exitLook();this.hidden=value;this.release();if(value)this.voice.suspend();else if(!this.paused)this.voice.resume();this.canvas.tabIndex=value?-1:0;this.canvas.setAttribute('aria-hidden',String(value));this.notify();this.render();this.schedule();}
 reset(){this.rest.clear();this.restIntent=null;this.pendingRestStart=null;this.walkCycle.reset();this.postureWait=null;this.room.cancel(this.time);this.roomTransfer=null;this.afterRoom=null;this.pendingPlace=null;this.roomWaypoints=[];this.posture.cancel();this.pendingAction=null;this.bodyPose='front';this.hunt.reset();this.behavior.interact(this.time,1.2);this.pendingNavigation=null;this.voice.stop();this.director.cancel();this.tongueBlend.reset(0);this.exitLook();this.nextIdle=this.time+10+Math.random()*8;this.lastBodyTap=null;this.lastGroundTap=null;this.setTool('hand');this.x=this.w*.43;this.floor=this.h*(this.w<800?.52:.76);this.jumpV=0;this.jumpOffset=0;this.spriteBlend.reset(0);this.lastLocomotion=null;this.lastClip=null;this.portraitHeight.reset(this.restHeight);this.behavior.interact(this.time,1.2);this.setState('idle');this.render();}
 get performance(){return performancePose(this.state,this.reduced?.5:this.director.progress,this.state==='meow'?this.voice.amplitude():null,!this.reduced&&this.state==='meow'?{elapsed:this.voice.actionElapsed??this.director.active?.elapsed??0,cue:ACTIONS.meow.cue,duration:this.voice.duration||.8}:null);}
 snapshot(){return {rest:this.rest.snapshot(),restIntent:this.restIntent?{...this.restIntent}:null,pendingRestStart:this.pendingRestStart?{...this.pendingRestStart}:null,walkCycle:this.walkCycle.snapshot(this.facing.value),motionFrame:this.lastMotionFrame,postureWait:this.postureWait?{...this.postureWait}:null,render:{...this.renderer.metrics,bodyView:this.bodyView},queued:{action:this.pendingAction?.name||null,place:this.pendingPlace?.id||null,afterRoom:this.afterRoom?{...this.afterRoom}:null},clock:this.clock.snapshot(),room:this.room.snapshot(),roomTransfer:this.roomTransfer?{...this.roomTransfer}:null,furniture:this.roomView.layout,roomWaypoints:this.roomWaypoints.length,crouch:this.crouch.value,muzzle:this.bodyPose==='side'?this.muzzle:null,needs:this.temperament.snapshot(),hunt:this.hunt.snapshot(),posture:this.posture.snapshot(),bodyPose:this.bodyPose,navigationCue:this.navigationCue?{...this.navigationCue}:null,pendingAction:this.pendingAction?.name||null,sheetRegions:Object.fromEntries(Object.entries(this.postureSheets||{}).map(([k,v])=>[k,v?.counts])),behavior:this.behavior.snapshot(this.time),interactionBox:this.interactionBox,voice:this.voice.snapshot(),performance:this.performance,action:this.director.active?.name||null,actionProgress:this.director.progress,featherJumps:this.featherJumps,history:this.history.map(x=>({...x})),laser:{...this.laser},tongue:this.tongueBlend.value,lookMode:this.lookMode,hoverElapsed:this.hoverSince===null?0:(performance.now()-this.hoverSince)/1000,previousIdle:this.previousIdle,gesture:this.state==='nuzzle'?nuzzlePose(this.director.progress):null,ready:this.ready,name:'多多',state:this.state,tool:this.tool,paused:this.paused,hidden:this.hidden,reduced:this.reduced,rafActive:Boolean(this.raf),x:this.x,y:this.floor,velocity:Math.hypot(this.velocity.x,this.velocity.y),destination:this.destination?{...this.destination}:null,route:this.route.length,stride:this.stride,jump:this.jumpOffset,gaze:{x:this.gazeX.value,y:this.gazeY.value},head:{x:this.headX.value,y:this.headY.value},target:{...this.eyeTarget},face:this.face,box:this.box,blink:this.lid.value,ball:{...this.ball},feather:{x:this.feather.x,y:this.feather.y},time:this.time};}
 destroy(){this.clearHover();this.destroyed=true;cancelAnimationFrame(this.raf);this.raf=0;this.release();this.events.abort();this.resizeObserver.disconnect();this.layoutObserver.disconnect();this.voice.destroy();this.renderer.destroy();}
}

const ui=new AbortController(),on=(el,name,fn)=>el.addEventListener(name,fn,{signal:ui.signal});
let pet;
try{
 pet=new DuoDuo(document.querySelector('#stage'));window.__duoduo=Object.freeze({snapshot:()=>pet.snapshot()});
 pet.load().catch(error=>{document.querySelector('#loading').textContent=`多多素材加载失败：${error.message}。请通过本地 HTTP 服务打开。`;console.error(error);pet.destroy();});
 document.querySelectorAll('[data-tool]').forEach(button=>on(button,'click',()=>{pet.setTool(button.dataset.tool);document.querySelectorAll('[data-tool]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));}));
 on(document.querySelector('#voice-toggle'),'click',e=>{pet.voice.setEnabled(!pet.voice.enabled);e.currentTarget.textContent=pet.voice.enabled?'声音：开':'声音：关';e.currentTarget.setAttribute('aria-pressed',String(pet.voice.enabled));});
 document.querySelectorAll('[data-action]').forEach(button=>on(button,'click',()=>pet.action(button.dataset.action)));
 on(document.querySelector('#roam'),'click',()=>pet.setRoaming(!pet.behavior.enabled));
 on(document.querySelector('#run'),'click',()=>{if(pet.paused||pet.hidden)return;pet.runCircuit();document.querySelectorAll('[data-tool]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tool==='hand')));});
 on(document.querySelector('#gait'),'click',e=>{pet.forceRun=!pet.forceRun;e.currentTarget.textContent=pet.forceRun?'步伐：跑起来':'步伐：慢慢走';e.currentTarget.setAttribute('aria-pressed',String(pet.forceRun));if(pet.destination)pet.destination.run=pet.forceRun;});
 on(document.querySelector('#pause'),'click',e=>{pet.setPaused(!pet.paused);e.currentTarget.textContent=pet.paused?'继续':'暂停';e.currentTarget.setAttribute('aria-pressed',String(pet.paused));});
 on(document.querySelector('#hide'),'click',e=>{pet.setHidden(!pet.hidden);e.currentTarget.textContent=pet.hidden?'显示':'隐藏';e.currentTarget.setAttribute('aria-pressed',String(pet.hidden));});
 on(document.querySelector('#reset'),'click',()=>{pet.reset();document.querySelectorAll('[data-tool]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tool==='hand')));});
 on(document.querySelector('#inspect'),'toggle',()=>pet.render());
 document.querySelectorAll('[data-furniture],[data-place]').forEach(button=>on(button,'click',()=>pet.visitFurniture(button.dataset.furniture||button.dataset.place)));
 on(document.querySelector('#leave-place'),'click',()=>pet.leaveRoom());
 on(document.querySelector('#time-slider'),'input',e=>pet.setRoomTime(Number(e.target.value)));
 document.querySelectorAll('[data-hour]').forEach(button=>on(button,'click',()=>pet.setRoomTime(Number(button.dataset.hour)*60)));
 document.querySelectorAll('[data-time-mode]').forEach(button=>on(button,'click',()=>{const mode=button.dataset.timeMode,date=new Date(),minutes=mode==='natural'?date.getHours()*60+date.getMinutes()+date.getSeconds()/60:pet.clock.minutes;pet.setRoomTime(minutes,mode);}));
}catch(error){document.querySelector('#loading').textContent=error.message;console.error(error);}
on(window,'pagehide',()=>{pet?.destroy();ui.abort();});window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});

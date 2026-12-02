import {POSTURES} from './posture.mjs';
import {hasLegacyAtlas} from './project-assets.mjs';
// One catalog for assets, playback, priorities, gait calibration and gesture curves.
export const ASSETS=Object.freeze({
 portrait:'./library/generated/duoduo-portrait-v1.png',closed:'./library/generated/duoduo-closed-v1.png',
 ...(hasLegacyAtlas?{legacy:'./library/generated/duoduo-actions.png'}:{}),walk:'./library/generated/duoduo-walk-v3.png',
 run:'./library/generated/duoduo-run-v2.png',tongue:'./library/generated/duoduo-tongue-v4.png',mouth:'./library/generated/duoduo-meow-v7.png'
});
export const ACTIONS=Object.freeze({
 idle:{label:'静坐',priority:0,loop:true},
 standing:{label:'站着观察',priority:0,loop:true},
 loaf:{label:'趴着歇会儿',priority:5,loop:true,render:'rest',clock:'rest-player'},
 curl:{label:'蜷起来休息',priority:5,duration:3.1,render:'rest',clock:'rest-player'},
 stretch:{label:'趴着伸展',priority:15,duration:4.6,render:'rest',clock:'rest-player'},
 roomjump:{label:'家具间轻跃',priority:80,duration:.85,render:'side',interruptible:false,clock:'room-transfer'},
 sleep:{label:'坐姿打盹',priority:5,loop:true},
 walk:{label:'走路',priority:10,loop:true},run:{label:'奔跑',priority:10,loop:true},
 happy:{label:'摸摸头',priority:20,duration:3},
 sniff:{label:'靠近闻闻',priority:22,duration:2.5,locked:true,interruptible:true,render:'portrait',cooldown:.4},
 greet:{label:'安心慢眨眼',priority:22,duration:2.7,locked:true,interruptible:true,render:'portrait',cooldown:.4},
 notice:{label:'注意到目标',priority:0,loop:true},
 rising:{label:'起身',priority:15,duration:POSTURES.rise.duration,render:'posture',interruptible:true},
 sitting:{label:'坐下',priority:15,duration:POSTURES.rise.duration,render:'posture',interruptible:true},
 turning:{label:'转身',priority:15,duration:POSTURES.turn.duration,render:'posture',interruptible:true},
  paw:{label:'伸爪试探',priority:40,duration:2.1,locked:true,interruptible:true,render:'legacy',sequence:'out-and-back'},
  groom:{label:'舔舔爪子',priority:35,duration:3.2,locked:true,interruptible:true,render:'legacy',sequence:'return-neutral'},
 nuzzle:{label:'侧脸蹭蹭',priority:70,duration:4.2,locked:true,render:'portrait',cooldown:.5},
 tongue:{label:'吐吐舌头',priority:55,duration:3.4,locked:true,render:'portrait',cooldown:.6},
 meow:{label:'喵一声',priority:50,duration:2.2,locked:true,render:'portrait',cooldown:.8,audio:'meow',cue:.28},
 mouth:{label:'张张嘴',priority:45,duration:2.2,locked:true,render:'portrait',cooldown:.4},
 yawn:{label:'打个哈欠',priority:30,duration:4.6,locked:true,interruptible:true,render:'portrait',cooldown:5},
 glance:{label:'看看四周',priority:5,duration:4.8,locked:true,interruptible:true,render:'portrait'},
 doze:{label:'困困点头',priority:5,duration:7.2,locked:true,interruptible:true,render:'portrait'},
 settle:{label:'换个舒服姿势',priority:5,duration:4.0,locked:true,interruptible:true,render:'portrait'},
 ear:{label:'听听小动静',priority:5,duration:2.8,locked:true,interruptible:true,render:'portrait'},
 pounce:{label:'扑向激光点',priority:85,duration:.85,locked:true,render:'side',cooldown:1.7},
 catch:{label:'抓住毛球',priority:65,duration:3.2,locked:true,interruptible:true,render:'side',cooldown:1.2},
 jump:{label:'轻轻一跃',priority:100,duration:1.12,locked:true,render:'current',cooldown:.65}
});
export const SPRITE_CLIPS=Object.freeze({
 paw:{row:3,frames:4,fps:5,duration:1.4,label:'伸爪试探'},
 jump:{row:4,frames:5,fps:6,duration:1.12,label:'轻轻一跃'},
 pounce:{row:4,frames:5,fps:7,duration:.78,label:'扑向红点'},
 groom:{row:7,frames:6,fps:5,duration:2.4,label:'舔舔爪子'},
 walkRight:{row:1,frames:8,fps:8,duration:Infinity,label:'慢慢走来'},
 walkLeft:{row:2,frames:8,fps:8,duration:Infinity,label:'慢慢走来'}
});
export const LOCOMOTION=Object.freeze({
 walk:{count:8,cellW:543,baseline:frame=>frame<4?304:665,
  rects:Array.from({length:8},(_,i)=>[(i%4)*543+8,Math.floor(i/4)*362+32,527,285]),
  scale:1.15,strideRatio:.21,maxSpeed:105,proceduralLegs:true,sourceFrame:2},
 run:{count:8,cellW:543,baseline:frame=>frame<4?317:650,
  rects:[[21,88,472,235],[559,86,486,229],[1093,84,538,208],[1646,85,501,237],[22,423,506,232],[575,424,476,229],[1104,425,495,231],[1653,425,479,230]],
  scale:1.30,strideRatio:.42,maxSpeed:285,proceduralLegs:false}
});

export class ActionDirector {
 constructor(){this.active=null;this.clock=0;this.cooldowns=new Map();this.sequence=0;}
 request(name,options={}){
  const base=ACTIONS[name];
  const definition=base&&{...base,duration:Number.isFinite(options.duration)?Math.max(base.duration,Math.min(8,options.duration)):base.duration};
  if(!definition?.locked||this.clock<(this.cooldowns.get(name)||0))return false;
  if(this.active&&(!this.active.definition.interruptible||definition.priority<=this.active.definition.priority))return false;
  this.active={name,definition,elapsed:0,id:++this.sequence};return true;
 }
 tick(dt){
  this.clock+=dt;if(!this.active)return null;
  this.active.elapsed+=dt;if(this.active.elapsed<this.active.definition.duration)return null;
  const finished=this.active.name;
  this.cooldowns.set(finished,this.clock+(this.active.definition.cooldown||0));this.active=null;return finished;
 }
 get busy(){return Boolean(this.active);}
 get progress(){return this.active?Math.min(1,this.active.elapsed/this.active.definition.duration):0;}
 allowsState(name){return !this.active||this.active.name===name;}
 cancel(){this.active=null;}
}

export function nuzzlePose(progress){
 const t=Math.max(0,Math.min(1,progress)),s=x=>{x=Math.max(0,Math.min(1,x));return x*x*x*(x*(x*6-15)+10);};
 // Anticipate, present cheek, lean into the hand, slide slowly, then recover.
 const approach=s(t/.24),release=1-s((t-.70)/.30),contact=approach*release;
 const stroke=s((t-.27)/.36),lean=(.65+.35*stroke)*contact;
 return {tilt:(-.11+.46*stroke)*contact,push:contact,sway:.065*lean,
  bow:(-.024+.065*stroke)*contact,blink:.94*contact,expression:contact};
}

export function tonguePose(progress){
 return tongueGesture(progress).extension;
}

export function tongueGesture(progress){
 const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*t*(t*(t*6-15)+10);};
 const t=Math.max(0,Math.min(1,progress));
 // Prepare the lips first, slide the rounded tip out, hold, withdraw, then
 // close the lips. Each channel has neutral C2-continuous boundaries.
 const mouth=smooth((t-.025)/.16)*(1-smooth((t-.83)/.15));
 return {
  extension:smooth((t-.14)/.28)*(1-smooth((t-.61)/.25)),
  mouth,bow:.006*mouth,blink:.12*smooth(t/.18)*(1-smooth((t-.72)/.22))
 };
}

export const IDLE_ACTIONS=Object.freeze(['glance','doze','settle','ear',...(hasLegacyAtlas?['groom']:[]),'yawn']);
export function chooseIdle(previous,random=Math.random){
 const choices=IDLE_ACTIONS.filter(name=>name!==previous);
 return choices[Math.min(choices.length-1,Math.floor(random()*choices.length))];
}

export function gaitAdvance(phase,distance,height,name){
 const clip=LOCOMOTION[name];
 // The stance moves each planted paw back by 13% of sprite width over 62% of
 // a cycle. This stride distance cancels the root's forward movement.
 const width=height*clip.scale*(name==='walk'?527:510)/clip.cellW;
 return phase+distance/Math.max(20,width*clip.strideRatio);
}

export function legOffset(phase){
 const q=((phase%1)+1)%1;
 if(q<.62)return {x:.065-q/.62*.13,y:0,planted:true};
 const t=(q-.62)/.38,s=t*t*t*(t*(t*6-15)+10),m=-.13/.62*.38;
 return {x:-.065+.13*s+m*(t-s),y:-64*t**3*(1-t)**3*.055,planted:false};
}

// Shared contact curve: match stance velocity and zero acceleration at both
// swing boundaries, including the wrap. No second image sequence drives legs.
export const WALK_LEG_GLSL=`
vec2 leg(float phase){
 float q=fract(phase);
 if(q<.62)return vec2(.065-q/.62*.13,0.);
 float t=(q-.62)/.38,s=t*t*t*(t*(t*6.-15.)+10.);
 return vec2(-.065+.13*s+(-.13/.62*.38)*(t-s),-64.*t*t*t*pow(1.-t,3.)*.055);
}`;

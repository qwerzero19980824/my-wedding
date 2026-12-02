import {Axis} from './physics.mjs?v=12';

// Source-frame ownership. Transparent gaps separate the photographed legs;
// below the stationary attachment band each source pixel has one owner.
export function walkPart(x,y){
 if(y<.64||x>=.50&&x<=.55)return 0;
 const smooth=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};
 const rear=.24+(.29335-.24)*smooth(.72,.94,y),front=.7425+(.76915-.7425)*smooth(.72,.94,y);
 return x<.5?(x<rear?1:3):(x<front?2:4);
}
export const WALK_PART_GLSL=`
float walkPart(vec2 uv){
 if(uv.y<.64||(uv.x>=.50&&uv.x<=.55))return 0.;
 float rear=mix(.24,.29335,smoothstep(.72,.94,uv.y));
 float front=mix(.7425,.76915,smoothstep(.72,.94,uv.y));
 return uv.x<.5?(uv.x<rear?1.:3.):(uv.x<front?2.:4.);
}`;

// One walk cycle spans travel and rest. Facing controls the source texture;
// heading controls the ground plane. Vertical travel must never mirror a cat.
export class WalkCycle {
 constructor(){this.blend=new Axis();this.headingX=new Axis(1);this.headingY=new Axis();this.heading={x:1,y:0};this.phase=0;}
 step({phase,speed,vx,vy,walking},dt){
  this.phase=phase;
  if(walking&&speed>.5){
   const x=vx/speed,y=vy/speed;
   if(this.settled){this.headingX.reset(x);this.headingY.reset(y);}
   else{this.headingX.step(x,9,dt);this.headingY.step(y,9,dt);}
   this.heading={x:this.headingX.value,y:this.headingY.value};
  }
  this.blend.step(walking?1:0,13,dt);
  if(!walking&&this.blend.value<.0001)this.blend.reset(0);
 }
 reset(){this.blend.reset(0);}
 get settled(){return this.blend.value<.025;}
 pose(facing=1){return {phase:this.phase,x:this.heading.x,y:this.heading.y,facing:facing<0?-1:1,weight:this.blend.value};}
 snapshot(facing=1){return {...this.pose(facing),settled:this.settled,sourceFrame:2};}
}

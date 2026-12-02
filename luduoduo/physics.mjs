export const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export const mix=(a,b,t)=>a+(b-a)*t;
export const smoothstep=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
// Eyes acquire the target first; the slower neck follows over roughly 2 seconds.
export const GAZE_RESPONSE=Object.freeze({headX:2.7,headY:2.5,eyeX:5.8,eyeY:5.4});

// Exact critically damped spring; response does not depend on refresh rate.
export function spring(value,velocity,target,omega,dt){
  const displacement=value-target;
  const impulse=velocity+omega*displacement;
  const decay=Math.exp(-omega*dt);
  return {value:target+(displacement+impulse*dt)*decay,velocity:(velocity-omega*impulse*dt)*decay};
}
export class Axis {
  constructor(value=0){this.value=value;this.velocity=0;}
  step(target,omega,dt){const next=spring(this.value,this.velocity,target,omega,dt);this.value=next.value;this.velocity=next.velocity;return this.value;}
  reset(value=0){this.value=value;this.velocity=0;}
}
// A new fixation reaches the eyes immediately. The neck waits for a stable
// intent; fast cursor reversals must not drag the head back and forth.
export class GazeRig {
  constructor(){
    this.x=new Axis();this.y=new Axis();this.headX=new Axis();this.headY=new Axis();
    this.intent={x:0,y:0};this.neck={x:0,y:0};this.held=0;this.pursuit=0;
  }
  step(target,dt,follow=true){
    // Cursor tracking is an opt-in intent (five-second hover, navigation or
    // a toy). Exiting it lets both eyes and neck settle together.
    if(!follow)target={x:0,y:0};
    this.pursuit+=dt;
    if(Math.hypot(target.x-this.intent.x,target.y-this.intent.y)>.16){
      if(target.x*this.intent.x<0&&Math.abs(target.x-this.intent.x)>.8)this.pursuit=0;
      this.intent={...target};this.held=0;
    }else this.held+=dt;
    // Small motion within a fixation stays continuous after the acquisition.
    // A sustained sweep also guides the neck; it must not wait forever for
    // the mouse to stop. The eye still leads each new large fixation.
    if(this.held>=.18||this.pursuit>.45){this.neck={...target};}
    if(this.held>=.18)this.pursuit=0;
    this.headX.step(this.neck.x*.78,GAZE_RESPONSE.headX,dt);
    this.headY.step(this.neck.y*.55,GAZE_RESPONSE.headY,dt);
    const residual={x:target.x-this.headX.value*.48,y:target.y*.90-this.headY.value*.42};
    const length=Math.max(1,Math.hypot(residual.x,residual.y));
    this.x.step(follow?residual.x/length:0,GAZE_RESPONSE.eyeX,dt);
    this.y.step(follow?residual.y/length:0,GAZE_RESPONSE.eyeY,dt);
  }
  reset(target={x:0,y:0},follow=false){
    if(!follow)target={x:0,y:0};
    this.intent={...target};this.neck={...target};this.held=.18;
    this.pursuit=0;this.headX.reset(target.x*.78);this.headY.reset(target.y*.55);
    this.x.reset(follow?target.x-this.headX.value*.48:0);
    this.y.reset(follow?target.y*.90-this.headY.value*.42:0);
  }
}
export function gazeTarget(pointer,face,range){
  const dx=(pointer.x-face.x)/range.x,dy=(pointer.y-face.y)/range.y;
  // A shared conjugate target prevents the two eyes converging or crossing.
  const length=Math.hypot(dx,dy),scale=length>1?1/length:1;
  return {x:dx*scale,y:dy*scale};
}
export function blinkEnvelope(elapsed,duration=.23){
  const t=clamp(elapsed/duration,0,1);
  return Math.sin(Math.PI*t)**2;
}
export {SPRITE_CLIPS as CLIPS} from './action-library.mjs';
export function frameAt(clip,time,loop=true){return loop?Math.floor(Math.max(0,time)*clip.fps)%clip.frames:Math.min(clip.frames-1,Math.floor(Math.max(0,time)*clip.fps));}

// Stop-distance control for a two-dimensional ground plane.
export function groundStep(position,velocity,target,maxSpeed,dt){
  const dx=target.x-position.x,dy=target.y-position.y,distance=Math.hypot(dx,dy);
  if(dt<=0)return {...position,vx:velocity.x,vy:velocity.y,arrived:false,distance};
  const acceleration=Math.max(240,maxSpeed*2),brake=acceleration*dt;
  // Reserve both this frame's travel and the remaining braking distance.
  // A filtered sqrt(distance) target used to reach the last 2 px at ~80 px/s.
  const safeSpeed=distance?2*acceleration*distance/(Math.sqrt(brake*brake+2*acceleration*distance)+brake):0;
  const speed=Math.min(maxSpeed,safeSpeed);
  const tx=distance?dx/distance*speed:0,ty=distance?dy/distance*speed:0;
  const change=Math.hypot(tx-velocity.x,ty-velocity.y),k=change?Math.min(1,brake/change):1;
  const vx=mix(velocity.x,tx,k),vy=mix(velocity.y,ty,k);
  if(distance<.08&&Math.hypot(velocity.x,velocity.y)<2&&Math.hypot(vx,vy)<2)return {x:target.x,y:target.y,vx:0,vy:0,arrived:true,distance};
  return {x:position.x+vx*dt,y:position.y+vy*dt,vx,vy,arrived:false,distance};
}

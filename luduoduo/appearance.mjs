// Exactly one opaque body view owns each frame. Expressions stay on that mesh.
export function bodyView({rest=false,posture=null,state='idle',bodyPose='front',action=null}={}){
 if(rest)return 'rest';
 if(posture)return 'posture';
 if(action==='paw'||action==='groom')return 'legacy';
 if(state==='run')return 'run';
 if(state==='walk'||bodyPose==='side')return 'walk';
 return 'portrait';
}

// Neutral endpoints prevent a raised paw or grooming pose cutting straight back
// to the resting portrait. No whole-image opacity blending is involved.
export const LEGACY_SEQUENCES=Object.freeze({paw:[0,1,2,3,2,1,0],groom:[0,1,2,3,4,3,2,1,0]});
export function legacyFrame(name,progress){const frames=LEGACY_SEQUENCES[name];return frames?frames[Math.min(frames.length-1,Math.floor(Math.max(0,Math.min(1,progress))*frames.length))]:0;}

export function jumpPose(progress,height=76){
 const t=Math.max(0,Math.min(1,progress));
 const smooth=x=>{if(x<1e-12)return 0;if(x>1-1e-12)return 1;return x*x*x*(x*(x*6-15)+10);};
 const flight=Math.max(0,Math.min(1,(t-.16)/.64)),air=t>.16&&t<.8;
 const landing=t>.8&&t<1?Math.sin(Math.PI*(t-.8)/.2)**2:0;
 return {height:air?Math.sin(Math.PI*flight)**2*height:0,
  crouch:t<.16?smooth(t/.16)*.7:t<.8?(1-smooth((t-.16)/.13))*.7:landing*.45,
  landing:landing*.7};
}

// The same local landmark and deformation as the standing mesh in rig-renderer.
// Use the rendered mouth for contact; the body centre is not a contact point.
export function sideMuzzle(box,{side=1,pickup=0,crouch=0,sniff=0,time=0,headX=0}={}){
 const smooth=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};
 const u0=.955+8/box.w,v0=.43,angle=pickup*.50,dx=(u0-.76)*box.w,dy=(v0-.38)*box.h;
 const weight=1-smooth(.45,1.30,Math.hypot((u0-.85)/.24,(v0-.27)/.36));
 const body=1-smooth(.55,.96,v0),head=Math.exp(-(((u0-.83)/.15)**2))*(1-smooth(.25,.49,v0));
 const u=u0+((dx*Math.cos(angle)-dy*Math.sin(angle))/box.w+.76-u0)*weight+(u0-.5)*crouch*.035*body;
 const v=v0+((dx*Math.sin(angle)+dy*Math.cos(angle))/box.h+.38-v0)*weight+crouch*.10*body*(.4+.6*u0)+head*(crouch*.04+sniff*.012*Math.sin(time*8))-Math.sin(time*1.7)*.002*(1-smooth(.49,.91,v0));
 return {x:box.x+box.w*((side<0?1-u:u)+head*headX*.006),y:box.y+box.h*v};
}

// Pure performance channels: a renderer never owns action timing or sounds.
const clamp=x=>Math.max(0,Math.min(1,x));
export const ease=x=>{x=clamp(x);return x*x*x*(x*(x*6-15)+10);};
const pulse=(t,start,rise,fall,end)=>ease((t-start)/(rise-start))*(1-ease((t-fall)/(end-fall)));

export function vocalPose(progress,name='meow',amplitude=null,timing=null){
 const t=clamp(progress),yawn=name==='yawn';
 const open=timing?pulse(timing.elapsed,.055,.28,timing.cue+timing.duration-.1,timing.cue+timing.duration+.23):yawn?pulse(t,.10,.40,.61,.92):pulse(t,.055,.20,.57,.78);
 const voice=amplitude===null?1:.45+.55*clamp(amplitude*1.6);
 return {vocal:open*(yawn?1:voice*.78),blink:yawn?pulse(t,.04,.3,.78,.99)*.96:open*.10,
  bow:(yawn?-.018:-.006)*open,tilt:(yawn?.035:.012)*Math.sin(Math.PI*t)*open,
  breath:(yawn?.35:.12)*open};
}

export function dozePose(progress){
 const t=clamp(progress),rest=pulse(t,0,.25,.79,1);
 // Two unequal, slow nods: drift down, catch oneself, drift deeper, wake.
 const nod=(.48*pulse(t,.10,.30,.37,.45)+pulse(t,.41,.62,.73,.94))*rest;
 return {blink:Math.max(.92*rest,.98*nod),bow:.036*nod,
  tilt:.040*nod,sway:.009*rest,breath:.65*rest,ear:-.18*rest};
}

export function performancePose(name,progress,amplitude=null,timing=null){
 if(name==='catch'){const t=clamp(progress);return {pickup:pulse(t,.08,.30,.48,.80),crouch:1.65*pulse(t,0,.18,.52,.94)};}
 if(name==='sniff'){const t=clamp(progress),e=pulse(t,0,.25,.72,1);return {bow:.014*e+Math.sin(t*24)*.002*e,sway:.008*e,blink:.14*e};}
 if(name==='greet'){const t=clamp(progress);return {blink:.94*pulse(t,.05,.32,.60,.96),tilt:.035*Math.sin(Math.PI*t),breath:.18*Math.sin(Math.PI*t)};}
 if(name==='meow'||name==='mouth'||name==='yawn')return vocalPose(progress,name,amplitude,timing);
 if(name==='doze')return dozePose(progress);
 return {};
}

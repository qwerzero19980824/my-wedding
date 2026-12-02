// Observable needs, driven only by simulation time and direct interaction.
const clamp=v=>Math.max(0,Math.min(1,v));
export class Temperament {
 constructor(){this.energy=.82;this.interest=.68;this.trust=.55;this.overload=0;this.lastStimulus=null;this.repetitions=0;}
 step(dt,{speed=0,toy=false,resting=false,petting=false}={}){
  this.energy=clamp(this.energy+dt*(resting?.016:speed>155?-.014:speed>15?-.004:.005));
  this.interest=clamp(this.interest+dt*(toy?-.0008:.0007));
  this.overload=Math.max(0,this.overload-dt*.025);
  if(petting)this.trust=clamp(this.trust+dt*.009);
 }
 stimulate(kind){
  this.repetitions=kind===this.lastStimulus?this.repetitions+1:0;this.lastStimulus=kind;
  this.interest=clamp(this.interest+(this.repetitions<2?.09:-.035));
  if(kind==='pet')this.trust=clamp(this.trust+.025);
  if(kind==='jump'||kind==='pounce'){this.energy=clamp(this.energy-.035);this.interest=clamp(this.interest+.025);}
 }
 startle(){this.overload=clamp(this.overload+.3);}
 get speedScale(){return .74+this.energy*.26;}
 get noticeDelay(){return .18+(1-this.energy)*.3+(1-this.interest)*.12;}
 get restScale(){return 1+(1-this.energy)*1.6;}
 greeting(previous=null){
  const choices=this.energy<.3?['greet','sniff']:this.trust>.6?['nuzzle','sniff','greet']:['sniff','greet','nuzzle'];
  return choices.find(x=>x!==previous)||choices[0];
 }
 get description(){return this.overload>.5?'先慢一点，多多想缓一缓':this.energy<.3?'多多有点累，脚步慢了下来':this.interest<.35?'多多想换一种玩法':this.trust>.68?'多多更愿意靠近你了':'多多还想陪你玩一会儿';}
 snapshot(){return {energy:this.energy,interest:this.interest,trust:this.trust,overload:this.overload,description:this.description};}
}

// Hunt clock does not play actions. The coordinator alone commits a strike.
export class HuntSequence {
 constructor(){this.reset();}
 reset(){this.phase='tracking';this.held=0;this.nearHeld=0;this.target=null;this.struck=null;this.catches=0;}
 observe(point,distance,dt,{moving=false,interest=1,repeatRadius=18,nearRange=90}={}){
  if(!this.target||Math.hypot(point.x-this.target.x,point.y-this.target.y)>12){this.target={...point};this.held=0;this.nearHeld=0;this.phase='tracking';}
  this.held=moving?0:this.held+dt;
  if(this.struck&&Math.hypot(point.x-this.struck.x,point.y-this.struck.y)<repeatRadius){this.phase='searching';return 'watch';}
  if(distance>nearRange){this.nearHeld=0;this.phase=this.held>.25?'stalking':'tracking';return 'approach';}
  this.nearHeld=moving?0:this.nearHeld+dt;
  if(this.held<.4||this.nearHeld<.2){this.phase='tracking';return 'watch';}
  const wait=.65+(1-interest)*.65;
  if(this.nearHeld<wait){this.phase='waiting';return 'crouch';}
  this.phase='poised';return 'strike';
 }
 strike(point){this.struck={...point};this.phase='pouncing';this.catches++;}
 snapshot(){return {phase:this.phase,held:this.held,catches:this.catches};}
}

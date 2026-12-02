import {meowBinding} from './media-store.mjs?v=7';

// One local audio source, one clock, no autoplay or overlapping vocal actions.
export class VoiceEngine {
 constructor(){this.enabled=true;this.volume=.55;this.ready=false;this.played=0;this.ticket=0;this.label='示范猫叫';this.error=null;this.actionStartedAt=null;}
 async load(){
  const ticket=++this.ticket;
  try{
   const AudioContextClass=window.AudioContext||window.webkitAudioContext;
   if(!AudioContextClass)throw new Error('当前浏览器暂不支持声音。');
   this.context||=new AudioContextClass();this.master||=this.context.createGain();this.master.disconnect();this.master.connect(this.context.destination);
   this.master.gain.value=this.enabled?this.volume:0;
   const binding=await meowBinding();
   const data=binding?await binding.media.blob.arrayBuffer():await (await fetch(new URL('./library/audio/meow-dan-crosby.ogg',import.meta.url))).arrayBuffer();
   const buffer=await this.context.decodeAudioData(data);if(ticket!==this.ticket||this.destroyed)return;
   this.buffer=buffer;this.offset=Math.max(0,Math.min(binding?.start||0,buffer.duration-.05));
   this.duration=Math.min(6.5,buffer.duration-this.offset,Math.max(.1,(binding?.end??buffer.duration)-this.offset));
   this.label=binding?binding.media.name:'示范猫叫 · Dan Crosby / CC BY-SA 3.0';this.ready=true;this.error=null;
  }catch(error){this.error=error.message;this.ready=false;}
 }
 play(cue=.28){
  this.stop();if(!this.ready||!this.enabled)return;
  const token=this.ticket;
  this.context.resume().then(()=>{
   if(this.destroyed||token!==this.ticket||!this.enabled)return;
   const source=this.context.createBufferSource();source.buffer=this.buffer;source.connect(this.master);
   this.actionStartedAt=this.context.currentTime;this.startAt=this.actionStartedAt+cue;this.source=source;this.played++;
   source.onended=()=>{source.disconnect();if(this.source===source){this.source=null;this.startAt=null;}};
   source.start(this.startAt,this.offset,this.duration);
  }).catch(error=>{this.error=error.message;});
 }
 amplitude(){
  if(!this.source||this.startAt===null)return null;
  const elapsed=this.context.currentTime-this.startAt;if(elapsed<0||elapsed>=this.duration)return 0;
  const data=this.buffer.getChannelData(0),rate=this.buffer.sampleRate,start=Math.floor((this.offset+elapsed)*rate),end=Math.min(data.length,start+Math.floor(rate*.035));
  let sum=0;for(let i=start;i<end;i+=4)sum+=data[i]*data[i];
  return Math.min(1,Math.sqrt(sum/Math.max(1,(end-start)/4))*5);
 }
 get actionElapsed(){return this.actionStartedAt===null?null:this.context.currentTime-this.actionStartedAt;}
 stop(keepClock=false){this.ticket++;if(this.source){this.source.onended=null;try{this.source.stop();}catch{}this.source.disconnect();this.source=null;}this.startAt=null;if(!keepClock)this.actionStartedAt=null;}
 suspend(){this.context?.suspend().catch(()=>{});}
 resume(){if(this.source||this.actionStartedAt!==null)this.context?.resume().catch(()=>{});}
 setEnabled(enabled){this.enabled=enabled;if(this.master)this.master.gain.setTargetAtTime(enabled?this.volume:0,this.context.currentTime,.035);if(!enabled)this.stop(true);}
 snapshot(){return {ready:this.ready,enabled:this.enabled,playing:Boolean(this.source),played:this.played,label:this.label,duration:this.duration||0,elapsed:this.actionElapsed,contextState:this.context?.state||'unavailable',error:this.error};}
 destroy(){this.destroyed=true;this.stop();this.context?.close().catch(()=>{});}
}

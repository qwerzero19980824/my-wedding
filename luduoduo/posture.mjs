// Generated transition sheets. Rectangles follow actual alpha components,
// rather than assuming the image model obeyed its requested square grid.
const SOURCE_POSTURES={
 rise:{file:'./library/generated/duoduo-rise-v9.png',width:1774,height:887,duration:1.3,
  rects:[[108,69,267,366],[504,72,291,363],[918,72,315,363],[1302,81,417,354],[9,504,423,300],[441,507,453,297],[864,504,450,297],[1305,507,462,294]],
  heights:[.96,.96,.95,.88,.78,.70,.64,.61],widths:[.70,.76,.85,1.04,1.08,1.11,1.12,1.12],
  alphaBounds:[[112,75,370,428],[508,75,790,428],[923,75,1226,428],[1305,84,1713,428],[14,507,426,796],[444,511,888,798],[868,509,1308,795],[1310,513,1761,794]]},
 turn:{file:'./library/generated/duoduo-turn-v9.png',width:1774,height:887,duration:1.15,
  rects:[[6,93,528,330],[522,78,420,351],[960,72,390,357],[1404,69,327,360],[66,465,261,372],[450,468,399,366],[873,468,360,366],[1242,495,522,330]],
  heights:[.61,.62,.64,.65,.65,.64,.62,.61],widths:[1.12,.96,.83,.71,.58,.84,.80,1.12],
  alphaBounds:[[11,97,527,415],[527,84,936,423],[966,75,1344,423],[1410,74,1725,423],[71,471,321,829],[453,473,841,828],[877,472,1226,828],[1246,498,1759,819]]}
};
// Alpha > 100 bounds of the actual portrait and retained walk frame 2.
// Coordinates are relative to the common root and measured in portrait height.
// Do not normalize every pose to its full canvas: that enlarges the cat at cuts.
const WALK_SCALE=1.15/543;
export const POSTURE_ENDPOINTS=Object.freeze({
 front:Object.freeze({left:(116-535)/1470,right:(1023-535)/1470,top:70/1470-.96,bottom:1411/1470-.96}),
 side:Object.freeze({left:-257.5*WALK_SCALE,right:250.5*WALK_SCALE,top:-261*WALK_SCALE,bottom:WALK_SCALE})
});
function bounds(meta,i){const r=meta.rects[i],b=meta.alphaBounds[i];return [(b[0]-r[0])/r[2],(b[1]-r[1])/r[3],(b[2]-r[0])/r[2],(b[3]-r[1])/r[3]];}
function registered(meta,name){
 const first=name==='rise'?POSTURE_ENDPOINTS.front:POSTURE_ENDPOINTS.side,last=POSTURE_ENDPOINTS.side;
 const a=bounds(meta,0),b=bounds(meta,7),size=(target,uv,axis)=>(target[axis==='width'?'right':'bottom']-target[axis==='width'?'left':'top'])/(uv[axis==='width'?2:3]-uv[axis==='width'?0:1]);
 const widths=meta.widths.map((v,i)=>v+(size(first,a,'width')-meta.widths[0])*(1-i/7)+(size(last,b,'width')-meta.widths[7])*i/7);
 const heights=meta.heights.map((v,i)=>v+(size(first,a,'height')-meta.heights[0])*(1-i/7)+(size(last,b,'height')-meta.heights[7])*i/7);
 return {...meta,widths,heights};
}
export const POSTURES=Object.freeze(Object.fromEntries(Object.entries(SOURCE_POSTURES).map(([name,m])=>[name,registered(m,name)])));

export class PosturePlayer {
 constructor(){this.active=null;}
 play(name,side=1){
  const sheet=name==='sit'?'rise':name,meta=POSTURES[sheet];
  this.active={name,sheet,side,elapsed:0,duration:meta.duration,indices:Array.from({length:8},(_,i)=>name==='sit'?7-i:i)};
 }
 tick(dt){if(!this.active)return null;this.active.elapsed+=dt;if(this.active.elapsed<this.active.duration)return null;const finished=this.active;this.active=null;return finished;}
 cancel(){this.active=null;}
 get frame(){if(!this.active)return null;const a=this.active,p=Math.min(1,a.elapsed/a.duration);return a.indices[Math.min(7,Math.floor(p*8))];}
 box(x,floor,height){
  const a=this.active,m=POSTURES[a.sheet],i=this.frame,w=height*m.widths[i],h=height*m.heights[i],uv=bounds(m,i),t=i/7;
  const front=POSTURE_ENDPOINTS.front,side=POSTURE_ENDPOINTS.side,frontCenter=(front.left+front.right)/2,sideCenter=(side.left+side.right)/2;
  const center=a.sheet==='rise'?frontCenter*(1-t)+sideCenter*a.side*t:sideCenter*a.side*(1-2*t);
  const bottom=a.sheet==='rise'?front.bottom*(1-t)+side.bottom*t:side.bottom;
  const sourceCenter=(uv[0]+uv[2])/2;
  return {x:x+height*center-w*(a.side<0?1-sourceCenter:sourceCenter),y:floor+height*bottom-h*uv[3],w,h};
 }
 snapshot(){return this.active?{name:this.active.name,frame:this.frame,progress:Math.min(1,this.active.elapsed/this.active.duration)}:null;}
}

// Build a region-ID texture at load time. It only prevents neighboring cats
// bleeding into overlapping crop rectangles; the source RGBA stays untouched.
export function sheetRegions(image,rects){
 const c=document.createElement('canvas');c.width=image.width;c.height=image.height;
 const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0);
 const rgba=ctx.getImageData(0,0,c.width,c.height).data,w=c.width,h=c.height,n=w*h;
 const labels=new Uint8Array(n),queue=new Int32Array(n),counts=[];
 rects.forEach((r,index)=>{
  const id=index+1;let seed=Math.round(r[1]+r[3]*.35)*w+Math.round(r[0]+r[2]*.5);
  if(rgba[seed*4+3]<100){seed=-1;for(let y=r[1];y<r[1]+r[3]&&seed<0;y++)for(let x=r[0];x<r[0]+r[2];x++){const k=y*w+x;if(rgba[k*4+3]>180&&!labels[k]){seed=k;break;}}}
  if(seed<0||labels[seed])throw new Error(`过渡图集第 ${id} 帧无法分离`);
  let head=0,tail=0;queue[tail++]=seed;labels[seed]=id;
  while(head<tail){const k=queue[head++],x=k%w;
   for(const next of [x>0?k-1:-1,x<w-1?k+1:-1,k>=w?k-w:-1,k<n-w?k+w:-1]){
    if(next>=0&&!labels[next]&&rgba[next*4+3]>100){labels[next]=id;queue[tail++]=next;}
   }
  }
  counts.push(tail);
 });
 // Extend the ownership mask into antialiased fur/whisker edges, keeping the
 // original alpha and RGB intact. NEAREST sampling keeps IDs discrete.
 for(let pass=0;pass<5;pass++){
  const old=labels.slice();for(let k=w;k<n-w;k++)if(!old[k]&&rgba[k*4+3]>0){labels[k]=old[k-1]||old[k+1]||old[k-w]||old[k+w];}
 }
 return {labels,counts};
}

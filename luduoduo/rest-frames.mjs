import {POSTURE_ENDPOINTS} from './posture.mjs?v=11';

// Alpha >100 bounds measured from the accepted regions of the unmodified RGBA.
// The last two draft atlas cells touch, so neither is sampled at runtime.
const bounds=[[24,107,335,324],[325,140,643,323],[640,166,947,320],[973,169,1223,324],
 [40,443,302,612],[343,441,613,612],[650,438,927,611],[965,445,1223,612],
 [31,726,299,897],[341,752,626,897],[655,739,943,896],[969,747,1235,896],
 [33,992,302,1161],[340,1004,634,1158]];
const padded=(b,w,h)=>{const x=Math.max(0,b[0]-10),y=Math.max(0,b[1]-10);return [x,y,Math.min(w,b[2]+10)-x,Math.min(h,b[3]+10)-y];};
export const REST_SHEET=Object.freeze({file:'./library/generated/duoduo-rest-v13.png',width:1254,height:1254,
 bounds,rects:bounds.map(b=>padded(b,1254,1254))});
export const REST_STRETCH=Object.freeze({file:'./library/generated/duoduo-stretch-v13.png',width:1774,height:887,
 bounds:[118,214,1697,745],rect:[108,204,1599,551]});
export function restSource(frame){return frame===14?{...REST_STRETCH,rect:REST_STRETCH.rect,bounds:REST_STRETCH.bounds}:{...REST_SHEET,rect:REST_SHEET.rects[frame],bounds:REST_SHEET.bounds[frame]};}
const side=POSTURE_ENDPOINTS.side;
const widths=[side.right-side.left,1.076,1.03,.88,.88,.88,.88,.88,.88,.88,.86,.83,.88,1.02,1.20];
const heights=[side.bottom-side.top,.49,.435,.395,.395,.40,.44,.395,.395,.33,.35,.33,.395,.35,.35];
export function restBox(frame,x,floor,height,facing=1){
 const source=restSource(frame),r=source.rect,b=source.bounds,sx=height*widths[frame]/(b[2]-b[0]),sy=height*heights[frame]/(b[3]-b[1]);
 const w=r[2]*sx,h=r[3]*sy,center=((b[0]+b[2])/2-r[0])/r[2],bottom=(b[3]-r[1])/r[3];
 return {x:x+height*(side.left+side.right)/2*facing-w*(facing<0?1-center:center),y:floor+height*side.bottom-h*bottom,w,h};
}

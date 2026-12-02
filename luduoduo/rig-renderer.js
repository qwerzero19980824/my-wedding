import {sheetRegions} from './posture.mjs?v=9';
import {WALK_LEG_GLSL} from './action-library.mjs?v=12';
import {WALK_PART_GLSL} from './gait.mjs?v=12';
const VERTEX=`
attribute vec2 aUV;
attribute float aPart;
varying vec2 vUV;
varying float vPart;
uniform vec2 uViewport;
uniform vec4 uBox;
uniform vec4 uPose;
uniform vec4 uReact;
uniform vec4 uGesture;
uniform vec4 uGait;
uniform vec4 uWalk;
uniform vec4 uActivity;
uniform vec4 uStroke;
uniform float uMouth;
uniform float uVocal;
uniform float uMode;
${WALK_LEG_GLSL}
void main(){
  vec2 p=aUV;
  if(uGait.w>.5&&uGait.y<0.)p.x=1.-p.x;
  if(uMode<1.5){
    float head=1.-smoothstep(.35,.49,p.y);
    float chest=smoothstep(.36,.52,p.y)*(1.-smoothstep(.72,.94,p.y));
    float anchor=1.-smoothstep(.80,.97,p.y);
    float yaw=uPose.x;
    float pitch=uPose.y;
    // Project a shallow curved facial surface around the neck. The nose
    // travels farther than the cheek/ear silhouette, rather than shearing
    // the entire portrait sideways. Deliberately limited to a small turn.
    vec2 local=aUV-vec2(.48,.27);
    float depth=.18*sqrt(max(0.,1.-pow(local.x/.34,2.)-.22*pow(local.y/.32,2.)));
    float turn=yaw*.56, nod=pitch*.32;
    p.x+=head*(local.x*(cos(turn)-1.)+depth*sin(turn));
    p.y+=head*(local.y*(cos(nod)-1.)+depth*.728*sin(nod)+uReact.x*.007);
    // A tiny lower-lip preparation; the surrounding cheek fur is anchored.
    float jaw=exp(-dot((aUV-vec2(.478,.372))/vec2(.045,.023),(aUV-vec2(.478,.372))/vec2(.045,.023)));
    p.y+=jaw*uMouth*.0016;
    float chin=exp(-dot((aUV-vec2(.478,.404))/vec2(.085,.045),(aUV-vec2(.478,.404))/vec2(.085,.045)));
    p.y+=chin*smoothstep(.354,.388,aUV.y)*uVocal*.008;
    p.x+=(p.x-.48)*chest*uPose.z*.004;
    p.y-=anchor*uPose.z*.0015;
    float leftEar=exp(-dot((aUV-vec2(.29,.13))/vec2(.10,.11),(aUV-vec2(.29,.13))/vec2(.10,.11)));
    float rightEar=exp(-dot((aUV-vec2(.66,.13))/vec2(.10,.11),(aUV-vec2(.66,.13))/vec2(.10,.11)));
    p.x+=(rightEar-leftEar)*(uPose.w*.008+uReact.y*.018);
    p.y+=(leftEar+rightEar)*uReact.y*.009;
    float tail=smoothstep(.61,.90,aUV.x)*smoothstep(.68,.88,aUV.y);
    p.x+=tail*sin(uReact.w*1.5)*.006;
    p.y+=tail*cos(uReact.w*1.5)*.003;
    float nose=exp(-dot((aUV-vec2(.48,.34))/.055,(aUV-vec2(.48,.34))/.055));
    p.y-=nose*uReact.x*.002*sin(uReact.w*9.);
    vec2 pivot=vec2(.48,.41),q=(aUV-pivot)*vec2(.728,1.);
    float angle=uGesture.x;
    vec2 rotated=vec2(q.x*cos(angle)-q.y*sin(angle),q.x*sin(angle)+q.y*cos(angle));
    // Spread the cheek lean through the neck/chest. The shorter eye-look
    // mask folds shoulder triangles at a full nuzzle tilt.
    float gestureHead=1.-smoothstep(.34,.64,aUV.y);
    p+=(rotated/vec2(.728,1.)+pivot-aUV)*gestureHead;
    p.x+=gestureHead*uGesture.y*.025;
    p.y-=gestureHead*uGesture.y*.012;
    // One continuous mesh: shoulder follow-through fades out before the feet.
    float weight=1.-smoothstep(.40,.94,aUV.y);
    p.x+=uGesture.z*weight;
    p.y+=uGesture.w*gestureHead;
  }else if(uGait.w>.5){
    float modelX=aUV.x;
    float lower=smoothstep(.49,.91,aUV.y);
    vec2 headLocal=(vec2(modelX,aUV.y)-vec2(.85,.27))/vec2(.24,.36);
    float headWeight=1.-smoothstep(.45,1.30,length(headLocal));
    vec2 pivot=vec2(.76,.38),q=(vec2(modelX,aUV.y)-pivot)*vec2(uBox.z/uBox.w,1.);
    // A local photo mesh cannot sustain the old 54-degree neck bend: it
    // reverses triangles under the jaw. This broad 29-degree bend does not.
    float bow=uActivity.w*.50;
    vec2 turned=vec2(q.x*cos(bow)-q.y*sin(bow),q.x*sin(bow)+q.y*cos(bow))/vec2(uBox.z/uBox.w,1.)+pivot;
    p.x+=(turned.x-modelX)*headWeight*(uGait.y<0.?-1.:1.);
    p.y+=(turned.y-aUV.y)*headWeight;
    float body=1.-smoothstep(.55,.96,aUV.y);
    p.y+=uActivity.x*.10*body*(.4+.6*modelX);
    p.x+=(modelX-.5)*uActivity.x*.035*body*(uGait.y<0.?-1.:1.);
    float head=exp(-pow((modelX-.83)/.15,2.))*(1.-smoothstep(.25,.49,aUV.y));
    p.y+=head*(uActivity.x*.04+uActivity.y*.012*sin(uReact.w*8.));
    p.x+=head*uPose.x*.006;
    p.x+=lower*exp(-pow((modelX-.82)/.18,2.))*uActivity.z*.075*(uGait.y<0.?-1.:1.);
    p.y-=lower*exp(-pow((modelX-.82)/.18,2.))*uActivity.z*.035;
    // Frame 2 is registered once for both walking and standing. Switching a
    // shader branch at arrival used to snap all paws to a different pose.
    // A photographed raised hind paw is registered to the same support plane.
    // Its correction belongs to that limb, preserving the shin cross-section.
    if(aPart>.5&&aPart<1.5)p.y+=.0632*smoothstep(.66,.8777,aUV.y)*uWalk.w;
    p.y-=sin(uReact.w*1.7)*.002*(1.-lower);
    // Independently owned limb surfaces may cross and occlude naturally.
    // The gain varies only along y: opposing legs never squeeze one shin.
    if(aPart>.5){
      float offset=aPart<1.5?.25:aPart<2.5?0.:aPart<3.5?.75:.5;
      float pawY=aPart<1.5?.8877:.9509;
      vec2 delta=leg(uGait.x+offset)*smoothstep(.66,pawY-.01,aUV.y)*uWalk.x;
      p.x+=delta.x*uWalk.y;
      p.y+=delta.x*(uBox.z/uBox.w)*uWalk.z+delta.y;
    }
    p.y-=sin(uGait.x*12.56637)*.003*(1.-lower)*uWalk.x;
  }
  if(uStroke.z>.001){
    vec2 contact=(aUV-uStroke.xy)/vec2(.18,.27);
    float weight=exp(-dot(contact,contact));
    if(uStroke.x<.43&&uStroke.y>.69){
      float tail=(1.-smoothstep(.29,.47,aUV.x))*smoothstep(.66,.83,aUV.y);
      p+=vec2(uStroke.w*.022,-.046)*tail*weight*uStroke.z;
    }else{
      float anchor=1.-smoothstep(.76,.95,aUV.y);
      p+=vec2(uStroke.w*.017,.031)*weight*anchor*uStroke.z;
    }
  }
  vec2 px=uBox.xy+p*uBox.zw;
  gl_Position=vec4(px.x/uViewport.x*2.-1.,1.-px.y/uViewport.y*2.,0.,1.);
  vUV=uGait.w>.5&&uGait.y<0.?vec2(1.-aUV.x,aUV.y):aUV;
  vPart=aPart;
}`;

const FRAGMENT=`
precision highp float;
varying vec2 vUV;
varying float vPart;
uniform sampler2D uImage;
uniform sampler2D uClosed;
uniform sampler2D uTongue;
uniform sampler2D uOpenMouth;
uniform sampler2D uRegionMask;
uniform float uRegion;
uniform float uExpression;
uniform float uMouth;
uniform float uVocal;
uniform vec4 uTile;
uniform vec4 uEyes;
uniform float uAlpha;
uniform float uMode;
uniform vec4 uGait;
${WALK_PART_GLSL}
vec4 imageAt(vec2 uv){return texture2D(uImage,uTile.xy+uv*uTile.zw);}
vec4 animateEye(vec4 base,vec2 uv,vec2 center,vec2 radius){
  vec2 q=(uv-center)/radius;
  float d=dot(q,q);
  if(d>3.0)return base;
  float rim=1.-smoothstep(.82,1.04,d);
  // Conjugate iris translation inside the fixed photographic aperture. Do
  // not taper displacement within the pupil: it can create a second pupil.
  vec2 sampleQ=q-clamp(uEyes.xy,vec2(-1.),vec2(1.))*vec2(.70,.52);
  // Continue the outer iris ring into newly revealed pixels, while the fixed
  // aperture above retains the photographic eyelids and prevents a second pupil.
  float sourceRadius=length(sampleQ);
  if(sourceRadius>.78)sampleQ*=.78/sourceRadius;
  float dilation=1.-uEyes.w*.12;
  sampleQ*=dilation;
  vec4 iris=imageAt(center+sampleQ*radius);
  vec4 eye=mix(base,iris,rim);
  // Close an aperture over the iris instead of crossfading the entire eye.
  // Whole-patch opacity leaves ghost pupils at every half-closed frame.
  vec4 closed=texture2D(uClosed,uv);
  float closedMask=1.-smoothstep(1.24,1.70,length(q));
  // A relaxed expression below 8% does not replace the original eye corners.
  float closure=smoothstep(.08,.95,uEyes.z);
  float crease=.08+sign(.5-center.x)*q.x*.18;
  float gap=.98*(1.-closure)*sqrt(max(0.,1.-q.x*q.x))-.06*closure;
  float lid=smoothstep(gap-.045,gap+.045,abs(q.y-crease));
  return mix(eye,closed,closedMask*lid*smoothstep(0.,.08,closure));
}
void main(){
  if(uGait.w>.5){
    vec2 sourceUV=uGait.y<0.?vec2(1.-vUV.x,vUV.y):vUV;
    if(abs(vPart-walkPart(sourceUV))>.25)discard;
  }
  if(uRegion>0.&&abs(texture2D(uRegionMask,uTile.xy+vUV*uTile.zw).r-uRegion)>.001)discard;
  vec4 color=imageAt(vUV);
  if(uMode<.5){
    color=animateEye(color,vUV,vec2(.387,.259),vec2(.041,.025));
    color=animateEye(color,vUV,vec2(.574,.261),vec2(.040,.025));
    // Prepare a very small lip seam before the tongue appears. It closes
    // after the rounded tip has gone back behind the fixed upper lip.
    float lip=1.-smoothstep(.55,1.,length((vUV-vec2(.478,.353))/vec2(.020,.004)));
    color.rgb=mix(color.rgb,vec3(.18,.095,.075),lip*uMouth*.65);
    float mouth=1.-smoothstep(.75,1.,length((vUV-vec2(.478,.374))/vec2(.044,.035)));
    // Translation behind an occluding lip, NOT vertical texture scaling:
    // preserve the photographed round tip and its surface throughout.
    vec2 tongueUV=vec2(vUV.x+.012,vUV.y+.005+(1.-uExpression)*.041);
    vec4 tongue=texture2D(uTongue,tongueUV);
    float pink=smoothstep(-.025,.005,tongue.b-tongue.g)*smoothstep(.08,.19,tongue.r-tongue.g);
    float emerges=smoothstep(.350,.352,vUV.y)*smoothstep(0.,.08,uExpression);
    color=mix(color,tongue,mouth*pink*emerges);
    // A registered generated mouth interior opens beneath the same upper
    // lip. No whole-cat dissolve, and no deformation of the nose/whiskers.
    float lipY=.354;
    vec2 openUV=vec2(vUV.x,lipY+(vUV.y-lipY)/max(.025,uVocal));
    vec4 opened=texture2D(uOpenMouth,openUV);
    float interior=1.-smoothstep(.72,1.,length((openUV-vec2(.476,.383))/vec2(.061,.034)));
    float below=smoothstep(lipY-.001,lipY+.002,vUV.y);
    color=mix(color,opened,interior*below*smoothstep(0.,.10,uVocal));
  }
  if(uMode>1.5&&color.a<.7)color.a*=smoothstep(.10,.7,color.a);
  gl_FragColor=vec4(color.rgb,color.a*uAlpha);
}`;

export class CatRenderer {
  constructor(canvas){
    this.canvas=canvas;
    // Blending stores premultiplied RGB in the transparent drawing buffer.
    // Advertise that convention to the browser, and accumulate alpha once.
    const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:false});
    if(!gl)throw new Error('当前浏览器无法启动 WebGL，请启用硬件加速后刷新。');
    this.gl=gl;
    const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const error=gl.getShaderInfoLog(s);gl.deleteShader(s);throw new Error(error);}return s;};
    const vs=shader(gl.VERTEX_SHADER,VERTEX),fs=shader(gl.FRAGMENT_SHADER,FRAGMENT);
    this.program=gl.createProgram();gl.attachShader(this.program,vs);gl.attachShader(this.program,fs);gl.linkProgram(this.program);gl.deleteShader(vs);gl.deleteShader(fs);
    if(!gl.getProgramParameter(this.program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(this.program));
    gl.useProgram(this.program);
    const vertices=[],cols=44,rows=60;
    const mesh=(part,bounds=[0,0,1,1])=>{
      const first=vertices.length/3;
      for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
       const a=x/cols,b=y/rows,c=(x+1)/cols,d=(y+1)/rows;
       if(c<bounds[0]||a>bounds[2]||d<bounds[1]||b>bounds[3])continue;
       for(const [u,v]of [[a,b],[c,b],[a,d],[a,d],[c,b],[c,d]])vertices.push(u,v,part);
      }
      return {first,count:vertices.length/3-first};
    };
    this.count=mesh(0).count;this.rigStart=vertices.length/3;this.rigParts={};
    // Far limbs, torso, then near limbs: one source photo with real occlusion,
    // never overlapping complete cat images or transparency cross-fades.
    for(const [part,bounds]of [[1,[0,.60,.5,1]],[2,[.45,.60,.85,1]],[0,[0,0,1,1]],[3,[.15,.60,.6,1]],[4,[.65,.60,1,1]]])this.rigParts[part]=mesh(part,bounds);
    this.rigCount=vertices.length/3-this.rigStart;
    this.buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
    const uv=gl.getAttribLocation(this.program,'aUV');gl.enableVertexAttribArray(uv);gl.vertexAttribPointer(uv,2,gl.FLOAT,false,12,0);
    const part=gl.getAttribLocation(this.program,'aPart');gl.enableVertexAttribArray(part);gl.vertexAttribPointer(part,1,gl.FLOAT,false,12,8);
    this.uniform={};for(const name of ['uViewport','uBox','uPose','uReact','uGesture','uGait','uWalk','uActivity','uStroke','uRegionMask','uRegion','uMouth','uVocal','uMode','uImage','uClosed','uTongue','uOpenMouth','uExpression','uTile','uEyes','uAlpha'])this.uniform[name]=gl.getUniformLocation(this.program,name);
    gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0);
    this.textures=[];
    this._metrics={drawCalls:0,skipped:0,viewMode:[],alpha:[],invalid:[]};
  }
  async load(url,{regions=null}={}){
    const image=new Image();image.src=url;await image.decode();if(this.destroyed)return null;
    const gl=this.gl,texture=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);this.textures.push(texture);
    if(!regions)return texture;
    const {labels,counts}=sheetRegions(image,regions),region=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,region);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,image.width,image.height,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,labels);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);this.textures.push(region);
    return {texture,region,counts};
  }
  resize(w,h,dpr){this.canvas.width=Math.round(w*dpr);this.canvas.height=Math.round(h*dpr);this.gl.viewport(0,0,this.canvas.width,this.canvas.height);this.gl.uniform2f(this.uniform.uViewport,w,h);}
  get metrics(){const m=this._metrics;return Object.freeze({...m,viewMode:Object.freeze([...m.viewMode]),alpha:Object.freeze([...m.alpha]),invalid:Object.freeze([...m.invalid])});}
  clear(){this._metrics={drawCalls:0,skipped:0,viewMode:[],alpha:[],invalid:[]};this.gl.clear(this.gl.COLOR_BUFFER_BIT);}
  draw(texture,box,pose,eyes,react,{alpha=1,row=0,frame=0,sprite=false,photo=false,tile=null,gait=null,gesture=null,region=null,rigPart=null,stroke=null}={}){
    const metrics=this._metrics;
    if(!texture||alpha<.001){metrics.skipped++;return;}
    const values=[alpha,box.x,box.y,box.w,box.h,pose.x,pose.y,pose.breath,pose.ear,eyes.x,eyes.y,eyes.blink,eyes.pupil,react.pet,react.startle,react.sleep,react.time,...(tile||[])];
    if(!values.every(Number.isFinite)||box.w<=0||box.h<=0||alpha>1){metrics.invalid.push('non-finite pose, invalid box or opacity');return;}
    const gl=this.gl,u=this.uniform;gl.useProgram(this.program);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);gl.uniform1i(u.uImage,0);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.closedTexture||texture);gl.uniform1i(u.uClosed,1);gl.activeTexture(gl.TEXTURE0);gl.uniform4f(u.uBox,box.x,box.y,box.w,box.h);gl.uniform4f(u.uPose,pose.x,pose.y,pose.breath,pose.ear);gl.uniform4f(u.uEyes,eyes.x,eyes.y,eyes.blink,eyes.pupil);gl.uniform4f(u.uReact,react.pet,react.startle,react.sleep,react.time);gl.uniform1f(u.uMode,sprite?2:photo?1:0);gl.uniform1f(u.uAlpha,alpha);
    gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,this.tongueTexture||texture);gl.uniform1i(u.uTongue,2);gl.activeTexture(gl.TEXTURE0);gl.uniform1f(u.uExpression,react.tongue||0);
    gl.uniform4f(u.uGesture,gesture?.tilt||0,gesture?.push||0,gesture?.sway||0,gesture?.bow||0);
    gl.uniform1f(u.uMouth,react.mouth||0);
    gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,this.mouthTexture||texture);gl.uniform1i(u.uOpenMouth,3);gl.activeTexture(gl.TEXTURE0);gl.uniform1f(u.uVocal,react.vocal||0);
    const facing=gait?.facing??(gait?.x<0?-1:1),walkWeight=gait?.weight??(gait?.standing?0:1);
    gl.uniform4f(u.uGait,gait?.phase||0,facing,gait?.y||0,gait?1:0);
    gl.uniform4f(u.uWalk,gait?walkWeight:0,gait?.x??1,gait?.y||0,gait?.registered===false?0:1);
    gl.uniform4f(u.uActivity,react.crouch||0,react.sniff||0,react.leap||0,react.pickup||0);
    gl.uniform4f(u.uStroke,stroke?.x??0,stroke?.y??0,stroke?.amount??0,stroke?.direction??0);
    gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,region?.texture||texture);gl.uniform1i(u.uRegionMask,4);gl.uniform1f(u.uRegion,region?region.id/255:0);gl.activeTexture(gl.TEXTURE0);
    // Half-texel insets prevent bleeding from neighboring atlas cells.
    if(tile)gl.uniform4f(u.uTile,...tile);else if(sprite)gl.uniform4f(u.uTile,(frame*192+.5)/1536,(row*208+.5)/2288,191/1536,207/2288);else gl.uniform4f(u.uTile,0,0,1,1);
    const mesh=gait?(rigPart===null?{first:this.rigStart,count:this.rigCount}:this.rigParts[rigPart]):{first:0,count:this.count};
    gl.drawArrays(gl.TRIANGLES,mesh.first,mesh.count);metrics.drawCalls++;metrics.viewMode.push(gait?'body-and-four-limbs':sprite?'sprite':photo?'photo':'portrait');metrics.alpha.push(alpha);
  }
  destroy(){if(this.destroyed)return;this.destroyed=true;const gl=this.gl;for(const texture of this.textures)gl.deleteTexture(texture);gl.deleteBuffer(this.buffer);gl.deleteProgram(this.program);gl.getExtension('WEBGL_lose_context')?.loseContext();}
}

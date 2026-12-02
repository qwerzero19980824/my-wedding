import {listMedia,saveMedia,updateMedia,setSetting,meowBinding,mediaKind} from '../media-store.mjs?v=7';
import {BUILTIN_MEDIA,ACTION_CATALOG,mediaURL} from './catalog.mjs?v=13';

const $=selector=>document.querySelector(selector),status=$('#status');
let records=[],urls=[],selected=null,viewURL=null,previewElement=null;
const el=(tag,text,className)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(className)node.className=className;return node;};
const bytes=n=>n<1024*1024?`${(n/1024).toFixed(1)} KB`:`${(n/1024/1024).toFixed(1)} MB`;
function localURL(blob){const url=URL.createObjectURL(blob);urls.push(url);return url;}
function thumb(record,url){
 const box=el('div',undefined,'thumb');
 if(record.kind==='image'){const image=new Image();image.alt=record.name;image.loading='lazy';image.src=url;box.append(image);}
 else box.append(el('span',record.kind==='audio'?'♫ 录音':'▷ 视频'));
 return box;
}
async function refresh(){
 for(const url of urls)URL.revokeObjectURL(url);urls=[];
 records=await listMedia();records.sort((a,b)=>b.createdAt-a.createdAt);
 $('#count').textContent=records.length;$('#local-grid').replaceChildren();
 const kind=$('#filter').value;
 for(const record of records.filter(r=>kind==='all'||r.kind===kind)){
  const card=el('article',undefined,'card');card.dataset.mediaId=record.id;
  card.append(thumb(record,record.kind==='image'?localURL(record.blob):''),el('span',record.kind==='image'?'图片参考':record.kind==='audio'?'录音':'视频参考','badge'),el('h2',record.name));
  card.append(el('p',`${bytes(record.size)} · ${record.duration?`${record.duration.toFixed(2)} 秒 · `:''}${record.action==='reference'?'外形参考':record.action}`));
  const button=el('button','预览 / 整理');button.type='button';button.addEventListener('click',()=>open(record));card.append(button);$('#local-grid').append(card);
 }
 $('#empty').hidden=records.length>0;
 const binding=await meowBinding();status.textContent=`${records.length} 个本地素材 · 当前喵叫：${binding?.media.name||'示范录音'}`;
}
function builtins(){
 for(const record of BUILTIN_MEDIA){
  const card=el('article',undefined,'card');card.append(thumb(record,mediaURL(record)),el('h2',record.name),el('p',record.width?`${record.width} × ${record.height} · ${record.frames} 帧`:record.source),el('p',record.license));
  const button=el('button','查看素材');button.addEventListener('click',()=>open(record,true));card.append(button);$('#builtin-grid').append(card);
 }
 const reviewable=new Set(['nuzzle','tongue','meow','mouth','yawn','doze']);
 for(const action of ACTION_CATALOG){
  const card=el('article',undefined,'card');card.append(el('span',action.loop?'循环动作':'单次动作','badge'),el('h2',action.label),el('p',`${action.duration?`${action.duration} 秒`:'持续动作'}${action.cooldown?` · 冷却 ${action.cooldown} 秒`:''}`));
  const link=el('a',reviewable.has(action.id)?'查看连续画面 →':'回到互动页面 →');link.href=reviewable.has(action.id)?`../tests/visual-review.html?clip=${action.id}`:'../realistic.html';card.append(link);$('#action-grid').append(card);
 }
}
async function inspect(file,kind){
 const url=URL.createObjectURL(file),node=document.createElement(kind==='image'?'img':kind);
 try{return await new Promise(resolve=>{
  const timeout=setTimeout(()=>{node.removeAttribute('src');resolve({previewError:'浏览器暂时无法预览这种格式。'});},7000);
  const finish=data=>{clearTimeout(timeout);resolve(data);};
  node.addEventListener(kind==='image'?'load':'loadedmetadata',()=>finish(kind==='image'?{width:node.naturalWidth,height:node.naturalHeight}:{duration:node.duration,width:node.videoWidth||null,height:node.videoHeight||null}),{once:true});
  node.addEventListener('error',()=>finish({previewError:'当前浏览器不能解码，但原文件已保留。'}),{once:true});
  if(kind!=='image')node.preload='metadata';node.src=url;
 });}finally{if(kind!=='image'){node.pause();node.removeAttribute('src');node.load();}URL.revokeObjectURL(url);}
}
async function importFiles(files){
 let imported=0;const failures=[];
 for(const file of files){
  try{const kind=mediaKind(file);status.textContent=`正在保存 ${file.name}…`;const metadata=await inspect(file,kind);await saveMedia(file,metadata);imported++;}
  catch(error){failures.push(`${file.name}：${error.message}`);}
 }
 await refresh();status.textContent=`已在本地保存 ${imported} 个素材。${failures.join('；')}`;$('#files').value='';
}
function closePreview(){
 if(previewElement?.pause){previewElement.pause();previewElement.removeAttribute('src');previewElement.load();}
 if(viewURL)URL.revokeObjectURL(viewURL);viewURL=null;previewElement=null;
}
function open(record,builtin=false){
 closePreview();selected=builtin?null:record;$('#view-title').textContent=record.name;$('#preview').replaceChildren();$('#view-status').textContent='';
 const source=builtin?mediaURL(record):(viewURL=URL.createObjectURL(record.blob));
 previewElement=document.createElement(record.kind==='image'?'img':record.kind);previewElement.src=source;
 if(record.kind==='image')previewElement.alt=record.name;else{previewElement.controls=true;previewElement.preload='metadata';if(record.kind==='video')previewElement.playsInline=true;}
 previewElement.addEventListener('error',()=>{$('#view-status').textContent='这个浏览器不能预览该格式；可下载原文件保留。';});
 $('#preview').append(previewElement);
 $('#metadata').textContent=builtin?`${record.source} · ${record.license}`:`${bytes(record.size)}${record.width?` · ${record.width} × ${record.height}`:''} · 仅存于本机浏览器`;
 if(builtin&&record.sourceUrl){const link=el('a',' 原始来源与许可');link.href=record.sourceUrl;link.target='_blank';link.rel='noopener';$('#metadata').append(link);}
 $('#edit-tools').hidden=builtin;$('#video-tools').hidden=builtin||record.kind!=='video';$('#audio-tools').hidden=builtin||record.kind!=='audio';
 if(!builtin){$('#tag').value=record.action;$('#notes').value=record.notes;$('#clip-start').value=0;$('#clip-end').value=Math.min(6.5,record.duration||1).toFixed(2);}
 if(record.kind==='video')previewElement.addEventListener('timeupdate',event=>{$('#frame-time').textContent=`${event.currentTarget.currentTime.toFixed(2)} s`;});
 $('#download').href=source;$('#download').download=record.name;$('#viewer').showModal();
}
$('#choose-files').addEventListener('click',()=>$('#files').click());
$('#files').addEventListener('change',event=>importFiles([...event.target.files]).catch(error=>{status.textContent=error.message;}));
$('#drop-zone').addEventListener('dragover',event=>{event.preventDefault();$('#drop-zone').classList.add('dragover');});
$('#drop-zone').addEventListener('dragleave',()=>$('#drop-zone').classList.remove('dragover'));
$('#drop-zone').addEventListener('drop',event=>{event.preventDefault();$('#drop-zone').classList.remove('dragover');importFiles([...event.dataTransfer.files]).catch(error=>{status.textContent=error.message;});});
document.querySelectorAll('[data-tab]').forEach(button=>button.addEventListener('click',()=>{
 document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
 for(const name of ['mine','actions','builtins'])$(`#${name}`).hidden=name!==button.dataset.tab;
}));
$('#filter').addEventListener('change',()=>refresh().catch(error=>{status.textContent=error.message;}));
$('#viewer').addEventListener('close',closePreview);
$('#save').addEventListener('click',async()=>{
 try{selected={...selected,action:$('#tag').value,notes:$('#notes').value.slice(0,2000)};await updateMedia(selected);$('#view-status').textContent='标签和备注已保存。';await refresh();}
 catch(error){$('#view-status').textContent=error.message;}
});
$('#bind-voice').addEventListener('click',async()=>{
 try{const start=Number($('#clip-start').value),end=Number($('#clip-end').value),duration=previewElement.duration;
  if(!Number.isFinite(start)||!Number.isFinite(end)||!Number.isFinite(duration)||start<0||end<=start||end>duration+.03||end-start>6.5)throw new Error('请选择有效的开始与结束时间，片段最长 6.5 秒。');
  await setSetting('meow',{id:selected.id,start,end});$('#view-status').textContent='已设为喵叫。回到互动页面，点“喵一声”就能听见。';await refresh();
 }catch(error){$('#view-status').textContent=error.message;}
});
$('#restore-voice').addEventListener('click',async()=>{await setSetting('meow',null);await refresh();});
$('#capture').addEventListener('click',async()=>{
 try{const video=previewElement;if(!video.videoWidth)throw new Error('请先等视频画面加载。');video.pause();
  const canvas=document.createElement('canvas');const ratio=Math.min(1,2048/video.videoWidth);canvas.width=Math.round(video.videoWidth*ratio);canvas.height=Math.round(video.videoHeight*ratio);canvas.getContext('2d').drawImage(video,0,0,canvas.width,canvas.height);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw new Error('当前帧暂时无法读取。');
  const file=new File([blob],`${selected.name.replace(/\.[^.]+$/,'')}-${video.currentTime.toFixed(2)}s.png`,{type:'image/png'});
  await saveMedia(file,{action:selected.action,notes:`来自本地视频 ${selected.name}，时间 ${video.currentTime.toFixed(2)} 秒`,width:canvas.width,height:canvas.height});$('#view-status').textContent='当前画面已作为图片存入素材库。';await refresh();
 }catch(error){$('#view-status').textContent=error.message;}
});
window.addEventListener('pagehide',()=>{closePreview();for(const url of urls)URL.revokeObjectURL(url);});
builtins();refresh().catch(error=>{status.textContent=`本地库无法打开：${error.message}。生成素材仍可查看。`;});

export const MEDIA_DB='duoduo-local-media-v1';
export const LIBRARY_EVENT='duoduo-library-revision';
export const VOICE_EVENT='duoduo-voice-revision';
const TYPES={image:/\.(png|jpe?g|webp|gif|avif)$/i,audio:/\.(wav|mp3|ogg|m4a|aac|flac|opus)$/i,video:/\.(mp4|webm|mov|m4v)$/i};
export function mediaKind(file){
 if(file.size>200*1024*1024)throw new Error('单个素材请控制在 200 MB 内，可先剪短视频。');
 if(!file.size)throw new Error('素材是空文件。');
 for(const [kind,extension]of Object.entries(TYPES))if((file.type.startsWith(`${kind}/`)&&!/svg/i.test(file.type))||extension.test(file.name))return kind;
 throw new Error('请选择图片、录音或视频文件。');
}
let pending;
function db(){return pending||=(new Promise((resolve,reject)=>{
 const request=indexedDB.open(MEDIA_DB,1);
 request.onupgradeneeded=()=>{request.result.createObjectStore('media',{keyPath:'id'});request.result.createObjectStore('settings');};
 request.onsuccess=()=>{request.result.onversionchange=()=>{request.result.close();pending=null;};resolve(request.result);};
 request.onerror=()=>{pending=null;reject(request.error);};
}));}
async function operation(store,mode,run){
 const connection=await db();return new Promise((resolve,reject)=>{
  const transaction=connection.transaction(store,mode);let value;
  const request=run(transaction.objectStore(store));request.onsuccess=()=>{value=request.result;};
  transaction.oncomplete=()=>resolve(value);transaction.onerror=()=>reject(transaction.error);transaction.onabort=()=>reject(transaction.error||new Error('本地保存已取消。'));
 });
}
function changed(){try{localStorage.setItem(LIBRARY_EVENT,String(Date.now()));}catch{}window.dispatchEvent(new Event('duoduo-library-change'));}
export const listMedia=()=>operation('media','readonly',store=>store.getAll());
export const getMedia=id=>operation('media','readonly',store=>store.get(id));
export async function saveMedia(file,metadata={}){
 const record={id:crypto.randomUUID(),name:file.name,kind:mediaKind(file),type:file.type,size:file.size,blob:file,
  createdAt:Date.now(),action:'reference',notes:'',...metadata};
 await operation('media','readwrite',store=>store.put(record));changed();return record;
}
export async function updateMedia(record){await operation('media','readwrite',store=>store.put(record));changed();}
export const getSetting=key=>operation('settings','readonly',store=>store.get(key));
export async function setSetting(key,value){await operation('settings','readwrite',store=>store.put(value,key));changed();if(key==='meow')try{localStorage.setItem(VOICE_EVENT,crypto.randomUUID());}catch{}}
export async function meowBinding(){
 const binding=await getSetting('meow');if(!binding)return null;
 const media=await getMedia(binding.id);return media?.kind==='audio'?{...binding,media}:null;
}

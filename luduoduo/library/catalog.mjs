import {ACTIONS,ASSETS} from '../action-library.mjs?v=14';
export const CATALOG_VERSION=5;
export const BUILTIN_MEDIA=Object.freeze([
 {id:'rest-v13',name:'多多 · 趴卧 / 哈欠 / 蜷睡 / 低头观察',kind:'image',file:'./generated/duoduo-rest-v13.png',width:1254,height:1254,frames:14,sourceFrames:16,source:'imagegen 基于既有生成角色派生，未输入私有实拍',license:'生成素材，提示词、有效帧及限制见 generation-v13.md',playback:'只使用源图 0–13；其余两格粘连未采用。趴卧到起身由 rest.mjs 管时钟，不叠加完整猫图',status:'local-preview'},
 {id:'stretch-v13',name:'多多 · 趴卧前爪伸展',kind:'image',file:'./generated/duoduo-stretch-v13.png',width:1774,height:887,frames:1,source:'imagegen 基于既有生成角色新建独立透明姿态',license:'生成素材，提示词与注册见 generation-v13.md / rest-frames.mjs',playback:'与源图 12、13 帧往返组成 4.6 秒前爪伸展；非完整实拍伸懒腰',status:'local-preview'},
 {id:'room-v10',name:'多多的家 · 猫窝 / 猫爬架 / 床 / 衣柜',kind:'image',file:'./generated/room-furniture-v10.png',width:1254,height:1254,frames:4,source:'内置 imagegen 新建，无实拍照片输入',license:'生成素材，完整提示词与注册见 generation-v10.md / room.mjs',playback:'静态家具图集，按不规则区域取样，昼夜光照由页面插值',status:'local-preview'},
 {id:'portrait',name:'多多 · 正面坐姿',kind:'image',file:'./generated/duoduo-portrait-v1.png',width:1070,height:1470,frames:1,source:'既有 imagegen 生成角色',license:'生成素材，项目记录见 assets/ASSETS.md'},
 {id:'closed',name:'多多 · 闭眼',kind:'image',file:'./generated/duoduo-closed-v1.png',width:1070,height:1470,frames:1,source:'既有 imagegen 编辑素材',license:'生成素材'},
 {id:'mouth',name:'多多 · 张嘴 / 喵叫',kind:'image',file:'./generated/duoduo-meow-v7.png',width:1070,height:1470,frames:1,source:'本轮 imagegen 局部编辑',license:'生成素材，提示词见 README.md'},
 {id:'tongue',name:'多多 · 吐舌',kind:'image',file:'./generated/duoduo-tongue-v4.png',width:1070,height:1470,frames:1,source:'既有 imagegen 编辑素材',license:'生成素材'},
 {id:'walk',name:'多多 · 连续四腿行走（源图集八帧）',kind:'image',file:'./generated/duoduo-walk-v3.png',width:2172,height:724,frames:8,source:'既有 imagegen 生成图集，本轮未生成新图片',license:'生成素材，源图历史见 assets/ASSETS.md',playback:'运行时固定源帧 2，躯干与四腿分区；距离步相、起停权重与限制见 rig-v12.md',status:'local-preview'},
 {id:'run',name:'多多 · 八帧奔跑',kind:'image',file:'./generated/duoduo-run-v2.png',width:2172,height:724,frames:8,source:'既有 imagegen 生成图集',license:'生成素材，帧序见 action-library.mjs'},
 {id:'rise-v9',name:'多多 · 起身 / 坐下过渡',kind:'image',file:'./generated/duoduo-rise-v9.png',width:1774,height:887,frames:8,source:'imagegen 基于既有生成角色制作，非实拍捕捉',license:'生成素材，提示词与限制见 generation-v9.md',playback:'1.3 秒正播起身，倒播坐下；不规则裁切见 posture.mjs',status:'local-preview'},
 {id:'turn-v9',name:'多多 · 站立转身过渡',kind:'image',file:'./generated/duoduo-turn-v9.png',width:1774,height:887,frames:8,source:'imagegen 基于既有生成角色制作，非实拍捕捉',license:'生成素材，提示词与限制见 generation-v9.md',playback:'1.15 秒，镜像支持反向；不规则裁切见 posture.mjs',status:'local-preview'},
 ...(ASSETS.legacy?[{id:'legacy',name:'多多 · 伸爪 / 理毛旧图集（跳跃帧仅归档）',kind:'image',file:'./generated/duoduo-actions.png',width:1536,height:2288,frames:88,source:'用户既有生成图集',license:'沿用原素材记录，见 assets/ASSETS.md；有效帧见 action-library.mjs'}]:[]),
 {id:'meow-audio',name:'多多喵叫 · 示范录音',kind:'audio',file:'./audio/meow-dan-crosby.ogg',source:'Dan Crosby (Dcrosby), Meow.ogg, Wikimedia Commons',license:'CC BY-SA 3.0 · 原始录音，未修改',sourceUrl:'https://commons.wikimedia.org/wiki/File:Meow.ogg',licenseUrl:'https://creativecommons.org/licenses/by-sa/3.0/'}
]);
export const ACTION_CATALOG=Object.entries(ACTIONS).filter(([,action])=>ASSETS.legacy||action.render!=='legacy').map(([id,definition])=>({id,...definition}));
export const mediaURL=record=>new URL(record.file,import.meta.url).href;

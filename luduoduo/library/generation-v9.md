# v9 起身、坐下与站立转身（本地预览）

2026-10-21，内置 imagegen，`transparent_background=true`。只提供网站既有的生成正面角色 `duoduo-portrait-v1.png` 与生成走路图集 `duoduo-walk-v3.png`；没有发送私有生活照片、录音或视频，也没有使用第三方角色素材。

## 文件、时序和注册

- `generated/duoduo-rise-v9.png`：源 `exec-5e98adb2-b432-4842-858c-91db2abda346.png`，1774×887 RGBA，8 帧；1.3 秒起身/转向，反向播放供坐下。原文件逐字节复制，RGBA 未重绘或另行抠图。
- `generated/duoduo-turn-v9.png`：源 `exec-96b943af-5de6-4d55-9076-54dba49b7f06.png`，1774×887 RGBA，8 帧；1.15 秒站姿转向，反向朝向通过镜像支持。
- 生成结果未严格遵守等格排版。`posture.mjs` 记录实际 alpha 主体矩形、脚底位置及宽高注册；加载时生成仅用于 GPU 采样的区域 ID 遮罩，剔除重叠裁切矩形中的邻帧，保留原始 RGB/alpha。区域遮罩不是新的角色画面。
- 起身/坐下、转身均非循环，暂停/隐藏/后台与主模拟时钟同步；起身时先注视，转身时先减速，坐下后再发起亲近动作。姿态图集只显示一帧，不将两只整猫叠加淡化。
- 验收页 `../tests/posture-review.html` 与互动页使用同一播放器、裁切和渲染器，可逐帧/镜像检查。原图中某些边界、毛发纹理和体型仍不完全一致，八帧仍可看出逐帧感。不是多多的实拍运动捕捉，也不构成完整三维绑定。
- 初版 `exec-f75b1b2e-228c-4e5b-a50e-73e4a609caab.png` 的站姿偏短，保留为项目外层 `output/playwright/v9/transition-candidate-v1.png` 的失败证据，不进入动作目录。

## 起身图集最终提示词

```text
Production 8-frame sprite sheet, WIDE 2:1 overall canvas (2048x1024 or 3072x1536), 4 columns and 2 rows of SQUARE cells. Exactly eight complete cats, one per cell. True alpha transparent background, no scene/ground/shadow/text. Reference1 is the seated front endpoint and exact golden British shorthair identity; reference2 is the exact SIDE PROFILE standing/walking endpoint. Bridge them with a consistent photographed cat rising and turning right. Keep camera/illumination/fur markings/head identity identical. Important composition correction: square cells, ample horizontal space for a FULL LENGTH TRUE 90-DEGREE SIDE PROFILE at the end, not a shortened 3/4 torso. SITTING cat height 88% cell, width about 55%; fully SIDE-STANDING cat total nose-to-tail length 90% cell and height about 48% cell. Equal physical scale in all cells: do not enlarge side-standing to fill vertical space. Exact common paw baseline at 93% cell height, character body/root centered in cell, all tail/paws inside its own cell with alpha margin. Sequence row-major 0..7: 0 seated front like ref1; 1 seated look right 20deg; 2 seated chest yaw35deg and front paw initiates step; 3 lean forward, front paws take weight, hindquarters just lift and body yaw50deg; 4 halfway risen crouch yaw65deg; 5 hips nearly up yaw80deg; 6 full standing true side-right, gentle final weight settling; 7 full neutral true SIDE RIGHT profile exactly like ref2, FOUR paws planted, long rounded torso and thick ringed tail, only one eye visible, nose far right, rear hip far left. Preserve the same adult golden dense-fur round-faced cat, green-gold eyes, pink nose, pale chin. Four legs total, no floating/extra limbs, no cell overlap or cropped tail. This is an anatomical continuous motion of one cat, not a collage of independent poses.
```

## 转身图集最终提示词

```text
An animation sprite sheet of exactly 8 photorealistic images of ONE consistent golden shaded British shorthair cat, 4 columns x 2 rows, overall wide 2:1 canvas, square equal cells. Alpha transparent, no background or ground or shadows or text. This is a STANDING PIVOT TURN, not walking or sitting. Reference portrait supplies exact face and fur identity. Reference walking sheet supplies standing side silhouette and golden tabby fur. Camera fixed, same physical height, lighting, lens, coat, eye color, tail thickness, body size, all 8 cells. Feet baseline 90% cell height and body center 50% cell width, entire cat including tail and nose within 9% cell margins. Precise sequence in reading order: 0 full right side profile 90deg all paws planted, cat nose right; 1 standing yaw65deg toward camera, one forepaw makes small pivot step; 2 standing yaw40deg to camera, hind paws support; 3 standing near front yaw12deg; 4 fully FRONT standing, long forelegs straight and hind legs visible behind, never sitting; 5 standing yaw35deg toward left; 6 standing yaw65deg toward left; 7 full LEFT SIDE 90deg standing, four feet planted, nose left. Torso rotates as a single solid animal around hind legs with modest paw repositioning. Exact same adult round-faced dense golden-fur cat, green-gold iris, dark eyelid, pink nose, pale chin, thick ringed tail. Each side profile length 82% square cell width and height about 48% cell height; front profile narrower but same head height. Do NOT magnify front poses. No duplicated legs, no disappearing torso, no cropped nose/tail, no cartoon. Eight distinct intermediate standing yaw angles, never seated. Match endpoints to reference2 so this can bridge a rightward walk into a leftward walk without an instant mirrored flip.
```

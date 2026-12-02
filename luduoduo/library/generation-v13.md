# 多多趴卧与家具休息 · v13（2026-10-31）

仅本地预览。使用内置 imagegen 工具，参考输入均为本项目既有的生成角色；没有读取、上传或复制用户私有照片、录音、视频。本轮不引入外部代码或运行时依赖。

## 文件、有效帧与来源

- `generated/duoduo-rest-v13.png`：1254×1254 RGBA，源图名 `exec-3c7c7d03-e071-4b0e-bf3e-b21cab1474a6.png`。源图表面为4×4，但必须以实测 alpha 连通区域取样。运行时只采用0–13号区域；源图14、15格的前爪与邻猫尾巴粘连，未接入。
- `generated/duoduo-stretch-v13.png`：1774×887 RGBA，源图名 `exec-3830762a-5779-4c71-8d50-f0e14f595025.png`。单独生成的完整伸展姿态，作为运行时姿态14；不是上述源图的第14格。
- 首版 `exec-16f5d955-57c3-478f-abef-9efb50c28167.png` 也有末行粘连，未作为运行时素材。项目留档在站点外 `output/playwright/v13/rest-draft-rejected.png`；原始生成输出均保留。
- 实测 alpha>100 边界、区域裁切、方向及逐姿态尺寸在 `../rest-frames.mjs`。前14个区域以运行时所有权遮罩隔离，伸展单图不需要图集遮罩。一次只选一个不透明完整身体，不使用整猫交叉淡化。

## 播放与场景

`../rest.mjs` 管纯状态与主模拟时钟。趴下1.9秒、哈欠4.8秒、蜷卧3.1秒、前爪伸展4.6秒、低头观察3.3秒。当前完整帧序以 `REST_CLIPS` 为准，起身从当下显示的姿态沿已注册路径回到站立，重复退出请求不重置起身时钟。

猫窝先趴卧、哈欠、蜷睡；床先伸展、哈欠，再蜷卧；高台趴卧、低头观察和短伸展；衣柜保留站姿间歇闻嗅。客厅经过数段巡游后会短暂趴卧休息，再继续活动；手动关闭闲逛时不自动起身巡游。触摸可在原地唤醒，地面/玩具/新动作在起身或当前平台短跃完成后只执行最新意图。无后台自动叫声，暂停、隐藏和后台冻结同一模拟时钟，减少动态效果仅选静态趴卧/蜷卧。

验收页 `../tests/rest-review.html` 共用源图、帧序、注册和渲染器，提供正常/慢速、时间条、左右朝向与深浅背景。主页面家具遮挡、抚摸、地面及玩具接管另验。

## 准确限制

这是一组生成关键姿态，不是真实运动捕捉或完整三维运动。帧间毛发、脸型、尾位和体型仍有差异，低帧数动作仍有逐帧感。尺寸/脚底注册包含二维独立横纵缩放，仅减轻尺寸跳变，不证明身份一致或动作连续。起身包含倒序关键姿态，侧卧仍是蜷卧关键图，伸展是前爪向前、后躯仍落地，未实现真正全身拱背伸懒腰、床垫凹陷或布料碰撞。

趴卧和蜷卧没有额外口眼骨骼。五秒目光跟随先起身、坐好再进入已有头眼模式；不会在不匹配的趴卧嘴眼位置套用正面贴图。单源、单次绘制、单元测试或无HTTP错误不能作为自然程度证明；必须检查主页面和隔离页实际画面。

## 初始图集提示词（内置工具，透明背景）

```text
Use case: identity-preserve. Asset type: production transparent sprite atlas for the existing photorealistic interactive cat Duoduo. Input 1 is the existing GENERATED side-view walk atlas, input 2 is its GENERATED portrait identity reference. No private real photos are inputs. Create ONE new atlas of 16 full-body poses in an EXACT 4 columns by 4 rows equal-cell grid, no text, no numbers, no frames or gutters drawn, real transparent alpha. All cells show ONE identical golden British shorthair cat, same golden ticked fur, white chin, round green-gold eyes, stocky body, short thick tail, soft neutral light. Same camera: side profile looking RIGHT with a small three-quarter view of the face, camera fixed level slightly above the floor. Keep body LENGTH, anatomy, face identity, lighting and subject scale constant across ALL cells. Every cat including entire tail and paws must fit inside its own cell with at least 8% transparent margins. Align the paws/underside to the SAME imaginary support floor at 86% cell height, same body centre x=50%; do not centre each pose vertically. No background, furniture, floors, shadows, people, objects or captions.
Animation rows, read left to right:
ROW 1 continuous lowering: cell 0 relaxed standing on all four paws (match source atlas frame 2); cell 1 front elbows bending and head lowering slightly while hindquarters remain up; cell 2 hindquarters lower smoothly, front paws tuck and chest nearly reaches floor; cell 3 alert LOAF resting chest on floor with front paws tucked, head upright, eyes open.
ROW 2 a quiet yawn FROM THAT EXACT LOAF: cell 4 SAME loaf as cell3 eyes half closed mouth barely opening; cell5 mouth gently opens halfway, same neck and body; cell6 full natural cat yawn open mouth, visible tongue, eyes squinted, head tipped back modestly; cell7 mouth nearly closed again, return to EXACT loaf head position and body.
ROW 3 continuous curl FROM THAT LOAF: cell8 EXACT loaf same as cell3 but sleepy eyes; cell9 head lowers toward paws, tail wraps closer; cell10 shifts weight onto hip and curves body gently, head near curled front paws; cell11 fully curled sleeping with head resting on paws, eyes closed, tail wrapped. Full four-legged anatomically plausible cat, not a round shapeless ball.
ROW 4 foreleg stretch FROM LOAF: cell12 SAME alert loaf as cell3; cell13 front paws slide forward, chest gently reaches down while hips remain resting; cell14 long low foreleg stretch with head near paws, same belly and rump planted; cell15 pulls paws halfway back toward the SAME loaf.
Make adjacent cells coherent anatomical intermediates, not different cat photos. Avoid ghost limbs, duplicated tails, extra paws, misshapen mouth, changing fur patterns, changing cat size, cartoon style or multiple exposures. Each cell one opaque cat only. Target square atlas around 2048x2048.
```

## 第二次排布修正提示词（内置工具，透明背景）

```text
Use case: identity-preserve / precise-object-edit. Edit this GENERATED transparent 16-pose cat sprite atlas. Primary change ONLY: re-layout the SAME sixteen poses into a strict 4x4 equal-cell grid with MUCH MORE empty transparent space. Current adjacent extended-paw cats in the final row touch/merge; fix this by making each entire cat including whiskers, tail and extended paws occupy no more than 72% of cell width and 72% of cell height, centred horizontally, support bottom at 85% cell height. Every cell must have a fully disconnected complete cat with all paws and tail visible, at least 12% transparent space on ALL four sides; no pixel of one cat can enter another cell. Preserve each pose, identity, golden ticked fur, round green eyes, fixed camera looking RIGHT, neutral photographic lighting, mouth/yawn details and action order. First row standing -> front elbows bend -> hindquarters lower -> loaf; second row loaf yawn starts -> opening -> yawn peak -> closing; third row sleepy loaf -> head lowers -> head on paws -> curled asleep; fourth row neutral loaf -> forepaws reach -> full low foreleg stretch -> paws returning. Equal physical scale for all poses (the elongated stretch may be smaller only enough to fit safely). Do not replace poses with another cat, do not add body doubles or ghosts. Actual transparent alpha background. No text, captions, cell borders, floor, furniture or shadows. Make atlas square 2048x2048 if possible. Only one complete cat in each cell.
```

## 独立完整伸展提示词（内置工具，透明背景）

```text
Use case: identity-preserve. Asset type: ONE single complete transparent photographic cat sprite, not a grid. Reference image 1 is the existing GENERATED Duoduo resting-pose atlas, reference image 2 is its GENERATED portrait identity reference. Make precisely the SAME golden British shorthair cat as reference1 last row third pose, in a long LOW FORELEG STRETCH. Side profile looking RIGHT, camera exactly as reference 1, same fur pattern, round head, green-gold eyes, white muzzle, stocky torso and short thick tail. Both hindquarters and belly remain comfortably resting down on the floor; extend both front paws well forward and lower the chest and chin toward the front paws, eyes gently half open, closed mouth. The paws must be completely visible, anatomically plausible and attached to shoulders; hind legs tucked, tail wrapped along rear body, no extra limbs. Entire cat including nose, whiskers, tail and stretched paws must fit inside with at least 15% genuinely transparent padding on every side. Camera, soft neutral light and neutral color exactly like reference. Transparent alpha, no background, no floor, no cast shadow, no furniture, no text, no grid, no extra cat. This is a new generated character sprite, not a real pet photograph.
```

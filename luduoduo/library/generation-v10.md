# v10 房间家具素材（仅本地）

使用内置 imagegen 生成新资产，没有上传或引用用户生活照片，没有使用第三方家具图片或运行时。原始 RGBA 直接复制到 `generated/room-furniture-v10.png`，1254×1254，保留透明通道及生成来源信息。

## 完整最终提示词

```text
Use case: product-mockup. Asset type: a single 2 by 2 square sprite atlas of four isolated photorealistic room furniture pieces for a realistic interactive cat webpage. Exactly four equal square quadrants, each object fully contained in its own quadrant with 8 percent transparent margin, no overlap between quadrants. Top left: a low oval natural wicker cat basket, thick oatmeal linen cushion, low front rim, open unobstructed interior suitable for a cat to sit in. Top right: a solid two-level cat climbing tower, pale oak oval platforms with cream fabric tops, sisal rope vertical posts, low step at left halfway up and broad top perch at right, no dangling toys, front view with slight view down onto platform surfaces. Bottom left: a human double bed with pale oak frame, upholstered oatmeal headboard at back, cream duvet with subtle sage folded blanket and two pillows, front three-quarter view only slightly elevated, unobstructed broad mattress, no bedside items. Bottom right: an open oak human wardrobe, two tall side panels and open central compartment, clothes hanging at upper third with muted beige fabric, empty lower shelf and floor area large enough for a cat to sit inside, both doors fully open outwards, clearly visible lower opening, front view slight downward angle. Style: high-end natural interior product photography, tactile realistic fabric, oak grain, woven wicker and sisal, neutral warm off-white palette. Unified camera 12 degrees above horizon, soft diffuse daylight from upper left, faint contact shadows only. Fully transparent background including gaps between legs/posts/openings, preserve genuine alpha. No room, floor, walls, humans, cats, pets, plants, labels, text, logos, numbers, borders, grids or watermark. Do not crop any object. Square composition 2048 by 2048.
```

## 使用与限制

- 单张图四个家具，实际非均匀区域为猫窝 `[0,0,650,595]`，猫爬架 `[650,0,604,595]`，床 `[0,595,700,659]`，衣柜 `[700,595,554,659]`。原图不改，网页以 CSS 背景窗口取样，具体注册见 `room.mjs`。
- 猫窝近侧边缘、衣柜侧板和底板通过同一素材的前景遮罩遮挡角色；猫爬架两个平台、床垫、衣柜底层均有独立支撑点。没有从状态名称推定接触正确，需结合实际截图检查。
- 家具是静态照片风格资产；未实现被子下陷、布料碰撞、衣柜门开合或完整三维碰撞。家具间移动、上/下平台是二维路径和受控弧线，不能称为真实攀爬运动捕捉。
- 默认窗光、地面和光照插值由项目原创 CSS 绘制，不含外部图片。夜间调光同时作用于角色与家具；不是物理光线追踪。
- 生成输出原件：`exec-f0ed64df-5e10-4fce-89cb-3109699e7ffd.png`。未经提交、推送或发布。

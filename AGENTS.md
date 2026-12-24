# 魂斗罗小游戏 - 需求拆解文档

## 产品概述

- **产品类型**: 小游戏
- **场景类型**: <scene_type>prototype-app</scene_type>
- **游戏类型**: 动作/横版射击 (Run-and-Gun)
- **目标用户**: 怀旧玩家、休闲游戏爱好者
- **核心玩法**: 控制角色在横版卷轴地图中移动、跳跃、射击敌人，躲避弹幕与陷阱，抵达终点或击败 Boss
- **界面语言**: zh-CN
- **主题偏好**: dark (复古街机/像素风通常适配深色背景)
- **导航模式**: 无导航 (单页沉浸式游戏)

---

## 游戏状态机

| 状态 | 说明 | UI 展示 | 触发转换 |
|------|------|---------|---------|
| idle | 标题画面/待机 | 游戏 Logo + "按任意键开始" / 开始按钮 + 操作说明浮层 | 点击开始/按键 → playing |
| playing | 游戏进行中 | Canvas 渲染游戏世界 + HUD(生命/分数/关卡) + 虚拟摇杆(移动端) | 生命归零 → lost; 通关 → won; 暂停键 → paused |
| paused | 暂停状态 | 半透明遮罩 + "已暂停" + 继续/退出按钮 | 点击继续 → playing; 点击退出 → idle |
| won | 胜利结算 | 胜利动画 + 最终得分 + 评价等级 + "下一关"/"重玩" | 重玩 → playing; 返回 → idle |
| lost | 失败结算 | Game Over 文字 + 本局得分 + 历史最高分 + "重试" | 重试 → playing; 返回 → idle |

---

## 页面结构

**页面文件**: `GamePage.tsx` (单页承载所有状态，通过 Canvas + React Overlay 切换)

| 区块/页面 | 说明 | 包含元素 |
|-----------|------|---------|
| GameCanvas | 游戏核心渲染层 | `<canvas>` 全屏/自适应容器, 负责绘制地图/角色/敌人/粒子 |
| HUDLayer | 游戏内信息悬浮层 | 左上角生命值/残机数, 右上角分数, 底部 Boss 血条(仅 Boss 战) |
| ControlOverlay | 操作控制层 | 键盘提示(桌面端) / 虚拟方向键+跳跃+射击按钮(移动端) |
| MenuOverlay | 菜单/结算弹窗层 | idle/won/lost/paused 状态的 UI 面板, 绝对定位居中覆盖 Canvas |

### 页面布局建议

- **布局模式**: 控制台布局 (Console Layout) —— Canvas 占满视口作为底层，UI 层绝对定位叠加
- **视觉重心**: 游戏画面中心偏左下 (玩家角色通常位于屏幕左侧 1/3 处，视线焦点跟随角色)
- **结果承载区**: 
  - playing 态: HUD 实时反馈
  - won/lost 态: 居中 Modal 卡片展示结算数据
  - 初始态: idle 封面图 + 闪烁的 "PRESS START" 文字

---

## 核心机制

### 游戏规则
- **目标**: 向右推进地图，消灭沿途敌人，存活至关卡终点
- **失败条件**: 生命值归零 (被敌人触碰/被子弹击中/掉落深渊)
- **操作方式**: 
  - 桌面: WASD/方向键移动, Space/J 跳跃, K/L 射击, Esc 暂停
  - 移动: 虚拟摇杆/触屏按钮 (自动检测 UA 切换)
- **计分规则**: 
  - 击杀普通敌人: +100
  - 击杀精英敌人: +300
  - 击破 Boss: +2000
  - 存活奖励: 每帧前进距离 × 0.1
  - 连杀加成: 2秒内连续击杀 × 1.5倍率

### 交互反馈
| 操作 | 反馈 |
|------|------|
| 射击 | 枪口闪光 sprite + 后坐力位移 + 音效 + 弹道拖尾 |
| 命中敌人 | 敌人闪白帧 + 伤害数字飘字 + 受击粒子 + 击退效果 |
| 角色受伤 | 无敌闪烁(1.5s) + 屏幕红边震动 + 生命值扣减动画 |
| 跳跃 | 脚底扬尘粒子 + 上升减速/下落加速物理曲线 |
| 死亡 | 慢动作定格(0.3s) + 碎片爆炸 + Game Over 渐显 |

---

## 技术选型

- **渲染层**: Canvas 2D API
- **理由**: 魂斗罗类横版射击需 60fps 逐帧渲染大量子弹/敌人/粒子，DOM 重渲染性能不足，必须用 Canvas + requestAnimationFrame
- **新增依赖**: 无 (使用浏览器原生 Canvas API，避免引入 Phaser/PixiJS 等重型库增加包体积)

---

## 数据来源声明

| 数据/操作 | 来源类型 | 实现要求 | mock 兜底 |
|---|---|---|---|
| 游戏关卡配置 | demo-mock | src/data/levels.ts 定义地形/敌人生成点/Boss触发区 | ✅ 本身就是 mock (内置 1 个完整关卡) |
| 精灵图集/音效 | demo-mock | src/assets/ 内置 base64 或 CDN 链接的像素素材 | ✅ 本身就是 mock (使用开源像素素材或代码生成色块替代) |
| 最高分记录 | local-persist | localStorage key=__game_contra_highScore, JSON 读写 | 无 (首次读取为 0) |
| 玩家操作输入 | real-file (误标修正: 实际为 DOM Event) | window.addEventListener('keydown/touchstart') + InputManager 抽象层 | N/A (硬件输入不可 mock) |

> ⚠️ 注: 本游戏为纯前端单机体验，不涉及 AI/文件上传/API，故无 real-plugin/real-api 需求。所有游戏资产均为内置 demo-mock。

---

## 功能列表

- **idle 状态**:
  - **开始游戏**: 点击按钮或按任意键，初始化游戏实例，重置分数/生命/关卡进度，进入 playing 状态
  - **操作指引展示**: 根据设备类型(UA检测)显示键盘键位图或触屏按钮说明

- **playing 状态**:
  - **角色物理控制**: 实现重力/摩擦力/碰撞检测(AABB)，支持跑动/跳跃/蹲伏/射击姿态切换
  - **横版卷轴相机**: 相机 x 坐标跟随玩家，但不回退；y 轴限制在地图边界内；Boss 战锁定相机
  - **敌人 AI 与生成**: 按关卡配置的时间/位置触发敌人生成；基础 AI: 巡逻/追踪/定时射击；碰撞箱判定伤害
  - **HUD 实时更新**: 每帧同步 Canvas 游戏状态到 React HUD 组件(分数/生命/Boss血条)，使用 ref 避免高频 re-render

- **paused 状态**:
  - **暂停/恢复**: 停止 rAF 循环但保留当前帧画面；恢复时重新计算 deltaTime 防止时间跳跃

- **won/lost 状态**:
  - **结算展示**: 显示本局得分、历史最高分(localStorage)、评级(S/A/B/C)
  - **重玩/返回**: 重置游戏实例重新开始 / 销毁实例返回 idle 封面

---

## 数据存储（如涉及）

| 存储键名 | 数据说明 |
|---------|---------|
| `__game_contra_highScore` | 历史最高分，类型 `number` |
| `__game_contra_settings` | 音量/按键自定义等偏好，类型 `{ volume: number; controls: 'keyboard' \| 'touch' }` |

-------

<scene_type>prototype-app</scene_type>

# UI 设计指南

## 1. 设计推导依据

- **参考意图**: Free Direction —— 无具体参考图，基于“魂斗罗”经典 IP 语义与横版射击玩法自主构建视觉系统。
- **核心情绪 / 应用类型**: 80s 街机热血感 + 硬核横版闯关；属于互动小游戏（appType=7）。
- **独特记忆点**: CRT 扫描线纹理叠加高饱和像素色块，配合等宽数字字体还原街机厅荧屏质感。

## 2. Art Direction

- **方向名**: Retro Arcade Pixel
- **Design Style**: Neo Brutalism + 8-bit Pixel Art —— 用粗边框、硬阴影和高对比色致敬 FC/NES 时代，同时适配现代 Web 渲染清晰度。
- **DNA 参数**: `rounded-none` / `shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]` / `gap-4 p-4` / 等宽+像素体混搭 / CRT 噪点与扫描线遮罩。
- **应用类型**: Game —— 全屏沉浸式画布，UI 悬浮于游戏世界之上。

## 3. Color System

**色彩关系**: 深空蓝黑底 + 军绿/钢灰载具色 + 警报红主行动色 + 弹药黄高亮反馈。
**配色设计理由**: 模拟 NES 有限调色盘，primary 红色对应主角头带与爆炸特效，accent 黄色用于弹药与得分，确保在深色背景下具备极强辨识度与打击感。
**主色推导**: 提取魂斗罗经典红蓝配色中的“红”作为 primary，象征热血与战斗；背景采用近纯黑而非纯黑，避免 OLED 拖影并增强复古显示器质感。
**使用比例**: 60% 深黑背景 / 30% 环境色（绿/灰/蓝） / 10% 警示红与弹药黄。

| 角色 | CSS 变量 | Tailwind Class | HSL 值 | 设计说明 |
|---|---|---|---|---|
| bg | `--background` | `bg-background` | hsl(220 20% 6%) | 模拟关机的 CRT 屏幕深灰黑 |
| card | `--card` | `bg-card` | hsl(220 15% 12%) | 暂停菜单、HUD 面板底色 |
| text | `--foreground` | `text-foreground` | hsl(0 0% 92%) | 像素化白色文字，带轻微发光 |
| textMuted | `--muted-foreground` | `text-muted-foreground` | hsl(220 10% 55%) | 次要提示、未激活选项 |
| primary | `--primary` | `bg-primary` / `text-primary` | hsl(355 90% 52%) | 魂斗罗红：CTA、生命条、关键伤害 |
| primaryForeground | `--primary-foreground` | `text-primary-foreground` | hsl(0 0% 100%) | 红色按钮上的纯白像素字 |
| accent | `--accent` | `bg-accent` | hsl(48 95% 55%) | 弹药黄：hover、选中、金币、分数 |
| accentForeground | `--accent-foreground` | `text-accent-foreground` | hsl(220 20% 8%) | 黄色底上的深色文字保证可读 |
| border | `--border` | `border-border` | hsl(220 10% 25%) | 硬边像素边框，不使用圆角 |

**语义色提示**:
- 成功/拾取: `hsl(120 70% 45%)` → bg/border/text 三态，饱和度略低于 primary 避免刺眼。
- 警告/低血量: `hsl(30 90% 50%)` → 橙红过渡态，与 primary 同色温但明度更高。
- 错误/死亡: `hsl(355 90% 52%)` + 闪烁动效，复用 primary 但加动画区分。

## 4. 字体与节奏

- **font-display**: Press Start 2P —— Google Fonts 像素体，完美复刻 NES 标题与 HUD 数字气质。
- **font-body**: VT323 —— 终端风格等宽字体，兼顾可读性与复古感，用于对话与说明文本。
- **字号**: H1 text-4xl md:text-5xl；H2 text-2xl；body text-lg；HUD 数字 text-xl tracking-widest。
- **圆角**: `rounded-none` —— 全直角，所有容器、按钮、输入框均保持像素级硬边。

## 5. 全局布局契约

- **Reference Layout Use**: 按需求结构推导，无外部参考约束。
- **Page / Section Order**: 开始画面 → 关卡选择 → 游戏主画布 → 结算/复活面板 → 排行榜。
- **Standard Content Zone**: 游戏画布固定 16:9 或 4:3 比例，最大宽度 `max-w-4xl mx-auto`，垂直居中。
- **Shell / Frame Alignment**: 安全区独立网格；UI HUD 绝对定位贴合画布四角，不随窗口拉伸变形。
- **Padding & Rhythm**: 画布外 `p-4 md:p-8`；内部 HUD 元素间距 `gap-3`，严格对齐 8px 网格。
- **Full-bleed Zones**: CRT 扫描线与暗角特效覆盖整个 viewport，游戏内容仍受比例约束。
- **Local Narrowing**: 设置与排行榜面板限制 `max-w-md`，防止在超宽屏上文字过散。
- **Overflow Strategy**: 移动端横屏锁定，竖屏显示旋转提示；禁止滚动条出现。
- **Flexibility Boundary**: 允许画布缩放适配，但像素倍率必须为整数（1x/2x/3x）防模糊。

## 6. 视觉与动效

- **装饰**: CRT scanline overlay + pixel vignette + screen curvature (subtle)。
- **阴影/边界**: 重硬阴影 `shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]`，无模糊，强化像素实体感。
- **动效**: 丰富但精准 —— 按钮 hover 位移 2px；受伤闪白 100ms；爆炸粒子帧动画；CRT 开机预热渐显。

## 7. 组件原则

- 按钮必须含 Default / Hover / Active / Focus / Disabled 五态，Active 态下沉 4px 消除硬阴影。
- 生命条用分段像素格表示，非连续进度条；每格对应一条命。
- 对话框使用打字机逐字显现效果，配合 VT323 字体增强沉浸感。
- 加载状态为旋转的像素子弹或跳动的主角剪影，禁用通用 spinner。

## 8. Image Direction

- **Image Role**: Hero 背景 / 关卡场景 / 角色精灵 / UI 图标。
- **Image Art Direction**: 16-bit 像素艺术风格，有限调色盘（≤32色），明确前景/中景/背景分层；光线来自左上 45°，高光用纯色点阵表达；材质通过 dithering 抖动模拟金属、丛林、混凝土质感；情绪紧张、热血、略带磨损的旧卡带感。
- **Image Prompt Keywords**: 16-bit pixel art, Contra style, jungle base, cyberpunk factory, dithering shading, limited palette, side-scrolling perspective, CRT glow, retro game sprite, hard edge lighting.
- **Image Avoidance**: 高清写实渲染、AI 生成的伪像素（实际是缩小的光滑图）、现代扁平插画、无透视的正面角色立绘、过度饱和的霓虹渐变。

## 9. Anti-patterns

- **Split personality**: 混用圆角按钮与像素边框；全站必须统一 `rounded-none` 与硬阴影语言。
- **Phantom tokens**: 使用 `pixel-shadow` 等未定义变量；所有阴影必须用 Tailwind arbitrary value 显式声明。
- **Default SaaS drift**: 使用 Inter 字体、蓝色 primary、卡片圆角；本项目视觉锚点是“街机厅”，不是管理后台。
- **Invisible interaction**: 键盘操作无 focus-visible 高亮；所有可交互元素必须有 2px 白色虚线外框反馈。
- **Mono-hue tyranny**: 红色铺满 HUD、按钮、文字、边框；primary 仅用于 CTA 与关键状态，其余用 accent 与中性色平衡。
- **Status color drift**: 绿色拾取物比红色爆炸还亮；语义色饱和度控制在 primary ±15% 内，保持视觉权重一致。
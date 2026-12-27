# 魂斗罗 · 突击行动（CONTRA STRIKE）

横版闯关射击小游戏，纯 Canvas 2D 手写引擎，无游戏框架依赖。

- 在线试玩：https://indexyh.is-a.dev/contra-strike/ （GitHub Pages，主）
- 备用地址：https://contra-strike.onrender.com （Render，额度受限时会滞后）
- 技术栈：React 19 · TypeScript · Vite 8 · Tailwind CSS v4 · shadcn/ui（引擎本体为原生 Canvas 2D）

## 玩法

一路向右推进，穿过三关地形，击破关底 Boss。掉坑会扣命，但重生后有短暂保护，不会掉进坑里反复送命。

| 操作 | 键盘 |
| --- | --- |
| 移动 | `A` / `D` 或 `←` / `→` |
| 跳跃 | `W` / `空格` / `J` |
| 射击 | `K` / `L`（可长按连发） |
| 下蹲 | `S` / `↓` |
| 暂停 | `Esc` |

移动端提供屏幕触控按钮；HUD 右上角可开关音效。

## 关卡

| 关 | 场景 | Boss |
| --- | --- | --- |
| 1 | 丛林基地 | 炮台守卫 |
| 2 | 废弃工厂 | 装甲坦克 |
| 3 | 外星母舰 | 异形母体 |

Boss 按剩余血量分三个阶段：>60% 常规射击；>30% 周期召唤 runner / elite 协战；残血阶段射击加速、补 8 向环形弹幕并震屏。


## 界面（街机铭牌风）
- 调色板：深蓝底 `#0a0f1a` + 琥珀 `#ffd23e` + 红 `#ff3b30` + 冷青 `#63e6ff`，全部收敛到 `：root` 变量里。
- 字体：`Press Start 2P` 只用于标题、按钮标签、评级这类短拉丁文；分数用 `VT323` 的液晶感；中文一律系统字体，避免缺字。
- 形状：所有面板、按钮、HUD 铭牌统一 8–10px 斜切角（`clip-path`），不用圆角，配 1.5px 琥珀内描边 + 内发光。
- 标题页：主视觉满幅 + 上/中/下三段压暗 + 扫描线与暗角，标题走多层硬阴影 + 红色辉光，下面依次是开始按钮、`PRESS ANY KEY / TAP TO START` 闪烁条、关卡难度清单、操作说明、HI-SCORE 铭牌。
- 对局 HUD：左上 1P 铭牌（像素心生命 + 液晶分数 + 发光推进条），右上 HI + 关卡指示（呼吸灯点）+ 四个切角图标按钮；BOSS 血条带「— BOSS —」分隔线与辉光。
- 触控：方向键做成**一整块十字**（单个 `clip-path`，四臂热区），上臂也可跳（▲ + `JUMP` 标签）；右侧是 **JUMP + FIRE 两个街机圆钮**（JUMP 琥珀色、略小并抬高半格，FIRE 红色大钮），左手移动、右手跳与射。
- 结算/暂停：斜纹标题条 + 斜切面板 + 切角数据格，评级字母用像素字体发光。

## 设备适配

游戏本体是 16:9 固定逻辑分辨率（960×540），外围做了三层适配：

1. **舞台**：用 `ResizeObserver` 量出容器尺寸，按 16:9 取最大内接矩形，桌面超宽屏、平板、手机横屏、浏览器分栏都能精确铺满可用区域，不裁切、不拉伸。
2. **画布**：backing store 按 `设备像素比 × 舞台宽度` 取整数倍放大（1–3 倍），高 DPR 屏幕上像素边缘依然硬朗；舞台窄于 960 时（手机横屏）自动切成平滑缩放，避免像素块被压缩出摩尔纹。
3. **UI**：HUD 与触控键统一用 `--ui` 缩放变量（舞台宽 / 960，触屏下限 0.82、上限 1.8），手机到 4K 屏字号与按键都会跟着缩放，触屏按键不小于 44px。

其它配套：

- 强制横屏：只做横屏一套布局。手机竖握时先去尝试系统的 `screen.orientation.lock('landscape')`（Android Chrome 全屏下有效），锁不上就用 CSS 把整个舞台转 90° 铺满竖屏——画面、按键全是横屏那份，不出现竖版或提示页。
- 两个方向的横屏都能玩：手机往左翻、往右翻，系统会把画面转正；个别内置浏览器 / 开了屏幕方向锁的环境若画面是倒的，点 HUD 上的「翻转画面」按钮（↺）180° 翻过来，选择会记住。
- 非触屏的窄窗口（例如电脑上把窗口拉成竖的）不拦截，仍按 16:9 居中显示，用键盘操作。
- HUD 提供全屏按钮，手机上可一键进入全屏去掉浏览器地址栏。
- `viewport-fit=cover` + `safe-area-inset-*` 适配刘海屏与手势条；页面禁止滚动、双击缩放与橡皮筋回弹。
- 触屏判定默认按能力探测，可用 `?touch=1` / `?touch=0` 强制覆盖（笔记本触摸屏、外接键鼠的平板、自动化测试）。

已实测的尺寸：1920×1080 / 1600×900 / 1440×900 桌面、2560 超宽、iPad 1180×820 与 1024×768、iPhone 844×390 横屏（含 180° 翻转态）、390×844 竖握强制横屏、360×640 小屏。

## 本地开发

```bash
npm install
npm run dev        # 开发服务器
npm run typecheck  # tsc 类型检查
npx eslint src     # 代码检查
```

## 构建与部署

单仓库结构：**源码 + `dist/` 构建产物都在本仓库**，Render Static Site 直接从 `dist/` 托管，不需要在平台上构建。

```bash
# 构建（站点挂在域名根目录，基路径必须是 /）
MIAODA_BUILD_TARGET=standalone CLIENT_BASE_PATH=/ NODE_ENV=production npx vite build --outDir dist
```

发布流程就两步：`git add -A && git commit && git push` —— 推送后 Render 自动拉取 `dist/` 上线。

Render 服务配置（`contra-strike` static site）：

| 项 | 值 |
|---|---|
| 仓库 / 分支 | `HY-dome/contra-strike` / `main` |
| 构建命令 | `echo prebuilt`（跳过构建，直接用仓库里的 dist） |
| 发布目录 | `dist` |
| 线上地址 | https://contra-strike.onrender.com （备用；免费流水线额度用尽时无法部署） |

GitHub Pages（主地址，仓库公开后启用）：

| 项 | 值 |
|---|---|
| 地址 | https://indexyh.is-a.dev/contra-strike/ |
| 方式 | `.github/workflows/pages.yml`，push 到 `main` 后由 Actions 构建并部署 |
| 基路径 | `/contra-strike/`（Pages 项目页在子路径下，构建必须用这个 base） |
| 为什么是这个域名 | 个人站仓库 `HY-dome.github.io` 设了账号级自定义域名 `indexyh.is-a.dev`，GitHub 会把本账号**所有项目页**都套到这个域名，`hy-dome.github.io/contra-strike/` 只会 301 跳过来；项目仓库层面无法单独解绑 |

两套产物互不影响：仓库里提交的 `dist/` 是**根路径**版本（给 Render 直用），Pages 由工作流现场按子路径重新构建，不需要维护第二份产物。个人域名 `indexyh.is-a.dev` 与本游戏无关。

standalone 构建下有三处与平台不同的行为，改代码时注意：

1. 路由由预设自动改成 `HashRouter`，`basename` 必须为 `/`（`vite.config.ts` 注入了 `process.env.MIAODA_STANDALONE` 判断）；
2. `@shared/static/**` 的资源 import 会被改写成根路径 `/images/xxx.jpg`，产物里没有该目录会 404 —— 静态图请放 `src/assets/` 走 Vite 常规管线；
3. 样式由运行时注入 `<style>`，产物只有一个 js，没有独立 css 文件属正常现象。

## 手机安装包（Android APK）

游戏用 Capacitor 包成原生外壳，Web 产物内置在 APK 里，**完全离线可玩**，不需要联网。

| 项 | 值 |
|---|---|
| 包名 | `io.indexyh.contrastrike` |
| 版本 | 1.0（versionCode 1） |
| 体积 | 约 4.0 MB |
| 系统要求 | Android 5.1+（minSdk 22，targetSdk 34），WebView 需为较新版本 |
| 屏幕 | 锁定横屏（`sensorLandscape`，左右两个方向随手机旋转自动切换），全屏无标题栏 |
| 签名 | 自签名；密钥与口令存放在**私有仓库** `HY-dome/contra-strike-keys`（本仓库已公开，签名私钥已从全部历史移除，也不进 `dist/`） |
| 已发布安装包 | [`release/contra-strike-v1.0.apk`](release/contra-strike-v1.0.apk)（随仓库提交；线上直下 https://contra-strike.onrender.com/release/contra-strike-v1.0.apk ） |

重新打包：

```bash
# 1) 先构建 web 产物（基路径必须是 /）
MIAODA_BUILD_TARGET=standalone CLIENT_BASE_PATH=/ NODE_ENV=production npx vite build --outDir dist
# 2) 同步进安卓工程
npx cap sync android
# 3) 打包（需要 JDK 17 + Android SDK 34）
cd android && ./gradlew assembleRelease
# 产物：android/app/build/outputs/apk/release/app-release.apk
# 4) 归档：改成带版本号的文件放进 release/，再同步一份到 dist/release/（供线上直下），最后提交
cp android/app/build/outputs/apk/release/app-release.apk release/contra-strike-v<版本>.apk
cp release/contra-strike-v<版本>.apk dist/release/
```

签名材料**在私有仓库** `HY-dome/contra-strike-keys`（`android/keystore/contrastrike.jks` + `android/keystore.properties`）。换机器时先把它复制回本仓库的 `android/keystore/` 与 `android/keystore.properties`（`.gitignore` 已忽略这两个路径，不会被提交），即可打出同签名的新包；只有想换新密钥时才需要重新生成（换密钥后老版本无法覆盖升级，只能卸载重装）：

```bash
keytool -genkeypair -v -keystore android/keystore/contrastrike.jks -alias contrastrike \
  -keyalg RSA -keysize 2048 -validity 10000 -storepass <你的密码> -keypass <你的密码> -dname "CN=IndexYH, O=HY-dome, C=CN"
# 再在 android/keystore.properties 里写好 storeFile/storePassword/keyAlias/keyPassword
```

## 目录

```
src/
├── game/
│   ├── engine.ts     # 主循环、物理、碰撞、Boss、粒子、结算
│   ├── sprites.ts    # 像素精灵（字符网格 + 调色板烘焙）
│   ├── audio.ts      # WebAudio 音效与三关 BGM
│   └── input.ts      # 键盘输入聚合
├── data/levels.ts    # 关卡数据（单一数据源）
├── pages/GamePage/   # 页面与标题/HUD/触控等分区组件
└── assets/           # 标题页像素主视觉
```

---

# 项目技术规范

## 技术栈

- 前端: React 19 + TypeScript
- 样式: Tailwind CSS v4
- UI 组件: shadcn/ui `import { Button } from "@/components/ui/button";`
- 图标: lucide-react `import { SearchIcon } from "lucide-react";`
- 图表: echarts-for-react `import ReactECharts from "echarts-for-react";`
- 动画: framer-motion `import { motion } from "framer-motion";`
- 路由: react-router-dom `import { Link, useNavigate } from "react-router-dom";`

---

## 目录结构

```
src/
├── index.tsx            # 入口（勿修改）
├── app.tsx              # 路由配置（仅在 <Routes> 内增删 <Route>）
├── index.css            # 全局样式 + 主题变量
├── components/          # 基础 UI 组件（禁止存放业务组件）
│   ├── layout.tsx       # 全局布局容器（含 <Outlet />）
│   └── ui/              # shadcn/ui 内置组件（勿修改）
├── pages/               # 页面模块（每个页面一个目录）
│   ├── <PageName>/      # 页面目录示例
│   │   ├── PageName.tsx        # 页面入口文件与目录同名
│   │   └── components/         # 页面专属组件
│   └── NotFoundPage/
│       └── NotFoundPage.tsx
├── hooks/               # 自定义 Hooks
└── lib/                 # 工具函数（cn() 等）

shared/
└── static/              # 静态资源
    ├── data/            # 数据文件（JSON）
    └── images/          # 图片资源
```

---

## 模板初始状态

- `app.tsx` 首页路由指向平台内置的 `<Welcome />` 组件
- 开发时需将 `index` 路由替换为业务首页，并在 `pages/` 下创建对应页面目录
- `layout.tsx` 为空壳容器（仅 `<Outlet />`），需根据需求实现导航和布局

---

## 禁止修改的文件

| 文件 | 原因 |
|------|------|
| `src/index.tsx` | Provider 层级 + 样式引入，由模板管理 |
| `src/components/ui/*` | shadcn/ui 内置组件，版本锁定 |

---

## 文件放置规则

| 内容类型 | 放置位置 |
|---------|---------|
| 新页面 | `src/pages/<PageName>/PageName.tsx` |
| 页面专属组件 | `src/pages/<PageName>/components/` |
| 自定义 Hooks | `src/hooks/` |
| 工具函数 | `src/lib/` |
| 静态数据文件 | `shared/static/data/` |
| 静态图片 | `shared/static/images/` |

---

## 导入路径

```typescript
// @/ 别名 → src/
import { cn } from "@/lib/utils";
import { useIsMobile } from "@/hooks/use-mobile";

// @shared/ 别名 → shared/
import heroImage from "@shared/static/images/hero.png";
import configData from "@shared/static/config.json";
```

---

## 路由配置

- 新增页面需在 `src/app.tsx` 的 `<Routes>` 内注册 `<Route>`
- `BrowserRouter` 已在 `index.tsx` 中配置，`app.tsx` 中**禁止**再包裹 Router

---

## 主题变量

主题色定义在 `src/index.css`，通过 `:root` CSS 变量 + `@theme inline` 注册到 Tailwind。

| 用途 | Tailwind 类 | CSS 变量 |
|------|------------|----------|
| 页面背景 | `bg-background` | `--background` |
| 主文本 | `text-foreground` | `--foreground` |
| 卡片背景 | `bg-card` | `--card` |
| 次要文本 | `text-muted-foreground` | `--muted-foreground` |
| 主色 | `bg-primary` / `text-primary` | `--primary` |
| 强调色 | `bg-accent` | `--accent` |
| 边框 | `border-border` | `--border` |
| 危险色 | `text-destructive` | `--destructive` |
| 图表色 | `bg-chart-1` ~ `bg-chart-5` | `--chart-1` ~ `--chart-5` |

HSL 格式使用**空格分隔**：`--primary: hsl(150 60% 40%);`

# 宇见萱光 · 明宇与雯萱的樱粉双星圣诞树

一棵为 **侯明宇 & 熊雯萱** 定制的、能在手机上转动、散成樱粉星云、挂上回忆的 3D 圣诞树。只保留一个粉色主题「樱粉星夜」：深紫莓果色夜空、白桃与丁香紫星尘、树顶一大一小两颗星、一圈会发光的心形挂饰，以及三张情侣主题示例回忆。

项目从 [wangxj26/starlit-christmas-tree](https://github.com/wangxj26/starlit-christmas-tree) 的鎏金版二次开发而来，是**纯静态网页**：不需要构建、不需要后端、不需要安装 npm 依赖，整个文件夹即可部署到 GitHub Pages。

![宇见萱光 · 桌面版](docs/previews/desktop.png)

<p align="center">
  <img src="docs/previews/mobile.png" width="235" alt="宇见萱光 · 手机竖屏">
  &nbsp;&nbsp;
  <img src="docs/previews/focus.png" width="235" alt="情侣回忆近看 · 手机竖屏">
  &nbsp;&nbsp;
  <img src="docs/previews/scatter.png" width="235" alt="散作樱粉星云 · 手机竖屏">
</p>

## 情侣专属细节

- **只属于两个人的标题**：页面标题、左上角品牌与主标题都是「宇见萱光」；副标题下方的心形分隔名字「侯明宇 ♥ 熊雯萱」，配一句「把一整个冬天的樱粉与心动，都藏进这一树星光里。」
- **树顶双星**：大星旁边住着一颗小星，由一条星屑虚线光弧相连，并且两颗星会各自轻轻闪烁。
- **树上的心形挂饰**：13 颗立体心形挂饰（莓粉、珍珠白、丁香紫）分布在树身正面半球，随树缓缓旋转；它们和挂饰、丝带、树身一样会被金色/粉色光晕照亮。
- **三张情侣示例回忆**：《给雯萱的初雪信》《和明宇的壁炉夜》《宇 & 萱的愿望清单》；你也可以从相册多选或现场拍照，换成只属于你们的照片。
- **没有主题开关**：页面只有樱粉这一个主题。树体、顶星、双星、心形、丝带、场景光、粒子、雪、烟花、按钮和所有弹层都来自同一张粉色主题表，而不是只把 CSS 改成粉色。

## 亮点

- **真 3D 粒子圣诞树**：Three.js r160 粒子、实例化挂饰、双星、金粉、飘雪与 Bloom 后处理；「散作星」会把树散成可旋转的樱粉星云。
- **为手机而做**：单指拖动旋转、双指捏合缩放；390×844、320×568 与 844×390 横屏各有布局；44px 触控目标、安全区域、底部原生 `<dialog>` 面板；也支持桌面鼠标与滚轮。
- **挂上自己的回忆**：从相册多选或现场拍摄，图片只在本机内存里校验、缩放，然后成为绕树漂浮的拍立得；轻点进入近看，支持滑动换片、按钮换片和两步确认移除。
- **可选的手势指挥**：握拳聚成树、张掌散成星云并旋转视角、轻捏靠近回忆。MediaPipe 模型与 WASM 全部本地分发，只有点击开启时才加载并请求摄像头。
- **浏览器实时合成音乐**：一段轻快的合成小曲，点击才播放，没有音频文件，不自动出声。
- **纯静态、无外链**：运行时没有 CDN 请求；Three.js、MediaPipe WASM/模型、示例插画均在仓库内。
- **有边界的体验**：WebGL 创建失败可重试；拒绝摄像头不影响触摸操作；页面切到后台自动关闭摄像头、停音乐；尊重 `prefers-reduced-motion`。

## 快速开始

要求 **Node.js 20.19+**（建议 22 LTS）和支持 WebGL 的现代浏览器。首次运行不需要 `npm install`。

```bash
# 在项目根目录
npm start                 # 启动本地服务器并打开默认浏览器，默认 http://127.0.0.1:4173/

# 或只启动服务器、不自动开浏览器
npm run serve
npm run serve -- --port 8080
```

不要直接双击 `index.html`：项目使用 ES Modules，`file://` 下浏览器会拦截模块加载，摄像头也需要安全上下文。

用手机在局域网调试非手势功能：

```bash
npm run serve -- --host 0.0.0.0
# 手机访问 http://<电脑局域网 IP>:4173/
```

**摄像头手势只允许在 HTTPS 或 localhost 下使用**。手机通过普通局域网 HTTP 打开时，其他功能正常，但浏览器会禁止摄像头；部署到 GitHub Pages 或使用 HTTPS 隧道后再测试手势。

## 操作

| 想做什么 | 手机 | 桌面 |
| --- | --- | --- |
| 转动树 / 星云 | 在画面上单指拖动 | 鼠标左键拖动 |
| 放大、缩小 | 双指捏合 / 张开 | 滚轮 |
| 聚成树 / 散作星 | 底部「聚成树」「散作星」 | 点击底部两个模式 |
| 看回忆 | 「看回忆」，或在星云里轻点漂浮的照片 | 同左 |
| 近看时换一张 | 左右滑动，或点 `←` `→`；点空白处回到星云 | 左右方向键，或点按钮；`Esc` 返回 |
| 挂照片 | 「挂照片」→ 从相册选择 / 现在拍一张 / 先用示例回忆 | 同左，从文件选择 |
| 手势 | 「手势」→ 按面板说明开启摄像头 | 同左（需要摄像头） |
| 音乐 | 右上角音符按钮，点击播放或暂停 | 同左 |
| 玩法与隐私说明 | 底部「玩法」 | 同左 |

近看照片时按一次「移除这张」会进入确认状态，3.2 秒内再按一次才会移除；按其他照片或返回会自动取消确认。照片全部移除后，可在「挂照片」里一键放回三张示例回忆。

## 主题与 3D 定制在哪里改

所有颜色与材质数据都在 [`js/themes.js`](js/themes.js) 的唯一导出对象 `THEME` 里：

| 字段 | 控制内容 |
| --- | --- |
| `ui` | 页面主题色：背景、文字、强调色、玻璃面板、标题渐变 |
| `world` | 夜空、星云、星星、雪、地面光晕、雾、环境光、主光与轮廓光 |
| `tree` | 树冠粒子色带、挂饰、丝带、心形（`heart.berry / pearl / lilac`）、双星与光弧的颜色 |
| `bloom` | 辉光的强度、半径与阈值 |
| `fireworks` | 粉、白、丁香紫、蜜桃烟花的颜色 |

- **改名字与文案**：在 [`index.html`](index.html) 搜「宇见萱光」「侯明宇」「熊雯萱」，同步改页面标题、品牌、主标题、情侣名和副标题；示例照片标题与玩法说明也在这个文件里。
- **改双星 / 心形**：[`js/tree-stage.js`](js/tree-stage.js) 的 `buildTopStar`、`makeStarGeometry`、`buildHearts`、`makeHeartGeometry` 和 `animate`。双星的大小、位置、光弧控制点在 `buildTopStar`；心形的位置、角度、大小和材质索引在 `buildHearts` 的 `layout` 数组。
- **改主题单色**：只改 `js/themes.js` 的 `THEME` 对象即可同时影响 3D 场景、烟花与 DOM，不需要改 CSS 颜色。当前刻意只导出一个主题，测试会拒绝第二个公开主题或旧主题切换控件。
- **调整相机 / 画质**：看 `js/tree-stage.js` 的 `fitCamera`、`applyTheme`、`animate` 与移动端画质档位；移动端用较低粒子数与像素比，开启“减少动态效果”时会暂停烟花和自动摆动。
- **改照片上限**：`js/main.js` 顶部 `MAX_PHOTOS`、`MAX_FILES_PER_PICK`、`MAX_PHOTO_EDGE`；若改单次上限，同时更新挂照片面板和本 README。
- **调整手势**：`js/media.js` 的 `classifyHand`、`gestureAction`；`js/main.js` 的 `handleGestureSample` 负责连续 5 帧确认与 1250ms 冷却。
- **自包含约束**：`tests/modules.test.mjs` 会检查应用模块只从本地导入、Three.js addons 已改为相对导入、页面没有外链脚本/样式/字体，并且 `js/main.js` 里用到的每个 DOM id 都存在。不要重新引入 CDN 依赖。

## 照片、隐私与限制

- **不上传**：照片、摄像头画面都只在当前标签页内处理；项目没有上传接口，也不把照片或摄像头帧写入 localStorage / IndexedDB。
- **只在本次标签页里存在**：上传照片保存在内存里的 object URL 中。刷新或关闭标签页后会消失，需要重新挂上；三张内置示例会在刷新后重新载入。
- **上限**：一次最多选 **8 张**，同时最多保留 **20 张**（含内置示例）。过大的图片会由浏览器缩到长边 **1600px** 以内并重新编码为 JPEG，以控制手机纹理内存。
- **格式**：文件入口为 `image/*`。相册实际透传的格式以浏览器能解码为准（现代 Safari / Chrome 可读取的 JPEG、PNG、WebP 等）；解码失败会提示，不会留下坏图或卡住流程。iPhone 的 HEIC 照片通常由系统在选图时转成 JPEG 后提供，若无法解码请先在相册里导出为 JPEG。
- **拍摄**：使用 `<input type="file" accept="image/*" capture="user">` 调起手机系统相机；在桌面端通常退化为文件选择。
- **移除**：移除后立即释放对应内存图片；内置示例可重新放回。
- **没有本地历史/云端相册**：这是一棵当天打开的星愿树，不保存聊天或访客上传的照片。

## 手势与音乐

### 手势

1. 点底部「手势」。
2. 点「开启摄像头手势」，在浏览器弹窗中允许摄像头。
3. 允许后右上角出现本地视频预览，成功识别后开始控制：握拳 → 聚成树；张开手掌 → 散作星云并左右摆动视角；拇指与食指轻捏 → 靠近回忆，再张掌返回。

实现要点：

- MediaPipe Tasks Vision、`vision_wasm_internal.wasm` / `vision_wasm_nosimd_internal.wasm` 与 `hand_landmarker.task` 全在 [`vendor/`](vendor/) 内，路径是相对本站路径，不访问 Google 存储或 CDN。
- 只有用户开启手势时才动态导入本地 MediaPipe 模块并请求摄像头；不开启就不下载模型。
- 需要安全上下文（`https://` 或 `http://localhost`）；使用 `getUserMedia({ video, audio: false })`，只读摄像头画面，不请求麦克风。
- 摄像头权限被拒绝、设备无摄像头、模型加载失败或 WebGL 不可用，都不影响按钮、触摸与桌面操作；界面会给出可执行的中文提示和重试入口。
- 页面切到后台或离开（非 bfcache）时自动关闭摄像头并释放 MediaPipe / WebGL 资源；返回页面需重新开启手势。
- 所有手部关键点计算在浏览器本机完成；视频画面不上传、不保存，停用后立即释放视频流。
- **模型路径修复**：`js/media.js` 中 `HandController.ensureModel()` 的模型地址必须是 `../vendor/hand_landmarker.task`（与 `js/media.js` 同级的 `vendor/` 目录）；旧版 `../vendor/mediapipe/hand_landmarker.task` 是 404。若网页上仍提示「手势模型加载失败」，先确认仓库里已上传更新后的 [`js/media.js`](js/media.js)、[`vendor/hand_landmarker.task`](vendor/hand_landmarker.task) 和整个 `vendor/mediapipe/` 文件夹，再用 `?v=2` 或强制刷新绕过缓存。

### 音乐

右上角音符按钮播放一段由 Web Audio 在浏览器内实时合成的圣诞小曲（基础振荡器与包络，无外部音频文件）。受浏览器自动播放策略限制，必须由用户手势开启。再次点击暂停；页面切到后台自动停止；关闭页面时释放音频上下文。

## 部署到 GitHub Pages

整个文件夹就是发布产物，没有构建步骤：

1. 将本项目根目录内容提交到 GitHub 仓库的默认分支。发布根目录**必须同时包含** `index.html`、`styles.css`、`js/`、`assets/`、`vendor/`、`LICENSE`、`NOTICE`；`scripts/`、`tests/`、`docs/` 建议保留但不是网页运行必需。
2. 仓库 **Settings → Pages**：Source 选 **Deploy from a branch**，Branch 选 `main`，目录选 `/(root)`。
3. 等待 Pages 构建完成，访问 `https://<你的用户名>.github.io/<仓库名>/`。

**上传时别漏文件夹**：只上传根目录下的几个文件，页面会卡在「正在布置星光…」；如果仓库首页看不到 `js/`、`assets/`、`vendor/` 三个文件夹，说明文件没传完整。浏览器上传时请用桌面版 Chrome / Edge 拖动整个文件夹进 Add file → Upload files；如果网页上传文件夹失败，建议用 GitHub Desktop：先 Clone 仓库到本地，把本项目全部内容复制进去，Commit 后 Push 即可。网页仍加载旧版时，可以强制刷新或给地址加上 `?v=2`。

为什么要能直接放在子路径：

- HTML 的样式、脚本、图标均使用 `./` 相对路径；`js/` 内的模块引用、Three.js addons 与 MediaPipe 资源也均为相对的本地路径。
- 仓库已带 `.nojekyll`，避免 Jekyll 忽略或改动静态文件。
- 无 Service Worker、无硬编码 `/` 根路径、无 CORS 代理需求。

GitHub Pages 自带 HTTPS，所以部署后可以直接使用摄像头手势。也可以在 Cloudflare Pages、Netlify、Vercel 或任意 Nginx / 对象存储静态站点托管：发布根目录即本文件夹。不需要任何后端、数据库或环境变量。

## 项目结构

```text
xmas-tree/
├─ index.html              页面语义结构：情侣标题、玩法/挂照片/手势 dialog、输入入口
├─ styles.css              单一粉色主题 CSS 变量、玻璃面板、响应式布局、动效与减少动态偏好
├─ js/
│  ├─ main.js              状态机：模式、照片队列、手势、音频、指针/键盘、启动与重试
│  ├─ themes.js            唯一「樱粉星夜」主题数据源（含双星、光弧、心形颜色）
│  ├─ tree-stage.js        改编自上游的 Three.js 3D 舞台：场景/树/挂饰/双星/心形/粒子/照片/后处理/相机
│  ├─ fireworks.js         2D 烟花与星尘，跟随粉色主题
│  ├─ media.js             本地 MediaPipe 加载、摄像头生命周期、手部特征与手势分类
│  ├─ audio.js             Web Audio 合成音乐与 MIDI 频率工具
│  └─ photo-utils.js       图片解码、最长边缩放、object URL 生命周期
├─ assets/                 favicon 与三张原创情侣主题 SVG 示例回忆（雪景、壁炉、愿望清单）
├─ vendor/                 Three.js r160 及 addons、MediaPipe 本地包、WASM、手部模型与许可证
├─ scripts/serve.mjs       零依赖本地静态服务器（正确 MIME、路径防穿越、可选局域网监听）
├─ tests/                  Node 内置测试：单一粉色主题、3D 调色板、手势分类与资源路径、音频、图片入口、模块自包含
├─ docs/
│  ├─ previews/            最终版桌面与手机截图（全为樱粉单主题版）
│  ├─ verification.md      测试环境、44 项浏览器 QA、覆盖范围与未覆盖事项
│  └─ qa-report.json       最近一次浏览器 QA 的逐项结果
├─ LICENSE                 Apache License 2.0
├─ NOTICE                  上游与再上游声明保留 + 本次二次开发说明
├─ .nojekyll               GitHub Pages 静态文件直出
├─ .gitignore
└─ package.json            仅提供 start / serve / test 脚本与 Node 版本要求
```

## 测试与验证

```bash
npm test
# 21 tests, 21 pass
```

最终浏览器 QA 使用无头 Microsoft Edge（Chromium）+ Chrome DevTools Protocol，在本地 `http://127.0.0.1:4173/` 运行：**44 项通过、0 项失败、0 个 console error、0 个外部网络请求**。覆盖：

- 桌面 1440×1000：樱粉首屏、标题/双人姓名、无主题切换、双星与心形渲染、触摸拖动、散作星/聚成树、示例回忆近看、帮助文案、手势模型本地资源、摄像头拒绝降级。
- 390×844（iPhone 14 尺寸）：顶栏、居中标题、情侣名与副标题对比度、底部三项工具不重叠、所有触控目标 ≥ 44px、回忆层/底部弹层不超出视口。
- 320×568 小屏与 844×390 手机横屏：无横向滚动、横屏紧凑导航居中、标题让出空间。
- 触摸事件：真实触摸序列触发旋转；回忆近看里换到下一张并返回；玩法面板文案与视口适配。
- 自包含：`js/media.js` 的本地模型地址存在，所有运行时模块与资源来自本仓库，无外链请求。

详细覆盖与**未覆盖边界**（非常重要）见 [`docs/verification.md`](docs/verification.md)，逐项结果见 [`docs/qa-report.json`](docs/qa-report.json)。

**兼容性说明**：该版本以现代 iOS Safari 与 Android Chrome 为目标，依赖 WebGL、ES Modules、`<dialog>`、Pointer Events、`dvh` 等现代能力。现有验证环境是桌面无头 Chromium 的视口与触控事件模拟，**不是实体 iPhone 或 Android 真机**；真实相机权限流程、MediaPipe 手部推理效果、不同移动 GPU 的帧率与长时间发热表现尚未在真机验证。正式发给对方前，请在自己的 iPhone Safari 和 Android Chrome 上各做一次真机冒烟测试（详见验证文档）。

## 许可证、上游与第三方

- **本项目**：Apache License 2.0，见 [`LICENSE`](LICENSE) 与 [`NOTICE`](NOTICE)。可个人修改、商用、再分发；保留版权与许可声明、标明修改即可。
- **上游**：基于 [wangxj26/starlit-christmas-tree](https://github.com/wangxj26/starlit-christmas-tree)（Copyright 2026 wangxj26，Apache License 2.0）改编。树舞台、烟花与早期本地化依赖来自其 `site/dream-gold.html` 及相关文件；本项目不是上游官方发布。
- **再上游**：`NOTICE` 保留了上游对 [echoezy9527/christmas-tree-generated-by-gemini-3](https://github.com/echoezy9527/christmas-tree-generated-by-gemini-3) 等的完整声明。
- **本次主要修改**：单页化与模块拆分；只保留并深化原创樱粉主题；新增情侣姓名/标题、双星及星屑光弧、心形挂饰与三张情侣示例回忆；移除主题切换；响应式触控与照片管理、手势与音频控制器、模型路径修复、测试和文档；详见 [`NOTICE`](NOTICE)。
- **随仓库分发**：
  - three.js r160 — MIT License — [`vendor/three/LICENSE`](vendor/three/LICENSE)
  - MediaPipe Tasks Vision、WASM 与 `hand_landmarker.task` — Apache License 2.0 — [`vendor/mediapipe/LICENSE`](vendor/mediapipe/LICENSE)
  - 界面使用系统字体，不加载也不打包 Cinzel 或其他外部字体。

愿你们的每一颗星，都落在彼此心上。✦

— 为明宇与雯萱而作

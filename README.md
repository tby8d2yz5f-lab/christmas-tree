# 一树星光 · Starlit Christmas Tree

一棵能在手机上转动、散成星云、挂上回忆的 3D 圣诞树。包含「鎏金之夜」与原创「樱粉星夜」两套完整主题：不只是换颜色，树体、挂饰、彩带、顶星、场景光、粒子、烟花和页面界面会一起切换。

项目是从 [wangxj26/starlit-christmas-tree](https://github.com/wangxj26/starlit-christmas-tree) 的鎏金版二次开发而来的纯静态网页，**不需要构建、不需要后端、不需要安装 npm 依赖**，可以直接部署到 GitHub Pages。

![鎏金之夜 · 桌面版](docs/previews/desktop-gold.png)

<p align="center">
  <img src="docs/previews/mobile-gold.png" width="235" alt="鎏金之夜 · 手机竖屏">
  &nbsp;&nbsp;
  <img src="docs/previews/mobile-sakura.png" width="235" alt="樱粉星夜 · 手机竖屏">
  &nbsp;&nbsp;
  <img src="docs/previews/mobile-focus.png" width="235" alt="回忆近看 · 手机竖屏">
</p>

## 亮点

- **真 3D 粒子圣诞树**：Three.js r160 粒子、实例化挂饰、金粉、飘雪与 Bloom 后处理；切换到「散作星」后，树会散成可旋转、可漫游的星云。
- **两套完整主题**：暖金灯火「鎏金之夜」与莓果粉、白桃色、淡紫极光交织的「樱粉星夜」。星光、光晕、挂饰、丝带、烟花、标题和界面都来自同一张主题表。
- **为手机而做**：单指拖动旋转、双指捏合缩放；手机竖屏、横屏、320px 小屏各有布局；44px 触控目标、安全区域、底部原生 `<dialog>` 面板；也支持桌面鼠标、滚轮和键盘。
- **挂上自己的回忆**：从相册多选或现场拍摄，图片只在本机内存中校验、缩放，随后变成绕树漂浮的拍立得；可轻点进入近看、左右滑动换片、两步确认移除。
- **可选的手势指挥**：握拳聚成树、张掌散成星云并旋转视角、轻捏靠近回忆。MediaPipe 模型与 WASM 全部随站点本地分发，只有点击开启时才加载并请求摄像头。
- **浏览器实时合成音乐**：一段轻快的原创合成小曲，点击才播放；没有音频文件，不自动出声。
- **纯静态、离线资源**：运行时没有 CDN 请求；所有脚本、Three.js 模块、MediaPipe WASM/模型、示例插画均在仓库内。任意静态服务器都能托管。
- **有边界的体验**：WebGL 创建失败可重试；拒绝摄像头不影响触摸操作；页面切到后台自动关闭摄像头、停音乐；尊重 `prefers-reduced-motion`。

更多实拍见下方「测试与验证」及 [`docs/previews/`](docs/previews/)。

## 快速开始

要求 **Node.js 20.19+**（建议 22 LTS），以及支持 WebGL 的现代浏览器。首次运行不需要 `npm install`。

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

**摄像头手势只允许在 HTTPS 或 localhost 下使用**。手机通过普通局域网 HTTP 打开时，其他功能正常，但浏览器会禁止摄像头；请部署到 GitHub Pages 或使用 HTTPS 隧道后再测试手势。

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
| 换主题 | 右上角鎏金 / 樱粉开关 | 同左 |
| 音乐 | 右上角音符按钮，点击播放或暂停 | 同左 |
| 玩法与隐私说明 | 底部「玩法」 | 同左 |

近看照片时按一次「移除这张」会进入确认状态，3.2 秒内再按一次才会移除；按其他照片或返回会自动取消确认。

## 两个主题

| 主题 | 气质 | 3D 与界面变化 |
| --- | --- | --- |
| **鎏金之夜**（`gold`） | 暖金灯火、松香与冬夜 | 香槟金粒子、松绿到暖金的树冠层次、红金立体挂饰、金色丝带、暖白顶星、琥珀星云、香槟/玫红烟花；深褐玻璃质感界面 |
| **樱粉星夜**（`sakura`） | 莓果粉与白桃色的星夜 | 深紫粉夜空、紫红/粉/蜜桃粒子、粉晶与白桃挂饰、玫瑰粉丝带与顶星、粉紫极光、粉/白/淡紫/蜜桃烟花；莓粉玻璃质感界面 |

「樱粉星夜」是本次二次开发新增的完整主题，不是给原主题叠一层粉色 CSS。两套配色都集中在 [`js/themes.js`](js/themes.js)，同一份主题对象同时驱动 `TreeStage`、`Fireworks` 与 DOM。

主题选择会写入 URL 查询参数并记住：

- `?theme=gold` → 鎏金之夜
- `?theme=sakura` → 樱粉星夜
- 优先级：有效 URL 参数 > 本机 `localStorage` 记忆 > 默认 `gold`；非法值不会进入舞台。
- 切换主题会重建 3D 舞台、清除你上传的照片（顶部会明确提示），并自动恢复仍保留的内置示例；开启着的手势需要重新开启。

## 照片、隐私与限制

- **不上传**：照片、摄像头画面都只在当前标签页内处理；项目没有上传接口，也不把照片或摄像头帧写入 localStorage / IndexedDB。
- **只在本次标签页里存在**：上传照片保存在内存里的 object URL 中。刷新、切换主题或关闭标签页后会消失，需要重新挂上；内置示例会在刷新后重新载入。
- **上限**：一次最多选 **8 张**，同时最多保留 **20 张**（含内置示例）。过大的图片由浏览器缩到长边 **1600px** 以内并重新编码为 JPEG，以控制手机纹理内存。
- **格式**：文件入口为 `image/*`。相册透传的格式以浏览器实际能解码为准（现代 Safari / Chrome 可读取的 JPEG、PNG、WebP 等）；解码失败会在界面提示，不会留下坏图或卡住流程。
- **拍摄**：使用 `<input type="file" accept="image/*" capture="user">` 调起手机系统相机；在桌面端通常退化为文件选择。
- **移除**：移除后立即释放对应内存图片；内置示例可在「挂照片」中重新放回。

## 手势与音乐

### 手势

1. 点底部「手势」。
2. 点「开启摄像头手势」，在浏览器弹窗中允许摄像头。
3. 允许后右上角出现本地视频预览，成功识别后开始控制：握拳 → 聚成树；张开手掌 → 散作星云并左右摆动视角；拇指与食指轻捏 → 靠近回忆，再张掌返回。

实现要点：

- MediaPipe Tasks Vision、`vision_wasm_internal.wasm` / `vision_wasm_nosimd_internal.wasm` 与 `hand_landmarker.task` 全在 [`vendor/`](vendor/) 内，路径是相对本站路径，不访问 Google 存储或 CDN。
- 只有用户开启手势时才动态导入本地 MediaPipe 模块并请求摄像头；不开启就不下载模型。
- 需要安全上下文（`https://` 或 `http://localhost`）；使用 `getUserMedia({ video, audio: false })`，只读摄像头画面，不请求麦克风。
- 摄像头、麦克风权限被拒绝，设备无摄像头，模型加载失败或 WebGL 不可用，都不影响按钮、触摸与桌面操作，会给出可执行的中文提示和「重试开启」按钮。
- 页面切到后台或离开（非 bfcache）时自动关闭摄像头并释放 MediaPipe / WebGL 资源；返回页面需重新开启手势。
- 所有手部关键点计算在浏览器本机完成；视频画面不上传、不保存，停用后立即释放视频流。

### 音乐

右上角音符按钮播放一段由 Web Audio 在浏览器内实时合成的圣诞小曲（正弦/三角波等基础振荡器与包络，无外部音频文件）。受浏览器自动播放策略限制，必须由用户手势开启。再次点击暂停；页面切到后台自动停止；关闭页面时释放音频上下文。

## 部署到 GitHub Pages

整个文件夹就是发布产物，没有构建步骤：

1. 新建 GitHub 仓库，把本项目根目录内容提交并推送（至少包含 `index.html`、`styles.css`、`js/`、`assets/`、`vendor/`、`scripts/`、`LICENSE`、`NOTICE`；`docs/` 和 `tests/` 可选但建议保留）。
2. 仓库 **Settings → Pages**：Source 选 **Deploy from a branch**，Branch 选 `main`，目录选 `/(root)`。
3. 等待 Pages 构建完成，访问 `https://<你的用户名>.github.io/<仓库名>/`。

为什么可以直接放在子路径：

- HTML 的样式、脚本、图标均使用 `./` 相对路径；`js/` 内的模块引用、三案例与 MediaPipe 资源也均为相对的本地路径。
- 仓库已带 `.nojekyll`，避免 Jekyll 忽略或改动静态文件。
- 无 Service Worker、无硬编码 `/` 根路径、无 CORS 代理需求。

GitHub Pages 自带 HTTPS，所以部署后可以直接使用摄像头手势。也可以在 Cloudflare Pages、Netlify、Vercel 或任意 Nginx / 对象存储静态站点托管：发布根目录即本文件夹。不需要任何后端、数据库或环境变量。

## 项目结构

```text
xmas-tree/
├─ index.html              页面语义结构、原生 dialog、输入入口
├─ styles.css              双主题 CSS 变量、响应式布局、动效与减少动态偏好
├─ js/
│  ├─ main.js              状态机：模式、主题、照片队列、手势、音频、指针/键盘、启动与重试
│  ├─ themes.js            两套主题的唯一数据源、CSS 变量与 URL/存储优先级
│  ├─ tree-stage.js        改编自上游的 Three.js 3D 舞台：场景/树/挂饰/丝带/粒子/照片/后处理/相机
│  ├─ fireworks.js         2D 烟花与星尘，跟随主题颜色
│  ├─ media.js             本地 MediaPipe 加载、摄像头生命周期、手部特征与手势分类
│  ├─ audio.js             Web Audio 合成音乐与 MIDI 频率工具
│  └─ photo-utils.js       图片解码、最长边缩放、object URL 生命周期
├─ assets/                 favicon 与三张原创 SVG 示例回忆
├─ vendor/                 Three.js r160 及 addons、MediaPipe 本地包、WASM、手部模型与许可证
├─ scripts/serve.mjs       零依赖本地静态服务器（正确 MIME、路径防穿越、可选局域网监听）
├─ tests/                  Node 内置测试运行器：主题、手势分类、音频、图片入口、模块与自包含检查
├─ docs/
│  ├─ previews/            桌面与手机截图
│  ├─ verification.md      测试环境、覆盖范围与未覆盖事项
│  └─ qa-report.json       最近一次浏览器 QA 的逐项结果
├─ LICENSE                 Apache License 2.0
├─ NOTICE                  上游声明保留 + 本次二次开发说明
├─ .nojekyll               GitHub Pages 静态文件直出
├─ .gitignore
└─ package.json            仅提供 start / serve / test 脚本与 Node 版本要求
```

## 二次开发入口

- **新增 / 调整主题**：在 [`js/themes.js`](js/themes.js) 增加一个与 `GOLD`、`SAKURA` 同结构的主题对象（`ui`、`world`、`tree`、`bloom`、`fireworks`），并加入 `THEMES`、`THEME_ORDER`。`TreeStage` 从 `world/tree/bloom` 读取整个世界，`Fireworks` 从 `fireworks` 读取烟花色，DOM 从 `ui` 生成 CSS 自定义属性；不需要改 CSS 颜色值。新增第三个主题时同步更新 `tests/themes.test.mjs` 中「公开主题只有两个」的断言和主题切换文案。
- **调整相机 / 画质 / 数量**：看 `js/tree-stage.js` 的 `fitCamera`、`applyTheme`、`animate` 与 `PREFERS_MOBILE` 相关常量；移动端与桌面共用同一渲染器，按视口、DPR 与设备指针能力调整。
- **改照片上限**：`js/main.js` 顶部 `MAX_PHOTOS`、`MAX_FILES_PER_PICK`、`MAX_PHOTO_EDGE`；若改单次上限，同时更新挂照片面板和 README 文案。
- **调整手势**：`js/media.js` 的 `classifyHand`、`gestureAction`；`js/main.js` 的 `handleGestureSample` 负责连续 5 帧确认与 1250ms 冷却。改动后运行 `npm test` 检查手势阈值单测。
- **自包含约束**：`tests/modules.test.mjs` 会检查应用模块只从本地导入、addons 已改为相对导入、页面没有外链脚本/样式/字体，并且 `js/main.js` 里用到的每个 DOM id 都存在于 HTML。保持这一约束，GitHub Pages 与离线静态托管就不会出现 CDN 失效。
- **第三方代码**：`vendor/` 为上游随仓库分发的本地副本。除非升级依赖，否则不要改其内部文件；若升级 Three.js 或 MediaPipe，重新跑完整 QA 与真机验证。

## 测试与验证

```bash
npm test
# 23 tests, 23 pass
```

2026-12-24 的最终浏览器 QA 使用无头 Microsoft Edge（Chromium）+ Chrome DevTools Protocol，在本地 `http://127.0.0.1:4173/` 运行：**38 项通过、0 项失败、0 个 console error、0 个运行时外部网络请求**。覆盖：

- 桌面 1440×1000：鎏金首屏、鼠标拖动、滚轮、音频开关、主题切换、上传与移除、去重确认、照片近看、手势拒绝降级。
- 320×568、390×844（iPhone 14 尺寸）、412×915（Android 尺寸）与 844×390 横屏：无横向滚动，顶栏/标题/底部双主题切换和工具栏不重叠，所有触控目标不小于 44px；照片层、添加面板和玩法面板都位于视口内且可操作。
- 触摸事件：真实 `Touch` 序列触发单指旋转与双指缩放；照片层左右滑动前进/后退；照片添加后计数变化、移除后恢复。
- 自包含与降级：模块无外链、运行时零外部请求、摄像头权限拒绝时给出中文提示且触摸/模式切换仍可用。

详细覆盖与**未覆盖边界**（非常重要）见 [`docs/verification.md`](docs/verification.md)，逐项结果见 [`docs/qa-report.json`](docs/qa-report.json)。

**兼容性说明**：该版本以现代 iOS Safari 与 Android Chrome 为目标，依赖 WebGL、ES Modules、`<dialog>`、Pointer Events、`dvh` 等现代能力。现有验证环境是桌面无头 Chromium 的视口 / 触控事件模拟，**不是实体 iPhone 或 Android 真机**；真实相机权限流程、MediaPipe 手部推理效果、不同移动 GPU 的帧率与长时间发热表现尚未在真机验证。正式对外发布前，请在目标 iPhone Safari 和 Android Chrome 上各做一次真机冒烟测试（详见验证文档）。

## 许可证、上游与第三方

- **本项目**：Apache License 2.0，见 [`LICENSE`](LICENSE) 与 [`NOTICE`](NOTICE)。可个人修改、商用、再分发；保留版权与许可声明、标明修改即可。
- **上游**：基于 [wangxj26/starlit-christmas-tree](https://github.com/wangxj26/starlit-christmas-tree)（Copyright 2026 wangxj26，Apache License 2.0）改编。树舞台、烟花与早期本地化依赖来自其 `site/dream-gold.html` 及相关文件；本项目不是上游官方发布。
- **本次主要修改**：单页化与模块拆分、双主题（含全新樱粉主题）、响应式触控与照片管理、手势与音频控制器、重试与可访问性、内置示例插画、测试和文档；详见 [`NOTICE`](NOTICE)。
- **随仓库分发**：
  - three.js r160 — MIT License — [`vendor/three/LICENSE`](vendor/three/LICENSE)
  - MediaPipe Tasks Vision、WASM 与 `hand_landmarker.task` — Apache License 2.0 — [`vendor/mediapipe/LICENSE`](vendor/mediapipe/LICENSE)
  - 界面使用系统字体，不加载也不打包 Cinzel 或其他外部字体。

祝你在星屑落下来之前，先把回忆挂好。✦

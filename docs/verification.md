# 验证记录 · 宇见萱光（樱粉单主题情侣版）

验证日期：2026-12-24（Asia/Shanghai）  
项目目录：`C:\Users\72691\Desktop\money\xmas-tree`  
证据文件：[逐项 QA 结果](qa-report.json)、本目录 `previews/` 最终截图。

## 1. 单元测试

命令：`npm test`（Node.js 内置测试运行器；本次环境 Node.js v26.15.1）

结果：**21 项，21 通过，0 失败。**

覆盖内容：

- 唯一公开主题是 `sakura`：测试断言 `THEME` 结构完整、不再导出 `THEMES / THEME_ORDER / gold` 等双主题 API。
- 粉色主题是完整 3D 调色板：`ui`、`world`、`tree`（含双星、连接光弧、心形三色）、`bloom`、`fireworks` 均齐全，而不是只有 CSS 改色。
- `themeCssVars` / `applyThemeVars` / `hexNumber` / `rgbString` 的颜色格式与变量写入。
- 手势阈值与 `classifyHand` 的 21 点输入与尺度归一化特征。
- **运行时资源 URL 存在性**：`HandController` 生成的模型地址 `../vendor/hand_landmarker.task`、WASM 目录中的文件确实在站点内，防止再次出现线上 404 路径。
- 摄像头错误映射为中文提示和稳定错误码；音频在未点击前不创建 `AudioContext`、停止/释放安全；图片入口拒绝空输入。
- 模块依赖检查：`js/main.js` 用到的每个 DOM id 都存在、所有应用模块只从本地导入、Three.js addons 无 CDN 或 import map 依赖。
- 自包含检查：HTML / CSS / 内置资源无外链脚本、样式或字体；`package.json` 中 `start / serve / test` 脚本存在。

## 2. 浏览器 QA

环境：无头 Microsoft Edge（Chromium）通过 Chrome DevTools Protocol 控制，软件渲染（SwiftShader / WebGL），本地静态服务器 `http://127.0.0.1:4173/`。

结果：**44 项，44 通过，0 失败，0 个 console error，0 个 console warning，0 个失败网络请求，0 个运行时外部请求。**

最终结果 JSON 保存在 [`qa-report.json`](qa-report.json)，其中包含原始视口、按钮尺寸、照片层矩形等证据字段。覆盖分组：

1. **桌面 1440×1000（10 项）**
   - `document.title` 为「宇见萱光 · 明宇与雯萱的 3D 圣诞树」。
   - 主标题与品牌为「宇见萱光」；情侣名为「侯明宇」「熊雯萱」；页面无主题切换按钮，`data-theme="sakura"`，`--accent` 为 `#ff9ac4`。
   - `js/themes.js` 实际导出只有 `THEME, applyThemeVars, hexNumber, rgbString, themeCssVars`（5 个）；`THEME.id === 'sakura'`，`THEME.name === '樱粉星夜'`。
   - 三张示例回忆全部载入（`#mode-photo` 的 aria-label 为「看回忆，共 3 张」）；WebGL canvas 存在且获得上下文。
   - 顶栏与底部按钮高度全部 ≥44px；页面无溢出。
2. **手机 390×844（12 项）**
   - 无横向溢出；标题一行；顶栏不压标题；标题不压底部导航；顶栏控件在 390px 内且不压品牌。
   - 模式按钮、挂照片、手势、玩法、音乐按钮高度均 ≥44px；底部三个工具同行；副标题在视口内。
   - 真实 `Input.dispatchTouchEvent` 触摸序列（start → 6 次 move → end）拖动 3D 场景后无异常；切到「散作星」按钮 `aria-pressed=true`；再切回「聚成树」时关闭回忆层。
   - 回忆近看层可见、计数 `01 / 03`、标题《给雯萱的初雪信》、四个控件都在视口内且 ≥44px；点下一张后计数变为 `02 / 03`；返回后回到 `TREE`。
3. **玩法面板（3 项）**
   - 文案包含「侯明宇」「熊雯萱」「一大一小两颗星」「心形挂饰」；底部弹层完全在手机视口内。
4. **摄像头被拒绝的降级（3 项）**
   - 通过 CDP 将摄像头权限设为 denied 后点击「开启摄像头手势」，界面给出中文解释，开启按钮仍可重试，应用模式仍为 `TREE`，触摸与底部导航不受影响。
5. **小屏 320×568（4 项）**
   - 无横向滚动、顶栏适配、标题不压顶栏、底部六个按钮都在视口内且 ≥44px。
6. **横屏 844×390（4 项）**
   - 无溢出；标题留在左侧且不压底部导航；情侣名/副标题按紧凑规则隐藏；底部导航居中。
7. **网络与运行时（汇总字段）**
   - 记录了全部运行时请求：均为本地站点静态资源；`errors: []`、`warnings: []`、`failedNetwork: []`、`externalRequests: []`。

最终截图由同一轮无头 Edge 运行保存后复制到 [`previews/`](previews/)：

| 文件 | 视口 / 内容 |
| --- | --- |
| `desktop.png` | 1440×1000，樱粉单主题桌面首屏（标题、名字、双星、心形） |
| `mobile.png` | 390×844，手机首屏 |
| `scatter.png` | 390×844，「散作星」状态 |
| `focus.png` | 390×844，回忆近看《给雯萱的初雪信》 |
| `help.png` | 390×844，玩法面板 |
| `gesture-denied.png` | 390×844，摄像头被拒绝后的提示与重试按钮 |
| `small-320.png` | 320×568 小屏 |
| `landscape.png` | 844×390 横屏 |

## 3. 此前已验证但本轮未重复的项

这些功能在情侣单主题改版前的浏览器自动化里跑通过；改版没有修改对应控制器，但**没有在最终 44 项 QA 中重新逐项验证**，因此不把它们计入上述 44/44：

- 桌面鼠标拖动、滚轮缩放。
- 上传本地图片文件、挂照片面板的打开与关闭、照片左右滑动换片、两步确认移除、移除后可放回示例。
- 点击音乐后的实际出声效果。
- 摄像头允许后的真实视频流播放和 MediaPipe 手部推理；模型地址修复曾用无头浏览器的虚拟摄像头验证到模型从本机 200 加载成功，本次情侣版最终验证以单元测试（文件存在）和权限拒绝路径为主。

## 4. 未覆盖的边界（重要）

- **没有实体 iPhone / Android 真机测试。** 390×844、320×568 等是 Chromium 模拟视口与触摸输入，不等同于 iPhone Safari 的真实 WebGL、内存、DPR、安全区、相机选择器和编解码行为。iOS Safari 的 `<dialog>`、`dvh`、触摸手势与相机权限需要在真机上做最终冒烟测试。
- **没有测试所有浏览器**：Firefox、Safari 桌面版、微信内置浏览器、旧版安卓 WebView 未验证。
- **没有测量真实手机性能**：帧率、发热、续航、低端 GPU 内存峰值未测。3D 在无头软件渲染下仅验证可运行和视觉，不代表移动设备流畅度。
- **摄像头成功路径与隐私**：自动化只验证了权限被拒绝的降级；没有对真实人物手部做识别成功率测试。
- **不保存任何上传照片**：刷新或关闭标签页后，用户上传的照片会消失；只有三张内置示例会重新载入。这是设计边界，不是故障。
- **无后端**：没有账号、云端相册、访客记录或后台。

## 5. 已知故障排查

### 页面卡在「正在布置星光…」

GitHub 仓库发布根目录若缺少 `js/`、`assets/` 或 `vendor/`，`js/main.js` 会 404，启动遮罩不会消失。确认仓库首页能看到这三个文件夹，且 `index.html` 位于仓库根目录。上传时请用桌面浏览器拖动完整文件夹，或用 GitHub Desktop 提交。

### 手势提示「手势模型加载失败」

已修复 `js/media.js` 的模型地址：由错误的 `../vendor/mediapipe/hand_landmarker.task` 改为仓库实际路径 `../vendor/hand_landmarker.task`。如果线上仍报错：

1. 确认 GitHub 上 `js/media.js` 是修复后的版本（搜索 `handLandmarkerModelUrl` 应为 `../vendor/hand_landmarker.task`）。
2. 确认仓库中存在 `vendor/hand_landmarker.task`、`vendor/mediapipe/wasm/` 整个目录。
3. 浏览器地址后加 `?v=2` 或强制刷新，排除 GitHub Pages / Safari 缓存。
4. 手势必须通过 HTTPS（GitHub Pages 默认是 HTTPS）或 localhost 打开；普通 HTTP 局域网地址下浏览器会禁用摄像头。

## 6. 复跑方式

```bash
npm test
npm run serve -- --port 4173
# 另一个终端里，用任意支持 WebGL 的现代浏览器打开 http://127.0.0.1:4173/ 手动冒烟
```

本次 QA 的自动化脚本是临时工具，不随发布包分发；可复现的断言结果与数据保存在 `qa-report.json`。

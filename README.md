# My Tampermonkey Scripts

个人留存与优化的油猴（Tampermonkey / Violentmonkey）脚本仓库。

## 脚本列表

### 1. BiliBili 高级倍速功能 (v2.0.0 优化版)

- **脚本文件**：[`scripts/bilibili-advanced-playback-rate.user.js`](./scripts/bilibili-advanced-playback-rate.user.js)
- **原作者**：TheBszk
- **原始出处**：[Greasy Fork #479080](https://greasyfork.org/zh-CN/scripts/479080-bilibili-%E9%AB%98%E7%BA%A7%E5%80%8D%E9%80%9F%E5%8A%9F%E8%83%BD)
- **开源协议**：AGPL-3.0-or-later
- **基于 v1.9 的主要修改**：
  - 使用 Shadow DOM + 原生 `<dialog>` 重构设置面板，修复原版全局 CSS 污染与样式/监听器泄漏，支持暗色模式、全屏显示、拖拽边界钳制与输入校验。
  - 修复 `showTip` 定时器写反、`"1.0.0x"` 格式化异常、`Ctrl+↓` 越界崩溃、长按 `→` 截断小数以及首次按 `F2` 无法开启时间显示等 Bug。
  - 改用轻量 `MutationObserver` + SPA 路由监听与 `storage` 跨标签同步，支持切集/切画质/菜单重建自动恢复，并限定播放器容器作用域。
  - 精确识别 Shadow DOM 评论区可编辑焦点，补全默认宽屏状态校验、多行字幕双击复制与可配置快捷键开关，移除已废弃的全局音量死代码。

### 2. B站 · 隐藏右侧推荐栏 + 自定义进度条 (v1.18.4)

- **脚本文件**：[`scripts/bilibili-clean-player.user.js`](./scripts/bilibili-clean-player.user.js)
- **开源协议**：MIT
- **主要功能**：隐藏播放页右侧推荐栏并自适应放大播放器、自定义进度条样式与悬停标记、操作栏竖排、隐藏首页轮播、UP 主信息卡常驻右上角、评论区「UP主」「层主」标签与楼中楼翻页回顶。

// ==UserScript==
// @name         B站 · 隐藏右侧推荐栏 + 自定义进度条
// @namespace    https://local/bbhr
// @version      1.18.4
// @description  隐藏B站播放页右侧推荐栏并放大播放器（16:9）；进度条加粗到25px、默认彩虹渐变（可换纯色/透明度）、悬停标记可自定义图片；视频操作栏竖排到播放器左侧；隐藏首页大轮播；滚到评论区小窗正常浮出。悬浮按钮（Q版奥特曼）可用鼠标拖到任意位置、松手即记住；评论区的 UP主 评论、楼中楼里层主自己的回复会标出「UP主」「层主」标签，楼中楼翻页后自动滚回该楼顶部。鼠标移上按钮展开设置面板，七个开关互不影响，快捷键 Shift+H/G/P/R/B/U/C。播放器左上角UP主头像与悬浮卡照常。
// @author       兄弟
// @match        *://www.bilibili.com/*
// @run-at       document-start
// @grant        none
// @license      MIT
// @updateURL    https://raw.githubusercontent.com/Floatingcloud01/my-tampermonkey-scripts/main/scripts/bilibili-clean-player.user.js
// @downloadURL  https://raw.githubusercontent.com/Floatingcloud01/my-tampermonkey-scripts/main/scripts/bilibili-clean-player.user.js
// ==/UserScript==

/* ================= 更新日志 =================
   （v1.16.9 起从 @description 移到这里 —— GreasyFork 限制 @description 最多 500 字，
     原超长描述全文如下，逐版历史完整保留。）

隐藏B站播放页右侧的推荐栏（推荐视频 / UP主卡片 / 广告），左栏与播放器自动放大并保持16:9；播放器进度条加粗到 25px，已播放段默认是彩虹渐变（色谱钉在整条进度条上、随播放从左往右揭开），可换成任意纯色并调透明度（默认半透明，画面能透出来），悬停时的「小电视」标记也换成了自定义图片。视频操作栏（点赞/投币/收藏/分享 + 稿件举报/记笔记/更多）整体搬到播放器左边的空白处竖排成一列，原位置不再占高度；播放器滚出屏幕时（滚到评论区）B站原生的右下角小窗能正常浮出来，不会被竖排栏或放大规则挤坏。首页首屏那个大轮播（bilibili公开课…）也一并隐藏，剩下的视频卡由 CSS Grid 自己往前补满整行，不留空档；设置面板在首页也会出现。页面最左边垂直居中处有悬浮按钮（图标是 Q 版奥特曼宝宝，位置固定不动，竖排操作栏会让开它），鼠标移上去就展开浅色设置面板，鼠标移开自动收起（面板右上角也有关闭按钮），里面是六个互不影响的开关（隐藏右栏 / 播放器放大 / 进度条加粗 / 操作栏竖排 / 首页轮播 / UP主悬浮卡），带中文说明和快捷键提示，也可用 Shift+H、Shift+G、Shift+P、Shift+R、Shift+B、Shift+U。鼠标移到播放器左上角那个小「+关注」按钮上，右侧栏的 UP主卡片（头像/昵称/发消息/签名/充电+关注）会浮到按钮下方，鼠标移开自动收回。进度条圆点（小摩托）稳稳贴在进度条上、不再上下浮动（v1.16.5 起），车尾同步喷出一柱彩虹烟雾、随播放飘散放大，暂停时整体冻结（与播放器中间那辆大摩托的尾气同款效果）；小摩托只在进度条出现时出现、进度条收起时随之一并消失；滚到评论区后在右下角浮出的那个小窗，它的进度条颜色也跟着主窗口走（同一套彩虹 / 纯色与透明度），不再是小窗原生的实心蓝。v1.16.4 起小摩托不用再等到鼠标压到进度条：鼠标一进播放器范围它就出来，鼠标离开播放器才跟着进度条一起收走（右下角的小窗保持原样）。v1.16.1 修三个真实浏览器里的回归：设置悬浮按钮被右栏（同为顶格 z-index 且 DOM 顺序靠后）压住而消失 —— 右栏默认态改回 display:none、悬浮按钮改挂到 <html> 上不再被 B站 重写 body 拔走；滚到评论区小窗不出 —— 常驻的离屏+顶格 z-index 规则撤掉、只在悬停「关注」时临时启用；UP主卡浮不出 —— 离屏规则显式摁掉 transform/filter，防止右栏变成卡片的包含块把卡片裁掉。v1.16.2 找到三个回归的真正根因（真机控制台的 ReferenceError 实锤）：apply() 的顶层同步首次调用踩中「暂时性死区」——它用到的 RAINBOW_TARGETS / upCard / upCardBound 等变量声明在调用点之后，油猴在 <html> 已存在的 document-start 注入时脚本从那一行起整体失效（悬浮按钮、UP卡事件绑定、竖排栏循环全没注册，三个现象同源）；修法是首次调用挪到文件末尾（所有声明初始化完之后）+ apply() 里五个功能调用各自 try/catch，任何单个功能出错都不再团灭整个脚本。v1.16.5 按需求去掉进度条小摩托的上下浮动（骑行颠簸），彩虹烟雾和其余一切保持原样。v1.16.6 调整设置面板开关顺序：「隐藏右侧推荐栏」「播放器自适应放大」挪到第四、五行，快捷键与开关功能本身不变。v1.16.7 播放器左上角的 UP主头像即使已关注也照常显示——鼠标移进播放器就浮出来（头像 + 关注按钮胶囊，与未关注时同款），移开播放器即收走；显示后把鼠标移到头像上，原有的 UP主悬浮卡功能照常可用。v1.16.8 修复已关注 UP主鼠标进播放器头像仍不显示的问题——根因是已关注时 B站 把整段 follow 区（父 .bpx-player-top-left-follow 乃至 .bpx-player-top-wrap）藏成 display:none，只拉内层会被父级塌缩吃掉，故父级也一并 !important 拉出。v1.16.9 把左侧那颗悬浮的奥特曼设置按钮从「页面左侧垂直居中」挪到「页面左上角、bilibili 顶栏 logo 正下方」（left:10px / top:70px），并配套把 .wrap 改为 align-items:flex-start，保证展开设置面板时按钮不位移、面板向下展开。v1.17.0 悬浮按钮支持鼠标/手指拖动到页面任意位置（按住拖、松手即记住，刷新/切页都还在，位置存 localStorage 的 bbhr:fabpos）；拖动超过 4px 才算拖，避免轻点一下变成拖动导致面板点不开；拖到右半边时设置面板自动改从按钮左边展开；贴近底边时面板自动往上翻（底边跟按钮齐平），实在放不下才限高滚动；竖排操作栏的避让改成按「按钮当前实际位置」判断（只有竖直方向真的重叠才让开），按钮拖走后不再白白挤压竖排栏；双击按钮回到左上角默认位置。
v1.17.1 修「拖动后位置存不住」的两个真凶：① 旧版双击按钮会直接清掉位置，而 B站 用户习惯双击，拖完顺手双击一下就归零 —— 复位改为设置面板底部的「↺ 图标回到左上角」按钮，不再有隐式手势；② 窗口尺寸一变（开 DevTools / 切全屏 / 拉窗口）就把夹过的坐标写回 localStorage，原位置被永久覆盖，窗口放大也回不来 —— 现在只夹显示、不动存储，窗口复原后自动回到用户真正拖到的位置。另加：localStorage 写失败（无痕模式 / 配额满）时当场 toast 提示，不再静默丢掉。
v1.18.0 新增「评论区标签」开关（Shift+C，默认开）：UP主 本人的评论在昵称后加粉色「UP主」文字标签（B站 原生只有 24px 的 up_pb 小图标，扫一眼容易漏），楼中楼里层主自己的回复加蓝色「层主」标签（B站 原生完全没有这个标识）。识别走 data-user-profile-id 比对（UP主 mid / 主评论作者 mid），不看昵称，改名不会错；评论区是 Lit + 多层 Shadow DOM，标签直接插进 user-info 自身的 shadowRoot 并内联样式，靠 1 秒守护节拍扫描（700ms 节流）适配无限滚动和楼中楼展开；关掉开关会清干净已插入的标签。
v1.18.1 去掉重复的 UP 标识：加了「UP主」文字标签后，把 B站 原生那个 24px 的「UP」小图标（#user-up）藏掉，昵称后不再「UP主 UP」并排。只对已加标签的评论生效；关掉「评论区标签」开关时，文字标签和原生图标都会还原。
v1.18.2 标签文字「楼主」改为「层主」（按需求统一叫法）：楼中楼里层主自己回复时的蓝色标签文案变更，其余逻辑与颜色不变。
v1.18.3 楼中楼翻页后自动回到楼顶：点「下一页」或页码后，页面会平滑滚到该楼层主评论的位置（留出顶栏高度），可以从头顺着往下看；不再因为新页条数少、内容变矮而停在楼层中段。和「评论区标签」开关互不影响。
v1.18.4 修两个播放器布局问题并更换悬浮按钮图标：① 隐藏右侧推荐栏 + 未开启自适应放大 + 宽屏模式时画面偏右 —— B站宽屏靠 #bilibili-player 从左栏左缘向右溢出覆盖右栏，隐藏右栏后左栏独自居中导致宽屏整体偏右半个右栏宽度；现让 #playerWrap 在宽屏态居中承载 #bilibili-player（flex 居中 + flex:none），画面精确回到页面正中且不引入 transform 包含块副作用。② 网页全屏高度拉伸、底部控制栏掉到 Windows 任务栏之下点不到 —— 排除网页全屏（.mode-webscreen / data-screen="web"）与真全屏（data-screen="full"）的 16:9 height:auto 覆盖，并为网页全屏增加 100%/100dvh 高度兜底（无论自适应放大是否开启都锁死在浏览器视口内）。③ 悬浮设置按钮图标由原 Q 版奥特曼位图更换为简洁矢量 SVG（B站小电视 + 设置滑块风格）。
v1.18.5 UP主信息卡常驻移至视频右上角：隐藏右侧推荐栏且开启「UP主信息卡」（Shift+U）时，不再仅靠悬停弹出，而是直接将 UP主卡片（.up-info-container / 联合投稿 .members-info-container）常驻摆到视频上方右侧，右边缘与视频播放器右边框精确对齐，视频标题区（#viewbox_report）在左侧自动让出相应右边距，随页面自然滚动、互不遮挡（普通 / 自适应放大 / 宽屏模式全适配）。
=========================================== */

(function () {
  'use strict';

  /* ================= 配置 ================= */

  const KEY_ON = 'bbhr:on';         // 隐藏右栏 + 播放器放大
  const KEY_GROW = 'bbhr:grow';     // 是否同时放大播放器
  const KEY_THICK = 'bbhr:thick';   // 进度条加粗
  const KEY_RAIL = 'bbhr:rail';     // 操作栏改成播放器左侧竖排
  const KEY_BANNER = 'bbhr:nobanner'; // 首页首屏那个大轮播隐藏掉
  const KEY_UPCARD = 'bbhr:upcard';   // 悬停播放器左上角「关注」→ 浮出 UP主卡片
  const KEY_CMTTAG = 'bbhr:cmttag';   // 评论区给 UP主 / 层主的评论加标签
  const KEY_FABPOS = 'bbhr:fabpos';   // 悬浮按钮被拖到哪儿（JSON {x,y}，没拖过就没有）
  const STYLE_ID = 'bbhr-style';

  // 播放器下方要预留的高度（顶部导航 + 标题/信息区）。
  // 窗口越矮，算出来的播放器越小，保证一屏能看全。
  const CHROME_RESERVE = 175;

  // 进度条粗细（px）。想细一点就改这里；B站原生是 4px。
  // 建议别低于 20px —— B站的拖拽圆点是固定 20px 高，条比它矮的话圆点会上下溢出去。
  const PROGRESS_BAR_H = 25;

  /* ---------------- 操作栏竖排（播放器左侧） ----------------
     B站的视频操作栏（点赞/投币/收藏/分享 + 稿件举报/记笔记/更多）原生是
     播放器下方的一整行。开启这项之后整条搬到播放器左边的空白处、竖着排一列。

     RAIL_W      竖排栏宽度（px）。必须和下面 CSS 里的 width 对上（同一份常量在写 CSS）。
     RAIL_GAP    竖排栏右边缘 → 播放器左边缘留多少空隙。
     RAIL_MIN_X  竖排栏离视口边缘的最小留白（上下夹紧时用它），也是绝对下限。

     FAB_LEFT    「设置按钮」**默认**落位的 left（px，页面最左边）。
                 v1.17.0 起按钮可以拖动，这个值只在「从没拖过」和「双击复位」时生效。
     FAB_TOP     「设置按钮」**默认**落位的 top（px）。v1.16.9 起默认从「左侧垂直居中」
                 挪到页面左上角、bilibili 顶栏 logo 正下方（70 ≈ 顶栏 56 + 一点余量）。
     FAB_SIZE    设置按钮的宽高（px，正方形）。必须和 UI_CSS 里 .fab 的 width/height 一致。
     FAB_GAP     设置按钮这一列 → 竖排栏 之间必须留的空隙。
                 窄窗口里播放器左边挤不出空隙时，竖排栏最多往右压到
                 「按钮右边缘 + FAB_GAP」，绝不会盖到按钮上。
     FAB_DRAG_MIN 拖动判定阈值（px）：指针移动超过这么多才算「拖」，否则当点击。
                 没有它的话，按下时手抖一两个像素就会被当成拖动，设置面板反而点不开。
     PANEL_W     设置面板宽度（px）。必须和 UI_CSS 里 .panel 的 width 是同一个值 ——
                 拖动后靠它判断面板该从按钮右边还是左边展开，不会顶出屏幕。

     按钮的位置**默认恒定**：竖排操作栏开也好关也好、设置面板展开也好，
     它都待在那个位置 —— 要让位的是竖排栏，不是按钮。
     但按钮现在可以被用户拖走（拖动位置会记住），拖到哪儿都行。 */
  const RAIL_W = 56;
  const RAIL_GAP = 12;
  const RAIL_MIN_X = 6;
  const FAB_LEFT = 10;
  const FAB_TOP = 70;
  const FAB_SIZE = 54;
  const FAB_GAP = 10;
  const FAB_DRAG_MIN = 4;
  const PANEL_W = 340;

  /* ---------------- 进度条配色（可自定义） ----------------
     要改进度条颜色 / 透明度，只动下面这几行就行，改完刷新页面生效。

     BAR_FILL    已播放部分（进度条走过的那一段）怎么上色：
                   'rainbow'  -> 彩虹渐变（默认）
                   其它任意串 -> 走纯色模式，用下面的 BAR_COLOR
                 想换回之前那种纯绿色就把这行改成 '#03de6d' 或 'solid'。
     BAR_RAINBOW 彩虹的色带，按顺序从左到右铺开。默认 7 色（红橙黄绿青蓝紫）。
                 想少几色、或者换成别的色系，直接改这个数组即可（至少 2 个色）。
     BAR_COLOR   纯色模式下用的颜色（BAR_FILL 不是 'rainbow' 时生效）。
                 B站原生是它家主色 #00AEEC（亮蓝）；这里前几版用的是 #03de6d（亮绿）。
     BAR_ALPHA   已播放部分的不透明度 alpha：0 = 全透明，1 = 完全不透明
                 默认 0.45 就是「45% 实 + 55% 透」，底下的画面能透出来。
                 ⚠ 彩虹是好几段颜色叠着半透明，比纯绿色更容易发灰，
                 觉得不够艳就先把这里调到 0.6~0.7 —— 见效最快的就这一个值。
     BAR_ACCENT  拖动进度条时上下冒出来的那两个小三角的颜色。
                 纯色模式下跟着进度条走；彩虹是渐变、而三角形只能单色（见下面 CSS 里的说明），
                 所以单独给一个中性白，深色浅色画面上都看得见。

     BAR_BUFFER_COLOR  缓冲部分（进度条里偏白的那一段）
     BAR_TRACK_COLOR   轨道底（还没缓冲到的部分）
     这两条不想动就保持默认（就是 B站原生值）。

     举例：
       想换成半透明粉紫   ->  BAR_FILL = '#c56cff';  BAR_ALPHA = 0.35;
       想彻底看不见进度条 ->  BAR_ALPHA = 0;
       想回到原来那种实心 ->  BAR_ALPHA = 1;
       彩虹想更艳一点     ->  BAR_ALPHA = 0.65;
  ------------------------------------------------------- */
  const BAR_FILL = 'rainbow';
  const BAR_RAINBOW = ['#ff3b30', '#ff9500', '#ffcc00', '#34c759', '#00c7be', '#007aff', '#af52de'];
  const BAR_COLOR = '#03de6d';
  const BAR_ALPHA = 0.45;
  const BAR_BUFFER_COLOR = 'rgba(255, 255, 255, .3)';
  const BAR_TRACK_COLOR = 'rgba(255, 255, 255, .2)';

  /* ---------------- 进度条圆点图标（自定义图） ----------------
     鼠标悬停进度条时，跟着光标跑的那个小标记。B站原生画的是「白色圆角方块 +
     深色小电视 Logo」，而且是一段 Lottie 动画，整个（方块带 Logo）都塞在
     一段 <svg> 里。下面这张图就是把它整个换掉。

     PROGRESS_ICON_SIZE  图标边长（px）。B站原生的圆点容器固定是 20×20，
                         这里用「固定宽高 + 负 margin 居中」的方式把它放大，
                         26 大致和加粗后的进度条（25px）齐高。
                         设成 0 就整段不生效，回到 B站原生那个小电视。

     PROGRESS_ICON       图片本体（base64 data URI）：
                         从 1080×1080 的原始图片抠的 —— 裁掉四周留白、纯白背景
                         转全透明、去掉白边、再把透明处的颜色向外扩散了一圈
                         （不做这步，缩放时白色会混进边缘糊出一圈白描边）。
                         想换图：抠成透明底 PNG -> base64 -> 整串替换掉即可。
  ------------------------------------------------------------- */
  const PROGRESS_ICON_SIZE = 26;
  const PROGRESS_ICON = 'data:image/png;base64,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';

  /* B站原生的圆点容器就是 20px，我们改尺寸之后要补一个偏移量才能保持居中 */
  const ICON_NATIVE_BOX = 20;
  const ICON_PAD = (ICON_NATIVE_BOX - PROGRESS_ICON_SIZE) / 2;

  /* ---------------- 悬浮按钮图标（和进度条那张是两码事） ----------------
     简洁 B站小电视 + 设置滑块 SVG 图标（#00AEEC 蓝 + #FB7299 粉），只喂给悬浮设置按钮。
     上面的 PROGRESS_ICON 只喂给进度条上的圆点标记 —— 两边彻底解耦，
     以后想单独换哪一张都不会牵连到另一张。
     想换图：替换成任意 SVG / PNG data URI 或图片链接即可。 */
  const FAB_ICON = 'data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2032%2032%22%20fill%3D%22none%22%3E%3Cpath%20d%3D%22M10.5%206.5L13.5%209.5M21.5%206.5L18.5%209.5%22%20stroke%3D%22%2300AEEC%22%20stroke-width%3D%222.2%22%20stroke-linecap%3D%22round%22%2F%3E%3Crect%20x%3D%224.5%22%20y%3D%229.5%22%20width%3D%2223%22%20height%3D%2216.5%22%20rx%3D%224.5%22%20stroke%3D%22%2300AEEC%22%20stroke-width%3D%222.2%22%2F%3E%3Cpath%20d%3D%22M10.5%2015.5H21.5M10.5%2020.5H21.5%22%20stroke%3D%22%23FB7299%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%2F%3E%3Ccircle%20cx%3D%2214%22%20cy%3D%2215.5%22%20r%3D%222%22%20fill%3D%22%23fff%22%20stroke%3D%22%23FB7299%22%20stroke-width%3D%221.8%22%2F%3E%3Ccircle%20cx%3D%2218.5%22%20cy%3D%2220.5%22%20r%3D%222%22%20fill%3D%22%23fff%22%20stroke%3D%22%23FB7299%22%20stroke-width%3D%221.8%22%2F%3E%3C%2Fsvg%3E';

  /* 把 #rgb / #rrggbb / rgb() / rgba() 统一揉成「指定透明度」的 rgba()。
     认不出来的写法就原样返回，交给浏览器自己解析。 */
  function withAlpha(color, alpha) {
    const s = String(color).trim();
    let r, g, b;

    const hex = s.match(/^#([0-9a-f]{3,8})$/i);
    if (hex) {
      let h = hex[1];
      // #abc / #abcd 这种缩写先补全成 #aabbcc
      if (h.length === 3 || h.length === 4) h = h.slice(0, 3).split('').map((c) => c + c).join('');
      r = parseInt(h.slice(0, 2), 16);
      g = parseInt(h.slice(2, 4), 16);
      b = parseInt(h.slice(4, 6), 16);
    } else {
      const fn = s.match(/^rgba?\(([^)]+)\)$/i);
      if (fn) {
        const p = fn[1].split(/[,\s/]+/).map(parseFloat);
        r = p[0]; g = p[1]; b = p[2];
      }
    }

    if (![r, g, b].every(Number.isFinite)) return s;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  const BAR_PLAYED = withAlpha(BAR_COLOR, BAR_ALPHA);

  /* 「已播放段」怎么上色：彩虹 or 纯色。 */
  const RAINBOW = BAR_FILL === 'rainbow' && BAR_RAINBOW.length >= 2;

  const barFillCss = RAINBOW
    ? `
      /* 彩虹：把 BAR_RAINBOW 按顺序铺成一条横向渐变。
         必须先 background-color: transparent ——
         B站自己在这个元素上有 background-color（原生蓝），不清掉的话
         会从半透明渐变的缝里透出来，整条彩虹都带蓝。
         background-size 故意不加 !important：它是给下面 syncRainbow() 动态写的，
         这里的 100% 100% 只是脚本还没跑起来时的兜底。 */
      background-color: transparent !important;
      background-image: linear-gradient(90deg, ${BAR_RAINBOW
        .map((c, i, a) => `${withAlpha(c, BAR_ALPHA)} ${((i / (a.length - 1)) * 100).toFixed(2)}%`)
        .join(', ')}) !important;
      background-repeat: no-repeat !important;
      background-position: left center !important;
      background-size: 100% 100%;`
    : `background-color: ${BAR_PLAYED} !important;`;

  /* 拖动小三角的颜色。彩虹是渐变、而三角形只能单色，所以不分给它渐变，给个中性白。 */
  const BAR_ACCENT = RAINBOW ? 'rgba(255, 255, 255, .75)' : BAR_PLAYED;

  /* 圆点图标替换的那几行 CSS。PROGRESS_ICON_SIZE 为 0 时整段不输出。

     ⚠️ 千万不要碰 transform。
     B站是靠 .bpx-state-active 把这个元素从 transform: scale(0) 放到 scale(1)，
     才做出「鼠标移上进度条图标才出现」的效果。一旦覆盖 transform，
     要么永远显示、要么永远不显示。
     所以放大和居中只能绕开 transform：固定 width/height，再用负 margin 把它
     相对原来 20×20 的容器挪回正中间。
     另外 background 默认会被裁到元素自己的 border-box，
     所以「元素放大」这一步也是必须的，光改 background-size 会被裁掉。

     「跟进度条同生共死」怎么实现（v1.14.0）：
       B站隐藏整条控制栏/进度条时，是靠 .bpx-player-control-top 的
       opacity:0 + visibility:hidden 往下级联，进度条区域和圆点容器都会
       继承到 visibility:hidden。我们的图标和拖尾都在那个子树里，
       本来也会跟着不可见。但**光靠继承不够稳**：
         · 有些版本 B站只降 opacity，transition 期间 visibility 还没翻，
           图标会「残影」一下；
         · 拖尾是 position:absolute + 独立 animation/filter，个别内核下
           会短暂脱离父级的可见性判断。
       所以这里由 JS 显式判一下「圆点现在到底可不可见」，把结果写成
       html.bbhr-dot-off 这个根类；图标和拖尾的显示都挂在这个类上。
       这样「进度条出现 → 摩托出现；进度条消失 → 摩托消失」就和 B站
       自己的节奏完全同步，且不依赖任何具体版本号。 */
  const iconCss = PROGRESS_ICON_SIZE > 0 ? `
    /* ---- 7. 进度条圆点图标：换成自定义图 ---- */
    html.bbhr-thick .bpx-player-progress-thumb-icon {
      width: ${PROGRESS_ICON_SIZE}px !important;
      height: ${PROGRESS_ICON_SIZE}px !important;
      margin: ${ICON_PAD}px 0 0 ${ICON_PAD}px !important;
      background-image: url("${PROGRESS_ICON}") !important;
      background-repeat: no-repeat !important;
      background-position: center center !important;
      background-size: contain !important;
    }
    /* 进度条/圆点被 B站收起时，我们的图标也立即收掉，不留残影。
       ⚠️ 这里只用 opacity 藏，绝不能再用 visibility:hidden —— 门控 syncDotVis()
       第一条判据就是读这个图标的 computed visibility；一旦我们用 visibility 把它
       按成 hidden，门控下一帧读到的永远是自己写的 hidden，于是 dot-off 类被
       永久锁死：B站 之后把圆点 scale 回 1 也摘不掉类，圆点就再也浮不出来
       （v1.16.2「圆点消失」的真因：v1.14.0 起就埋着，脚本复活后才发作）。
       opacity 不在门控判据里，所以藏得干净、也不会自锁。 */
    html.bbhr-thick.bbhr-dot-off .bpx-player-progress-thumb-icon {
      opacity: 0 !important;
      pointer-events: none !important;
    }
    /* v1.16.4 鼠标一进播放器，小摩托就显形。
       B站 圆点的显隐全靠这两条：
         .bpx-player-progress-area .bpx-player-progress-wrap  .bpx-player-progress-thumb-icon → scale(0)
         .bpx-player-progress-area .bpx-player-progress-wrap.bpx-state-active ...-thumb-icon  → scale(1)
       而 bpx-state-active 只在鼠标压到进度条那一小条时才加 —— 所以「鼠标在播放器里
       但没碰进度条」的时候摩托是不出来的。想要「鼠标一进播放器就出来」，
       得把 B站 那条 scale(1) 补上：由 JS 维护 html.bbhr-hover-player，
       类在手上的时候就压住 B站 那条 scale(0)，强制 scale(1)。
       ⚠️ 这是全场唯一一处覆盖 transform 的地方，注释里原话说「千万不要碰 transform」
       是因为碰了会变成永远显示 / 永远不显示；现在我们是**只在 hover-player 时**碰，
       类一摘，B站自己的规则立刻接管，所以「鼠标离开播放器 → 摩托跟着进度条收走」
       这条没变。
       ⚠️ 选择器比 B站 那条多一级根类（0-4-0 对 0-3-0），再带 !important，稳赢。 */
    html.bbhr-thick.bbhr-hover-player .bpx-player-progress-thumb-icon {
      transform: scale(1) !important;
    }
    /* 藏掉 B站原生那段 Lottie（白方块 + 小电视 Logo 都在里面）*/
    html.bbhr-thick .bpx-player-progress-thumb-icon > * {
      display: none !important;
    }
    /* v1.16.5：骑行颠簸（上下浮动）已按需求移除——小摩托现在稳稳贴在进度条上，
       彩虹烟雾照旧从车尾喷出（见下方 trailCss），其余一切不变。 */
  ` : '';

  /* 进度条圆点的彩虹烟雾（小摩托身后喷出的那柱彩烟）——「大图同款」。
     与中间大图那辆摩托的尾气用同一套坐标系/锚点/参数，只是整体缩放。
     用 <i> 子元素承载动画，绝不碰 .bpx-player-progress-thumb-icon 自己的 transform
     —— 否则会破坏 B站 .bpx-state-active 控制的「移上去才显出来」。
     锚点经像素分析确定：图标 90×96，车尾最左点 (13,78)，contain 进 130 框后
     留白 (20,17)，故车尾 ≈ 参考框的 x25% / y73%（相对圆点容器解析）。 */
  const trailCss = PROGRESS_ICON_SIZE > 0 ? `
    /* ---- 8. 进度条圆点的彩虹烟雾（大图同款）---- */
    .bbhr-trail{
      display:none; position:absolute; left:0; top:0; width:100%; height:100%;
      pointer-events:none;
      /* v1.16.5：摩托不再上下浮动，烟无需跟随——只保留 bbhrSmoke 喷烟动画。 */
    }
    html.bbhr-thick .bbhr-trail{ display:block; }
    /* 进度条收起时，整柱烟也一起收掉（与圆点同步，见 iconCss 里的说明） */
    html.bbhr-thick.bbhr-dot-off .bbhr-trail{ display:none !important; }
    .bbhr-trail i{
      position:absolute; width:9px; height:9px; border-radius:50%;
      transform: translate(-50%,-50%);
      background: radial-gradient(circle at 50% 50%,
        hsla(var(--h,0),90%,72%,.95) 0%, hsla(var(--h,0),90%,62%,.5) 38%, hsla(var(--h,0),92%,58%,0) 72%);
      opacity:0; filter:blur(1.1px) saturate(1.25);
      animation: bbhrSmoke 2.2s linear infinite; will-change:transform,opacity,filter; }
    /* 锚点与大图 .exhaust 同一份百分比（left:25% / top:73%），逐团带轻微纵向抖动 */
    .bbhr-trail i:nth-child(1){ --h:0;   --dx:-18px; --dy:-11px; --rot:-22deg; left:25%; top:73%; animation-delay:0s;    }
    .bbhr-trail i:nth-child(2){ --h:45;  --dx:-23px; --dy:-6px;  --rot:18deg;  left:25%; top:76%; animation-delay:.28s; }
    .bbhr-trail i:nth-child(3){ --h:90;  --dx:-28px; --dy:-12px; --rot:-30deg; left:25%; top:70%; animation-delay:.56s; }
    .bbhr-trail i:nth-child(4){ --h:135; --dx:-16px; --dy:-4px;  --rot:25deg;  left:25%; top:77%; animation-delay:.84s; }
    .bbhr-trail i:nth-child(5){ --h:180; --dx:-25px; --dy:-9px;  --rot:-15deg; left:25%; top:73%; animation-delay:1.12s; }
    .bbhr-trail i:nth-child(6){ --h:225; --dx:-31px; --dy:-14px; --rot:30deg;  left:25%; top:72%; animation-delay:1.4s;  }
    .bbhr-trail i:nth-child(7){ --h:270; --dx:-21px; --dy:-10px; --rot:-26deg; left:25%; top:74%; animation-delay:1.68s; }
    .bbhr-trail i:nth-child(8){ --h:315; --dx:-34px; --dy:-17px; --rot:20deg;  left:25%; top:69%; animation-delay:1.96s; }
    @keyframes bbhrSmoke{
      0%{   transform: translate(-50%,-50%) translate(0,0) scale(.3) rotate(0deg);               opacity:0;    filter:blur(.7px) saturate(1.25); }
      12%{  opacity:.85; }
      55%{  opacity:.5; }
      100%{ transform: translate(-50%,-50%) translate(var(--dx),var(--dy)) scale(2.6) rotate(var(--rot)); opacity:0; filter:blur(2.8px) saturate(1.25); }
    }
    /* 暂停（或视频还没播）时整柱烟冻结 */
    html.bbhr-paused .bbhr-trail,
    html.bbhr-paused .bbhr-trail i{ animation-play-state:paused; }
  ` : '';

  /* ================= 播放器左上角 UP主头像（v1.16.7，即使已关注也照常显示） =================

     需求：就算已经关注了 UP主，鼠标移进播放器时左上角也要浮出 UP主头像，
     移开播放器就收走。

     B站 的 .bpx-player-follow（头像 img + 「+」号 + 文字，89×32 圆角胶囊）
     DOM 一直都在，平时被内联 style="display:none" 压着：未关注时鼠标进播放器
     B站 自己会把它拉出来，已关注后则永远不再显示 —— 这是 B站 的 JS 行为。

     做法：复用 v1.16.4 的 bindPlayerHover 维护的 html.bbhr-hover-player 根类
     （鼠标进播放器加、离开摘、小窗 data-screen=mini 排除），类在时用
     !important 压过内联 display:none 强制显示；类一摘，内联样式自动接管，
     隐藏如常。原生显示态就是 display:flex（B站 样式表实测），照抄即可。
     内联 style 无 !important，0-3-0 的选择器 + !important 稳赢。

     与「UP主悬浮卡」功能天然配合：头像显出来后把鼠标移上去，原有悬浮卡
     逻辑（upCardTrigger 找的就是 .bpx-player-top-left-follow）照常把右栏
     UP卡浮出来；反之 display:none 时按钮矩形宽高为 0，placeUpCard 的
     宽高容差判断会自动跳过，不会误摆位。 */
  const followCss = `
    /* ---- 9. 播放器左上角 UP主头像（鼠标进播放器显示，即使已关注）---- */
    /* ⚠️ 已关注时 B站 会把整段 follow 区（父 .bpx-player-top-left-follow
       乃至 .bpx-player-top-wrap）藏成 display:none，只拉内层 .bpx-player-follow
       会被父级塌缩吃掉、出不来。所以父级也得一并 !important 拉出来。
       ⚠️ 必须用 inline-block / inline-flex + width:fit-content：
       网页全屏下父级 .bpx-player-top-left 里同时有长视频标题，若写成 block / flex
       会把 UP主胶囊背景阴影横向拉成和标题一样长。 */
    html.bbhr-hover-player .bpx-player-top-wrap { display: flex !important; opacity: 1 !important; }
    html.bbhr-hover-player .bpx-player-top-left-follow {
      display: inline-block !important;
      width: fit-content !important;
      align-self: flex-start !important;
    }
    html.bbhr-hover-player .bpx-player-top-left-follow .bpx-player-follow {
      display: inline-flex !important;
      width: fit-content !important;
      opacity: 1 !important;
    }
  `;

  /* ================= UP主悬浮卡（悬停播放器左上角「关注」） =================

     需求：鼠标移到播放器左上角那个小「+关注」按钮上时，把右侧栏里的
     UP主卡片（头像 / 昵称 / 发消息 / 签名 / 充电+关注按钮）浮现出来；
     鼠标移开就收起。

     为什么不能用纯 CSS :hover：
       触发方（播放器左上角的 .bpx-player-top-left-follow）和
       被显示方（右侧栏里的 .up-info-container）**分属两棵不相交的子树**，
       没有共同祖先可以挂 :hover … descendant 选择器。所以只能靠 JS：
       监听触发方的进出，把状态写成一个根类 html.bbhr-upcard-open，
       CSS 挂在这个根类上控制显隐。

     为什么「节点不搬家」（沿用竖排栏那套）：
       .up-info-container 是 Vue 渲染的，一旦 appendChild 挪走，
       「关注 / 充电」按钮的计数更新会找不到节点。所以照旧只加样式：
         · position: fixed 把它从右栏文档流里抽出来，钉成浮层；
         · 每帧用 JS 把它摆到「关注」按钮正下方；
         · visibility / opacity 用一个根类统一切换显隐。
       右栏（.right-container）本身也被收了起来，但用的是 position:absolute +
       left:-99999px（**既不是 display:none，也不是 visibility:hidden**）——原因见
       css 里第 1 节的说明：display:none 会把后代尺寸全归零；而 visibility:hidden
       会把整棵子树从绘制/命中里摘掉，后代 visibility:visible 也救不回来。
       只有纯几何挪出视口，才能既藏住右栏、又让卡片浮得回来。

     锚点垂直位置：贴在关注按钮下方 6px；水平左对齐按钮左缘。 */
  const upCardCss = `
    /* ---- 9. UP主信息卡常驻视频右上角（v1.18.5）----
       隐藏右侧推荐栏且开启「UP主信息卡」时：
       · 节点不搬家（避免破坏 Vue 对关注/充电按钮的响应），保留在 .right-container 内；
       · 右栏容器收成 0×0 的透明绝对定位壳（相对 .video-container-v1），隐藏除 UP主卡片外的所有右栏模块；
       · UP主卡片（含联合投稿 .members-info-container）通过 absolute + JS 坐标摆到视频上方右侧，
         右边缘对齐视频播放器右边框，与左侧视频标题区（#viewbox_report）同行并随页面自然滚动。
       · z-index 仅设为 10（略高于左栏 z-index:1，远低于网页全屏 100000 / 竖排栏 2000 / 设置按钮 2147483000），
         绝不压住顶栏、全屏播放器或设置面板。 */
    html.bbhr-on.bbhr-upcard :is(#mirror-vdcon, .video-container-v1) .right-container {
      display: block !important;
      position: absolute !important;
      left: 0 !important;
      top: 0 !important;
      width: 0 !important;
      height: 0 !important;
      margin: 0 !important;
      padding: 0 !important;
      overflow: visible !important;
      pointer-events: none !important;
      transform: none !important;
      filter: none !important;
      z-index: 10 !important;
    }
    html.bbhr-on.bbhr-upcard :is(#mirror-vdcon, .video-container-v1) .right-container-inner,
    html.bbhr-on.bbhr-upcard :is(#mirror-vdcon, .video-container-v1) .up-panel-container {
      position: static !important;
      width: 0 !important;
      height: 0 !important;
      margin: 0 !important;
      padding: 0 !important;
      overflow: visible !important;
      transform: none !important;
      filter: none !important;
      pointer-events: none !important;
    }
    /* 隐藏右栏中除 UP主卡片（及其直接祖先链）外的全部模块（弹幕列表 / 推荐 / 广告 / 合集 / 直播等） */
    html.bbhr-on.bbhr-upcard :is(#mirror-vdcon, .video-container-v1) .right-container > :not(:has(.up-info-container, .members-info-container)):not(.up-info-container):not(.members-info-container),
    html.bbhr-on.bbhr-upcard :is(#mirror-vdcon, .video-container-v1) .right-container-inner > :not(:has(.up-info-container, .members-info-container)):not(.up-info-container):not(.members-info-container),
    html.bbhr-on.bbhr-upcard :is(#mirror-vdcon, .video-container-v1) .up-panel-container > :not(.up-info-container):not(.members-info-container) {
      display: none !important;
    }
    html.bbhr-on.bbhr-upcard :is(#mirror-vdcon, .video-container-v1) .up-info-container,
    html.bbhr-on.bbhr-upcard :is(#mirror-vdcon, .video-container-v1) .members-info-container {
      position: absolute !important;
      /* left / top 由 JS 写内联值，对齐播放器右边框 & 视频标题同行 */
      width: 350px !important;
      max-width: calc(100vw - 24px) !important;
      margin: 0 !important;
      padding: 0 !important;
      box-sizing: border-box !important;
      background: transparent !important;
      box-shadow: none !important;
      visibility: visible !important;
      opacity: 1 !important;
      transform: none !important;
      pointer-events: auto !important;
      z-index: 10 !important;
    }
    html.bbhr-on.bbhr-upcard :is(#mirror-vdcon, .video-container-v1) .up-info-container .up-info--right {
      width: auto !important;
    }
  `;

  const css = `
    /* ---- 1. 隐藏右侧推荐栏 ----
       推荐视频 / 广告卡片这些**直接 display:none** 就够，干净利落。 */
    html.bbhr-on :is(#mirror-vdcon, .video-container-v1) .video-page-special-card,
    html.bbhr-on :is(#mirror-vdcon, .video-container-v1) .video-page-special-card-small,
    html.bbhr-on :is(#mirror-vdcon, .video-container-v1) .recommend-list-v1,
    html.bbhr-on :is(#mirror-vdcon, .video-container-v1) .rec-list,
    html.bbhr-on :is(#mirror-vdcon, .video-container-v1) .next-play,
    html.bbhr-on #reco_list {
      display: none !important;
    }

    /* 右栏容器本身：默认用 **display:none** —— 这是 v1.11~v1.14 一直在用、
       被 140+ 项回归验证过的「无害基准态」。

       ⚠ v1.15.0 曾把它改成「永久离屏」（position:absolute + left:-99999px +
         z-index:2147483000，整条规则常驻生效），结果在真实浏览器里带出三个回归：
         设置按钮消失、滚到评论区小窗不出、UP主卡不浮出。原因：
           1. 设置按钮 #bbhr-ui 与右栏从此**同为 z-index:2147483000**，同层里
              谁的 DOM 顺序靠后谁赢 —— B站 是 SPA，会往 body 末尾追加自己的
              层（#app 重渲染），右栏就排到了我们按钮的后面，把按钮压住了；
              display:none 的右栏不参与绘制/堆叠，压根没这场竞赛。
           2. 那套「抽离文档流 + 顶格 z-index + overflow」常驻在页面上，还会
              干扰 B站 自己对「视频在不在屏幕上」的判定链路（小窗由此不出）。
       所以默认态回到 display:none；离屏那套**只在悬停「关注」按钮期间**临时
       启用（见下一条规则）—— 那是 UP主卡片唯一需要它的时候。

       为什么悬停时还是不能用 display:none：它会把卡片（.up-info-container）
       的 offsetWidth/getBoundingClientRect 全归零，position:fixed 的子孙也
       救不回来，卡片永远是 0×0（v1.15.0 实测）。
       也**不能加 visibility:hidden** —— 祖先 visibility:hidden 会把整棵子树
       从命中/绘制里摘掉，后代自己写 visibility:visible 也救不回（CDP 实测）。
       只有「抽离文档流 + 挪出视口」能既藏住右栏又让卡片浮得回来：
         · position:absolute 不占位（左栏照旧铺满）；
         · left:-99999px 挪出视口 —— 子树绘制/命中都还活着，卡片靠
           position:fixed 回到视口内正常浮现；
         · overflow:hidden + height:0 干掉抽离后残留的高度；
         · z-index 给到顶 —— 左栏 .left-container 是 position:sticky 且
           z-index:1，自成堆叠上下文；卡片自己的 z-index 只在右栏这一层里
           称王，跨不过左栏，所以右栏必须同时抬到左栏之上。 */
    html.bbhr-on :is(#mirror-vdcon, .video-container-v1) .right-container {
      display: none !important;
    }
    /* 右栏里那两块内容（弹幕列表 / 推荐列表）直接收掉，免得抽离后还残留 */
    html.bbhr-on :is(#mirror-vdcon, .video-container-v1) .right-container .rcmd-tab,
    html.bbhr-on :is(#mirror-vdcon, .video-container-v1) .right-container .video-pod-above-modules {
      display: none !important;
    }

    /* ---- 2. 左栏按 16:9 + 视口高度自适应，整体居中 ---- */
    html.bbhr-on.bbhr-grow :is(#mirror-vdcon, .video-container-v1) .left-container {
      width: min(100%, calc((100vh - ${CHROME_RESERVE}px) * 16 / 9)) !important;
      flex: 0 1 auto !important;
      max-width: none !important;
      margin-left: auto !important;
      margin-right: auto !important;
    }

    /* ---- 2b. 隐藏右栏但未开启自适应放大时的宽屏居中（v1.18.4）----
       B站宽屏模式靠动态 <style> 把 #bilibili-player 撑宽（左栏宽度 + 30px 间距 + 右栏宽度），
       原生布局下右栏占着右侧空间，整体居中后宽屏播放器正好落正中。
       隐藏右栏且未开启自适应放大时，左栏独自在 flex 容器里居中，
       #bilibili-player 仍从左栏左缘向右溢出，导致画面整体偏右半个右栏宽度（约 190~220px）。
       让 #playerWrap 做居中 flex 容器、#bilibili-player 保持原生宽屏宽度（flex:none），
       即可让宽屏画面相对左栏中线（即页面中线）左右对称居中，且不引入 transform 包含块副作用。 */
    html.bbhr-on:not(.bbhr-grow) :is(#mirror-vdcon, .video-container-v1) #playerWrap:has(.bpx-player-container[data-screen="wide"]) {
      display: flex !important;
      justify-content: center !important;
    }
    html.bbhr-on:not(.bbhr-grow) :is(#mirror-vdcon, .video-container-v1) #bilibili-player:has(.bpx-player-container[data-screen="wide"]) {
      flex: none !important;
    }

    /* ---- 3. 播放器跟随左栏铺满，高度由 16:9 推出 ----
       ⚠ 必须排除网页全屏（.mode-webscreen / data-screen="web"）与真全屏（data-screen="full"）：
       网页全屏时 B站把 #bilibili-player 设成 position:fixed; width:100%; height:100%;
       若仍强行写 height:auto !important + aspect-ratio:16/9，在 16:9 屏幕的浏览器窗口里
       （视口高度扣掉了浏览器顶栏和 Windows 任务栏，小于 100vw×9/16），播放器会被拉高超出
       视口底边，底部控制栏直接掉到窗口/任务栏之下点不到。 */
    html.bbhr-on.bbhr-grow :is(#mirror-vdcon, .video-container-v1) #playerWrap:not(:has(#bilibili-player.mode-webscreen, .bpx-player-container[data-screen="web"], .bpx-player-container[data-screen="full"])) {
      width: 100% !important;
      height: auto !important;
    }
    html.bbhr-on.bbhr-grow :is(#mirror-vdcon, .video-container-v1) #bilibili-player:not(.mode-webscreen):not(:has(.bpx-player-container[data-screen="web"], .bpx-player-container[data-screen="full"])) {
      width: 100% !important;
      height: auto !important;
      aspect-ratio: 16 / 9;
    }
    /* ⚠ 必须把**小窗**（data-screen="mini"）与**网页全屏/真全屏**放行。
       滚到评论区时 B站 会把播放器收成右下角的 320×180 小窗：它 position:fixed，
       于是这里的 height:100% 是相对**视口**解析的 —— 被我们顶成 900px 高的一条，
       小窗直接报废（实测）。
       B站 自己给小窗的 height:180px **没有 !important**（见 core.css 的
       .bpx-player-container[data-screen='mini'] 那条：position 带 !important，
       width/height 不带，再加 [data-revision] 收成 320×180），
       权重压不过我们这条带 !important 的规则，所以只能靠选择器把它排除掉。 */
    html.bbhr-on.bbhr-grow :is(#mirror-vdcon, .video-container-v1) .bpx-player-container:not([data-screen="mini"]):not([data-screen="web"]):not([data-screen="full"]) {
      height: 100% !important;
    }

    /* ---- 3b. 网页全屏高度兜底（v1.18.4）----
       无论是否开启「播放器自适应放大」，网页全屏下都锁死在浏览器视口 100% 宽高内，
       绝不超出窗口底边（防止底部控制栏掉到 Windows 任务栏之下点不到）。 */
    #bilibili-player.mode-webscreen,
    #bilibili-player:has(.bpx-player-container[data-screen="web"]) {
      position: fixed !important;
      left: 0 !important;
      top: 0 !important;
      width: 100% !important;
      height: 100% !important;
      max-height: 100vh !important;
      max-height: 100dvh !important;
      aspect-ratio: auto !important;
    }
    .bpx-player-container[data-screen="web"] {
      height: 100% !important;
      max-height: 100vh !important;
      max-height: 100dvh !important;
    }

    /* ---- 4. 播放器进度条加粗 ----
       进度条是一层层嵌的 div，最里层的“已播放/缓冲/轨道”靠 transform:scaleX 控制长度，
       所以这里只改 height，不碰 transform。 */
    html.bbhr-thick .bpx-player-progress-area,
    html.bbhr-thick .bpx-player-progress-wrap,
    html.bbhr-thick .bpx-player-progress,
    html.bbhr-thick .bpx-player-progress-schedule-wrap,
    html.bbhr-thick .bpx-player-progress-schedule,
    html.bbhr-thick .bpx-player-progress-schedule-buffer,
    html.bbhr-thick .bpx-player-progress-schedule-current,
    html.bbhr-thick .bpx-player-progress-point-wrap {
      height: ${PROGRESS_BAR_H}px !important;
    }

    /* 包裹层原本靠上下 padding 把细进度条顶到垂直居中，加粗后要去掉 */
    html.bbhr-thick .bpx-player-progress-wrap {
      padding-top: 0 !important;
      padding-bottom: 0 !important;
    }

    /* B站鼠标悬停时会用 scaleY 把进度条放大 1.5 倍（原生 4px→6px 的“变粗”反馈）。
       我们加粗之后会被撑成 1.5 倍，跳一下很难看，这里直接把缩放压掉。 */
    html.bbhr-thick .bpx-player-progress-schedule-wrap {
      transform: none !important;
    }

    html.bbhr-thick .bpx-player-progress-schedule,
    html.bbhr-thick .bpx-player-progress-schedule-buffer,
    html.bbhr-thick .bpx-player-progress-schedule-current {
      border-radius: 4px !important;
    }

    /* 拖拽圆点 / 悬停光标垂直居中。
       用 absolute + top/bottom:0 + margin:auto 的经典居中写法：
       不依赖父容器高度，也不碰 transform（B站拿它做水平定位，改了圆点会横着跑偏）。 */
    html.bbhr-thick .bpx-player-progress-thumb,
    html.bbhr-thick .bpx-player-progress-cursor {
      top: 0 !important;
      bottom: 0 !important;
      margin-top: auto !important;
      margin-bottom: auto !important;
      translate: none !important;
    }

    /* ---- 5. 进度条配色 ----
       只改颜色，不碰尺寸和长度。
       「已播放」那段是 .bpx-player-progress-schedule-current，
       B站原生是它家主色 #00AEEC 的实心蓝，完全不透明。
       加粗之后一整块实心色很挡画面，所以默认给了 45% 不透明度。
       颜色 / 渐变 / 透明度都在文件顶部的 BAR_FILL / BAR_RAINBOW / BAR_COLOR / BAR_ALPHA 里改。 */
    html.bbhr-thick .bpx-player-progress-schedule-current {
      ${barFillCss}
    }
    html.bbhr-thick .bpx-player-progress-schedule-buffer {
      background-color: ${BAR_BUFFER_COLOR} !important;
    }
    html.bbhr-thick .bpx-player-progress-schedule {
      background-color: ${BAR_TRACK_COLOR} !important;
    }

    /* ---- 5b. 小窗（tiny view）的进度条 ----
       滚到评论区后 B站 会在右下角浮出一个 320×180 的小窗。此时播放器容器
       走进 tiny 布局（内部判据 isTinyView：容器宽 ≤480 或高 ≤320），
       进度条换成**另一套 class**，跟主条完全不同：
         .bpx-player-mini-progress         轨道（原生 rgba(255,255,255,.2)）
         .bpx-player-mini-progress-buffer  缓冲（原生 rgba(255,255,255,.3)）
         .bpx-player-mini-progress-tempo   已播放段（原生实心蓝 #00AEEC）← 要改的就是它
       它的机制和主条一模一样：元素 width 是整条 320px，靠 transform:scaleX(f)
       缩到播放比例 —— 所以同样需要 syncRainbow() 写 background-size 补偿，
       否则彩虹会被压进那一小段里、颜色看着和主窗口对不上。

       ⚠ 高度（3px）和位置都保持 B站 原生，这里只改颜色，不碰尺寸。 */
    html.bbhr-thick .bpx-player-mini-progress-tempo {
      ${barFillCss}
    }
    html.bbhr-thick .bpx-player-mini-progress-buffer {
      background-color: ${BAR_BUFFER_COLOR} !important;
    }
    html.bbhr-thick .bpx-player-mini-progress {
      background-color: ${BAR_TRACK_COLOR} !important;
    }
    /* 拖动时冒出来的小箭头，原本是实心蓝，跟主体走同一个色，
       不然一个半透一个实心，看着割裂。（彩虹模式下给的是中性白，见顶部 BAR_ACCENT 说明）

       ⚠ 这两个箭头是用 CSS 三角形画的：三边有边框宽度，但只有一边有颜色，
       另外两条斜边是 transparent。所以绝对不能整条 border-color 一起设 ——
       透明斜边会被一起染上色，8×4 的三角形直接糊成一块实心方块。
       只能点名单改「有色」的那一边：
         · -down（向下箭头）有色的是 border-top
         · -up  （向上箭头）有色的是 border-bottom
       这两个值是对着 B站原生 computed style 一个一个核过的。
       也正因为是 border 画的，它上不了渐变 —— 这就是彩虹模式下小三角只能单色的原因。 */
    html.bbhr-thick .bpx-player-progress-move-indicator-down {
      border-top-color: ${BAR_ACCENT} !important;
    }
    html.bbhr-thick .bpx-player-progress-move-indicator-up {
      border-bottom-color: ${BAR_ACCENT} !important;
    }

    /* ---- 6. 高能进度条（内部代号 pbp）----
       B站只在鼠标悬停或「常驻」时才让它显形，它原生贴着进度条上沿、且 z-index 是 -1。
       进度条加粗后向上长出来的那一段会把它整个压住，连带右上角那个「常驻」图钉开关也点不到。
       这里让它跟着一起变高，并整体上移让出位置。 */
    html.bbhr-thick .bpx-player-pbp {
      height: ${PROGRESS_BAR_H}px !important;
      line-height: ${PROGRESS_BAR_H}px !important;
    }
    /* .show 是「悬停显示」态，原本 bottom:100% 紧贴进度条上沿；
       进度条长高多少就往上让多少，同时抬层级（原生 z-index 是 -1，会被进度条整个压住）。
       注意 z-index 只加在 .show 上：常驻态 .pin 是待在控制栏里的，抬层反而会挡住控制栏按钮。 */
    html.bbhr-thick .bpx-player-pbp.show {
      bottom: calc(100% + ${PROGRESS_BAR_H - 10}px) !important;
      z-index: 1 !important;
    }
    html.bbhr-thick .bpx-player-pbp svg {
      height: 100% !important;
    }

    /* ---- 7. 操作栏 → 播放器左侧的竖排栏 ----
       实现思路：**节点不搬家**，只给 #arc_toolbar_report 加 position:fixed，
       再用 JS 每帧写 left/top 把它贴到播放器左边的空白处。

       为什么不直接把整条搬到别的位置上去（appendChild）：
       B站是 Vue 渲染的，节点一旦被挪到别的父节点下，它那套「谁是谁的孩子」的
       记账就对不上了 —— 点赞/投币会更新计数、触发重渲染，重渲染时按旧路径去找
       节点会找不到甚至报错。原地改样式就没这个问题：事件、数据绑定、四个弹层
       （分享 / 更多 / 记笔记 / 举报）全部原样保留。

       为什么用 fixed 是安全的：已实测这条祖先链上（.left-container → #mirror-vdcon
       → #app → body → html）没有任何 transform / filter / perspective / contain，
       不会把 fixed 的定位基准劫持成某个祖先，就是老老实实相对视口。

       ⚠ position / left / top 这三条**故意不加 !important**：
         · position 靠选择器权重就能压过 B站的 .video-toolbar-container
         · left / top 要让位给 JS 写的内联样式（内联样式赢不了带 !important 的规则），
           下面这两个值只是脚本还没跑到时的兜底。
         · 兜底的 left 也必须**让开设置按钮那一列**，否则脚本还没跑起来的那
           一瞬间，竖排栏会正正压在按钮上（按钮在 left:10、宽 54）。 */
    html.bbhr-rail #arc_toolbar_report {
      position: fixed;
      left: ${FAB_LEFT + FAB_SIZE + FAB_GAP}px;
      top: 160px;
      z-index: 2000;                 /* 压过播放器，但远低于设置面板（2147483000） */
      display: flex !important;
      flex-direction: column !important;
      align-items: center !important;
      justify-content: flex-start !important;
      gap: 0 !important;
      width: ${RAIL_W}px !important;
      height: auto !important;
      min-height: 0 !important;
      margin: 0 !important;
      padding: 5px 0 !important;
      border: 0 !important;           /* B站原生带一条 1px 底边（下方那条分隔线），竖排后要去掉 */
      border-radius: 16px !important;
      background: rgba(255, 255, 255, .93) !important;
      box-shadow: 0 6px 22px rgba(0, 0, 0, .16), 0 0 0 1px rgba(0, 0, 0, .07) !important;
      -webkit-backdrop-filter: blur(12px) saturate(1.25);
      backdrop-filter: blur(12px) saturate(1.25);
      box-sizing: border-box !important;
      /* 这里**不能**加 max-height / overflow：
         分享、更多、记笔记这三处的弹层都是这条栏的后代，一旦栏上出现 overflow
         就会被裁掉，弹层直接点不到。所以宁可让它在极矮的窗口里溢出一点。 */
    }

    /* 左右两组各变一列，中间的竖线当分隔 */
    html.bbhr-rail #arc_toolbar_report > .video-toolbar-left,
    html.bbhr-rail #arc_toolbar_report > .video-toolbar-right,
    html.bbhr-rail #arc_toolbar_report .video-toolbar-left-main {
      display: flex !important;
      flex-direction: column !important;
      align-items: center !important;
      justify-content: flex-start !important;
      width: 100% !important;
      height: auto !important;
      gap: 0 !important;
    }
    html.bbhr-rail #arc_toolbar_report > .video-toolbar-left {
      padding-bottom: 4px !important;
    }
    html.bbhr-rail #arc_toolbar_report > .video-toolbar-right {
      margin-top: 4px !important;
      padding-top: 4px !important;
      border-top: 1px solid rgba(0, 0, 0, .08) !important;
    }

    /* 每一个按钮：从「图标在左、数字在右」翻成「图标在上、数字在下」。
       ⚠ 选择器一律走「直接子代」到底（#arc_toolbar_report > … > …），
         因为弹层里的「用手机看 / 稍后再看」这些条目**也带 .video-toolbar-right-item
         / .video-toolbar-item-text 类**，用后代选择器会把弹层里的一起改烂。 */
    html.bbhr-rail #arc_toolbar_report .video-toolbar-left-main > .toolbar-left-item-wrap,
    html.bbhr-rail #arc_toolbar_report .video-toolbar-left-main > .toolbar-left-item-wrap > .video-toolbar-left-item,
    html.bbhr-rail #arc_toolbar_report > .video-toolbar-right > .video-toolbar-right-item:not(.dropdown-item) {
      display: flex !important;
      flex-direction: column !important;
      align-items: center !important;
      justify-content: center !important;
      width: 100% !important;
      height: auto !important;
      min-height: 0 !important;
      margin: 0 !important;
      text-align: center !important;
      border-radius: 10px !important;
      box-sizing: border-box !important;
      transition: background .14s ease;
    }
    /* 外层只做容器，内层才是可点的那块，hover 底色画在内层上 */
    html.bbhr-rail #arc_toolbar_report .video-toolbar-left-main > .toolbar-left-item-wrap {
      padding: 0 !important;
    }
    html.bbhr-rail #arc_toolbar_report .video-toolbar-left-main > .toolbar-left-item-wrap > .video-toolbar-left-item {
      padding: 4px 0 !important;
    }
    html.bbhr-rail #arc_toolbar_report > .video-toolbar-right > .video-toolbar-right-item:not(.dropdown-item) {
      padding: 6px 0 !important;
    }
    html.bbhr-rail #arc_toolbar_report .video-toolbar-left-main > .toolbar-left-item-wrap:hover > .video-toolbar-left-item,
    html.bbhr-rail #arc_toolbar_report > .video-toolbar-right > .video-toolbar-right-item:not(.dropdown-item):hover {
      background: rgba(0, 174, 236, .1) !important;
    }

    /* 分享那一条的结构特殊：外面还套了 .video-share-wrap > span > .video-share，
       要一层层都掰成竖列，图标和计数才会上下排。 */
    html.bbhr-rail #arc_toolbar_report .video-share-wrap,
    html.bbhr-rail #arc_toolbar_report .video-share-wrap > span,
    html.bbhr-rail #arc_toolbar_report .video-share {
      display: flex !important;
      flex-direction: column !important;
      align-items: center !important;
      justify-content: center !important;
      width: 100% !important;
      gap: 1px !important;
    }
    /* 更多（⋮）外面套了一层 .video-tool-more-reference */
    html.bbhr-rail #arc_toolbar_report > .video-toolbar-right > .video-tool-more > .video-tool-more-reference {
      display: flex !important;
      flex-direction: column !important;
      align-items: center !important;
      justify-content: center !important;
      gap: 1px !important;
    }

    /* 图标统一成 20px（原生 24 / 28 / 36 三种尺寸混着，竖排后要一样大才整齐） */
    html.bbhr-rail #arc_toolbar_report .video-toolbar-item-icon {
      width: 20px !important;
      height: 20px !important;
      margin: 0 !important;
      flex: 0 0 auto !important;
    }
    /* 数字 / 计数：缩小一号，居中，不换行。
       **只改字号不改颜色** —— 已点赞/已投币的状态色是 B站按状态给的，
       覆盖掉就不显示「已选」状态了。 */
    html.bbhr-rail #arc_toolbar_report .video-toolbar-item-text,
    html.bbhr-rail #arc_toolbar_report .video-share-info,
    html.bbhr-rail #arc_toolbar_report .video-share-info-text {
      font-size: 11px !important;
      line-height: 1.15 !important;
      margin: 0 !important;
      padding: 0 !important;
      white-space: nowrap !important;
    }
    /* 分享那个计数（div.video-share-info）B站写死了 height:28px + overflow:hidden，
       而且里层的文字是脱流定位的 —— 横排时正好和图标左右齐平，
       竖排叠成「图标在上、数字在下」之后，容器高度是 0、数字却飘在外面，
       于是这一格的底部比别的按钮少十几像素，数字离分隔线特别近。
       这里把这一对拉回正常文档流，四个按钮的高度就一致了。 */
    html.bbhr-rail #arc_toolbar_report .video-share-info,
    html.bbhr-rail #arc_toolbar_report .video-share-info-text {
      position: static !important;
      display: block !important;
      height: auto !important;
      min-height: 0 !important;
      overflow: visible !important;
    }
    /* 竖排之后「稿件举报 / 记笔记」只留图标：文字藏掉（56px 宽也塞不下）。
       标题属性 B站原生就带，鼠标停上去仍有提示。

       ⚠ 这里必须一路写死「直接子代」：
         · 用后代选择器的话，⋮更多 的弹层会一起中招 —— 探针实测过，
           「稿件举报 / 用手机看 / 稍后再看」在没登录时是被 B站塞进
           .video-tool-more-dropdown 里当菜单项渲染的（class 带 dropdown-item），
           它们同样挂 .video-toolbar-item-text，后代选择器会把菜单文字全藏掉。 */
    html.bbhr-rail #arc_toolbar_report > .video-toolbar-right > .video-toolbar-right-item:not(.dropdown-item) > .video-toolbar-item-text,
    html.bbhr-rail #arc_toolbar_report > .video-toolbar-right > .video-note > .video-note-inner > .video-toolbar-item-text {
      display: none !important;
    }

    /* B站会按「登录态 / 浏览器能力」决定「稿件举报 / 记笔记」要不要真的长出来：
       不长出来的时候会留一个空壳（标签还在、里面图标是 0 宽）。
       横排时看不出来，竖排成一条之后就是一块很显眼的空白，所以整条收掉。
       标记（data-bbhr-empty）由 JS 打 —— 只有真的量出图标是 0 宽才算数。 */
    html.bbhr-rail #arc_toolbar_report > .video-toolbar-left > .video-toolbar-left-main > .toolbar-left-item-wrap[data-bbhr-empty="1"],
    html.bbhr-rail #arc_toolbar_report > .video-toolbar-right > .video-toolbar-right-item[data-bbhr-empty="1"]:not(.dropdown-item) {
      display: none !important;
    }

    /* ---- 8. 首页首屏的大轮播 ----
       首页推荐流的容器是 div.container.is-version8 —— display:grid、
       5 列 × 245px + 20px 间距。那个大轮播 .recommended-swipe 是该容器的
       第一个 grid item，横跨 2 列 × 2 行（所以量出来是 510 × 446）。

       因此这里**只要把它 display:none 就够了** —— 剩下的卡片由 CSS Grid
       自己往前补位：实测首屏从「左边一大块轮播 + 右边 3 列」直接变成
       整齐的 5 列，不留任何空档，不需要任何额外补偿。
       （一度想写 flex:1 让兄弟撑满 —— 探针实测父级是 grid，那套完全不起作用。）

       .recommended-swipe 这个类只在首页推荐流里有，不用再按路径判断。 */
    html.bbhr-nobanner .recommended-swipe {
      display: none !important;
    }

    /* ---- 10. 网页全屏 / 全屏模式下隐藏悬浮设置按钮 ---- */
    body.webscreen-fix ~ #bbhr-ui,
    html:has(#bilibili-player.mode-webscreen, .bpx-player-container[data-screen="web"], .bpx-player-container[data-screen="full"], :fullscreen) #bbhr-ui {
      display: none !important;
    }
${iconCss}
      ${trailCss}
      ${followCss}
      ${upCardCss}
  `;

  /* ================= 状态 ================= */

  let on = localStorage.getItem(KEY_ON) !== '0';
  let grow = localStorage.getItem(KEY_GROW) !== '0';
  let thick = localStorage.getItem(KEY_THICK) !== '0';
  let rail = localStorage.getItem(KEY_RAIL) !== '0';

  /* 首页首屏那个大轮播（"bilibili公开课…"那张）。
     默认开着 —— 用户要的就是"去掉它"。 */
  let noBanner = localStorage.getItem(KEY_BANNER) !== '0';

  /* UP主悬浮卡：悬停播放器左上角「关注」按钮 → 浮出右侧栏的 UP主卡片。
     默认开着。 */
  let upCard = localStorage.getItem(KEY_UPCARD) !== '0';

  /* 评论区标签：UP主 本人评论补「UP主」文字标签（原生只有小图标），
     楼中楼里层主自己的回复补「层主」标签。默认开着。 */
  let cmtTag = localStorage.getItem(KEY_CMTTAG) !== '0';

  /* 悬浮按钮 + 设置面板的引用。
     ⚠ 这个声明必须放在 apply() 第一次被调用之前 —— apply() 结尾要同步面板状态，
     声明写在后面会踩 let 的暂时性死区（ReferenceError: Cannot access 'ui' before initialization）。 */
  let ui = null;

  /* ---- 竖排操作栏的运行时状态 ----
     ⚠ 同样必须在 apply() 第一次被调用之前声明 —— apply() 里会调 ensureRailLoop()。
     具体的定位函数（placeRail 等）写在文件后半段，函数声明会提升，不受影响。 */
  let railStyled = false;    // 有没有往 B站的操作栏节点上写过内联 left/top/visibility
  let railRaf = 0;           // rAF 句柄
  let railSeenL = -1;        // 上一帧写过的 left（-1 = 还没写过）
  let railSeenT = -1;        // 上一帧写过的 top
  let railSeenV = '';        // 上一帧的可见性（'' / 'hidden'）
  let railTidyNext = 0;      // 「收拾空壳按钮」的节流时间戳（每帧都做没必要）
  let railTimer = 0;         // 定时器句柄（rAF 的保活兜底，见下面 ensureRailLoop）
  let railLastError = '';    // 循环里最后一次异常，供 __bbhrRail() 自检

  /* 播单 / 稍后再看页（/list/...）保留原生右侧播放列表、播放器尺寸与 UP主卡片，不做隐藏右栏/放大/挪卡处理 */
  function isListPage() {
    return location.pathname.indexOf('/list/') === 0 || location.pathname === '/list';
  }

  function apply() {
    const root = document.documentElement;
    if (!root) return false;               // document-start 时可能还没 html 节点

    const inList = isListPage();
    root.classList.toggle('bbhr-on', on && !inList);
    root.classList.toggle('bbhr-grow', on && grow && !inList);
    root.classList.toggle('bbhr-thick', thick);
    root.classList.toggle('bbhr-rail', rail);
    root.classList.toggle('bbhr-nobanner', noBanner);
    root.classList.toggle('bbhr-upcard', upCard && !inList);

    let style = document.getElementById(STYLE_ID);
    if (!style) {
      style = document.createElement('style');
      style.id = STYLE_ID;
      (document.head || root).appendChild(style);
    }
    if (style.textContent !== css) style.textContent = css;

    /* 每个功能各自兜住异常：任何一个环节出错都只损失它自己，
       绝不允许把 apply()（以及调用它的顶层代码）整个炸掉 ——
       v1.15.0~v1.16.1 的真机三回归，就是一次 TDZ 异常团灭了整个脚本。 */
    try { syncUI(); } catch (e) { console.warn('[bbhr] syncUI:', e); }                        // 快捷键改出来的状态也要反映到面板上（ui 还没建出来时它会自己跳过）
    try { if (RAINBOW) syncRainbow(); } catch (e) { console.warn('[bbhr] syncRainbow:', e); } // 加粗刚被打开时立刻补一次，不用等下一个 120ms 轮询
    try { ensureRailLoop(); } catch (e) { console.warn('[bbhr] ensureRailLoop:', e); }        // 竖排栏：开了就起 rAF 循环，关了就把上一帧留的痕迹擦干净
    try { ensureTrail(); } catch (e) { console.warn('[bbhr] ensureTrail:', e); }              // 进度条圆点的彩虹拖尾：SPA 重建后靠每秒守护自动补回
    try { ensureUpCard(); } catch (e) { console.warn('[bbhr] ensureUpCard:', e); }            // UP主悬浮卡：绑「关注」按钮的进出事件 + 每帧摆位
    try { ensureCommentTags(); } catch (e) { console.warn('[bbhr] ensureCommentTags:', e); }  // 评论区标签：UP主 / 层主，滚动加载和展开楼中楼后自动补
    try { bindPaginationScroll(); } catch (e) { console.warn('[bbhr] bindPaginationScroll:', e); } // 楼中楼翻页后回到楼顶
    return true;
  }

  /* ⚠ 首次 apply() 的同步调用挪到了脚本最末尾（文件尾注释）：
       顶层在这里直接调它的话，函数体里用到的 const/let（RAINBOW_TARGETS、
       upCard / upCardBound 等）当时还没初始化、正在「暂时性死区」——
       油猴在 <html> 已存在的 document-start 注入时，apply() 一进来就
       ReferenceError，顶层代码从这一行起全部失效（v1.15.0~v1.16.1 的
       三个真机回归共同根因）。放到末尾，所有声明都已就绪，同步调用才安全。 */

  // 守护：B站部分页面会用 document.write 重建 head，样式节点会丢
  setInterval(apply, 1000);
  document.addEventListener('DOMContentLoaded', apply);

  /* ================= 彩虹进度条的补偿 ================= */

  /* 为什么需要这段：

     「已播放」那段（.bpx-player-progress-schedule-current）B站是把它从整条宽度
     压到实际播放比例来显示的（transform: scaleX(f)，或直接改 width，视版本而定）。
     而 background 会跟着元素一起被缩放 —— 渐变要是直接贴上去，整条彩虹会被
     压进已播放的那一小段里，越往后压得越狠，看着像在变焦，而不是彩虹随播放揭开。

     补偿办法：把 background-size 设成 (100/f)%。
     也就是在元素自己的坐标系里先把渐变拉宽 1/f 倍，被缩放之后在屏幕上正好还原成
     「色谱钉在整条进度条上、随播放从左往右揭开」。

     f 直接拿两个元素的实际渲染宽度相除（已播放段 / 整条轨道），
     这样不管 B站用的是 transform 还是 width，算出来都对，不用去猜它的实现。

     ⚠ 必须遍历**所有**画面上的进度条，不能只取第一个：
     同一个页面上同时存在好几条 —— 主控制条一条、`.bpx-player-shadow-progress-*`
     里的窄影条一条、以及滚到评论区后右下角小窗（tiny view）里的
     `.bpx-player-mini-progress-tempo` 一条。它们用的是**互不相同的 class**，
     但都靠「元素本身是整条宽度、用 transform:scaleX(f) 缩到播放比例」来显示。
     以前用 document.querySelector 只改到第一条，结果小窗那条拿不到补偿：
     渐变虽然贴上了，整条彩虹却被压进那一小段已播放宽度里，
     颜色看着就和主窗口对不上。改成把所有已知的「已播放段」一起处理。

     小窗那条的优点：它的 width 就是整条 320px，rect.width 已经被 scaleX 缩过，
     所以 done/full 直接相除就得到 f，和主条同一套算法，无需分支。 */
  const RAINBOW_TARGETS = [
    '.bpx-player-progress-schedule-current',  // 主控制条
    '.bpx-player-mini-progress-tempo',        // 小窗（tiny view）
  ];

  function syncRainbow() {
    const curs = document.querySelectorAll(RAINBOW_TARGETS.join(','));

    /* 加粗关掉时，这段补偿逻辑必须彻底让路：
       否则会一直往 B站自己的节点上写内联 background-size（虽然此时没有渐变、
       肉眼看不出区别），但「关掉」就该恢复成原生，不留任何残留样式。 */
    if (!thick) {
      curs.forEach((cur) => {
        if (cur.__bbhrSize) { cur.__bbhrSize = ''; cur.style.backgroundSize = ''; }
      });
      return;
    }

    curs.forEach((cur) => {
      /* 「整条」的宽度怎么取：
         · 小窗那条（tempo）：它自己的 width 就是整条（320px），
           而 rect.width 已被 scaleX 缩过 → 分子分母都是它自己，取父元素即可。
         · 主条：轨道在 .bpx-player-progress-schedule-wrap 上。
         统一先试 wrap、拿不到就退回 parentElement —— 两种结构都能覆盖。 */
      const wrap = cur.closest('.bpx-player-progress-schedule-wrap')
                || cur.closest('.bpx-player-mini-progress')
                || cur.parentElement;
      if (!wrap) return;

      // 两个宽度一次性读完再写，避免中间插入样式、触发多余的重排
      const full = wrap.getBoundingClientRect().width;
      const done = cur.getBoundingClientRect().width;

      /* 这条条当前不可见（宽高归零 —— 例如小窗还没浮出来、或正处在切换过程中），
         就别写样式：留着上一次的补偿值即可，等它真正有尺寸了下一轮自然会算对。
         顺带把「没尺寸」这条排除掉，避免算出 f 的假值。 */
      if (!(full > 1)) return;

      let f = done / full;
      if (f > 1) f = 1;
      // 下限：刚开始播放时 f 接近 0，100/f 会大得离谱（f=0 直接 Infinity）
      if (f < 0.005) f = 0.005;

      const size = `${(100 / f).toFixed(3)}% 100%`;
      // 只在真的变化时才写；否则每 120ms 写一次样式会白白触发重算/重绘
      if (cur.__bbhrSize !== size) {
        cur.__bbhrSize = size;
        cur.style.backgroundSize = size;
      }
    });
  }

  if (RAINBOW) {
    setInterval(syncRainbow, 120);
    document.addEventListener('DOMContentLoaded', syncRainbow);
  }

  /* ================= 进度条圆点的彩虹拖尾 ================= */

  /* 把一段彩虹烟柱挂到进度条圆点（小摩托）身后。
     关键约束：
       · B站用 .bpx-state-active 的 transform:scale 控制图标「移上去才显出来」，
         动画绝对不能动图标本身的 transform → 用子元素承载。
       · .bpx-player-progress-thumb-icon > * { display:none } 会干掉图标内所有子节点
         → 所以我们把拖尾插到「图标的父节点」上（那个随播放移动的圆点容器）。
       · 用 host.__bbhrTrail 标记防重复插入；apply() 每秒守护一次，SPA 重建后自动补回。 */
  function ensureTrail() {
    if (PROGRESS_ICON_SIZE <= 0) return;
    const icon = document.querySelector('.bpx-player-progress-thumb-icon');
    if (!icon || !icon.parentElement) return;
    const host = icon.parentElement;
    if (host.__bbhrTrail) return;
    host.__bbhrTrail = true;
    const t = document.createElement('div');
    t.className = 'bbhr-trail';
    for (let i = 0; i < 8; i++) t.appendChild(document.createElement('i'));
    host.insertBefore(t, icon);   // 插在图标前 → 同层先画，垫在图标底下，不会盖住小摩托
    // 同步一次播放态（视频可能开局就暂停）
    const v = document.querySelector('video');
    if (v) document.documentElement.classList.toggle('bbhr-paused', v.paused);
  }

  /* 让「小摩托」和进度条同生共死。

     判据（三条任一成立 → 认为进度条/圆点已收起）：
       1. 找不到圆点图标（SPA 切页 / 播放器还没起来）；
       2. 图标自身 computed visibility 不是 visible —— B站隐藏控制栏时
          .bpx-player-control-top 的 visibility:hidden 会级联下来；
       3. 图标的可视矩形是 0 —— B站把圆点藏起来时用的是 transform:scale(0)，
          此时元素还在、visibility 也可能是 visible（transition 期间尤甚），
          但宽高会被缩成 0，这是最准的一条。

     只要命中就把 html.bbhr-dot-off 加上，CSS 那边据此同时收掉图标和彩虹烟。
     用 rAF 而不是 setInterval：跟着渲染节奏走，页面看不见时不空转。

     ⚠️ 只读不写 B站节点的样式，纯加类，不会和它自己的显隐逻辑打架。 */
  let dotWasOff = null;
  function syncDotVis() {
    const root = document.documentElement;
    if (!root) return;
    const icon = document.querySelector('.bpx-player-progress-thumb-icon');
    let off = false;
    if (!icon) {
      off = true;
    } else {
      const cs = getComputedStyle(icon);
      if (cs.visibility !== 'visible' || cs.display === 'none') {
        off = true;
      } else {
        const r = icon.getBoundingClientRect();
        // scale(0) 之后宽高会归零；留 0.5px 容差，避免浮点误差误判
        if (r.width < 0.5 || r.height < 0.5) off = true;
      }
    }
    if (off !== dotWasOff) {
      dotWasOff = off;
      root.classList.toggle('bbhr-dot-off', off);
    }
  }

  /* rAF 常驻循环：只在「进度条加粗」开着时才需要判断，关掉时把类摘掉即可。
     每帧只读一点布局信息，开销可忽略。 */
  (function loopDotVis() {
    if (thick) syncDotVis();
    else if (dotWasOff) { dotWasOff = false; document.documentElement.classList.remove('bbhr-dot-off'); }
    requestAnimationFrame(loopDotVis);
  })();

  /* ================= v1.16.4 鼠标在播放器内 → 小摩托常显 =================

     上面 CSS 里那条 scale(1) 需要一个「鼠标现在在不在播放器里」的信号，这里负责产生。

     为什么用 document 上的 capture 委托：B站是 SPA，播放器节点随时重建，
     逐个 addEventListener 会在重建后失效；委托到 document 就永远有效。
     为什么用 pointerover：鼠标在播放器内部移动时，每跨进一个子元素都会触发，
     天然可以用来持续刷新状态（顺带覆盖触摸 / 手写笔）。

     右下角那个 mini 小窗不算「播放器」：小窗的进度条只有几十像素宽，
     26px 的大摩托糊上去会把进度条整个盖住，所以命中 mini 容器时一律不挂类，
     让它保持 B站 自己的「碰到进度条才出来」。

     整个模块自带作用域、只用 DOM API，不引用任何外部变量 —— 避免在脚本顶层
     额外制造跨声明顺序的依赖（v1.16.2 的 TDZ 团灭就是这么来的）。 */
  (function bindPlayerHover() {
    const HOST = '#bilibili-player, .bpx-player-container, .bilibili-player-area';
    const setPlayerHover = (on) => {
      document.documentElement.classList.toggle('bbhr-hover-player', !!on);
    };
    document.addEventListener('pointerover', (e) => {
      const t = e.target;
      const host = t && t.closest ? t.closest(HOST) : null;
      if (!host) { setPlayerHover(false); return; }
      /* ⚠️ 认 mini 一定要从 target 往上找，写 host.closest 是错的：
         小窗的真实结构是
           .bpx-player-container[data-screen=mini] > primary-area > video-area > .bpx-player-mini-warp
         mini-warp 长在 container 的**里面**，所以从 container 往上 closest
         永远够不到它（v1.16.4 第一版就栽在这里：鼠标一进小窗摩托也跟着显形）。
         双保险：① 从 target 往上找带 mini 的祖先；② 直接看容器的 data-screen。 */
      const inMini = (t.closest && t.closest('[class*="mini"]'))
                  || host.getAttribute('data-screen') === 'mini';
      setPlayerHover(!inMini);
    }, true);
    // 鼠标离开整个文档 / 窗口失焦：兜底摘类，不然摩托会卡在屏幕上
    document.addEventListener('mouseleave', () => setPlayerHover(false));
    window.addEventListener('blur', () => setPlayerHover(false));
  })();

  /* 播放 / 暂停 → 拖尾冻结。
     play/pause 不冒泡，用 capture 在 document 上抓视频元素的事件。 */
  document.addEventListener('play',  () => document.documentElement.classList.remove('bbhr-paused'), true);
  document.addEventListener('pause', () => document.documentElement.classList.add('bbhr-paused'),    true);

  /* ================= UP主信息卡常驻视频右上角（v1.18.5） =================

     隐藏右侧推荐栏且开启「UP主信息卡」时，把右侧栏里的 UP主卡片
     （.up-info-container / 联合投稿 .members-info-container）常驻摆到视频上方右侧：
       · 水平：卡片右边缘精确对齐播放器（#bilibili-player）右边框；
       · 垂直：与左侧视频标题区（#viewbox_report）同行居中，且不压到播放器上沿；
       · 避让：按实际水平重叠量给左侧标题区补 padding-right，标题与卡片永不重叠；
       · 滚动：卡片用 position:absolute 相对 .video-container-v1 定位，随页面自然滚动。 */
  let upCardStyled = false;

  function upCardEl() {
    return document.querySelector('.up-info-container, .members-info-container');
  }
  function upCardTitleEl() {
    return document.querySelector('#viewbox_report, .video-info-container');
  }

  /* 把卡片摆到视频上方右上角（右边缘对齐视频右边框），并让左侧标题区留出右边距。
     由于坐标系相对 .video-container-v1，页面滚动时差值不变、不会触发重复写入。 */
  function placeUpCard() {
    if (!on || !upCard || isListPage()) return;
    const container = document.querySelector('#mirror-vdcon, .video-container-v1');
    const card = upCardEl();
    const player = document.querySelector('#bilibili-player') || document.querySelector('#playerWrap');
    if (!container || !card || !player) return;

    // 网页全屏 / 真全屏下不重算坐标（播放器此时 position:fixed 铺满全屏，卡片在底层无需移动）
    const pc = document.querySelector('.bpx-player-container');
    const screenMode = pc ? pc.getAttribute('data-screen') : '';
    if (player.classList.contains('mode-webscreen') || screenMode === 'web' || screenMode === 'full') return;

    const cr = container.getBoundingClientRect();
    const pr = player.getBoundingClientRect();
    if (pr.width < 100) return;

    const cw = Math.round(card.offsetWidth) || 350;
    const ch = Math.round(card.offsetHeight) || 104;
    const titleBox = upCardTitleEl();
    const tr = titleBox ? titleBox.getBoundingClientRect() : null;

    // 卡片右边缘对齐视频播放器右边框
    const left = Math.round(pr.right - cr.left - cw);

    // 垂直与标题区同行居中，且底边不压到播放器上沿
    let top;
    if (tr && tr.height > 10) {
      top = tr.top - cr.top + (tr.height - ch) / 2;
      const maxTop = pr.top - cr.top - ch - 4;
      if (top > maxTop) top = maxTop;
    } else {
      top = pr.top - cr.top - ch - 8;
    }
    top = Math.max(0, Math.round(top));

    if (card.__bbhrL !== left || card.__bbhrT !== top) {
      card.__bbhrL = left;
      card.__bbhrT = top;
      card.style.setProperty('left', left + 'px', 'important');
      card.style.setProperty('top',  top + 'px',  'important');
      upCardStyled = true;
    }

    // 计算标题区与卡片的水平重叠，给标题区补 padding-right 防止文字压到卡片
    if (titleBox && tr && tr.width > 0) {
      const cardLeftVP = pr.right - cw;
      const overlap = Math.max(0, Math.round(tr.right - (cardLeftVP - 16)));
      const padR = Math.min(overlap, Math.max(0, Math.round(tr.width - 200)));
      if (titleBox.__bbhrPadR !== padR) {
        titleBox.__bbhrPadR = padR;
        titleBox.style.setProperty('box-sizing', 'border-box', 'important');
        titleBox.style.setProperty('padding-right', padR + 'px', 'important');
        upCardStyled = true;
      }
    }
  }

  /* 关掉开关 / 恢复右栏时，清掉卡片与标题区的内联样式，完全还原 B站原生布局。 */
  function resetUpCard() {
    const card = upCardEl();
    if (card) {
      card.style.removeProperty('left');
      card.style.removeProperty('top');
      card.__bbhrL = card.__bbhrT = null;
    }
    const titleBox = upCardTitleEl();
    if (titleBox) {
      titleBox.style.removeProperty('padding-right');
      titleBox.style.removeProperty('box-sizing');
      titleBox.__bbhrPadR = null;
    }
    upCardStyled = false;
    document.documentElement.classList.remove('bbhr-upcard-open');
  }

  function ensureUpCard() {
    if (!on || !upCard || isListPage()) {
      if (upCardStyled) resetUpCard();
      return;
    }
    placeUpCard();
  }

  /* 每帧摆位循环：布局没变时缓存命中直接跳过，零重排写入；
     切宽屏 / 拉窗口 / 切自适应放大时立即跟上。 */
  (function loopUpCard() {
    placeUpCard();
    requestAnimationFrame(loopUpCard);
  })();

  /* ================= 提示条 ================= */

  let toastEl = null;
  let toastTimer = 0;

  function toast(text) {
    if (!document.body) return;
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.id = 'bbhr-toast';
      Object.assign(toastEl.style, {
        position: 'fixed',
        left: '50%',
        bottom: '48px',
        transform: 'translate(-50%, 0)',
        padding: '8px 16px',
        borderRadius: '8px',
        background: 'rgba(0, 0, 0, .78)',
        color: '#fff',
        fontSize: '13px',
        lineHeight: '1.5',
        zIndex: '2147483647',
        pointerEvents: 'none',
        opacity: '0',
        transition: 'opacity .2s ease, transform .2s ease',
        fontFamily: 'system-ui, -apple-system, "Microsoft YaHei", sans-serif',
      });
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = text;
    toastEl.style.opacity = '1';
    toastEl.style.transform = 'translate(-50%, 0)';

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.style.opacity = '0';
      toastEl.style.transform = 'translate(-50%, -10px)';
    }, 1600);
  }

  /* ================= 各个开关的动作（快捷键和面板共用） =================
     抽出来是为了让快捷键和界面按钮走同一条路，
     免得以后改一处忘一处、两边行为对不上。 */

  function toggleOn() {
    on = !on;
    localStorage.setItem(KEY_ON, on ? '1' : '0');
    apply();
    toast(on ? '已隐藏右侧推荐栏' : '已恢复右侧推荐栏');
  }

  function toggleGrow() {
    grow = !grow;
    localStorage.setItem(KEY_GROW, grow ? '1' : '0');
    apply();
    /* 「放大」那组 CSS 要求 .bbhr-on.bbhr-grow 同时成立，右栏没隐藏时它必然不生效。
       这里**不去替用户改另一个开关** —— 三个开关各自独立，点了哪个就只动哪个；
       暂不生效只用提示条说清楚，面板上那一行也会变暗。 */
    if (grow && !on) toast('已打开播放器放大 · 需同时打开「隐藏右侧推荐栏」才生效');
    else toast(grow ? '播放器：自适应放大' : '播放器：保持原尺寸');
  }

  function toggleThick() {
    thick = !thick;
    localStorage.setItem(KEY_THICK, thick ? '1' : '0');
    apply();
    const alphaTip = BAR_ALPHA >= 1 ? '实心' : `不透明度 ${Math.round(BAR_ALPHA * 100)}%`;
    toast(thick ? `进度条：${PROGRESS_BAR_H}px · ${alphaTip}` : '进度条：恢复 B站原生');
  }

  function toggleRail() {
    rail = !rail;
    localStorage.setItem(KEY_RAIL, rail ? '1' : '0');
    // 关掉时先把上一帧写给 B站节点的内联 left/top/visibility 擦干净，
    // 否则操作栏会留着 fixed 定位、永远回不到播放器下方。
    if (!rail) resetRail();
    apply();
    toast(rail ? '操作栏：已移到播放器左侧竖排' : '操作栏：已还回播放器下方');
  }

  function toggleBanner() {
    noBanner = !noBanner;
    localStorage.setItem(KEY_BANNER, noBanner ? '1' : '0');
    apply();
    toast(noBanner ? '首页轮播：已隐藏（视频卡自动补满整行）' : '首页轮播：已恢复');
  }

  function toggleUpCard() {
    upCard = !upCard;
    localStorage.setItem(KEY_UPCARD, upCard ? '1' : '0');
    if (!upCard) resetUpCard();   // 关掉时把内联定位和标题右边距都清干净
    apply();
    if (upCard && !on) toast('已打开 UP主信息卡 · 隐藏右侧推荐栏后将显示在视频右上角');
    else toast(upCard ? 'UP主信息卡：已移至视频右上角' : 'UP主信息卡：已隐藏');
  }

  /* ================= 评论区标签（v1.18.0） =================

     需求：看评论时一眼看出「这条是 UP主 发的」「这条是层主回的」。

     B站 评论区现状（2026-10-27 真机确认，Lit + 多层 Shadow DOM）：
       bili-comments
         └ #feed
             └ bili-comment-thread-renderer        ← 一栋楼
                 ├ bili-comment-renderer           ← 主评论（层主）
                 │   └ bili-comment-user-info      ← 昵称 / 等级 / #user-up
                 └ #replies > bili-comment-replies-renderer
                     └ bili-comment-reply-renderer ← 楼中楼回复
                         └ bili-comment-user-info

     · UP主 本人评论：B站 **原生就有**标记 —— user-info 里一个 #user-up 的
       24×24 up_pb.svg 粉色徽标 + 昵称变粉（#FB7299）。但图标太小容易漏，
       这里在昵称右边补一个文字标签「UP主」。
     · 楼中楼的「层主」= 主评论作者：B站 **完全没有**标识，这里补「层主」。
     · ⚠ 评论区那个灰色的「UP主觉得很赞」是「UP主点赞了这条评论」，
       跟「这条是 UP主 发的」是两回事，别混。

     实现要点：
       1. 身份靠 data-user-profile-id 比对（不看昵称，改昵称也不会错）：
            UP主 mid = 视频 owner mid；层主 mid = 同一 thread 的主评论作者 mid。
       2. 标签必须插进 user-info 自己的 shadowRoot —— 外部 CSS 进不去 shadow，
          所以字号 / 颜色 / 圆角全部内联写在节点上。
       3. 评论区异步渲染 + 无限滚动 + 楼中楼按需展开，靠 apply() 的 1s 守护节拍
          反复扫（内部 700ms 节流），新评论最多 1 秒内补上标签。
       4. 幂等：同一个 user-info 下只留一个 .bbhr-cmt-tag，文本变了就地改，
          重复扫描不会叠出一串。 */

  let cmtLastScan = 0;

  /* UP主 的 mid。优先 __INITIAL_STATE__；SPA 切视频后它可能没刷新，再退回 DOM 兜底。 */
  function commentUpMid() {
    try {
      const s = window.__INITIAL_STATE__;
      const mid = s && s.videoData && s.videoData.owner && s.videoData.owner.mid;
      if (mid) return String(mid);
    } catch (err) { /* 走下面 DOM 兜底 */ }
    const a = document.querySelector('.up-info--name, a.up-name, .up-detail-top a[href*="space.bilibili.com"]');
    const m = a && /space\.bilibili\.com\/(\d+)/.exec(a.getAttribute('href') || '');
    return m ? m[1] : '';
  }

  function commentAuthorId(renderer) {
    if (!renderer || !renderer.shadowRoot) return '';
    const av = renderer.shadowRoot.querySelector('#user-avatar');
    return av ? (av.getAttribute('data-user-profile-id') || '') : '';
  }

  const CMT_TAG_BASE = 'display:inline-flex;align-items:center;flex:0 0 auto;margin-left:5px;'
    + 'height:16px;padding:0 4px;border-radius:3px;font-size:10px;line-height:1;'
    + 'font-weight:600;color:#fff;letter-spacing:.2px;vertical-align:middle;';

  /* 隐藏 / 恢复 B站 原生的「UP」小图标（#user-up 里的 up_pb.svg，24×24）。
     外部 CSS 进不去 shadow DOM，只能往 user-info 自己的 shadowRoot 里塞一条 style；
     用固定 id 做标记，重复调用不会叠多条。
     只在「已经加了文字标签」的评论上藏 —— 不加标签的评论保持原样。 */
  function setNativeUpHidden(info, hide) {
    if (!info || !info.shadowRoot) return;
    const existed = !!info.shadowRoot.getElementById('bbhr-hide-up');
    if (hide === existed) return;
    if (hide) {
      const s = document.createElement('style');
      s.id = 'bbhr-hide-up';
      s.textContent = '#user-up{display:none !important;}';
      info.shadowRoot.appendChild(s);
    } else {
      const s = info.shadowRoot.getElementById('bbhr-hide-up');
      if (s) s.remove();
    }
  }

  /* 给一条评论画标签；text 传空 = 擦掉。 */
  function paintCommentTag(renderer, text) {
    if (!renderer || !renderer.shadowRoot) return;
    const info = renderer.shadowRoot.querySelector('bili-comment-user-info');
    if (!info || !info.shadowRoot) return;
    let tag = info.shadowRoot.querySelector('.bbhr-cmt-tag');

    if (!text) {
      if (tag) tag.remove();
      setNativeUpHidden(info, false);   // 标签撤了，原生 UP 小图标也要还回来
      return;
    }

    /* v1.18.1：有文字标签时，把 B站 原生的「UP」小图标藏掉，避免「UP主 UP」并排重复 */
    setNativeUpHidden(info, true);

    if (!tag) {
      tag = document.createElement('span');
      tag.className = 'bbhr-cmt-tag';
      const nameEl = info.shadowRoot.querySelector('#user-name');
      if (nameEl && nameEl.parentNode) nameEl.parentNode.insertBefore(tag, nameEl.nextSibling);
      else info.shadowRoot.appendChild(tag);
    }
    if (tag.textContent !== text) {
      tag.textContent = text;
      tag.style.cssText = CMT_TAG_BASE + (text === 'UP主' ? 'background:#FB7299;' : 'background:#00AEEC;');
    }
  }

  function scanCommentTags() {
    const bc = document.querySelector('bili-comments');
    if (!bc || !bc.shadowRoot) return;
    const feed = bc.shadowRoot.querySelector('#feed');
    if (!feed) return;
    const upMid = commentUpMid();

    feed.querySelectorAll('bili-comment-thread-renderer').forEach((th) => {
      if (!th.shadowRoot) return;
      const main = th.shadowRoot.querySelector('bili-comment-renderer');
      const ownerId = commentAuthorId(main);

      /* 主评论只标 UP主；主评论本身就是层主，不用再标「层主」 */
      paintCommentTag(main, upMid && ownerId === upMid ? 'UP主' : '');

      const rr = th.shadowRoot.querySelector('bili-comment-replies-renderer');
      if (!rr || !rr.shadowRoot) return;
      rr.shadowRoot.querySelectorAll('bili-comment-reply-renderer').forEach((rp) => {
        const rid = commentAuthorId(rp);
        /* UP主 优先：层主恰好是 UP主 时只显示「UP主」，不叠两个 */
        if (upMid && rid === upMid) paintCommentTag(rp, 'UP主');
        else if (ownerId && rid === ownerId) paintCommentTag(rp, '层主');
        else paintCommentTag(rp, '');
      });
    });
  }

  /* 关掉时把已经插进去的标签全擦掉（递归穿 shadow 树） */
  function clearCommentTags() {
    const bc = document.querySelector('bili-comments');
    if (!bc || !bc.shadowRoot) return;
    const walk = (root, depth) => {
      if (!root || depth > 6) return;
      root.querySelectorAll('.bbhr-cmt-tag').forEach((t) => t.remove());
      root.querySelectorAll('#bbhr-hide-up').forEach((s) => s.remove());   // 原生 UP 图标恢复显示
      root.querySelectorAll('*').forEach((el) => { if (el.shadowRoot) walk(el.shadowRoot, depth + 1); });
    };
    walk(bc.shadowRoot, 0);
  }

  function ensureCommentTags() {
    if (!cmtTag) return;
    const now = Date.now();
    if (now - cmtLastScan < 700) return;    // apply() 每秒一次，这里再压一道
    cmtLastScan = now;
    try { scanCommentTags(); } catch (err) { /* 评论区改版就静默跳过，别影响别的功能 */ }
  }

  function toggleCmtTag() {
    cmtTag = !cmtTag;
    localStorage.setItem(KEY_CMTTAG, cmtTag ? '1' : '0');
    if (cmtTag) { cmtLastScan = 0; ensureCommentTags(); }
    else clearCommentTags();
    syncUI();
    toast(cmtTag ? '评论区标签：UP主 / 层主 已标出' : '评论区标签：已关闭');
  }

  /* ================= 楼中楼翻页后回到楼顶（v1.18.3） =================

     现象（2026-10-29 真机）：楼中楼点「下一页 / 页码」后，B站 只换内容、不调滚动。
     各页条数不一样（最后一页常常只有两三条），高度一变，浏览器的 scroll anchoring
     就把视口跟着挪 —— 结果停在楼层中段，想从上往下看还得手动往上拖。

     做法：capture 阶段接住分页条的点击（只在 #pagination-body 里，不含「收起」），
     等 Lit 把新一页渲染完（两帧），再把这一楼的顶部（层主评论）滚到视口上方，
     留出 B站 固定顶栏的高度，用户点完就能从头顺着往下读。

     ⚠ 这件事和「评论区标签」开关无关：标签关了照样要能翻页回顶，
       所以单独在 apply() 里调用，不受 cmtTag 控制。 */

  const CMT_PAGE_TOP_GAP = 76;        // 滚到楼顶后再留的间距：B站 顶栏 ~64px + 12
  const cmtPageBound = new WeakSet(); // 已经绑过分页事件的 replies-renderer

  function bindPaginationScroll() {
    const bc = document.querySelector('bili-comments');
    if (!bc || !bc.shadowRoot) return;
    const feed = bc.shadowRoot.querySelector('#feed');
    if (!feed) return;

    feed.querySelectorAll('bili-comment-thread-renderer').forEach((th) => {
      const rr = th.shadowRoot && th.shadowRoot.querySelector('bili-comment-replies-renderer');
      if (!rr || !rr.shadowRoot || cmtPageBound.has(rr)) return;
      cmtPageBound.add(rr);

      /* 委托到 replies 的 shadowRoot：分页条会整块重渲染，绑在容器上才不会被换掉 */
      rr.shadowRoot.addEventListener('click', (e) => {
        const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
        /* 只认分页条里的按钮；「收起」在 #pagination-foot，不在这条路径上 */
        if (!path.some((n) => n && n.id === 'pagination-body')) return;
        scrollToThreadTop(th);
      }, true);
    });
  }

  function scrollToThreadTop(th) {
    /* 等两帧：第一帧 Lit 换完内容，第二帧拿到最终布局再算位置 */
    requestAnimationFrame(() => requestAnimationFrame(() => {
      try {
        const r = th.getBoundingClientRect();
        const top = Math.max(0, window.scrollY + r.top - CMT_PAGE_TOP_GAP);
        window.scrollTo({ top, behavior: 'smooth' });
      } catch (err) { /* 楼层被收起了之类，忽略 */ }
    }));
  }

  /* ================= 快捷键 ================= */

  window.addEventListener('keydown', (e) => {
    // 只认 Shift + 单键，避开 B站自身的单键快捷键
    if (!e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return;

    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;

    const key = (e.key || '').toLowerCase();
    const act = key === 'h' ? toggleOn
              : key === 'g' ? toggleGrow
              : key === 'p' ? toggleThick
              : key === 'r' ? toggleRail
              : key === 'b' ? toggleBanner
              : key === 'u' ? toggleUpCard
              : key === 'c' ? toggleCmtTag
              : null;
    if (!act) return;

    e.preventDefault();
    e.stopPropagation();
    act();
  }, true);

  /* ================= 悬浮按钮 + 设置面板 =================
     放在页面左上角、bilibili 顶栏 logo 正下方（v1.16.9 起，原先在左侧垂直居中）。

     整块 UI 走 Shadow DOM —— B站的全局样式非常霸道（大量 `div { }` / 高特异性选择器），
     用普通节点挂进页面，按钮的圆角、字号、行高随时可能被覆盖或继承污染。
     挂进 shadow root 之后，两边的样式天然互相隔离，也不用写 !important 军备竞赛。 */

  const UI_ID = 'bbhr-ui';
  const UI_Z = '2147483000';   // 比 B站播放器高，但比提示条（2147483647）低，提示条要压在最上面

  /* ---- 鼠标悬浮展开的两个时间参数 ----
     HOVER_OPEN_MS   鼠标压上来后等这么久才展开。给一点延迟，是为了
                     光标只是「路过」按钮上方时不要闪一下面板。
     HOVER_CLOSE_MS  鼠标离开后的宽限期。从按钮横着滑到面板要跨过中间那 10px 间隔，
                     这一下会短暂地「离开」再「进入」（实测约 20ms），
                     260ms 的宽限给足了余量；手抖划出边界又回来也不会误关。 */
  const HOVER_OPEN_MS = 80;
  const HOVER_CLOSE_MS = 260;

  /* 按钮和面板之间的间隔（px）。UI_CSS 里 .wrap 的 gap 和 .fab::after 那道「桥」
     共用这一个值，改一处就够。 */
  const UI_GAP = 10;
  let hoverTimer = 0;
  let hoverMode = false;      // 是否是「鼠标悬浮」这套交互（触摸设备退回点击）
  /* 当前这次展开是不是悬浮触发的。
     兜底判断需要的是「这次是鼠标悬浮开的」，光看 hoverMode 不够 ——
     鼠标挪过之后改成键盘打开面板（hoverMode 仍是 true），
     兜底会看到指针在远处，把键盘开的这个面板顺手关掉。 */
  let hoverOpenPanel = false;

  function clearHoverTimer() {
    if (hoverTimer) { clearTimeout(hoverTimer); hoverTimer = 0; }
  }

  /* ================= 悬浮按钮的位置 / 拖动（v1.17.0） =================

     fabPos   用户拖到的坐标；null = 没拖过，用配置里的默认左上角（FAB_LEFT / FAB_TOP）。
     存 localStorage（KEY_FABPOS），刷新、切页、关掉再开都还在。
     所有坐标进出都过一遍 clampFab：窗口缩小 / 分辨率变化时按钮不会跑到屏幕外面找不回来。 */

  let fabPos = null;
  let dragState = null;     // {id, sx, sy, bx, by, moved}
  let justDragged = false;  // 刚拖完这一下 —— 让紧随其后的 click 别去开/关面板

  function clampFab(x, y) {
    const M = 4;   // 贴边也留一点白：太靠边容易被浏览器的边缘手势/滚动条抢走
    const maxX = Math.max(M, window.innerWidth - FAB_SIZE - M);
    const maxY = Math.max(M, window.innerHeight - FAB_SIZE - M);
    return { x: Math.min(Math.max(x, M), maxX), y: Math.min(Math.max(y, M), maxY) };
  }

  function loadFabPos() {
    try {
      const raw = localStorage.getItem(KEY_FABPOS);
      if (!raw) return null;
      const j = JSON.parse(raw);
      if (j && typeof j.x === 'number' && typeof j.y === 'number'
          && isFinite(j.x) && isFinite(j.y)) {
        return clampFab(j.x, j.y);
      }
    } catch (err) { /* 存的东西坏了就当没拖过 */ }
    return null;
  }

  /* 按钮当前在哪儿。**不要去量 DOM 的 rect**：hover 时按钮有 scale(1.07)，
     量出来的宽高会抖，拖动的基准点跟着抖就会「越拖越飘」。 */
  function currentFabXY() {
    return fabPos ? clampFab(fabPos.x, fabPos.y) : { x: FAB_LEFT, y: FAB_TOP };
  }

  /* 给竖排栏避让用的盒子（只读，不写 DOM） */
  function fabBox() {
    const p = currentFabXY();
    return { left: p.x, top: p.y, size: FAB_SIZE };
  }

  /* 面板横向摆在按钮哪一侧（翻边 + 夹进视口）。
     右边界放得下就开右边（默认），放不下就翻到左边；两边都不够（超窄屏）时
     再夹一次，保证面板整体留在视口里。
     ⚠ 只写 left，不写 right —— 两个都写的话 CSS 的 .wrap.rev 规则会打架。 */
  let panelPlaced = '';

  function placePanel() {
    if (!ui || !ui.panel) return;
    const p = currentFabXY();
    const vw = window.innerWidth;
    const pw = Math.min(PANEL_W, vw - 16);          // 和 CSS 的 max-width 对得上
    const roomRight = vw - (p.x + FAB_SIZE) - 8;
    const rev = roomRight < pw + UI_GAP;

    let left = rev ? -(pw + UI_GAP) : (FAB_SIZE + UI_GAP);
    left = Math.min(Math.max(left, 8 - p.x), vw - 8 - pw - p.x);
    left = Math.round(left);

    const key = left + '|' + rev;
    if (key === panelPlaced) return;                 // 没变化就不写，省一次样式重算
    panelPlaced = key;
    ui.panel.style.left = left + 'px';
    ui.panel.style.right = 'auto';
    if (ui.wrap.classList.contains('rev') !== rev) ui.wrap.classList.toggle('rev', rev);
  }

  /* 面板纵向怎么摆（按钮被拖到屏幕下半部分 / 窗口很矮时才会碰到）。
     三级兜底，从最舒服的开始试：
       ① 按钮下方放得下 —— 照旧往下展开，什么都不用做；
       ② 下面放不下、上面放得下 —— 上移，让面板**底边对齐按钮底边**（往上长），
          按钮在哪儿面板都跟手，视觉上不会「断开」；
       ③ 上下都不够（窗口特别矮）—— 把面板顶到视口上沿 8px，剩下的高度内部滚动，
          至少六个开关都点得到，不会漏到屏幕外面。
     ⚠ 上限高度一律走 maxHeight + overflow-y（CSS 里已开），不要用 scale 去缩，
       缩了字就看不清了。 */
  function fitPanel() {
    if (!ui || !ui.panel) return;
    const p = currentFabXY();
    const panel = ui.panel;
    panel.style.maxHeight = '';
    panel.style.top = '0px';

    const natural = panel.scrollHeight;                 // 清掉限制后的自然高度
    const roomBelow = window.innerHeight - p.y - 8;
    if (natural <= roomBelow) return;                   // ①

    const up = FAB_SIZE - natural;                      // ② 面板底边对齐按钮底边
    if (p.y + up >= 8) { panel.style.top = up + 'px'; return; }

    panel.style.top = (8 - p.y) + 'px';                 // ③ 顶到视口上沿，内部滚动
    panel.style.maxHeight = Math.max(120, window.innerHeight - 16) + 'px';
  }

  /* 把坐标写进宿主、顺带把面板摆好。
     host 是 shadow 宿主，坐标走 CSS 变量（不是内联 left/top），
     这样「默认值」只有 UI_CSS 里那一处，这边只负责覆盖。
     ⚠ 值没变就不写：这个方法被拖动每帧调、也被 1.2s 的守护定时器调，
       无脑写一遍会让浏览器每帧都重算样式。 */
  let fabApplied = null;   // 上一次真正写下去的位置，用来跳过重复写入

  function applyFabPos() {
    if (!ui || !ui.host) return;
    const p = currentFabXY();
    const same = !!fabApplied && fabApplied.x === p.x && fabApplied.y === p.y;

    if (!same) {
      ui.host.style.setProperty('--bbhr-fab-x', p.x + 'px');
      ui.host.style.setProperty('--bbhr-fab-y', p.y + 'px');
      fabApplied = p;
    }
    placePanel();
    /* 位置变了、面板正开着 → 纵向重算（限高 / 往上翻） */
    if (!same && !ui.panel.hidden) fitPanel();
  }

  /* 图标回到默认左上角。v1.17.1 起唯一入口是设置面板底部的「回到左上角」按钮：
     双击按钮那种隐式手势太容易误触（拖完顺手双击 = 位置被清空）。 */
  function resetFabPos() {
    fabPos = null;
    try { localStorage.removeItem(KEY_FABPOS); } catch (err) {}
    applyFabPos();
  }

  const UI_CSS = `
    /* 宿主的落位：默认在页面左上角、bilibili 顶栏 logo 正下方（v1.16.9 起从「左侧垂直居中」挪上来）。
       **开了竖排操作栏也在原地不动** —— 竖排栏会自己往右让开这一列（见 placeRail 里的 minLeft）。
       v1.17.0 起坐标走 CSS 变量 --bbhr-fab-x / --bbhr-fab-y：
         不拖的时候用上面配置里的 FAB_LEFT / FAB_TOP 兜底（变量没设过就是默认位置），
         拖动时由 JS 往 host 上写这两个变量 —— 写变量的好处是**只改一处**，
         不用同时维护 CSS 和内联 left/top（内联会把 :host 的落位整个盖掉）。
       ⚠ v1.17.0 起面板改成**绝对定位**（下面 .panel 那条），所以它再也不会把宿主撑高、
         也不会把按钮推走 —— v1.16.9 那个 align-items:flex-start 的补丁到此退休。 */
    :host {
      position: fixed;
      left: var(--bbhr-fab-x, ${FAB_LEFT}px);
      top: var(--bbhr-fab-y, ${FAB_TOP}px);
      z-index: ${UI_Z};
      /* ⚠ 必须是 none，只给 .fab / .panel 单独开 auto，原因：
         宿主盒子里除了按钮还框着一大片**透明空区**。
         这里留 auto 的话，鼠标挪进空区仍算「还在 UI 上」，pointerleave 不触发，
         面板就再也关不掉 —— 实测从按钮往下挪 120px 面板就是不关。
         交给 .fab / .panel 各自负责命中之后，命中区就等于它们的真实轮廓。 */
      pointer-events: none;
      /* ⚠ 这里**故意不加 left/top 的过渡**：
         拖动时位置每帧都在变、竖排栏也是每帧跟着播放器走的，
         加了过渡会让它们慢半拍、黏在旧位置上。 */
    }

    /* 显式写死字体 / 颜色 / 行高：shadow root 里虽然不会被外面污染，
       但 :host 本身还是会从页面继承字体和颜色，这里一律断开。
       v1.17.0 起 .wrap 只包按钮（面板绝对定位、不参与布局），
       尺寸就是按钮本身 —— 这样拖动时按钮的落位只由 :host 的 left/top 决定，
       面板开在哪边、多高，都推不动它。 */
    .wrap {
      position: relative;
      width: ${FAB_SIZE}px; height: ${FAB_SIZE}px;
      font: 13px/1.5 system-ui, -apple-system, "Segoe UI", "Microsoft YaHei", sans-serif;
      color: #1b1c1f; text-align: left; letter-spacing: normal;
      /* 只负责布局，不参与命中测试（命中区由 .fab / .panel 自己划）。
         原因见 :host 的 pointer-events 注释。 */
      pointer-events: none;
    }
    .wrap * { box-sizing: border-box; margin: 0; padding: 0; }

    /* 面板翻到按钮左边 —— 按钮被拖到屏幕右边、右边放不下面板时用
       （.rev 由 JS 在 placePanel 里按剩余空间加；left/top 也由 JS 写，
        这里只留「按钮右边那道桥要跟着翻到左侧」这一条，否则鼠标从按钮横着滑到
        面板会「离开再进入」、命中链断掉、面板刚要展开就自己收了）。 */
    .wrap.rev .fab::after { left: auto; right: 100%; }
    .wrap.rev .panel { animation-name: bbhr-pop-rev; }

    /* ---------- 悬浮按钮（浅色） ---------- */
    .fab {
      flex: 0 0 auto; width: 54px; height: 54px;
      display: flex; align-items: center; justify-content: center;
      padding: 0; border: 1px solid rgba(0, 0, 0, .12); border-radius: 50%;
      background: rgba(255, 255, 255, .9);
      box-shadow: 0 4px 14px rgba(0, 0, 0, .18), 0 1px 3px rgba(0, 0, 0, .1);
      -webkit-backdrop-filter: blur(10px) saturate(1.3);
      backdrop-filter: blur(10px) saturate(1.3);
      cursor: grab; opacity: .94;
      transition: transform .18s ease, opacity .18s ease, box-shadow .18s ease, background .18s ease;
      -webkit-user-select: none; user-select: none;
      -webkit-tap-highlight-color: transparent;
      position: relative;         /* 给下面那道 ::after 当定位基准 */
      pointer-events: auto;       /* 从 :host 的 none 里把自己择出来 */
      touch-action: none;         /* 手指拖它的时候别让页面跟着滚 */
    }
    /* 拖动中：抓手光标 + 关掉过渡（位置每帧都在变，带过渡会「黏」在半路上）。
       hover 的放大也一并压掉，不然拖起来按钮会一鼓一鼓的。 */
    .fab.dragging,
    .fab.dragging:hover,
    .fab.dragging:active { cursor: grabbing; opacity: 1; transform: scale(1.04); transition: none; }
    /* 按钮 → 面板之间那道 ${UI_GAP}px 的「桥」。
       空区不再参与命中之后，横着从按钮滑到面板会「离开再进入」一下；
       拿按钮的伪元素把这段补上，命中链就一直是「按钮 → .wrap」，不会闪断。
       它不画任何东西，只是把有效区域从按钮右边再往外延 ${UI_GAP}px。
       （伪元素上的 hover 算在 .fab 头上，所以鼠标在桥上按钮也会微微放大，正常。） */
    .fab::after {
      content: ''; position: absolute; pointer-events: auto;
      left: 100%; top: 0; bottom: 0; width: ${UI_GAP}px;
    }
    .fab:hover { opacity: 1; transform: scale(1.07); background: #fff; box-shadow: 0 8px 22px rgba(0, 0, 0, .24), 0 1px 3px rgba(0, 0, 0, .12); }
    .fab:active { transform: scale(.97); }
    .fab:focus-visible { outline: 2px solid #00aeec; outline-offset: 2px; }
    /* 悬浮按钮图标（32×32 居中留白，适配 54×54 圆形磨砂按钮） */
    .fab img { width: 32px; height: 32px; object-fit: contain; display: block; pointer-events: none; }
    .fab.open { box-shadow: 0 0 0 2px rgba(0, 174, 236, .9), 0 8px 22px rgba(0, 0, 0, .2); }

    /* ---------- 设置面板（浅色） ---------- */
    .panel {
      /* v1.17.0：改成绝对定位，挂在 .wrap（= 按钮）旁边，不参与布局。
         好处是面板开在哪边、多高、有没有限高，都**推不动按钮** ——
         按钮的位置只由 :host 的 left/top 决定，拖动/翻边时不会自己漂。
         left/top 由 JS（placePanel / fitPanel）算好写内联，这两行只是没跑 JS 时的兜底。 */
      position: absolute;
      left: ${FAB_SIZE + UI_GAP}px;
      top: 0;
      width: ${PANEL_W}px;
      /* 窄屏（手机 / 分屏）上面板不许顶出视口 */
      max-width: calc(100vw - 16px);
      /* 面板比视口还高时（按钮被拖到屏幕下半部分、窗口又很矮）由 JS 给 max-height 限高，
         这里开纵向滚动兜住 —— 不然六个开关会直接漏到屏幕外面去点不到。 */
      overflow-y: auto; overflow-x: hidden;
      overscroll-behavior: contain;
      pointer-events: auto;       /* 同样从 :host 的 none 里择出来 */
      border: 1px solid rgba(0, 0, 0, .08); border-radius: 12px;
      background: rgba(255, 255, 255, .95);
      -webkit-backdrop-filter: blur(14px) saturate(1.3);
      backdrop-filter: blur(14px) saturate(1.3);
      box-shadow: 0 10px 30px rgba(0, 0, 0, .16), 0 1px 2px rgba(0, 0, 0, .06);
      animation: bbhr-pop .16s ease;
    }
    .panel[hidden] { display: none; }
    /* 从按钮那一侧展开，方向感更自然 */
    @keyframes bbhr-pop {
      from { opacity: 0; transform: translateX(-6px) scale(.97); }
      to   { opacity: 1; transform: none; }
    }
    /* 面板翻到左边时的同一套动效，位移方向反过来 */
    @keyframes bbhr-pop-rev {
      from { opacity: 0; transform: translateX(6px) scale(.97); }
      to   { opacity: 1; transform: none; }
    }
    @media (prefers-reduced-motion: reduce) {
      .panel { animation: none; }
    }

    /* 头部：左标题块 + 右上角关闭按钮 */
    .hd {
      display: flex; align-items: flex-start; gap: 8px;
      padding: 12px 9px 9px 14px;
      font-size: 13px; font-weight: 600; color: #17181b;
    }
    .hd .hdtxt { flex: 1 1 auto; min-width: 0; }
    .hd small { display: block; margin-top: 3px; font-size: 11px; font-weight: 400; color: #8a9099; }

    /* 关闭按钮：淡灰的 ×，hover 才显出来。
       用 svg 画而不是文字 ×，跨字体不会歪。 */
    .cl {
      flex: 0 0 auto; width: 22px; height: 22px;
      display: flex; align-items: center; justify-content: center;
      padding: 0; border: 0; border-radius: 6px;
      background: transparent; color: #9aa0a9;
      cursor: pointer; transition: background .14s ease, color .14s ease;
      -webkit-tap-highlight-color: transparent;
    }
    .cl:hover { background: rgba(0, 0, 0, .07); color: #1b1c1f; }
    .cl:active { background: rgba(0, 0, 0, .13); }
    .cl:focus-visible { outline: 2px solid #00aeec; outline-offset: 1px; }
    .cl svg { display: block; pointer-events: none; }

    .rows { padding: 2px 6px 6px; }
    .row {
      display: flex; align-items: center; gap: 10px;
      padding: 9px 8px; border-radius: 8px; cursor: pointer;
      transition: background .14s ease;
    }
    .row:hover { background: rgba(0, 0, 0, .05); }
    .row:focus-visible { outline: 2px solid #00aeec; outline-offset: -2px; }
    .row.dim { opacity: .42; }

    .sw {
      flex: 0 0 auto; position: relative;
      width: 38px; height: 21px; border-radius: 999px;
      background: rgba(0, 0, 0, .16);
      transition: background .18s ease;
    }
    .sw::after {
      content: ''; position: absolute; top: 2px; left: 2px;
      width: 17px; height: 17px; border-radius: 50%;
      background: #fff; box-shadow: 0 1px 3px rgba(0, 0, 0, .3);
      transition: transform .18s cubic-bezier(.4, 1.5, .6, 1);
    }
    .row.on .sw { background: linear-gradient(90deg, #00c7be, #007aff); }
    .row.on .sw::after { transform: translateX(17px); }

    .tx { flex: 1 1 auto; min-width: 0; }
    .t { font-size: 13px; color: #1b1c1f; }
    .d { margin-top: 2px; font-size: 11px; color: #8a9099; }

    .keys { flex: 0 0 auto; display: flex; align-items: center; gap: 3px; }
    .keys kbd {
      font: 10px/1 ui-monospace, Consolas, monospace;
      padding: 4px 5px; border-radius: 4px;
      color: #4b5563; background: #f2f3f5;
      border: 1px solid rgba(0, 0, 0, .1); border-bottom-width: 2px;
    }

    .ft {
      padding: 9px 14px 11px; font-size: 11px; line-height: 1.5; color: #8a9099;
      border-top: 1px solid rgba(0, 0, 0, .07);
    }
    /* v1.17.1：图标复位按钮（取代原来的「双击按钮」，避免误触清位置） */
    .ft .rst {
      display: inline-block; margin-top: 8px;
      padding: 5px 9px; border-radius: 6px;
      font: inherit; font-size: 11px; line-height: 1; color: #4b5563;
      background: #f2f3f5; border: 1px solid rgba(0, 0, 0, .1);
      cursor: pointer; -webkit-tap-highlight-color: transparent;
      transition: background .14s ease, color .14s ease;
    }
    .ft .rst:hover { background: #e8eaee; color: #17181b; }
    .ft .rst:active { background: #dfe2e7; }
    .ft .rst:focus-visible { outline: 2px solid #00aeec; outline-offset: 1px; }
  `;

  const UI_ROWS = [
    { k: 'thick', act: toggleThick, name: '进度条加粗', desc: `${PROGRESS_BAR_H}px 半透明彩虹条 + 自定义图标`, key: 'P' },
    { k: 'rail', act: toggleRail, name: '操作栏竖排到左侧', desc: '赞/币/藏/享 + 举报/记笔记/更多 竖排在播放器左边', key: 'R' },
    { k: 'nobanner', act: toggleBanner, name: '隐藏首页轮播', desc: '首屏那个大轮播去掉，右边视频卡自动补满整行', key: 'B' },
    { k: 'on', act: toggleOn, name: '隐藏右侧推荐栏', desc: '收起推荐视频 / UP主卡片 / 广告', key: 'H' },
    { k: 'grow', act: toggleGrow, name: '播放器自适应放大', desc: '按 16:9 占满一屏（需上一项打开）', key: 'G' },
    { k: 'upcard', act: toggleUpCard, name: 'UP主信息卡', desc: '隐藏右栏时移到视频右上角（与标题同行、右齐视频边）', key: 'U' },
    { k: 'cmttag', act: toggleCmtTag, name: '评论区标签', desc: 'UP主 本人评论标「UP主」，楼中楼里层主自己回复标「层主」', key: 'C' },
  ];

  function syncUI() {
    if (!ui) return;
    // 每个开关各自显示自己存的状态，互不代填：
    // 「放大」在右栏没隐藏时不生效，但那也只是「暂不生效」，不是「被关掉了」，
    // 所以开关照原样亮着，只用 dim 变暗提示。
    ui.rows.on.classList.toggle('on', on);
    ui.rows.grow.classList.toggle('on', grow);
    ui.rows.thick.classList.toggle('on', thick);
    ui.rows.rail.classList.toggle('on', rail);
    ui.rows.nobanner.classList.toggle('on', noBanner);
    ui.rows.upcard.classList.toggle('on', upCard);
    ui.rows.cmttag.classList.toggle('on', cmtTag);
    const inList = isListPage();
    ui.rows.on.classList.toggle('dim', inList);
    ui.rows.grow.classList.toggle('dim', !on || inList);
    ui.rows.upcard.classList.toggle('dim', !on || inList);
    for (const def of UI_ROWS) {
      ui.rows[def.k].setAttribute('aria-checked', String(ui.rows[def.k].classList.contains('on')));
    }
  }

  /* byHover 只有悬浮那条路会传 true，其余（点击 / 键盘 / 触摸）都是 undefined，
     兜底的自动关闭据此判断「这次该不该跟着鼠标走」。 */
  function setPanelOpen(open, byHover) {
    if (!ui) return;
    if (open) hoverOpenPanel = byHover === true;
    ui.panel.hidden = !open;
    ui.btn.classList.toggle('open', open);
    /* 先显示再量高度 —— 面板是绝对定位的，得先有布局才能量到自然高度；
       量完再决定「往下展开 / 往上翻 / 限高滚动」。横向翻边也一起在这儿定。 */
    if (open) { placePanel(); fitPanel(); }
  }

  function buildUI() {
    if (ui || !document.body) return;   // document-start 时 body 还没出来

    /* 先把上次拖到的位置读回来，按钮一出现就在原地，不会先闪一下左上角再跳过去。
       存储里有值才覆盖内存里的 fabPos —— 隐私模式下 localStorage 写不进去时，
       SPA 换页重建 UI 至少还能沿用本次会话里拖到的位置。 */
    const savedPos = loadFabPos();
    if (savedPos) fabPos = savedPos;
    fabApplied = null;    // 宿主是新的，坐标得重新写一遍
    panelPlaced = '';     // 面板的横向落位也要重算

    const host = document.createElement('div');
    host.id = UI_ID;
    // 落位 / 层级 / pointer-events 全部交给 UI_CSS 里的 :host。
    // 坐标由 applyFabPos() 写进 CSS 变量 --bbhr-fab-x / --bbhr-fab-y（不是内联 left/top，
    // 内联会把 :host 的默认值整个盖掉，resetRail() 清空时就再也回不来）。

    const root = host.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = UI_CSS;
    root.appendChild(style);

    const wrap = document.createElement('div');
    wrap.className = 'wrap';
    root.appendChild(wrap);

    // ---- 悬浮按钮：图标用 FAB_ICON（简洁小电视设置 SVG）；万一被清空了再退回进度条那张 ----
    const btn = document.createElement('div');
    btn.className = 'fab';
    btn.setAttribute('role', 'button');
    btn.setAttribute('tabindex', '0');
    btn.setAttribute('aria-label', 'B站播放页增强设置');
    btn.title = 'B站播放页增强 · 鼠标移上来打开设置（按住可拖走，双击复位）';
    const fabIcon = FAB_ICON || PROGRESS_ICON;
    if (fabIcon) {
      const img = document.createElement('img');
      img.src = fabIcon;
      img.alt = '';
      btn.appendChild(img);
    } else {
      btn.textContent = 'B';   // 两张图都被清掉时的兜底
    }
    wrap.appendChild(btn);

    // ---- 面板 ----
    const panel = document.createElement('div');
    panel.className = 'panel';
    panel.hidden = true;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'B站播放页增强');
    panel.innerHTML = '<div class="hd">'
                    +   '<div class="hdtxt">B站播放页增强<small>五项各自独立，点一下立即生效</small></div>'
                    +   '<button class="cl" type="button" aria-label="关闭设置面板" title="关闭">'
                    +     '<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">'
                    +       '<path d="M2 2 L10 10 M10 2 L2 10" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" fill="none"/>'
                    +     '</svg>'
                    +   '</button>'
                    + '</div>'
                    + '<div class="rows"></div>'
                    + '<div class="ft">设置会自动记住。快捷键在任何位置都能用。<br>鼠标移开或按 Esc 收起，也可以点右上角关闭。<br>图标可以按住拖到任意位置，松手即记住。'
                    + '<button class="rst" type="button">↺ 图标回到左上角</button></div>';

    const rowsEl = panel.querySelector('.rows');
    const rows = {};
    for (const def of UI_ROWS) {
      const row = document.createElement('div');
      row.className = 'row';
      row.setAttribute('role', 'switch');
      row.setAttribute('tabindex', '0');
      row.title = `快捷键 Shift + ${def.key}`;
      row.innerHTML = '<div class="sw"></div>'
                    + '<div class="tx"><div class="t"></div><div class="d"></div></div>'
                    + `<div class="keys"><kbd>Shift</kbd><kbd>${def.key}</kbd></div>`;
      row.querySelector('.t').textContent = def.name;
      row.querySelector('.d').textContent = def.desc;
      row.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); def.act(); });
      row.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); def.act(); }
      });
      rowsEl.appendChild(row);
      rows[def.k] = row;
    }
    wrap.appendChild(panel);

    // ---- 右上角关闭按钮 ----
    const cl = panel.querySelector('.cl');
    cl.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      /* 关之前先把待执行的悬浮定时器掐掉，否则「刚要展开」的那一下
         会在关掉之后又把面板弹回来。
         关掉之后鼠标若还在面板原来的位置上，那已经在 54px 的按钮之外了，
         不会再触发 pointerenter，所以不会自己弹回 —— 移动鼠标回到按钮上才会重新展开。 */
      clearHoverTimer();
      setPanelOpen(false);
    });
    cl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); clearHoverTimer(); setPanelOpen(false); }
    });

    /* ---- 图标复位按钮（v1.17.1 起代替「双击按钮」） ---- */
    const rst = panel.querySelector('.rst');
    if (rst) {
      rst.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        resetFabPos();
        toast('图标已回到左上角');
      });
    }

    /* ---- 鼠标悬浮展开 ----
       监听挂在 .wrap（按钮 + 面板的整体）上，不挂在按钮上：
       挂按钮的话，鼠标一滑进面板就离开了按钮，面板立刻收起，根本点不到开关。 */
    wrap.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;   // 触摸 / 笔：不吃悬浮，走点击
      if (dragState) return;                   // 正在拖：别在半路上把面板弹出来挡路
      hoverMode = true;
      clearHoverTimer();
      hoverTimer = setTimeout(() => {
        if (dragState) return;                 // 定时器跑起来的时候可能已经开始拖了
        setPanelOpen(true, true);
      }, HOVER_OPEN_MS);
    });
    wrap.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'mouse') return;
      clearHoverTimer();
      hoverTimer = setTimeout(() => setPanelOpen(false), HOVER_CLOSE_MS);
    });
    /* 触屏笔记本这种混合设备：鼠标挪过之后 hoverMode 是 true，
       这时候直接拿手指点按钮，点击会被上面那条「鼠标用户不响应点击」吞掉、面板打不开。
       所以非鼠标的按下事件要把 hoverMode 清掉，让随后的 click 走触摸分支。 */
    wrap.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse') hoverMode = false;
    });

    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      /* 刚拖完的那一下松手也会派发 click：不吞掉的话触屏用户拖完按钮面板就自己开了 */
      if (justDragged) return;
      // 鼠标用户的展开/收起由悬浮负责：这时候再点一下把面板关掉会很反直觉
      // （刚悬浮出来、想点开关却手滑点到按钮上）。键盘和触摸才用点击切换。
      if (hoverMode) return;
      setPanelOpen(panel.hidden);
    });
    btn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); setPanelOpen(panel.hidden); }
    });

    /* ================= 拖动按钮（v1.17.0） =================

       用 pointer 事件 + setPointerCapture：鼠标 / 触屏 / 手写笔一套代码，
       而且捕获之后指针滑出按钮、甚至滑出浏览器窗口，move 事件照样回到按钮上，
       不会出现「拖到一半链断了、按钮卡在半路」。
       ⚠ 拖动和「悬浮开面板」会打架：按下就先掐掉展开定时器；真开始拖了立刻把面板收掉。
         没有这层的话，鼠标压住按钮往外拖的同时面板会在旁边弹出来挡视线。 */

    btn.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;   // 只认左键
      const p = currentFabXY();
      dragState = { id: e.pointerId, sx: e.clientX, sy: e.clientY, bx: p.x, by: p.y, moved: false };
      clearHoverTimer();
      try { btn.setPointerCapture(e.pointerId); } catch (err) { /* 老浏览器没有就算了 */ }
    });

    btn.addEventListener('pointermove', (e) => {
      if (!dragState || e.pointerId !== dragState.id) return;
      const dx = e.clientX - dragState.sx;
      const dy = e.clientY - dragState.sy;
      if (!dragState.moved) {
        /* 阈值 4px：不设的话手一抖就被判成拖动，鼠标用户点按钮会被吃掉（面板打不开）。
           两条轴都要过阈值才算拖，斜着轻轻蹭一下不算。 */
        if (Math.abs(dx) < FAB_DRAG_MIN && Math.abs(dy) < FAB_DRAG_MIN) return;
        dragState.moved = true;
        btn.classList.add('dragging');
        clearHoverTimer();
        setPanelOpen(false);
      }
      fabPos = clampFab(dragState.bx + dx, dragState.by + dy);
      applyFabPos();
    });

    function endDrag(e) {
      if (!dragState || e.pointerId !== dragState.id) return;
      const moved = dragState.moved;
      dragState = null;
      btn.classList.remove('dragging');
      try { btn.releasePointerCapture(e.pointerId); } catch (err) {}
      if (!moved) return;
      /* 拖动过程里不写 localStorage（每帧写一次既浪费又没意义），松手才落盘 */
      try {
        localStorage.setItem(KEY_FABPOS,
          JSON.stringify({ x: Math.round(fabPos.x), y: Math.round(fabPos.y) }));
      } catch (err) {
        /* 无痕模式 / 存储配额满：当场说一声，别让用户以为「拖了白拖」 */
        toast('位置没能写入浏览器存储（无痕模式或空间已满），本次会话内仍有效');
      }
      /* 松手后紧跟着的那个 click 要吞掉（见上面 click 里的 justDragged） */
      justDragged = true;
      setTimeout(() => { justDragged = false; }, 0);
    }
    btn.addEventListener('pointerup', endDrag);
    btn.addEventListener('pointercancel', endDrag);

    /* v1.17.1：**取消「双击按钮复位」**。
       旧的 dblclick 会直接把位置清掉，而 B站 用户习惯「双击打开 / 双击展开」——
       拖完手一抖双击一下，位置就没了，表现就是「我移了但它没保存」。
       复位入口改到设置面板底部那颗明确的「回到左上角」按钮（.rst），不会再误触。 */

    ui = { host, root, wrap, btn, panel, cl, rows };
    syncUI();
    /* ⚠ 挂到 documentElement（<html>）而不是 body —— 这是 v1.16.1 修「左下角
       设置按钮消失」的关键之一。B站 是 SPA，页面加载/切页过程中会**整批重写
       body 的子节点**（包括往末尾追加自己的层），挂在 body 上的宿主节点轻则
       被拔走（靠 1 秒守护重挂，期间按钮闪没）、重则被压到别人新加的层底下。
       挂到 <html> 上，body 怎么重写都碰不到它。 */
    (document.documentElement || document.body).appendChild(host);

    /* 挂上去之后再写坐标（要有 :host 才有意义）。
       放在这儿还有个好处：CSS 里带着默认值兜底，就算这一步没跑到，按钮也在左上角。 */
    applyFabPos();
  }

  // 点面板外收起。用 composedPath 判断，才能在 shadow DOM 下正确识别「点在自己的 UI 上」
  document.addEventListener('click', (e) => {
    if (!ui || ui.panel.hidden) return;
    const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
    if (path.indexOf(ui.host) !== -1 || path.indexOf(ui.wrap) !== -1) return;
    setPanelOpen(false);
  }, true);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && ui && !ui.panel.hidden) setPanelOpen(false);
  }, true);

  /* 窗口尺寸变了：把按钮夹回视口内，并重判面板该往哪边开。
     不加这个的话，窗口从 1920 缩到 1280 时拖到右边的按钮会卡在屏幕外找不回来。
     面板如果正开着，限高也得跟着重算（fitPanel 在 applyFabPos 里做）。 */
  window.addEventListener('resize', () => {
    if (!ui) return;
    /* v1.17.1：**只夹显示位置，绝不回写存储**。
       以前这里会把 clamp 过的坐标 setItem 回去 —— 用户拉一下窗口、开一下 DevTools、
       切全屏再退出，位置就被永久改到「矮窗口的边界」，再把窗口拉大也回不来，
       表现就是「拖了没保存」。现在 currentFabXY() 每次按当前视口现算 clamp，
       fabPos / localStorage 始终保留用户真正拖到的那个点，窗口变大自动回到原位。
       （applyFabPos 内部有「值没变就不写」的缓存，这里不用手动清。） */
    applyFabPos();
  }, { passive: true });

  /* ================= 操作栏竖排到播放器左侧 =================

     为什么节点不搬家、为什么 position:fixed 在这里是安全的，都写在文件上方 CSS 第 7 节。
     这一节只干一件事：每帧算出竖排栏该在的坐标，写进 B站操作栏的内联样式。

     几何规则（全部以「播放器左边缘」为锚，所以三种状态下都对得上）：
       竖排栏.right = 播放器.left − RAIL_GAP
       但左边这一列的最左端是「设置按钮」的地盘，竖排栏不许压上去：
       left 的下限 = 按钮那一列的右边缘 + FAB_GAP。
       窄窗口里播放器左边挤不出空隙时，竖排栏就宁可往右压一点（盖住画面左边一条），
       也绝不去挤按钮 —— 按钮固定在页面左上角（top 定值锚定），位置永远不动。
       垂直方向：在播放器范围内居中，再用视口上下各留 RAIL_MIN_X 夹一下
       播放器几乎滚出视口时整条隐藏，不然会孤零零挂在屏幕边上 */

  const RAIL_BAR_ID = 'arc_toolbar_report';
  /* 设置面板展开后的高度参考（六个开关 + 头部 ≈ 500~530px）。
     v1.17.0 起面板是绝对定位的，往下放不下会自动往上翻 / 限高滚动（见 fitPanel），
     所以这个值只是**参考**，代码里不再依赖它。（本常量现已无引用，保留作参考。） */
  const FAB_PANEL_RESERVE = 350;
  const RAIL_EMPTY_ATTR = 'data-bbhr-empty';   // 空壳按钮的标记（CSS 靠它整条隐藏）
  /* 收起竖排栏时把 top 推到这个值 —— 视口外，矩形彻底出界（见 nudgeSiteScroll 注释） */
  const RAIL_OFFSCREEN_TOP = -9999;

  function railBar() {
    return document.getElementById(RAIL_BAR_ID);
  }

  /* ============ 催 B站 重判一次「视频还在不在屏幕上」 ============

     背景（2026-09-28 用户报「界面拉到评论区，画中画没了，原先是有的」）：

     B站 判断视频有没有滚出屏幕时，**把这条操作栏（#arc_toolbar_report）的矩形也算进去了**。
     而 rail 模式下它是 position:fixed + JS 每帧写 top:160 —— 矩形永远停在视口里，
     于是 B站 永远认为视频还在，data-screen 一直卡在 web，右下角那个小窗（320×180）
     永远不出现。原来的收起只写了 visibility:hidden：矩形一点没动，所以照样挡着小窗。

     修法见 placeRail：收起时把 top 推到视口外（矩形跟着出界），visibility 顺手遮一下。

     ⚠ 光改矩形还不够 —— B站 **只在 scroll 事件里**重新判定：
       实测把工具栏挪出视口之后静等 6 秒，data-screen 一动不动；
       再轻轻抖一下滚动，立刻变成 mini。
       所以「收起 / 展开」这两个状态切换一发生就得补一发合成 scroll 催它。
       （合成事件对 window 上的 scroll 监听有效。document 上也补一发，因为有的代码
         挂在 document 上；一次状态切换最多发一次，不会持续骚扰页面。）
       ⚠ 事件是**同步**派发的，B站 的处理函数当场量矩形 —— 所以发之前必须先把
         坐标写完。收起那侧顺序天然是对的（先写 top 再发）；展开那侧则是先把
         left/top 算出来写好，再在函数末尾发（见 placeRail）。 */
  function nudgeSiteScroll() {
    try {
      window.dispatchEvent(new Event('scroll'));
      document.dispatchEvent(new Event('scroll'));
    } catch (err) { /* 极老的浏览器没有 Event 构造器，就当没这回事 */ }
  }

  /* 收拾「空壳」按钮。
     B站按登录态 / 浏览器能力决定 稿件举报、记笔记 要不要渲染：
     不渲染时不是把节点删掉，而是留一个空壳（比如 .video-note 还在，但里面的
     .video-note-inner 被 display:none，于是一个图标都没有）。
     竖排成一条之后这些空壳就是一块块很显眼的空白，所以在这里标出来让 CSS 收掉。

     ⚠ 找图标时必须把弹层里的排除掉 —— .video-tool-more 底下就塞着
       记笔记/用手机看/稍后再看 三个菜单项的图标，它们平时是 0 宽，
       不加排除会把好好的「更多」按钮也判成空壳。 */
  function tidyRailItems(bar) {
    const items = bar.querySelectorAll(
        ':scope > .video-toolbar-left > .video-toolbar-left-main > .toolbar-left-item-wrap, '
      + ':scope > .video-toolbar-right > .video-toolbar-right-item');
    for (const it of items) {
      const icons = [...it.querySelectorAll('.video-toolbar-item-icon')]
        .filter((s) => !s.closest('.van-popover'));
      const empty = !icons.length || icons[0].getBoundingClientRect().width < 1;
      const marked = it.getAttribute(RAIL_EMPTY_ATTR) === '1';
      if (empty === marked) continue;
      // 只在真的变了才写，避免每帧都去动 B站的节点
      if (empty) it.setAttribute(RAIL_EMPTY_ATTR, '1');
      else it.removeAttribute(RAIL_EMPTY_ATTR);
    }
  }

  function clearRailEmpty() {
    const bar = railBar();
    if (!bar) return;
    for (const el of bar.querySelectorAll('[' + RAIL_EMPTY_ATTR + ']')) el.removeAttribute(RAIL_EMPTY_ATTR);
  }

  /* 把写给 B站节点的内联样式全部撤掉，操作栏就回到「播放器下方一整行」的原生状态。
     关了开关却不擦干净的话，那条栏会一直留着 fixed 定位飘在左边。 */
  function resetRail() {
    const bar = railBar();
    if (bar && railStyled) {
      bar.style.left = '';
      bar.style.top = '';
      bar.style.visibility = '';
    }
    railStyled = false;
    railSeenL = -1;
    railSeenT = -1;
    railSeenV = '';
    clearRailEmpty();
    clearFabInlinePos();
  }

  /* 设置按钮不再跟着竖排栏跑了 —— 它的位置由 CSS 变量（--bbhr-fab-x / --bbhr-fab-y）决定，
     没拖过就用 UI_CSS 里的默认左上角。
     这里只负责把**内联 left/top** 擦掉，让那套落位说了算；
     主要是兼容从旧版本（按钮会被挪到栏下方）升上来的页面，不留残影。
     ⚠ 别顺手 style.cssText = ''，那会把拖动的坐标变量一起清掉。 */
  function clearFabInlinePos() {
    if (!ui || !ui.host) return;
    if (ui.host.style.left) ui.host.style.left = '';
    if (ui.host.style.top) ui.host.style.top = '';
  }

  function placeRail() {
    const bar = railBar();
    const player = document.querySelector('#bilibili-player') || document.querySelector('#playerWrap');

    /* SPA 换页时操作栏会被整批重建，中间有几百毫秒两头都找不到。
       找不到就什么都不做：新节点一长出来，下一帧自然会重新贴上。
       按钮不受影响（它的位置跟竖排栏无关）。 */
    if (!bar || !player) return;

    const bw = bar.offsetWidth;
    const bh = bar.offsetHeight;
    if (!bw || !bh) return;          // 还在排版的中间态，等下一帧

    const vh = window.innerHeight;
    const pr = player.getBoundingClientRect();

    /* 小窗状态：B站 把播放器收成右下角那块 320×180 时，.bpx-player-container
       的 data-screen 变成 mini。
       ⚠ 注意换成小窗**不会挪动 #bilibili-player**（那是外层的大框，探针实测它的
         矩形一直待在页面原位），缩小的只是里面的容器。所以「视频还在不在屏幕上」
         照旧可以用 #bilibili-player 的矩形判断，不必为小窗单开一条分支 ——
         事实上也不能：见下面「收起 / 展开」那段注释，单开分支会把回程堵死。 */
    const pc = document.querySelector('.bpx-player-container');
    const miniOn = !!pc && pc.getAttribute('data-screen') === 'mini';

    let needNudge = false;

    /* 播放器露出来的部分太少就收起整条栏。
       阈值取「栏高的六成」和 150px 里更小的那个 —— 窗口很矮时栏本身就不高。
       ⚠ 收起/展开只看**播放器**的矩形，绝不看 data-screen 是不是 mini ——
         B站 判定「视频在不在屏幕上」时把这条操作栏的矩形也算进去了（探针实测）：
         栏在视口里 → 认为视频还在 → 不进小窗；栏离开视口 → 才进小窗。
         于是一旦写成「是 mini 就收起」，回程就没了：栏收起 → B站 认为视频不在屏幕上
         → 永远停在 mini → 栏永远不展开（实测滚回顶部也切不回来，死锁）。
         正确做法就是让栏的进出跟着播放器走：播放器走了栏走、播放器回来栏回来，
         两个方向的判定都用同一份矩形说话。 */
    const visible = Math.min(pr.bottom, vh) - Math.max(pr.top, 0);
    if (visible < Math.min(bh * 0.6, 150)) {
      if (railSeenV !== 'hidden') {
        /* 收起要「人走开」，不能只「闭上眼」——只写 visibility 的话矩形还停在视口里，
           B站 会一直认为视频还在，小窗永远不出现。见 nudgeSiteScroll 上方的长注释。 */
        bar.style.top = RAIL_OFFSCREEN_TOP + 'px';
        bar.style.visibility = 'hidden';
        railSeenT = RAIL_OFFSCREEN_TOP;
        railSeenV = 'hidden';
        railStyled = true;
        needNudge = true;      // 视频和操作栏都出去了：催 B站 把播放器收成小窗
      }
      if (needNudge) nudgeSiteScroll();   // 坐标已经写完了，这里可以直接发
      return;
    }
    if (railSeenV !== 'shown') {
      bar.style.visibility = '';
      railSeenV = 'shown';
      railSeenL = -1;               // 收起时 top 被推到了视口外，位置要整组重算
      railSeenT = -1;
      /* 播放器回到屏幕上，但 B站 可能还停在小窗里 —— 它上一次判定看到的是
         「操作栏已经出视口」，所以得等我们这一侧先展开、矩形回到视口，
         再催它重判一次，它才会把小窗收回去。
         ⚠ 这一发不能在这儿发：合成事件是**同步**派发的，B站 的处理函数会当场
           量矩形，而 left/top 要到下面几行才写 —— 先发事件等于让它量到 -9999，
           白催。所以只记个记号，放到写完坐标之后再发。 */
      needNudge = miniOn;
    }

    let top = Math.round(pr.top + (pr.height - bh) / 2);
    const maxTop = vh - bh - RAIL_MIN_X;
    if (top > maxTop) top = maxTop;
    if (top < RAIL_MIN_X) top = RAIL_MIN_X;

    /* 竖排栏往左压的下限 = 「设置按钮」那一列的右边缘 + FAB_GAP。
       v1.17.0 按钮能被拖走了，这里跟着改成按**按钮当前坐标**算：
         · 横向用 fabBox() 的坐标，**别去量它的 rect** —— hover 时的 scale(1.07) 会让宽高抖动；
         · 只有「按钮和竖排栏在竖直方向真的重叠」时才需要让开。按钮被拖到页面顶部/
           底部、跟竖排栏错开了，就不该再白白把栏往右挤一段。 */
    const fb = fabBox();
    const vOverlap = !(fb.top + fb.size <= top || fb.top >= top + bh);
    const minLeft = vOverlap ? Math.max(RAIL_MIN_X, fb.left + fb.size + FAB_GAP) : RAIL_MIN_X;

    let left = Math.round(pr.left - bw - RAIL_GAP);
    if (left < minLeft) left = minLeft;

    // 只在真的变了才写：每帧无脑写一遍会让浏览器每帧都重算一次样式
    if (left !== railSeenL) { bar.style.left = left + 'px'; railSeenL = left; railStyled = true; }
    if (top !== railSeenT) { bar.style.top = top + 'px'; railSeenT = top; railStyled = true; }

    /* 展开这一侧的 nudge 放这儿 —— 必须等 left/top 都写完了再发，
       否则 B站 当场量到的还是 -9999（见上面 show 分支的注释）。 */
    if (needNudge) nudgeSiteScroll();

    /* 收拾空壳按钮。节流到 400ms 一次 —— 每帧都查一遍太浪费，
       而且它一改就会让整条栏重新排版（高度变了要重新居中）。 */
    const now = Date.now();
    if (now >= railTidyNext) {
      railTidyNext = now + 400;
      tidyRailItems(bar);
    }
  }

  /* ⚠ railRaf / railTimer 已在文件上方声明过（apply() 第一次被调用之前） */
  function railTick() {
    railRaf = 0;
    /* 兜一层 try：万一这里抛了异常，rAF 链就断在这儿、再也不会重新排下一帧，
       整条竖排栏会冻在上一帧的位置（而且一点提示都没有）。
       异常存起来给 __bbhrRail() 看，循环本身照常续上。 */
    try { placeRail(); } catch (err) { railLastError = String((err && err.message) || err); }
    if (rail) railRaf = requestAnimationFrame(railTick);
  }

  /* 开关一变就调它：开了起循环，关了停循环再把痕迹擦干净。

     为什么 rAF 和定时器**两个都要**：
       rAF 负责顺滑（跟着播放器一帧一帧走，滚动时不会掉队）；
       但它并不保证一定会被调度 —— 实测就遇到过 rAF 句柄发出去了、回调一直不来的情况
       （后台标签页、某些 headless / 显卡降级场景都会这样）。
       只靠 rAF 的话竖排栏会一直待在 CSS 的兜底坐标上、位置也不跟着播放器走，
       而且没有任何报错，非常难查。
       所以再挂一个 200ms 的定时器兜底：rAF 正常时它只是重复算一遍（很便宜），
       rAF 不工作时它就是唯一的那根线，至少保证能贴上去。 */
  function ensureRailLoop() {
    if (rail) {
      if (!railTimer) {
        // 给首次排版留点时间：刚上来就量图标尺寸的话，
        // 很可能把「还没排完」当成「0 宽的空壳」，按钮会闪一下再回来
        railTidyNext = Date.now() + 700;
        railTimer = setInterval(() => { try { placeRail(); } catch (err) { railLastError = String((err && err.message) || err); } }, 200);
      }
      if (!railRaf) railRaf = requestAnimationFrame(railTick);
    } else {
      if (railRaf) { cancelAnimationFrame(railRaf); railRaf = 0; }
      if (railTimer) { clearInterval(railTimer); railTimer = 0; }
      resetRail();
    }
  }

  /* 自检口子：控制台敲 __bbhrRail() 就能看到竖排栏的内部状态与最后一条异常，
     排查「怎么没贴上去 / 栏怎么被挤到别处」时不用靠猜。只读，不改任何东西。 */
  window.__bbhrRail = () => ({
    on: rail,
    styled: railStyled,
    /* 竖排栏往左能压到哪儿（= 按钮那一列右边 + FAB_GAP；两者竖直不重叠时就是 RAIL_MIN_X）。
       栏的 left 永远 ≥ 这个值，拿它和 bar.rect.x 一比就知道有没有挤到按钮。 */
    minLeft: (() => {
      const b = railBar();
      const bb = b ? b.getBoundingClientRect() : null;
      const fb = fabBox();
      const vOverlap = !bb || !(fb.top + fb.size <= bb.top || fb.top >= bb.bottom);
      return vOverlap ? Math.max(RAIL_MIN_X, fb.left + fb.size + FAB_GAP) : RAIL_MIN_X;
    })(),
    /* 按钮当前坐标来自 fabPos（拖过就是拖到的位置），hostInline 是真正写进 CSS 变量的值 */
    fabPos: fabPos ? { x: fabPos.x, y: fabPos.y } : null,
    dragging: !!dragState,
    fab: (() => {
      if (!ui || !ui.host || !ui.host.shadowRoot) return null;
      const f = ui.host.shadowRoot.querySelector('.fab');
      if (!f) return null;
      const q = f.getBoundingClientRect();
      return { left: Math.round(q.left), top: Math.round(q.top),
               centerY: Math.round(q.top + q.height / 2),
               hostVar: { x: ui.host.style.getPropertyValue('--bbhr-fab-x'),
                          y: ui.host.style.getPropertyValue('--bbhr-fab-y') },
               flipped: !!ui.wrap && ui.wrap.classList.contains('rev') };
    })(),
    raf: railRaf,
    timer: !!railTimer,
    seen: { l: railSeenL, t: railSeenT, v: railSeenV },
    lastError: railLastError,
    bar: (() => {
      const b = railBar();
      if (!b) return null;
      const q = b.getBoundingClientRect();
      return {
        rect: { x: Math.round(q.x), y: Math.round(q.y), w: Math.round(q.width), h: Math.round(q.height) },
        inline: { left: b.style.left, top: b.style.top, vis: b.style.visibility },
      };
    })(),
  });

  /* ================= 兜底：指针真的走开了就关 =================

     正常路径是 wrap 上的 pointerleave，但它不是万无一失的：
     页面上任何一层只要在**捕获阶段**调一次 stopPropagation，事件就传不到我们这儿，
     面板会一直挂在屏幕上不走。B站这种全局监听一堆的站点，值得防一手。

     所以再补一层纯几何的判断：用 document 上的 pointermove 记下指针位置
     （passive + capture，不改页面行为），每 150ms 和 wrap 的矩形比一次，
     连续落在外面超过 350ms 就收。350 > 上面 260ms 的宽限期，
     所以正常路径永远先动手，这层只在它失效时兜底。

     ⚠ 只在 hoverMode 下生效：键盘打开的面板旁边根本没有鼠标，
       不加这个判断的话，键盘用户刚按回车打开就会被这层立刻关掉。 */
  let lastPtr = null;
  let outsideSince = 0;

  /* 指针是不是还压在我们的 UI 上。
     ⚠ 不能拿 ui.wrap 的矩形来判 —— .wrap 是 flex 容器，盒子里除了按钮还框着
     「按钮上方/下方、面板下方」那一大片透明空区，鼠标挪进空区会被误判成
     「还在里面」，这层兜底就跟着一起失效（和 :host 的 pointer-events 是同一个坑的两面）。
     所以逐块判：按钮 ∪ 面板 ∪ 按钮右边那道 ${UI_GAP}px 的桥。 */
  function pointerOverUI(x, y) {
    if (!ui) return false;
    const inRect = (q) => !!q && q.width > 0 && q.height > 0
      && x >= q.left && x <= q.right && y >= q.top && y <= q.bottom;
    const btn = ui.btn ? ui.btn.getBoundingClientRect() : null;
    if (inRect(btn)) return true;
    /* 桥的位置和 CSS 里 .fab::after 一致：按钮旁边 ${UI_GAP}px、上下与按钮齐平。
       面板翻到左边时（.wrap.rev）桥也在左边 —— 这里必须跟着翻，
       否则拖到右半屏之后这层兜底会把「正在按钮和面板之间移动」误判成「已经离开」，
       面板刚开就被关掉。 */
    const rev = !!ui.wrap && ui.wrap.classList.contains('rev');
    if (btn && y >= btn.top && y <= btn.bottom) {
      if (rev ? (x < btn.left && x >= btn.left - UI_GAP)
              : (x > btn.right && x <= btn.right + UI_GAP)) return true;
    }
    if (ui.panel && !ui.panel.hidden && inRect(ui.panel.getBoundingClientRect())) return true;
    return false;
  }

  document.addEventListener('pointermove', (e) => {
    lastPtr = { x: e.clientX, y: e.clientY };
  }, { passive: true, capture: true });

  setInterval(() => {
    if (!ui || ui.panel.hidden || !hoverMode || !hoverOpenPanel || !lastPtr) { outsideSince = 0; return; }
    const inside = pointerOverUI(lastPtr.x, lastPtr.y);
    if (inside) { outsideSince = 0; return; }
    if (!outsideSince) { outsideSince = Date.now(); return; }
    if (Date.now() - outsideSince > 350) {
      outsideSince = 0;
      clearHoverTimer();
      setPanelOpen(false);
    }
  }, 150);

  if (document.body) buildUI();
  else document.addEventListener('DOMContentLoaded', buildUI);

  // 守护：B站是 SPA，切页/重建 DOM 时 body 里的节点会整批换掉，UI 得能自己回来。
  setInterval(() => {
    if (!ui || !ui.host.isConnected) {
      ui = null;
      buildUI();
      return;
    }
    /* 位置每 1.2 秒对一次：拖过的话以 draggable 存下来的坐标为唯一真相
       （防止某些页面/扩展篡改宿主的内联样式，把按钮带跑偏）。 */
    applyFabPos();
    /* 面板在哪些页面露出来：
         · 播放页 —— 隐藏右栏 / 放大 / 进度条 / 操作栏竖排 都在这儿用得上；
         · 首页   —— 「首页轮播」这一项用得上（其它四项在首页没东西可作用）。
       其余页面（动态、频道、番剧索引…）没有可调的东西，藏起来不碍事。 */
    const isVideoPage = location.pathname.indexOf('/video/') === 0
                     || !!document.querySelector('#bilibili-player, .bpx-player-container');
    const isHomePage = location.pathname === '/' || location.pathname === '/index.html';
    ui.host.style.display = (isVideoPage || isHomePage) ? '' : 'none';
  }, 1200);

  /* ===== 首次 apply()：必须放在所有顶层 const/let 初始化之后同步调用 =====
     apply() 的函数体里会用到 RAINBOW_TARGETS（syncRainbow 用）、upCard /
     upCardBound（ensureUpCard 用）等声明在本文件更靠后位置的变量；
     把调用放到这里（文件末尾），它们全部已初始化，不会再踩「暂时性死区」。
     document-start 时 html 节点若还没出生（极早注入的环境），返回 false，
     就 10ms 一轮等它出现。 */
  if (!apply()) {
    const timer = setInterval(() => { if (apply()) clearInterval(timer); }, 10);
  }
})();

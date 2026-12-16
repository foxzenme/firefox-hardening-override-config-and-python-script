/*
 * ===================================================================================
 * user-overrides.js - 个人Firefox配置覆盖文件 (维护版)
 * ===================================================================================
 * 用途：作为 Betterfox / Arkenfox 的个人覆盖层，优先保留个人功能体验。
 * 宗旨：在尽量加强隐私的基础上，允许广告与遥测数据支持 Mozilla。
 * 请将此文件与 firefox_config.py 放在同一 Firefox 配置目录中使用。
 *
 * 创建日期：2025年8月1日
 * 修复日期：2025年8月4日 (Gemini最终修复版)
 * Codex维护：2026年5月8日
 * 本次维护：改名为脚本可识别的 user-overrides.js，清理重复项，移除不适合手写的 Firefox 自维护项。
 * 基于：Betterfox v140 + 个人优化分析 + 广告显示修复
 
2026年12月15日 Gemini 要求公开 Python 自动化脚本，Claude 再次审核覆盖项和 Python 自动化脚本，对2者修改
## Firefox 隐私加固配置

包含两个文件：`firefox_config.py`（下载并合并配置）和 `user-overrides.js`（我的个人覆盖项）。可基于 Betterfox 或 Arkenfox。

### 用之前请知道
这是个人取舍，【不是】“最强隐私”配置。
- **扩展自动更新已关闭。** 我选择延迟更新以避开新版本问题，但安全修复也会延迟，请定期到 about:addons 手动更新。
- **浏览器自动更新：** 配置里设了关闭，是否生效请在 Firefox 设置中确认。同样建议及时手动更新。
- **保留了遥测、广告和赞助内容**，新标签页和搜索地区设为 US。
- **下载检查**可能向 Google 发送文件名、来源、大小和哈希。
- **WebRTC 已禁用**，网页视频会议和语音通话不可用。
- **开启了 RFP 和 Letterboxing**，时区、窗口尺寸等表现会改变，部分网站可能异常。
- **关闭了企业根证书信任并强制证书固定**，公司代理或杀毒软件扫描 HTTPS 时可能打不开网页。
- **保留浏览历史、会话和已保存密码**，关闭浏览器时不清除。

### 使用方法
需要 Python 3.8+。先用全新的测试 profile 尝试。
1. 在 about:profiles 找到 profile 目录，放入两个文件。
2. 完全关闭 Firefox，运行 `python firefox_config.py`。
3. 选择配置源，检查将重置的项目，确认后输入 y。
4. 启动 Firefox，在 about:config 搜索 `_user.js.manager.loaded` 核对时间。
5. 按 Ctrl+Shift+J 检查解析错误。出现时间标记不代表没有错误。

脚本会覆盖现有 user.js（先备份）。手写过配置的人，请先把内容移到 user-overrides.js。
恢复方法：关闭 Firefox，把 `.backup.时间戳` 文件改回原名；原先没有 user.js 的，删除新生成的那个。
*/

/****************************************************************************
 * 第一节：核心安全设置修改
 * 这些是对Betterfox原有安全设置的重要修正
 ****************************************************************************/

// --- 连接安全强化 ---
//user_pref("network.cookie.cookieBehavior", 4); 修改：开启"全面Cookie保护"替代原来的严格模式 2026-07-04Claude修改为删除，因为一个完全没装 Arkenfox、什么都没改的原生 Firefox,现在默认的 network.cookie.cookieBehavior 就已经是 5 了,不需要手动改
user_pref("security.enterprise_roots.enabled", false); // 新增：防止自动信任企业根证书
user_pref("security.cert_pinning.enforcement_level", 2); // 新增：强制执行公钥固定
user_pref("dom.security.https_first", true); // 新增：开启HTTPS-First模式
user_pref("dom.security.https_only_mode", true); // 新增：更严格的HTTPS强制模式

// --- ECH / DoH Configuration (Intelligent Fallback Mode) ---
user_pref("network.trr.mode", 2); // 🔧 核心修正：设置为2，优先使用DoH，失败则回退到原生DNS
user_pref("network.dns.echconfig.enabled", true); // 在DoH可用时，尝试启用ECH

// --- 2026-07-04 Claude改进关于安全浏览、第三方安全检测数据流向审查 ---
user_pref("browser.safebrowsing.downloads.remote.enabled", true); // 个人选择：部分下载文件会向 Google 发送文件名、来源、大小和哈希，用于恶意软件检测；见第九节
user_pref("browser.safebrowsing.malware.enabled", true);  // 显式声明：保留恶意软件本地列表比对（本地库匹配，不联网查询单个URL）
user_pref("browser.safebrowsing.phishing.enabled", true); // 显式声明：保留钓鱼网站本地列表比对（同上，风险远低于remote check）

/****************************************************************************
 * 第二节：浏览器与扩展更新控制
 * 个人偏好：手动控制更新时机，但保持更新检查
 ****************************************************************************/

user_pref("app.update.auto", false); // 新增：关闭Firefox自动安装更新
user_pref("extensions.update.autoUpdateDefault", false); // 个人选择：扩展延迟、手动更新。风险：uBlock Origin 等的安全修复不会自动安装，请定期到 about:addons 检查更新；不接受请删除本行
user_pref("extensions.update.enabled", true); // 新增：保持扩展更新检查

/****************************************************************************
 * 第三节：最小化遥测方案修正
 * 修正Betterfox的遥测设置，同时保留账号同步功能
 ****************************************************************************/

// --- 关键：启用广告系统必需的数据上报 ---
user_pref("datareporting.healthreport.uploadEnabled", true); // 🔧 核心修正：必须开启才能获取广告内容
user_pref("datareporting.policy.dataSubmissionEnabled", true); // 🔧 核心修正：数据提交总开关
user_pref("toolkit.telemetry.unified", true); // 新增：统一遥测开关

// --- Firefox同步服务 ---
user_pref("identity.fxaccounts.enabled", true); // 新增：开启Firefox账号功能
user_pref("services.sync.engine.bookmarks", true); // 新增：允许书签同步
user_pref("services.sync.engine.history", true); // 新增：允许历史同步
user_pref("services.sync.engine.passwords", true); // 新增：允许密码同步
user_pref("services.sync.engine.prefs", true); // 新增：允许设置同步
user_pref("services.sync.engine.tabs", true); // 新增：允许标签页同步
user_pref("services.sync.engine.addons", true); // 新增：允许扩展同步
user_pref("signon.rememberSignons", true); // 修改：开启密码管理器（原配置可能限制了此功能）

// --- 2026-07-04 Claude修改崩溃报告（同属Mozilla数据上报范畴） ---
user_pref("toolkit.crashreporter.enabled", true); // 新增：明确表态，与遥测宗旨保持一致，为开启（原为未声明状态）

/****************************************************************************
 * 第四节：历史记录与会话恢复
 * 个人偏好：完整保留浏览历史和会话恢复功能
 ****************************************************************************/

// --- 历史记录保存 ---
user_pref("places.history.enabled", true); // 新增：确保历史记录开启
user_pref("privacy.history.custom", false); // 修改：从true改为false，使用标准历史策略
user_pref("privacy.clearOnShutdown.enabled", false); // 修改：禁用关闭时清除历史
user_pref("privacy.clearOnShutdown.offlineApps", false); // 新增：不要清除离线应用数据
user_pref("privacy.clearOnShutdown.siteSettings", false); // 新增：不要清除站点设置
user_pref("privacy.sanitize.sanitizeOnShutdown", false); // 新增：关闭时不要清理
user_pref("browser.privateBrowse.autostart", false); // 新增：防止自动启动隐私模式

// --- 主页与新标签页设置 ---
user_pref("browser.startup.homepage", "about:home"); // 新增：设置默认主页
user_pref("browser.newtabpage.enabled", true); // 新增：开启新标签页

// --- 会话恢复 ---
user_pref("browser.startup.page", 3); // 新增：启动时恢复上次会话
user_pref("browser.sessionstore.enabled", true); // 新增：开启会话存储
user_pref("browser.sessionstore.resume_from_crash", true); // 新增：崩溃后恢复会话
user_pref("browser.sessionstore.max_tabs_undo", 25); // 新增：可恢复的关闭标签数量
user_pref("browser.sessionstore.max_windows_undo", 10); // 新增：可恢复的关闭窗口数量

/****************************************************************************
 * 第五节：广告与建议内容（个人偏好）
 * 选择允许广告和赞助内容，支持服务提供商
 * 🔧 重要修复：确保设置持久化且无冲突
 ****************************************************************************/

// --- 基础搜索与建议设置 ---
user_pref("browser.formfill.enable", true); // 修改：从false改为true，开启表单自动填充
user_pref("browser.search.suggest.enabled", true); // 修改：从false改为true，开启搜索建议
user_pref("browser.urlbar.suggest.searches", true); // 新增：地址栏显示搜索建议
user_pref("browser.urlbar.suggest.topsites", true); // 新增：地址栏建议热门站点
user_pref("browser.urlbar.suggest.engines", true); // 新增：地址栏显示搜索引擎建议

// --- Firefox建议与赞助内容 ---
user_pref("browser.urlbar.quicksuggest.enabled", true); // 修改：从false改为true，开启Firefox建议
user_pref("browser.urlbar.quicksuggest.sponsored", true); // 新增：允许赞助建议
user_pref("browser.urlbar.quicksuggest.nonsponsored", true); // 新增：允许非赞助建议

// --- 新标签页核心设置（去重且优化） ---
user_pref("browser.newtabpage.activity-stream.enabled", true); // [核心] 确保新标签页的"活动流"功能总开关是开启的
user_pref("browser.newtabpage.activity-stream.feeds.telemetry", true); // 🔧 关键修正1：改为true以获取Mozilla赞助内容
user_pref("browser.newtabpage.activity-stream.feeds.discoverystream", true); // [核心] 开启"发现流"服务，这是获取所有Mozilla推荐和赞助内容的必要前提
user_pref("browser.newtabpage.activity-stream.feeds.discoverystreamfeed", true); // [核心] 发现流数据源

// --- 赞助内容显示设置 ---
user_pref("browser.newtabpage.activity-stream.showSponsored", true); // [广告] 允许在新标签页上显示赞助商的故事
user_pref("browser.newtabpage.activity-stream.showSponsoredTopSites", true); // [广告] 允许在新标签页的"热门站点"区域显示赞助商网站
user_pref("browser.newtabpage.activity-stream.discoverystream.show_spocs", true); // [广告] 允许"发现流"显示赞助内容（spocs = sponsored content）

// --- 内容区域开关 ---
user_pref("browser.newtabpage.activity-stream.feeds.section.topstories", true); // [开关] 开启"头条"区域
user_pref("browser.newtabpage.activity-stream.feeds.topsites", true); // [开关] 开启"热门站点"区域
user_pref("browser.newtabpage.activity-stream.feeds.system.topstories", true); // [系统级] 系统级头条开关
user_pref("browser.newtabpage.activity-stream.feeds.system.topsites", true); // [系统级] 系统级热门站点开关

// --- 功能推荐设置 ---
user_pref("browser.newtabpage.activity-stream.asrouter.userprefs.cfr.features", true); // [建议] 开启上下文功能推荐


// --- 防止设置被重置的保护机制 ---
user_pref("browser.newtabpage.activity-stream.default.sites", ""); // 避免默认站点覆盖
user_pref("browser.newtabpage.activity-stream.improvesearch.topSiteSearchShortcuts", true); // 搜索快捷方式
user_pref("browser.newtabpage.activity-stream.migrationExpired", true); // 防止迁移重置
user_pref("browser.newtabpage.activity-stream.prerender", true); // 预渲染设置
user_pref("browser.newtabpage.activity-stream.debug", false); // 关闭调试模式
user_pref("browser.newtabpage.activity-stream.filterAdult", true); // 内容过滤
user_pref("browser.newtabpage.activity-stream.feeds.places", true); // Places数据库集成

/****************************************************************************
 * 第六节：隐私与防指纹追踪设置
 * 🔧 重要修复：平衡隐私保护与广告功能
 ****************************************************************************/

// --- 防指纹追踪（根据用户验证恢复） ---
user_pref("privacy.resistFingerprinting", true); // 🔧 恢复：用户验证此设置不影响广告显示
user_pref("privacy.resistFingerprinting.letterboxing", true); // 恢复：开启信箱模式
user_pref("privacy.resistFingerprinting.block_mozAddonManager", true); // 保持：阻止扩展检测

// --- 现代隐私保护 ---
user_pref("privacy.partition.network_state", true); // 新增：网络状态分区
user_pref("beacon.enabled", true); // 🔧 关键修正2：改为true以支持Mozilla内容统计
user_pref("privacy.query_stripping.enabled", true); // 新增：移除URL追踪参数

// --- 地区与语言设置（修复冲突） ---
user_pref("intl.locale.requested", "zh-CN"); // 🔧 修复：保持中文界面
user_pref("browser.search.region", "US"); // 🔧 修复：强制设定搜索区域为美国，获取更多赞助内容
user_pref("intl.accept_languages", "zh-CN, zh, zh-TW, zh-HK, en-US, en"); // 新增：语言优先级，中文优先但包含英文；2026-07-30 Claude修改：不要自己拍脑袋写这个值。已用干净、未修改的 Firefox 实例（RFP 关闭）实测出简体中文系统的真实默认值 "zh-CN, zh, zh-TW, zh-HK, en-US, en"（中间有空格），并用 EFF Cover Your Tracks 验证：约每194个浏览器中有1个是这个值（7.6 bits）。此前手写的 "zh-CN,zh,en-US,en" 缺少 zh-TW/zh-HK，是一个自造的、更独特的值，等于给自己贴了独有标签。
user_pref("browser.newtabpage.activity-stream.region", "US"); // 新增：专门为新标签页设置美国区域
user_pref("browser.urlbar.suggest.quickactions", false); // 新增：避免中文环境下的快速操作干扰

// --- 2026-07-04 Gemini补充 ---
// user_pref("layout.css.font-visibility", 1);  //当设置为 1 时，Firefox 会对网页隐瞒系统中的微软雅黑等大陆特有字体，网站只能探测到最基础的通用回落字体；保持开启：隐蔽宿主机大陆特有字体资产。最新 Firefox 已无效，无此首选项

// --- 网络与API隐私 ---
user_pref("media.peerconnection.enabled", false); // 新增：禁用WebRTC防IP泄露
user_pref("media.peerconnection.ice.default_address_only", true); // 新增：WebRTC地址限制
user_pref("geo.enabled", false); // 新增：禁用地理位置API
user_pref("dom.battery.enabled", false); // 新增：禁用电池状态API
user_pref("dom.gamepad.enabled", false); // 新增：禁用游戏手柄API
user_pref("dom.vr.enabled", false); // 新增：禁用WebVR API
user_pref("device.sensors.enabled", false); // 新增：禁用设备传感器

// --- 媒体控制 ---
user_pref("media.autoplay.default", 5); // 新增：阻止所有媒体自动播放

// --- Referer控制修改 ---
user_pref("network.http.referer.XOriginPolicy", 0); // 2026-05-09修改：从2改为0，XOriginPolicy=2会截断跨域Referer，B站API依赖Referer，会触发412错误；Arkenfox等会改为2
// --- 2026-07-04 Claude修改 ---
user_pref("network.http.referer.trimmingPolicy", 2); // 跨域时只发送 scheme+host+port,砍掉路径和查询参数；这个和 XOriginPolicy 是两个独立维度——XOriginPolicy 决定"要不要跨域发",trimmingPolicy 决定"发多少内容"。如果 B站要的只是"有没有 Referer 这个头存在"(用来做防盗链/简单来源校验),而不需要具体路径,那设置成2可能既保住B站的功能,又不会把你完整的访问路径(可能包含搜索词、内部页面结构)裸奔式发给所有跨域请求。这个值得你实际测试一下,不确定能否满足B站的校验逻辑,但值得一试,好过现在的"全发"。

// --- 2026-07-04 Claude修改window.name 跨站追踪 ---
user_pref("privacy.window.name.update.enabled", true); // 防止window.name被用作跨站无cookie追踪通道

/****************************************************************************
 * 第七节：用户界面与体验优化
 * 个人偏好的界面和交互设置
 ****************************************************************************/

// --- 标签页行为 ---
user_pref("browser.tabs.closeWindowWithLastTab", false); // 新增：关闭最后标签页时不关闭窗口
user_pref("browser.tabs.loadBookmarksInTabs", true); // 新增：书签在新标签页打开
user_pref("browser.urlbar.openintab", true); // 新增：地址栏输入在新标签页打开
user_pref("browser.link.open_newwindow", 3); // 新增：新窗口链接在新标签页打开
user_pref("browser.tabs.allowTabDetach", false); // 新增：禁用标签页拖拽分离

// --- 地址栏显示 ---
user_pref("browser.urlbar.trimURLs", false); // 修改：显示完整URL
user_pref("browser.urlbar.formatting.enabled", false); // 新增：禁用URL格式化
user_pref("browser.urlbar.autoFill", true); // 新增：开启URL自动补全

// --- 下载设置 ---
user_pref("browser.download.alwaysOpenPanel", true); // 新增：下载时自动打开下载面板
user_pref("browser.download.folderList", 2); // 新增：使用上次下载位置

// --- 界面交互 ---
user_pref("config.trim_on_minimize", true); // 新增：最小化时释放内存
user_pref("findbar.modalHighlight", true); // 新增：搜索时模态高亮
user_pref("general.smoothScroll", true); // 新增：开启平滑滚动
user_pref("browser.triple_click_selects_paragraph", false); // 新增：三击选择行而非段落
user_pref("layout.css.visited_links_enabled", false); // 新增：禁用访问链接颜色变化
user_pref("media.videocontrols.picture-in-picture.respect-disablePictureInPicture", false); // 新增：强制允许画中画

// --- 2026-07-07 Claude加入 ---
user_pref("browser.tabs.closeTabByDblclick", true); // 双击关闭标签页


// --- Windows字体渲染优化 ---
user_pref("gfx.font_rendering.cleartype_params.cleartype_level", 100); // 新增：ClearType优化
user_pref("gfx.font_rendering.cleartype_params.enhanced_contrast", 50); // 新增：增强对比度
user_pref("gfx.font_rendering.cleartype_params.gamma", 1500); // 新增：伽马值调整
user_pref("gfx.font_rendering.cleartype_params.rendering_mode", 5); // 新增：渲染模式
user_pref("gfx.font_rendering.directwrite.enabled", true); // 新增：启用DirectWrite
// user_pref("gfx.content.azure.backends", "direct2d1.1,cairo"); // 新增：图形后端优化 新增：2026-07-30日与 Claude 实测，用 canvas.toDataURL() 直接对比字符串，发现开启 RFP 后，同一后端(skia或direct2d1.1,cairo)连续两次读取输出的base64均不同—— RFP 会对每次 Canvas 读取注入随机噪声，这是其设计机制本身，而非后端差异导致。因此无法通过单次或少量读取判断 gfx.content.azure.backends 取值是否影响指纹；该维度的随机噪声幅度掩盖了潜在的后端差异（如果存在）。如果保留 direct2d1.1,cairo，因其风险不可测，也无强证据表明比默认值 skia 更危险。但本人观点是尽量维持默认，为了融入大众。注：测试均开启禁止 Canvas 数据获取

// --- 扩展设置 ---
user_pref("extensions.webextensions.tabhide.enabled", true);
user_pref("extensions.webextensions.background-delayed-startup", true);
user_pref("extensions.webextensions.install.showOnlyPromptedAddons", true);

/****************************************************************************
 * 第八节：与Betterfox的其他重要差异
 * 这些是对原配置的重要修改
 ****************************************************************************/

// --- 核心功能确保开启 ---
user_pref("network.websocket.enabled", true); // 确保：WebSocket功能开启
user_pref("webgl.disabled", false); // 确保：WebGL功能开启；第九节有极端隐私选项

user_pref("dom.indexedDB.enabled", true); // 确保：IndexedDB功能开启
user_pref("javascript.enabled", true); // 确保：JavaScript功能开启

// --- 2026－05－26更新：限制网站主动读取剪贴板 ---
user_pref("dom.event.clipboardevents.enabled", true);// 2026-07-05 Claude更新：允许粘贴图片等富内容，恢复部分网页的粘贴图片功能
user_pref("dom.events.asyncClipboard.readText", false);
user_pref("dom.events.asyncClipboard.clipboardItem", true); // 2026-07-05 Claude更新：允许粘贴图片等富内容，恢复部分网页的粘贴图片功能
user_pref("dom.events.asyncClipboard.read", false);

/****************************************************************************
 * 第九节：极端隐私 / Tor-like 预案（全部注释，默认不启用）
 * 2026-05-26 Codex 添加并调整
 *
 * 用途：保存一组“尽可能隐私、向 Tor Browser 安全级别靠拢”的候选设置。
 * 状态：本节所有 user_pref 默认都必须保持注释，不影响日常主实例。
 * 使用：只建议在临时 profile、高风险网站测试、排障、或明确接受大面积坏站时逐项启用。
 * 原则：不要整段取消注释。每次只启用一小组，测试常用网站，再决定是否保留。
 * 警告：这些设置会严重破坏网页功能、视频会议、地图、网页编辑器、登录流程、PWA、DRM 视频等。
 ****************************************************************************/

// --- 9.1 最强隔离：近似“无脚本”模式 ---
// 作用：可阻止鼠标轨迹、键盘节奏、剪贴板脚本、绝大多数行为采集和动态指纹脚本。
// 代价：绝大多数现代网站会不可用；只适合临时极端 profile，不建议主实例长期启用。
// user_pref("javascript.enabled", false);

// --- 9.2 Tor-like Safer 方向：禁用 WebAssembly 与 JIT ---
// 作用：减少高性能执行环境、侧信道和浏览器引擎攻击面。
// 代价：性能下降，部分网页应用、视频站、网页游戏、复杂前端、扩展页面可能异常。
// user_pref("javascript.options.wasm", false);
// user_pref("javascript.options.asmjs", false);
// user_pref("javascript.options.ion", false);
// user_pref("javascript.options.baselinejit", false);
// user_pref("javascript.options.native_regexp", false);

// --- 9.3 图形指纹收缩：禁用或极限收缩 WebGL ---
// 作用：减少 GPU、驱动、图形能力、WebGL renderer/vendor 等指纹面。
// 代价：地图、3D、图形编辑、部分购物页面、部分视频/可视化页面可能异常。
// 注意：第八节主动开启了 webgl.disabled=false；如果将来启用这里，会以后面的设置为准。
// user_pref("webgl.disabled", true);
// user_pref("webgl.disable-extensions", true);
// user_pref("webgl.min_capability_mode", true);

// --- 9.4 后台持久化收缩：禁用 Service Workers / Push / 网页通知 ---
// 作用：减少网站后台运行、离线缓存、推送通知、PWA 持久化能力。
// 代价：PWA、网页通知、离线网页、部分登录/支付/聊天站点可能异常。
// user_pref("dom.serviceWorkers.enabled", false);
// user_pref("dom.push.enabled", false);
// user_pref("dom.webnotifications.enabled", false);
// user_pref("dom.webnotifications.serviceworker.enabled", false);

// --- 9.5 更严格 DNS 与隐式外联控制 ---
// 作用：减少系统 DNS 回退、ping 链接、Beacon 统计等隐式外联。
// 代价：network.trr.mode=3 只用 DoH，不回退系统 DNS，可能破坏内网、本地域名、公司/校园网络。
// 注意：beacon.enabled=false 会与“支持 Mozilla 广告/遥测内容统计”的宗旨冲突，只适合临时极端模式。
// user_pref("network.trr.mode", 3);
// user_pref("beacon.enabled", false);
// user_pref("browser.send_pings", false);
// user_pref("browser.safebrowsing.downloads.remote.enabled", false); // 关闭下载文件的 Google 远程检查（文件名、来源、大小、哈希）；代价：失去这层检测，需自行用其他方式核验

// --- 9.6 媒体与 DRM 收缩 ---
// 作用：避免受保护媒体模块和部分媒体能力参与网页环境。
// 代价：Netflix、部分流媒体、部分课程/版权视频无法播放。
// user_pref("media.eme.enabled", false);
// user_pref("browser.eme.ui.enabled", false);

// --- 9.7 更激进的存储/缓存收缩 ---
// 作用：进一步减少站点持久化状态和离线数据能力。
// 代价：登录状态、离线网页、复杂 Web App 可能频繁失效；与日常使用冲突较大。
// user_pref("dom.indexedDB.enabled", false);
// user_pref("browser.cache.disk.enable", false);
// user_pref("browser.cache.offline.enable", false);

// --- 9.8 进一步禁用网页 API 面 ---
// 作用：减少音频指纹、语音识别、支付请求、USB/串口/HID 等硬件或高权限 API 面。
// 代价：网页会议、语音输入、网页支付、硬件钱包/设备管理网页可能异常。
// user_pref("dom.webaudio.enabled", false);
// user_pref("media.webspeech.recognition.enable", false);
// user_pref("media.webspeech.synth.enabled", false);
// user_pref("dom.payments.request.enabled", false);
// user_pref("dom.webusb.enabled", false);
// user_pref("dom.webserial.enabled", false);
// user_pref("dom.webhid.enabled", false);

// --- 9.9 已在常规配置中启用的强硬项，不在此重复 ---
// WebRTC 已通过 media.peerconnection.enabled=false 禁用。
// 地理位置、传感器、电池、VR、游戏手柄等 API 已在第六节禁用。
// 剪贴板事件保持启用；仅关闭 Async Clipboard 的 read / readText（见第八节）。


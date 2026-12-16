# firefox-hardening-override-config-and-python-script
Blogger Firefox 隐私加固覆盖项配置文件和 Python 自动化处理覆盖项脚本

## Firefox 隐私加固配置

包含两个文件：`firefox_config.py`（下载并合并配置）和 `user-overrides.js`（我的个人覆盖项）。可基于 Betterfox 或 Arkenfox。

### 用之前请知道
这是个人取舍，不是“最强隐私”配置。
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

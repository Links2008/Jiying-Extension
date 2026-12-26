# 即影浏览器插件

在 Chrome 或 Edge 侧边栏中解析视频、选择画质、下载文件和合并音画。可独立运行，无需安装即影桌面版。

[下载最新版本](https://github.com/Links2008/Jiying-Extension/releases/latest) · [更新记录](https://github.com/Links2008/Jiying-Extension/releases) · [反馈问题](https://github.com/Links2008/Jiying-Extension/issues)

## 从旧版升级

0.4.15 用户需要先手动更新一次。请在发布页的附件区选择 **Jiying-Extension-版本号.zip**，GitHub 生成的源码压缩包另有用途。

1. 等所有下载、暂停和合并任务结束，备份原来的“即影插件”文件夹。保留浏览器中的扩展。
2. 解压新版，把“即影插件”内的文件覆盖到原目录，确认原位置可以直接看到 `manifest.json`，避免多套一层文件夹。
3. 打开 `chrome://extensions` 或 `edge://extensions`，保持开发者模式开启，点击即影卡片上的“重新加载”。
4. 重新打开侧边栏，在「设置 → 关于即影」确认版本。如果升级失败，恢复原目录备份并重新加载。

0.4.16 起默认在浏览器启动或使用插件时自动检查。成功后 24 小时内不重复自动请求，失败后至少间隔一小时重试。可以在设置中关闭、手动检查、稍后提醒或跳过当前版本。下载完成后仍需覆盖目录并重新加载。安装包校验在本机完成。

## 首次安装与下载

- 推荐使用较新的桌面版 Chrome 或 Edge。插件声明的最低 Chrome 版本为 116。
- 将下载的版本包解压到固定位置。在扩展管理页开启开发者模式，点击「加载已解压的扩展程序」，选择包含 `manifest.json` 的“即影插件”文件夹。
- 打开即影侧栏，粘贴地址或读取当前页。检查画质与保存方式后下载。在传输队列查看进度。
- 支持视频直链、可读取的网页视频及部分同源、未加密、完整点播的 HLS（分片流媒体）清单。网页解析效果取决于来源、登录状态与链接有效期。仅保存有权下载的内容。
- 大文件可设置 1、2 或 4 路连接。服务端支持一致的分片并返回可靠的文件标识时才启用并行传输。遇到短暂网络异常时可局部重试，服务器不支持分片时可交由浏览器下载。
- 原生下载重试时会优先使用浏览器支持的续传能力。分片下载及音画合并在重新加载后可能需要重新开始。链接失效时请重新解析。

## 数据与权限

插件使用浏览器本地存储保存设置、任务历史和临时数据。网页解析、抓取和下载会向对应的内容来源发送必要请求，按需请求网站访问权限。更新检查向 GitHub 请求公开的版本清单，不附带视频地址、下载记录或登录凭据。网络服务会收到建立连接所需的信息。更新内容按纯文本显示，插件不执行远程下发的代码。

## 开发与打包

此仓库从 0.4.15 可运行发行包继续维护，部分旧界面和媒体依赖为已打包脚本。新增更新逻辑位于 `extension/updates.mjs` 与 `extension/update-panel.js`，分片传输位于 `extension/transfer.mjs`，队列管理位于 `extension/background.js`。可直接加载 `extension/`。

使用 Node.js 22 及以上版本运行 `node --test tests/core.test.mjs`。浏览器回归脚本 `tests/browser.cjs` 需要 playwright-core 和 Chrome for Testing。使用环境变量 CHROME 指向浏览器，PREVIOUS 可选指向旧版插件目录，FFMPEG 与 FFPROBE 可选指向对应媒体工具，LIVE=1 可验证已发布清单。测试使用独立浏览器资料目录和本地测试数据。

发版时修改 `extension/manifest.json` 和 `notes.json`，使用 Python 3.10 以上版本执行 `python scripts/package.py`。脚本生成 ZIP 和带 SHA-256 校验值的 `updates/extension.json`。先把 ZIP 作为对应版本标签的附件发布，确认可以下载，再更新主分支的清单。

第三方组件及许可证见 [依赖说明](extension/third-party/说明.txt)。

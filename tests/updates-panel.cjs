/* 在临时 Edge 资料目录中端到端验证自动更新全链路（检查更新、红点/角标、实时速率与进度条、暂停/继续/取消/中断重试、删文件检测、打开文件夹/扩展页、拖拽与选择 ZIP 本地 SHA-256 校验、离线细分原因与双主题响应式）。 */
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const http = require("node:http");
const crypto = require("node:crypto");

const dir = fs.mkdtempSync(path.join(process.env.JIYING_QA || os.tmpdir(), "update-qa-"));
const shotDir = process.env.VERIFY_SHOT_DIR || dir;
const ext = path.join(dir, "extension");
const downloadsDir = path.join(dir, "downloads");
const profile = path.join(dir, "profile");
const source = process.env.TEST_EXTENSION || path.resolve("extension");

for (const name of fs.readdirSync(source, { recursive: true })) {
  const input = path.join(source, name), output = path.join(ext, name);
  if (!fs.statSync(input).isFile()) continue;
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(output, fs.readFileSync(input));
}
fs.mkdirSync(downloadsDir);
fs.mkdirSync(path.join(profile, "Default"), { recursive: true });
fs.writeFileSync(path.join(profile, "Default", "Preferences"), JSON.stringify({
  download: { default_directory: downloadsDir, directory_upgrade: true, prompt_for_download: false }
}));

// 构造合法的 2.4MB 测试 ZIP 内容（末尾写 EOCD）以测真实下载速率、暂停与 SHA-256
const zipPayload = Buffer.alloc(2 * 1024 * 1024 + 22);
for (let i = 0; i < zipPayload.length - 22; i++) zipPayload[i] = (i * 31 + 17) & 255;
zipPayload.writeUInt32LE(0x06054b50, zipPayload.length - 22);
const zipSha = crypto.createHash("sha256").update(zipPayload).digest("hex");
const badZipPayload = Buffer.from(zipPayload);
badZipPayload[0] ^= 0xff;

let feedMode = "latest"; // latest | update | http500 | timeout | drop
let zipMode = "slow";    // slow | fast | abort
const zipReqs = [];

const sleep = ms => new Promise(r => setTimeout(r, ms));
const manifestVersion = JSON.parse(fs.readFileSync(path.join(ext, "manifest.json"), "utf8")).version;
const nextVersion = manifestVersion.replace(/\.(\d+)$/, (_, n) => "." + (Number(n) + 1));

const server = http.createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,HEAD,OPTIONS");
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }
  if (req.url === "/extension.json") {
    if (feedMode === "http500") {
      res.writeHead(500);
      res.end("server error");
      return;
    }
    if (feedMode === "drop") {
      req.socket.destroy();
      return;
    }
    if (feedMode === "latest") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({
        product: "Jiying-Extension",
        channel: "stable",
        version: manifestVersion,
        notes: ["当前已是最新稳定版"],
        sha256: zipSha
      }));
      return;
    }
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({
      product: "Jiying-Extension",
      channel: "stable",
      version: nextVersion,
      notes: ["叠放封面双层物理跟手与滚轮翻片", "更新包下载实时速率与拖拽 SHA-256 校验"],
      sha256: zipSha
    }));
    return;
  }

  if (req.url && req.url.endsWith(".zip")) {
    const range = req.headers.range || "";
    zipReqs.push({ zipMode, method: req.method, range });
    const match = /^bytes=(\d+)-(\d*)$/.exec(range);
    const start = match ? Number(match[1]) : 0;
    const end = match && match[2] ? Number(match[2]) : zipPayload.length - 1;
    const chunk = zipPayload.subarray(start, end + 1);
    res.setHeader("Accept-Ranges", "bytes");
    res.setHeader("Content-Type", "application/zip");
    res.setHeader("Content-Length", chunk.length);
    if (match) res.setHeader("Content-Range", `bytes ${start}-${end}/${zipPayload.length}`);
    res.writeHead(match ? 206 : 200);
    if (zipMode === "fast") {
      res.end(chunk);
      return;
    }
    const step = 128 * 1024;
    for (let i = 0; i < chunk.length && !res.destroyed; i += step) {
      res.write(chunk.subarray(i, Math.min(chunk.length, i + step)));
      if (zipMode === "abort" && i >= step * 2) {
        res.destroy();
        return;
      }
      await sleep(160);
    }
    if (!res.destroyed) res.end();
    return;
  }

  res.writeHead(404);
  res.end();
});

async function checkUpdateOverflow(tab, label) {
  const res = await tab.evaluate(() => {
    const docOverflow = document.documentElement.scrollWidth - window.innerWidth;
    const sec = document.querySelector(".jy-updates");
    const secOverflow = sec ? sec.scrollWidth - sec.clientWidth : 0;
    return { docOverflow, secOverflow };
  });
  assert.ok(res.docOverflow <= 1, `${label} 文档横向溢出: ${JSON.stringify(res)}`);
  assert.ok(res.secOverflow <= 1, `${label} 更新面板横向溢出: ${JSON.stringify(res)}`);
}

let ctx, page;
(async () => {
  console.log("测试目录", dir);
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const base = "http://127.0.0.1:" + server.address().port;

  // 仅在隔离临时副本中替换 feed 和 releases 根地址，保留全部安全校验与真实 chrome.downloads 链路
  const updatesFile = path.join(ext, "updates.mjs");
  let code = fs.readFileSync(updatesFile, "utf8");
  code = code.replace(
    "https://raw.githubusercontent.com/Links2008/Jiying-Extension/main/updates/extension.json",
    base + "/extension.json"
  ).replace(
    "https://github.com/Links2008/Jiying-Extension/releases",
    base + "/releases"
  );
  fs.writeFileSync(updatesFile, code);

  ctx = await chromium.launchPersistentContext(profile, {
    executablePath: process.env.CHROME,
    ignoreDefaultArgs: ["--disable-extensions"],
    args: ["--load-extension=" + ext, "--no-first-run"],
    headless: true,
    acceptDownloads: true,
    viewport: { width: 385, height: 740 },
    reducedMotion: "no-preference"
  });
  const sw = ctx.serviceWorkers()[0] || await ctx.waitForEvent("serviceworker", { timeout: 10000 });
  await sw.evaluate(() => chrome.storage.local.set({ autoCheck: false, lastTry: Date.now() }));

  const tab = await ctx.newPage();
  page = tab;
  const pageErrors = [];
  const consoleErrors = [];
  tab.on("pageerror", e => pageErrors.push(e.message));
  tab.on("console", msg => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  tab.setDefaultTimeout(9000);
  const cdp = await ctx.newCDPSession(tab);
  await cdp.send("Browser.setDownloadBehavior", { behavior: "default" });

  await tab.goto(sw.url().replace("background.js", "sidepanel.html"));
  await tab.getByLabel("打开设置").click();
  assert.deepEqual(await tab.locator(".jy-update-entry button").allTextContents(),["检查更新"]);
  assert.equal(await tab.locator(".jy-updates").count(),0);

  // 1. 检查更新 -> 已是最新版本（带绿色对勾状态）
  feedMode = "latest";
  await tab.getByRole("button", { name: "检查更新" }).click();
  await tab.locator(".jy-status.is-latest").getByText("已是最新版本").waitFor();
  assert.equal(await sw.evaluate(() => chrome.action.getBadgeText({})), "");

  // 2. 离线失败原因：HTTP 500 + 网络断开 + 一键重试
  await tab.keyboard.press("Escape");
  await tab.locator(".jy-updates").waitFor({state:"detached"});
  feedMode = "http500";
  await tab.getByRole("button", { name: "检查更新" }).click();
  await tab.locator(".jy-offline-bar").getByText(/HTTP 500/).waitFor();
  await tab.locator(".jy-offline-bar").getByText(/上次成功检查/).waitFor();

  feedMode = "drop";
  await tab.getByRole("button", { name: "一键重试" }).click();
  await tab.locator(".jy-offline-bar").getByText(/无法连接 GitHub/).waitFor();

  // 3. 发现新版本 -> 验证设置按钮红点 + 扩展工具栏角标“新”
  feedMode = "update";
  await tab.getByRole("button", { name: "一键重试" }).click();
  await tab.locator('.single-panel-header [data-update="true"]').waitFor();
  await tab.getByText("发现新版本 " + nextVersion).waitFor();
  assert.equal(await sw.evaluate(() => chrome.action.getBadgeText({})), "新");

  // 4. 下载新版 ZIP：实时进度条 + 速率 + 暂停 + 取消 + 重试 + 完成
  zipMode = "slow";
  await tab.getByRole("button", { name: "下载新版 ZIP" }).click();
  await tab.locator(".jy-update-progress").waitFor();
  await tab.getByRole("progressbar", { name: "更新包下载进度" }).waitFor();
  // 等待采样到真实下载速率（KB/s 或 MB/s）与字节显示
  await tab.waitForFunction(() => {
    const speed = document.querySelector(".jy-progress-speed")?.textContent || "";
    const bytes = document.querySelector(".jy-progress-bytes")?.textContent || "";
    return /[KM]?B\/s/.test(speed) && /\//.test(bytes);
  }, { timeout: 6000 });
  // 暂停下载
  await tab.getByRole("button", { name: "暂停下载" }).click();
  await tab.getByText("更新包下载已暂停").waitFor();
  await tab.getByRole("button", { name: "继续下载更新包" }).waitFor();
  // 取消下载 -> 显示已取消与重新下载 / GitHub 手动下载双路径
  await tab.getByRole("button", { name: "取消下载" }).click();
  await tab.locator(".jy-update-recovery").getByText(/已取消下载/).waitFor();
  await tab.getByRole("button", { name: "重新下载" }).waitFor();
  await tab.getByRole("link", { name: /GitHub 手动下载/ }).waitFor();

  // 模拟网络中断下载 -> 显示重试下载与 GitHub 手动下载双路径
  zipMode = "abort";
  await tab.getByRole("button", { name: "重新下载" }).click();
  await tab.locator(".jy-update-recovery .jy-recovery-note.is-warn").waitFor();
  await tab.getByRole("button", { name: "重试下载" }).waitFor();
  await tab.getByRole("link", { name: /GitHub 手动下载/ }).waitFor();

  // 重试下载并完成
  zipMode = "fast";
  await tab.getByRole("button", { name: "重试下载" }).click();
  await tab.locator(".jy-update-done").waitFor();
  await tab.getByText(/本机已有此版本的更新包/).waitFor();
  await tab.getByRole("button", { name: "打开所在文件夹" }).waitFor();
  await tab.getByRole("button", { name: "打开扩展管理页" }).waitFor();

  // 验证点击“打开扩展管理页”与“打开所在文件夹”安全调用
  const navCalls = await tab.evaluate(() => {
    window.__opened = [];
    window.__shown = [];
    const origCreate = chrome.tabs.create.bind(chrome.tabs);
    const origShow = chrome.downloads.show.bind(chrome.downloads);
    chrome.tabs.create = async opts => { window.__opened.push(opts.url); return { id: 999 }; };
    chrome.downloads.show = id => { window.__shown.push(id); };
    return { origCreate: !!origCreate, origShow: !!origShow };
  });
  assert.ok(navCalls.origCreate && navCalls.origShow);
  await tab.getByRole("button", { name: "打开扩展管理页" }).click();
  await tab.getByRole("button", { name: "打开所在文件夹" }).click();
  const invoked = await tab.evaluate(() => ({ opened: window.__opened, shown: window.__shown }));
  assert.ok(invoked.opened.some(u => /extensions$/.test(u)), "未调用打开扩展管理页: " + JSON.stringify(invoked));
  assert.equal(invoked.shown.length, 1, "未调用打开所在文件夹: " + JSON.stringify(invoked));

  // 5. 本地 SHA-256 校验：拖拽高亮 + 拖拽正确 ZIP（绿色通过徽标）+ 拖拽错误 ZIP（红色失败徽标）+ 文件选择器校验
  await tab.locator("details.jy-verify summary").click();
  const dropzone = tab.locator("label.jy-dropzone");
  await dropzone.waitFor();

  // 5a. dragover 高亮
  await dropzone.evaluate(el => {
    const dt = new DataTransfer();
    el.dispatchEvent(new DragEvent("dragenter", { dataTransfer: dt, bubbles: true, cancelable: true }));
    el.dispatchEvent(new DragEvent("dragover", { dataTransfer: dt, bubbles: true, cancelable: true }));
  });
  assert.equal(await dropzone.evaluate(el => el.classList.contains("is-dragover")), true);

  // 5b. drop 错误 ZIP -> 红色警告徽标“校验失败”
  await dropzone.evaluate((el, bytes) => {
    const dt = new DataTransfer();
    dt.items.add(new File([new Uint8Array(bytes)], "tampered.zip", { type: "application/zip" }));
    el.dispatchEvent(new DragEvent("drop", { dataTransfer: dt, bubbles: true, cancelable: true }));
  }, [...badZipPayload.subarray(0, 4096)]);
  await tab.locator(".jy-verify-result.is-fail .jy-verify-badge").getByText("校验失败").waitFor();

  // 5c. drop 正确 ZIP -> 绿色通过徽标“校验通过”
  const validZipPath = path.join(dir, "valid-check.zip");
  fs.writeFileSync(validZipPath, zipPayload);
  await dropzone.evaluate((el, b64) => {
    const raw = atob(b64);
    const arr = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i);
    const dt = new DataTransfer();
    dt.items.add(new File([arr], "Jiying-Extension-" + "official.zip", { type: "application/zip" }));
    el.dispatchEvent(new DragEvent("drop", { dataTransfer: dt, bubbles: true, cancelable: true }));
  }, zipPayload.toString("base64"));
  await tab.locator(".jy-verify-result.is-pass .jy-verify-badge").getByText("校验通过").waitFor();

  // 滚动更新区完整入画，保存 385x740 亮色验收截图
  await tab.locator(".jy-updates").scrollIntoViewIfNeeded();
  await checkUpdateOverflow(tab, "更新面板 385 亮色");
  await tab.screenshot({ path: path.join(shotDir, "verify-03-updates-panel-385-light.png") });

  // 5d. 文件选择 input 也能触发校验
  await tab.locator("input.jy-drop-input").setInputFiles(validZipPath);
  await tab.locator(".jy-verify-result.is-pass .jy-verify-badge").getByText("校验通过").waitFor();

  // 6. 320px 暗色对照 + 435px 亮暗双主题溢出检查
  for (const [width, height, scheme, saveShot] of [
    [320, 660, "dark", true],
    [435, 740, "light", false],
    [435, 740, "dark", false]
  ]) {
    await tab.setViewportSize({ width, height });
    await tab.emulateMedia({ colorScheme: scheme });
    await tab.locator(".jy-updates").scrollIntoViewIfNeeded();
    await tab.waitForTimeout(80);
    await checkUpdateOverflow(tab, `更新面板 ${width} ${scheme}`);
    if (saveShot) await tab.screenshot({ path: path.join(shotDir, "verify-07-updates-panel-320-dark.png") });
  }

  // 7. 模拟磁盘文件被删除 -> 面板识别 missing 状态并切回重新下载
  const [dl] = await tab.evaluate(() => chrome.downloads.search({ orderBy: ["-startTime"], limit: 1 }));
  assert.ok(dl && dl.id);
  await tab.evaluate(id => chrome.downloads.removeFile(id), dl.id);
  await tab.locator(".jy-update-recovery").getByText(/本地更新包文件已被移动或删除/).waitFor();
  await tab.getByRole("button", { name: "重新下载" }).waitFor();

  // 8. 跳过版本后工具栏角标与红点清空
  await tab.getByRole("button", { name: "跳过此版本" }).click();
  await tab.getByText("已跳过此版本").waitFor();
  assert.equal(await tab.locator('.single-panel-header [data-update="true"]').count(), 0);
  assert.equal(await sw.evaluate(() => chrome.action.getBadgeText({})), "");

  assert.deepEqual(pageErrors, [], "存在 pageerror: " + JSON.stringify(pageErrors));
  assert.deepEqual(consoleErrors, [], "存在 console.error: " + JSON.stringify(consoleErrors));
  console.log("通过 自动更新全链路深度验收（检查更新、红点/角标、实时速率与进度条、暂停/取消/重下、删文件检测、打开文件夹/扩展页、拖拽与选择 ZIP SHA-256 校验、离线细分原因与双主题响应式）");
})().catch(async err => {
  console.error(err.stack || err);
  try {
    if (page && !page.isClosed()) {
      const dls = await page.evaluate(() => chrome.downloads.search({ orderBy: ["-startTime"] }));
      console.error("DOWNLOADS:", JSON.stringify(dls.map(d => ({
        id: d.id, state: d.state, paused: d.paused, error: d.error, canResume: d.canResume,
        bytesReceived: d.bytesReceived, totalBytes: d.totalBytes, filename: d.filename
      }))));
      console.error("ZIP_REQS:", JSON.stringify(zipReqs));
      console.error("UPDATES_TEXT:", await page.locator(".jy-updates").innerText().catch(() => ""));
    }
  } catch {}
  process.exitCode = 1;
}).finally(async () => {
  await ctx?.close();
  server.closeAllConnections();
  server.close();
});

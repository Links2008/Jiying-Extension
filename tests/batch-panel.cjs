/* 在临时 Edge 资料目录中端到端验证桌面端同款批量下载 UI（叠放封面手势/滚轮/预加载、选片弹窗、独立画质、统一画质、画质偏好持久化、失败快捷处理、单条↔批量衔接与响应式布局）。 */
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");

const dir = fs.mkdtempSync(path.join(process.env.JIYING_QA || os.tmpdir(), "batch-ui-"));
const shotDir = process.env.VERIFY_SHOT_DIR || dir;
const extension = process.env.TEST_EXTENSION || path.resolve("extension");
let ctx;

// 通过 Playwright 路由拦截模拟 HTTPS 封面图，符合扩展 img-src 'self' https: data: CSP 且可精确统计前后 2 张预加载命中。
const posterColors = {
  "1": ["#2a5a8a", "#17304d", "EP 01 · 开篇导览"],
  "2": ["#5d3f88", "#271b3d", "EP 02 · 核心拆解"],
  "3": ["#236b61", "#113834", "EP 03 · 实战案例"],
  "4": ["#8c4b2d", "#422114", "EP 04 · 进阶调优"],
  "5": ["#355c7d", "#1b2e42", "EP 05 · 总结复盘"]
};
const posterHits = [];
const makePosterSvg = id => {
  const [c1, c2, label] = posterColors[id];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/></linearGradient></defs>
    <rect width="320" height="180" fill="url(#g)"/>
    <circle cx="265" cy="36" r="46" fill="rgba(255,255,255,0.09)"/>
    <circle cx="52" cy="148" r="56" fill="rgba(255,255,255,0.07)"/>
    <text x="160" y="96" fill="#ffffff" font-family="system-ui,sans-serif" font-size="18" font-weight="600" text-anchor="middle">${label}</text>
  </svg>`;
};

async function checkNoOverflow(tab, label) {
  const res = await tab.evaluate(() => {
    const docOverflow = document.documentElement.scrollWidth - window.innerWidth;
    const scrollEl = document.querySelector(".panel-page[data-active=true] .single-panel-scroll");
    const scrollOverflow = scrollEl ? scrollEl.scrollWidth - scrollEl.clientWidth : 0;
    const pickerEl = document.querySelector(".jy-picker");
    const pickerOverflow = pickerEl ? pickerEl.scrollWidth - pickerEl.clientWidth : 0;
    const footerBtn = document.querySelector(".single-panel-footer button.primary");
    const footerWrapped = footerBtn ? footerBtn.getBoundingClientRect().height > 46 : false;
    return { docOverflow, scrollOverflow, pickerOverflow, footerWrapped };
  });
  assert.ok(res.docOverflow <= 1, `${label} 文档横向溢出: ${JSON.stringify(res)}`);
  assert.ok(res.scrollOverflow <= 1, `${label} 滚动区横向溢出: ${JSON.stringify(res)}`);
  assert.ok(res.pickerOverflow <= 1, `${label} 选片弹窗横向溢出: ${JSON.stringify(res)}`);
  assert.ok(!res.footerWrapped, `${label} 底部主按钮异常换行: ${JSON.stringify(res)}`);
}

(async () => {
  console.log("测试目录", dir);
  const base = "https://poster.test";

  ctx = await chromium.launchPersistentContext(path.join(dir, "profile"), {
    executablePath: process.env.CHROME,
    ignoreDefaultArgs: ["--disable-extensions"],
    args: ["--load-extension=" + extension, "--no-first-run"],
    headless: true,
    viewport: { width: 385, height: 740 },
    reducedMotion: "no-preference"
  });
  const worker = ctx.serviceWorkers()[0] || await ctx.waitForEvent("serviceworker", { timeout: 10000 });
  await worker.evaluate(() => chrome.storage.local.set({ autoCheck: false, lastTry: Date.now() }));

  const tab = await ctx.newPage();
  await tab.route("https://poster.test/**", async route => {
    const m = /\/poster-(\d)\.svg$/.exec(route.request().url());
    if (!m || !posterColors[m[1]]) return route.abort();
    posterHits.push(m[1]);
    return route.fulfill({
      status: 200,
      contentType: "image/svg+xml; charset=utf-8",
      headers: { "Cache-Control": "public, max-age=3600" },
      body: makePosterSvg(m[1])
    });
  });
  const pageErrors = [];
  const consoleErrors = [];
  tab.on("pageerror", e => pageErrors.push(e.message));
  tab.on("console", msg => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  tab.setDefaultTimeout(7000);

  await tab.addInitScript(serverBase => {
    if (!globalThis.chrome?.runtime?.id) return;
    chrome.permissions.request = async () => true;
    chrome.permissions.contains = async () => false;
    window.submitted = [];
    const send = chrome.runtime.sendMessage.bind(chrome.runtime);
    chrome.runtime.sendMessage = async (msg, ...args) => {
      if (msg?.action === "tasks") return { ok: true, data: [] };
      if (msg?.action === "resolve-source") {
        const url = msg.data?.url || "";
        if (url.includes("BV1biliParts1")) {
          return {
            ok: true,
            data: {
              title: "B站多集教程 · 第2集",
              pageUrl: "https://www.bilibili.com/video/BV1biliParts1/?p=2",
              poster: serverBase + "/poster-2.svg",
              parts: [
                { url: "https://www.bilibili.com/video/BV1biliParts1/?p=1", title: "P1 开篇介绍", current: false, poster: serverBase + "/poster-1.svg", duration: 185 },
                { url: "https://www.bilibili.com/video/BV1biliParts1/?p=2", title: "P2 原理详解", current: true, poster: serverBase + "/poster-2.svg", duration: 320 },
                { url: "https://www.bilibili.com/video/BV1biliParts1/?p=3", title: "P3 综合实战", current: false, poster: serverBase + "/poster-3.svg", duration: 410 }
              ],
              items: [
                { url: "https://cdn.example/bp2-1080.mp4", name: "B站多集教程 · 第2集", format: "1080p", height: 1080, fps: 60, size: 64 * 1048576, duration: 320, source: "bilibili", downloadable: true, poster: serverBase + "/poster-2.svg" },
                { url: "https://cdn.example/bp2-720.mp4", name: "B站多集教程 · 第2集", format: "720p", height: 720, fps: 30, size: 28 * 1048576, duration: 320, source: "bilibili", downloadable: true, poster: serverBase + "/poster-2.svg" }
              ]
            }
          };
        }
        if (url.includes("p=2") && !window.allowP2) {
          return { ok: false, error: "模拟线路超时" };
        }
        if (url.includes("p=1")) {
          return {
            ok: true,
            data: {
              title: "第1集 · 开篇导览",
              poster: serverBase + "/poster-1.svg",
              duration: 185,
              items: [
                { url: "https://cdn.example/p1-2160.mp4", name: "第1集 · 开篇导览", format: "2160p", height: 2160, fps: 60, size: 120 * 1048576, duration: 185, source: "bilibili", downloadable: true, poster: serverBase + "/poster-1.svg" },
                { url: "https://cdn.example/p1-1080.mp4", name: "第1集 · 开篇导览", format: "1080p", height: 1080, fps: 60, size: 48 * 1048576, duration: 185, source: "bilibili", downloadable: true, poster: serverBase + "/poster-1.svg" },
                { url: "https://cdn.example/p1-720.mp4", name: "第1集 · 开篇导览", format: "720p", height: 720, fps: 30, size: 22 * 1048576, duration: 185, source: "bilibili", downloadable: true, poster: serverBase + "/poster-1.svg" }
              ]
            }
          };
        }
        if (url.includes("p=2")) {
          return {
            ok: true,
            data: {
              title: "第2集 · 核心拆解",
              poster: serverBase + "/poster-2.svg",
              duration: 240,
              items: [
                { url: "https://cdn.example/p2-1080.mp4", name: "第2集 · 核心拆解", format: "1080p", height: 1080, fps: 30, size: 40 * 1048576, duration: 240, source: "bilibili", downloadable: true, poster: serverBase + "/poster-2.svg" },
                { url: "https://cdn.example/p2-720.mp4", name: "第2集 · 核心拆解", format: "720p", height: 720, fps: 30, size: 18 * 1048576, duration: 240, source: "bilibili", downloadable: true, poster: serverBase + "/poster-2.svg" }
              ]
            }
          };
        }
        if (url.includes("p=3")) {
          return {
            ok: true,
            data: {
              title: "第3集 · 实战案例",
              poster: serverBase + "/poster-3.svg",
              duration: 315,
              items: [
                { url: "https://cdn.example/p3-720.mp4", name: "第3集 · 实战案例", format: "720p", height: 720, fps: 30, size: 15 * 1048576, duration: 315, source: "bilibili", downloadable: true, poster: serverBase + "/poster-3.svg" }
              ]
            }
          };
        }
        return {
          ok: true,
          data: {
            title: "第4集 · 进阶调优",
            poster: serverBase + "/poster-4.svg",
            duration: 268,
            items: [
              { url: "https://cdn.example/p4-1080.mp4", name: "第4集 · 进阶调优", format: "1080p", height: 1080, fps: 60, size: 52 * 1048576, duration: 268, source: "bilibili", downloadable: true, poster: serverBase + "/poster-4.svg" },
              { url: "https://cdn.example/p4-720.mp4", name: "第4集 · 进阶调优", format: "720p", height: 720, fps: 30, size: 20 * 1048576, duration: 268, source: "bilibili", downloadable: true, poster: serverBase + "/poster-4.svg" }
            ]
          }
        };
      }
      if (msg?.action === "batch-start") {
        const { rows } = msg.data;
        window.submitted.push(...rows.map(row => ({ url: row.item.url, title: row.title, format: row.item.format })));
        return { ok: true, data: { success: rows.length, skipped: [] } };
      }
      if (msg?.action === "download") {
        window.submitted.push({ url: msg.data.url, title: msg.data.title, format: msg.data.format });
        return { ok: true, data: { id: "job-" + window.submitted.length } };
      }
      return send(msg, ...args);
    };
  }, base);

  await tab.goto(worker.url().replace("background.js", "sidepanel.html"));
  const input = tab.locator(".probe input");
  const pasteText = async value => {
    await input.evaluate((el, v) => {
      const dt = new DataTransfer();
      dt.setData("text/plain", v);
      el.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
    }, value);
  };

  // 0. 验证面板衔接：B 站多集单条页选集卡片 + 无损进入/返回批量 + 提前提示条（网盘/去重）
  await input.fill("https://www.bilibili.com/video/BV1biliParts1/?p=2");
  await tab.locator("form.probe").evaluate(e => e.requestSubmit());
  await tab.locator(".jy-bili-parts").waitFor();
  await tab.locator(".jy-bili-count").getByText("第 2 / 3 集").waitFor();
  const resolution=tab.locator("button.jy-resolution");
  assert.equal(await resolution.getAttribute("aria-expanded"),"false");
  assert.match(await resolution.innerText(),/1080p/);
  await resolution.click();
  await tab.locator('.quality-line input[type="radio"]').nth(1).click();
  await tab.locator(".quality-line").first().waitFor({state:"detached"});
  assert.equal(await resolution.getAttribute("aria-expanded"),"false");
  assert.match(await resolution.innerText(),/720p[\s\S]*28(\.0)? MB/);
  await checkNoOverflow(tab, "B站多集单条 385 亮色");
  await tab.screenshot({ path: path.join(shotDir, "verify-04-bili-parts-385-light.png") });
  await tab.getByRole("button", { name: /批量选集/ }).click();
  await tab.locator(".jy-deck-chip").getByText(/选集 · 3 集/).waitFor();
  assert.equal(await tab.getByLabel("当前视频分辨率").inputValue(), "https://cdn.example/bp2-720.mp4");
  await tab.getByRole("button", { name: "返回单条" }).click();
  await tab.locator(".jy-bili-parts").waitFor();
  assert.equal(await resolution.getAttribute("aria-expanded"),"false");
  assert.equal(await resolution.locator("strong").innerText(),"720p");
  await resolution.click();
  assert.equal(await tab.locator('.quality-line input[type="radio"]').nth(1).isChecked(), true);

  // 网盘链接与 YouTube 播放列表提示条提前柔和提示
  await input.fill("https://pan.quark.cn/s/demo123");
  await tab.getByText(/已识别网盘分享/).waitFor();
  await input.fill("https://pan.quark.cn/s/demo123 https://example.com/clip.mp4");
  await tab.locator(".jy-link-hint.is-warn").getByText(/分开添加/).waitFor();
  await input.fill("https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=PL_demo123");
  await tab.locator(".jy-playlist-bar").getByText(/播放列表 · 默认解析当前视频/).waitFor();
  await tab.locator(".jy-playlist-bar").getByRole("button", { name: /展开播放列表/ }).waitFor();
  await tab.getByLabel("清空链接").click();

  // 1. 粘贴含重复项的多条链接 -> 验证识别与去重提示条 -> 点解析自动逐条探测
  const links = [
    "https://www.bilibili.com/video/BV1oq4y1S7T1/?p=1",
    "https://www.bilibili.com/video/BV1oq4y1S7T1/?p=2",
    "https://www.bilibili.com/video/BV1oq4y1S7T1/?p=1",
    "https://www.bilibili.com/video/BV1oq4y1S7T1/?p=3",
    "https://www.bilibili.com/video/BV1oq4y1S7T1/?p=4"
  ].join("\n");
  await pasteText(links);
  await tab.locator(".jy-link-hint").getByText(/已识别 4 条不重复链接.*已去重 1 条/).waitFor();
  await tab.locator("form.probe").evaluate(e => e.requestSubmit());

  await tab.locator(".jy-deck-chip").getByText(/选片 · 4 条/).waitFor();
  assert.equal(await tab.locator(".jy-deck-frame").getAttribute("data-pos"), "first");
  await tab.getByText("第1集 · 开篇导览", { exact: true }).waitFor();
  await tab.getByRole("button", { name: /开始下载（3）/ }).waitFor();
  await tab.getByRole("button", { name: "重试失败项（1）" }).waitFor();

  // 验证封面成功加载且相邻封面已触发预加载（前后 2 张含 poster-3、poster-4）
  await tab.waitForFunction(() => document.querySelector('.jy-photo-front img[data-loaded="true"]') !== null);
  await tab.waitForTimeout(120);
  assert.ok(posterHits.includes("1") && posterHits.includes("3") && posterHits.includes("4"),
    "相邻封面未预加载: " + JSON.stringify(posterHits));
  const deckWidth=await tab.locator(".jy-deck").evaluate(el=>el.clientWidth);
  assert.ok(deckWidth>=310,"批量封面过小 "+deckWidth);
  const zoom=tab.getByRole("button",{name:"放大封面"});
  await zoom.click();
  const viewer=tab.getByRole("dialog",{name:"封面预览"});
  await viewer.waitFor();
  await viewer.getByRole("button",{name:"完整显示"}).click();
  assert.equal(await viewer.locator(".jy-view-scroll").getAttribute("data-zoom"),"false");
  await tab.keyboard.press("Escape");
  await viewer.waitFor({state:"hidden"});
  assert.equal(await tab.locator(".jy-deck-frame").getAttribute("data-pos"),"first");
  await checkNoOverflow(tab, "批量主卡 385 亮色");
  await tab.screenshot({ path: path.join(shotDir, "verify-01-batch-main-385-light.png") });

  // 2. 验证五种翻片方式：拖拽（双层联动+未达阈值回弹+超阈值切页）、悬停箭头、右键、键盘、滚轮
  const stage = tab.locator(".jy-deck-stage");
  const box = await stage.boundingBox();
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2;

  // 2a. 拖拽未达阈值（14px）-> 检查拖拽态 CSS 变量，松手弹性回位仍留在第1条
  await tab.mouse.move(cx, cy);
  await tab.mouse.down();
  await tab.mouse.move(cx - 14, cy, { steps: 3 });
  const dragMid = await tab.locator(".jy-deck").evaluate(el => ({
    dragging: el.dataset.dragging,
    dragX: el.style.getPropertyValue("--drag-x"),
    dragNext: Number(el.style.getPropertyValue("--drag-next"))
  }));
  assert.equal(dragMid.dragging, "true");
  assert.ok(dragMid.dragNext > 0, "左拖时后层回正进度 --drag-next 应 > 0");
  await tab.mouse.up();
  assert.equal(await tab.locator(".jy-deck-frame").getAttribute("data-pos"), "first");
  assert.equal(await tab.locator(".jy-deck").evaluate(el => el.dataset.dragging || ""), "");

  // 2b. 拖拽超过阈值（左拖 68px）-> 丝滑翻到第2条（失败项）
  await tab.mouse.move(cx, cy);
  await tab.mouse.down();
  await tab.mouse.move(cx - 68, cy, { steps: 6 });
  await tab.evaluate(()=>{
    const animate=Element.prototype.animate;
    window.coverTimings=[];
    Element.prototype.animate=function(keyframes,opts){
      if (opts?.id?.startsWith("jy-cover-")) window.coverTimings.push([opts.id,opts.duration,opts.easing]);
      return animate.call(this,keyframes,opts);
    };
  });
  await tab.mouse.up();
  assert.equal(await tab.locator(".jy-deck-frame").getAttribute("data-pos"), "middle");
  await tab.locator(".jy-current-notice").getByText(/模拟线路超时/).waitFor();
  assert.equal(await tab.getByLabel("当前视频分辨率").count(), 0);

  const curves=await tab.evaluate(()=>window.coverTimings);
  assert.ok(curves.some(([id,d,e])=>id==="jy-cover-in" && d>220 && d<370 && e==="cubic-bezier(.28,.06,.22,1)"),JSON.stringify(curves));
  assert.ok(curves.some(([id])=>id==="jy-cover-out"));
  // 2c. 右键封面 -> 翻回第1条，验证独立分辨率不串台（第1条改 1080p 后翻片验证）
  await stage.click({ button: "right" });
  assert.equal(await tab.locator(".jy-deck-frame").getAttribute("data-pos"), "first");
  await tab.getByLabel("当前视频分辨率").selectOption("https://cdn.example/p1-1080.mp4");

  // 2d. 悬停箭头 -> 下一条（第2条）
  await tab.getByRole("button", { name: "下一条视频" }).click();
  assert.equal(await tab.locator(".jy-deck-frame").getAttribute("data-pos"), "middle");
  await tab.locator(".jy-current-notice").getByText(/模拟线路超时/).waitFor();

  // 2e. 键盘 ArrowRight / ArrowLeft
  await tab.locator(".jy-deck").focus();
  await tab.keyboard.press("ArrowRight");
  await tab.locator(".jy-batch-title").getByText("第3集 · 实战案例", { exact: true }).waitFor();
  assert.equal(await tab.getByLabel("当前视频分辨率").inputValue(), "https://cdn.example/p3-720.mp4");
  await tab.keyboard.press("ArrowLeft");
  await tab.locator(".jy-current-notice").getByText(/模拟线路超时/).waitFor();

  // 2f. 鼠标滚轮翻片（纵向向下 -> 第3条；等待冷却后横向向右 -> 第4条 last；再纵向继续向下不翻片放行滚动）
  await tab.mouse.move(cx, cy);
  await tab.mouse.wheel(0, 60);
  await tab.locator(".jy-batch-title").getByText("第3集 · 实战案例", { exact: true }).waitFor();
  await tab.waitForTimeout(260);
  await tab.mouse.wheel(60, 0);
  await tab.getByText("第4集 · 进阶调优", { exact: true }).waitFor();
  assert.equal(await tab.locator(".jy-deck-frame").getAttribute("data-pos"), "last");
  await tab.waitForTimeout(260);
  await tab.mouse.wheel(0, 80); // 末条纵向继续向下 -> 边界放行，仍停留在第4条
  await tab.waitForTimeout(60);
  assert.equal(await tab.locator(".jy-deck-frame").getAttribute("data-pos"), "last");

  // 3. 选片弹窗深度验收：状态计数下拉、失败快捷条（仅选失败项 & 定位失败项）、搜索回车、清空筛选、焦点循环
  await tab.locator(".jy-deck-chip").click();
  await tab.getByRole("dialog", { name: "选片" }).waitFor();
  await tab.getByText("已选 4 / 4", { exact: true }).waitFor();

  // 状态计数下拉文本校验
  const filterOptions = await tab.getByLabel("按解析状态筛选").locator("option").allInnerTexts();
  assert.deepEqual(filterOptions, ["全部状态 (4)", "待解析 (0)", "可下载 (3)", "解析失败 (1)", "已入队 (0)"]);

  // 失败快捷条存在并可点击“仅选失败项”与“定位失败项”
  await tab.locator(".jy-failed-bar").getByText("有 1 项失败").waitFor();
  // 同时打开统一画质菜单截一张信息量完整的选片弹窗亮色验收图
  await tab.getByRole("button", { name: "统一画质" }).click();
  await tab.getByRole("menuitem", { name: "4K（1 个视频）", exact: true }).waitFor();
  await tab.getByRole("menuitem", { name: "1080p（2）", exact: true }).waitFor();
  await tab.getByRole("menuitem", { name: "720p（3）", exact: true }).waitFor();
  await tab.getByRole("menuitem", { name: "480p（0）", exact: true }).waitFor();
  await checkNoOverflow(tab, "选片弹窗+统一画质菜单 385 亮色");
  await tab.screenshot({ path: path.join(shotDir, "verify-02-batch-picker-385-light.png") });

  // 测试统一画质菜单反复点击（关->开->键盘ArrowDown->Esc->再开->点720p）
  await tab.getByRole("button", { name: "统一画质" }).click();
  assert.equal(await tab.getByRole("menu").count(), 0);
  await tab.getByRole("button", { name: "统一画质" }).click();
  await tab.getByRole("menu").waitFor();
  await tab.keyboard.press("ArrowDown");
  await tab.keyboard.press("Escape");
  assert.equal(await tab.getByRole("menu").count(), 0);
  assert.equal(await tab.getByRole("dialog", { name: "选片" }).count(), 1); // Esc 先关菜单不关弹窗

  // 仅选失败项 -> 仅第2条被选，定位失败项 -> 关弹窗并跳到第2条
  await tab.getByRole("button", { name: "仅选失败项" }).click();
  await tab.getByText("已选 1 / 4", { exact: true }).waitFor();
  await tab.getByRole("button", { name: "定位失败项" }).click();
  assert.equal(await tab.getByRole("dialog").count(), 0);
  await tab.locator(".jy-current-notice").getByText(/模拟线路超时/).waitFor();

  // 重试第2条
  await tab.evaluate(() => { window.allowP2 = true; });
  await tab.getByRole("button", { name: "重试本条" }).click();
  await tab.locator(".jy-batch-title").getByText("第2集 · 核心拆解", { exact: true }).waitFor();
  assert.equal(await tab.getByLabel("当前视频分辨率").inputValue(), "https://cdn.example/p2-1080.mp4");

  // 再次打开弹窗：三态全选、反选、按序号选、隐藏勾选“仅保留可见勾选”、搜索回车、清空筛选、焦点循环
  await tab.locator(".jy-deck-chip").click();
  await tab.getByRole("dialog", { name: "选片" }).waitFor();
  // 当前仅选第2条 -> 全选复选框应为 indeterminate 三态
  assert.equal(await tab.locator(".jy-select-all input").evaluate(el => el.indeterminate), true);
  // 全选 -> 4/4
  await tab.locator(".jy-select-all input").click();
  await tab.getByText("已选 4 / 4", { exact: true }).waitFor();

  // 搜索“开篇” -> 出现隐藏勾选提醒（3个隐藏） -> 点“仅保留可见勾选” -> 点“清空筛选”
  await tab.getByLabel("搜索批量标题").fill("开篇");
  assert.equal(await tab.locator(".jy-entry").count(), 1);
  await tab.getByText(/还有 3 个勾选项未显示/).waitFor();
  await tab.getByRole("button", { name: "仅保留可见勾选" }).click();
  await tab.getByRole("button", { name: "清空筛选" }).click();
  await tab.getByText("已选 1 / 4", { exact: true }).waitFor();

  // 反选 -> 变为 3/4
  await tab.getByRole("button", { name: "反选" }).click();
  await tab.getByText("已选 3 / 4", { exact: true }).waitFor();

  // 按序号选：先测错误输入，再测 1-4 仅选这些
  await tab.getByRole("button", { name: "按序号选" }).click();
  await tab.getByLabel("输入整批中的序号范围").fill("4-1");
  await tab.getByRole("button", { name: "仅选这些" }).click();
  await tab.getByText(/起点不能大于终点/).waitFor();
  await tab.getByLabel("输入整批中的序号范围").fill("1-4");
  await tab.getByRole("button", { name: "仅选这些" }).click();
  await tab.getByText("已选 4 / 4", { exact: true }).waitFor();

  // Tab / Shift+Tab 焦点循环不逸出弹窗
  await tab.locator(".jy-picker-done").focus();
  await tab.keyboard.press("Shift+Tab");
  assert.equal(await tab.evaluate(() => document.querySelector(".jy-picker")?.contains(document.activeElement)), true);

  // 统一画质设为 720p -> 验证持久化写入 localStorage["jy-batch-limit"] === "720"
  await tab.getByRole("button", { name: "统一画质" }).click();
  await tab.getByRole("menuitem", { name: "720p（4）", exact: true }).click();
  await tab.getByText(/已为 4 个视频选择 720p/).waitFor();
  assert.equal(await tab.evaluate(() => localStorage.getItem("jy-batch-limit")), "720");

  // 搜索“实战”并回车 -> 弹窗关闭直接跳到第3集
  await tab.getByLabel("搜索批量标题").fill("实战");
  await tab.getByLabel("搜索批量标题").press("Enter");
  assert.equal(await tab.getByRole("dialog").count(), 0);
  await tab.locator(".jy-batch-title").getByText("第3集 · 实战案例", { exact: true }).waitFor();

  // 4. 验证 320px 暗色 / 435px 亮色 & 暗色 无横向溢出与零按钮换行，保存 320 暗色对照截图
  for (const [width, height, scheme, saveShot] of [
    [320, 660, "dark", true],
    [435, 740, "light", false],
    [435, 740, "dark", false]
  ]) {
    await tab.setViewportSize({ width, height });
    await tab.emulateMedia({ colorScheme: scheme });
    await tab.waitForTimeout(80);
    await checkNoOverflow(tab, `主卡 ${width} ${scheme}`);
    if (saveShot) await tab.screenshot({ path: path.join(shotDir, "verify-05-batch-main-320-dark.png") });
    await tab.locator(".jy-deck-chip").click();
    await tab.getByRole("dialog", { name: "选片" }).waitFor();
    await tab.waitForTimeout(200);
    await checkNoOverflow(tab, `选片弹窗 ${width} ${scheme}`);
    if (saveShot) await tab.screenshot({ path: path.join(shotDir, "verify-06-batch-picker-320-dark.png") });
    await tab.getByRole("button", { name: "完成" }).click();
    await tab.waitForTimeout(160);
  }

  // 5. 提交下载并验证全部按 720p 入队
  await tab.setViewportSize({ width: 385, height: 740 });
  await tab.emulateMedia({ colorScheme: "light" });
  await tab.getByRole("button", { name: /开始下载（4）/ }).click();
  await tab.waitForFunction(() => window.submitted.length === 4);
  const submitted = await tab.evaluate(() => window.submitted);
  assert.deepEqual(submitted.map(s => s.format), ["720p", "720p", "720p", "720p"]);

  // 6. 验证画质偏好持久化：刷新侧栏后重新粘贴，新解析的视频自动默认选择 720p
  await tab.reload();
  await tab.evaluate(() => { window.allowP2 = true; });
  await pasteText([
    "https://www.bilibili.com/video/BV1oq4y1S7T1/?p=1",
    "https://www.bilibili.com/video/BV1oq4y1S7T1/?p=4"
  ].join("\n"));
  await tab.locator("form.probe").evaluate(e => e.requestSubmit());
  await tab.getByText("第1集 · 开篇导览", { exact: true }).waitFor();
  assert.equal(await tab.getByLabel("当前视频分辨率").inputValue(), "https://cdn.example/p1-720.mp4");

  assert.deepEqual(pageErrors, [], "存在 pageerror: " + JSON.stringify(pageErrors));
  assert.deepEqual(consoleErrors, [], "存在 console.error: " + JSON.stringify(consoleErrors));
  console.log("通过 批量下载全链路深度验收（手势/滚轮/键盘/右键/箭头、预加载、独立画质、失败快捷条、三态/筛选/按序号/反选/统一画质、偏好持久化、B站选集衔接、双主题响应式）");
})().catch(err => {
  console.error(err.stack || err);
  process.exitCode = 1;
}).finally(async () => {
  await ctx?.close();
});

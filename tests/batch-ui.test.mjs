import test from "node:test";
import assert from "node:assert/strict";
import "../extension/batch.js";

const {
  links, selectItem, useBatch, List, playlistLink,
  parseRange, matchesEntry, applyQuality, sizeSummary, matchPreferred, qualityHeight,
  LIMIT_STORAGE_KEY, loadSavedLimit, saveLimit, summarizeStates, qualityMenuOptions,
  neighborPosters, resolveWheelStep
} = globalThis.JiyingBatch;

test("保持全部公共导出 API 完整可用", () => {
  for (const fn of [links, selectItem, useBatch, List, playlistLink, parseRange, matchesEntry, applyQuality, sizeSummary, matchPreferred, qualityHeight]) {
    assert.equal(typeof fn, "function");
  }
  assert.equal(LIMIT_STORAGE_KEY, "jy-batch-limit");
});

test("按序号选择支持全角数字、中文标点、连续范围与越界拦截", () => {
  const entries = [1, 2, 3, 5, 8, 9, 10].map(index => ({ index }));
  const ok = parseRange("１-３， 5、８～10", entries);
  assert.equal(ok.ok, true);
  assert.deepEqual([...ok.indexes].sort((a, b) => a - b), [1, 2, 3, 5, 8, 9, 10]);

  assert.equal(parseRange("", entries).ok, false);
  assert.match(parseRange("5-2", entries).error, /起点不能大于终点/);
  assert.match(parseRange("1-5", entries).error, /没有序号 4/);
  assert.equal(parseRange("1, ", entries).ok, false);
  assert.equal(parseRange("99999999999999999999", entries).ok, false);
});

test("选片筛选支持标题关键词、精确序号和五种状态", () => {
  const rows = [
    { index: 1, title: "第一课：环境搭建", added: false, ready: false, probeFailed: false },
    { index: 2, title: "第二课：核心原理", added: false, ready: true, selectedUrl: "u2" },
    { index: 3, title: "第三课：实战演示", added: false, ready: false, probeFailed: true },
    { index: 4, title: "第四课：总结", added: true, ready: true, selectedUrl: "u4" }
  ];
  assert.deepEqual(rows.filter(r => matchesEntry(r, "核心")).map(r => r.index), [2]);
  assert.deepEqual(rows.filter(r => matchesEntry(r, "３")).map(r => r.index), [3]);
  assert.deepEqual(rows.filter(r => matchesEntry(r, "", "waiting")).map(r => r.index), [1]);
  assert.deepEqual(rows.filter(r => matchesEntry(r, "", "ready")).map(r => r.index), [2]);
  assert.deepEqual(rows.filter(r => matchesEntry(r, "", "failed")).map(r => r.index), [3]);
  assert.deepEqual(rows.filter(r => matchesEntry(r, "", "submitted")).map(r => r.index), [4]);
});

test("状态计数统计与筛选口径一致并涵盖提交失败项", () => {
  const rows = [
    { index: 1, added: false, ready: false, probeFailed: false },
    { index: 2, added: false, ready: false, probeFailed: false },
    { index: 3, added: false, ready: true, selectedUrl: "u3" },
    { index: 4, added: false, ready: true, selectedUrl: "u4", submitFailed: true },
    { index: 5, added: false, ready: false, probeFailed: true },
    { index: 6, added: true, ready: true, selectedUrl: "u6" }
  ];
  const counts = summarizeStates(rows);
  assert.deepEqual(counts, { all: 6, waiting: 2, ready: 2, failed: 2, submitted: 1 });
  for (const key of ["all", "waiting", "ready", "failed", "submitted"]) {
    assert.equal(counts[key], rows.filter(r => matchesEntry(r, "", key)).length);
  }
});

test("统一画质仅匹配对应档位，缺失档位返回空以保留原选择", () => {
  const row = {
    ready: true,
    direct: false,
    items: [
      { url: "4k", format: "2160p", height: 2160, fps: 60, downloadable: true, source: "bilibili" },
      { url: "1080", format: "1080p", height: 1080, fps: 60, downloadable: true, source: "bilibili" },
      { url: "720", format: "720p", height: 720, fps: 30, downloadable: true, source: "bilibili" }
    ]
  };
  assert.equal(applyQuality(row, 0)?.url, "4k");
  assert.equal(applyQuality(row, 2160)?.url, "4k");
  assert.equal(applyQuality(row, 1080)?.url, "1080");
  assert.equal(applyQuality(row, 480), null);
});

test("统一画质菜单精准统计每个档位命中的已选视频数", () => {
  const make = (heights, extra = {}) => ({
    checked: true,
    added: false,
    ready: true,
    direct: false,
    items: heights.map(h => ({ url: "u-" + h, format: h + "p", height: h, downloadable: true, source: "bilibili" })),
    ...extra
  });
  const rows = [
    make([2160, 1080, 720]),
    make([1080, 720]),
    make([720, 480]),
    make([2160, 1080], { checked: false }), // 未勾选不计入
    make([2160, 1080], { added: true }),    // 已入队不计入
    make([1080], { direct: true })          // 直链不计入
  ];
  const opts = qualityMenuOptions(rows);
  assert.deepEqual(opts.map(o => [o.value, o.count, o.label]), [
    [0, 3, "各自最高画质（3）"],
    [2160, 1, "4K（1 个视频）"],
    [1080, 2, "1080p（2）"],
    [720, 3, "720p（3）"],
    [480, 1, "480p（1）"]
  ]);
  // 无 4K 命中时自动隐藏 4K 菜单项
  const without4k = qualityMenuOptions([make([1080, 720])]);
  assert.equal(without4k.some(o => o.value === 2160), false);
});

test("默认批量画质偏好持久化读写与非法值兜底", () => {
  const map = new Map();
  const storage = {
    getItem: k => map.has(k) ? map.get(k) : null,
    setItem: (k, v) => map.set(k, String(v))
  };
  assert.equal(loadSavedLimit(storage), 0);
  assert.equal(saveLimit(1080, storage), 1080);
  assert.equal(map.get("jy-batch-limit"), "1080");
  assert.equal(loadSavedLimit(storage), 1080);

  // 非法值自动回退到 0（最高可用画质）
  assert.equal(saveLimit(999, storage), 0);
  assert.equal(loadSavedLimit(storage), 0);
  map.set("jy-batch-limit", "bad");
  assert.equal(loadSavedLimit(storage), 0);

  // 存储受限抛错时静默降级不崩溃
  const broken = {
    getItem() { throw Error("denied"); },
    setItem() { throw Error("denied"); }
  };
  assert.equal(loadSavedLimit(broken), 0);
  assert.equal(saveLimit(720, broken), 720);
});

test("相邻封面预加载按距离优先收集前后 2 张并跳过失败与重复地址", () => {
  const rows = [
    { poster: "https://img.example/0.jpg" },
    { poster: "https://img.example/1.jpg" },
    { poster: "https://img.example/2.jpg" },
    { poster: "https://img.example/3.jpg" },
    { poster: "https://img.example/4.jpg" },
    { poster: "https://img.example/5.jpg" }
  ];
  assert.deepEqual(
    neighborPosters(rows, 2, 2, { "https://img.example/1.jpg": true }),
    [
      "https://img.example/3.jpg",
      "https://img.example/4.jpg",
      "https://img.example/0.jpg"
    ]
  );
  // 首条支持循环向尾预加载，且过滤非法协议
  const edge = [
    { poster: "https://img.example/a.jpg" },
    { poster: "javascript:bad" },
    { poster: "https://img.example/c.jpg" },
    { poster: "https://img.example/c.jpg" }
  ];
  assert.deepEqual(neighborPosters(edge, 0, 2), ["https://img.example/c.jpg"]);
});

test("封面区滚轮翻片区分横纵向、边界放行与防抖冷却", () => {
  const state = { acc: 0, dir: 0, lastEventAt: 0, lastFlipAt: 0 };
  // 首条向上滚放行给外层页面，不拦截
  assert.deepEqual(
    resolveWheelStep({ deltaY: -80, count: 3, currentIdx: 0, now: 1000, state }),
    { step: 0, prevent: false }
  );
  // 末条向下滚同样放行
  assert.deepEqual(
    resolveWheelStep({ deltaY: 80, count: 3, currentIdx: 2, now: 1050, state }),
    { step: 0, prevent: false }
  );
  // 触控板细碎纵向滚动需累加到阈值才翻片
  assert.deepEqual(
    resolveWheelStep({ deltaY: 12, count: 3, currentIdx: 0, now: 1100, state }),
    { step: 0, prevent: true }
  );
  assert.deepEqual(
    resolveWheelStep({ deltaY: 14, count: 3, currentIdx: 0, now: 1120, state }),
    { step: 1, prevent: true }
  );
  // 冷却期内惯性滚轮不连翻
  assert.deepEqual(
    resolveWheelStep({ deltaY: 60, count: 3, currentIdx: 1, now: 1200, state }),
    { step: 0, prevent: true }
  );
  // 冷却后横向滚轮即使在首条也支持循环翻片并拦截
  assert.deepEqual(
    resolveWheelStep({ deltaX: -40, count: 3, currentIdx: 0, now: 1500, state }),
    { step: -1, prevent: true }
  );
  // Ctrl/Meta 缩放手势不误触发翻片
  assert.deepEqual(
    resolveWheelStep({ deltaY: 100, ctrlKey: true, count: 3, currentIdx: 1, now: 2000, state }),
    { step: 0, prevent: false }
  );
});

test("批量体积估算区分全部已知与部分未知", () => {
  const full = [
    { ready: true, selectedUrl: "a", items: [{ url: "a", size: 1048576 * 12 }] },
    { ready: true, selectedUrl: "b", items: [{ url: "b", estimatedSize: 1048576 * 8 }] }
  ];
  assert.equal(sizeSummary(full), "约 20.0 MB");

  const partial = [...full, { ready: true, selectedUrl: "c", items: [{ url: "c" }] }];
  assert.equal(sizeSummary(partial), "已知约 20.0 MB，另有 1 个大小未知");
  assert.equal(sizeSummary([{ ready: true, selectedUrl: "c", items: [{ url: "c" }] }]), "");
});

test("提交前刷新临时地址时精准还原用户已选画质档位", () => {
  const fresh = [
    { url: "new-2160", format: "2160p", height: 2160, fps: 60, downloadable: true, source: "bilibili" },
    { url: "new-1080-60", format: "1080p", height: 1080, fps: 60, downloadable: true, source: "bilibili" },
    { url: "new-1080-30", format: "1080p", height: 1080, fps: 30, downloadable: true, source: "bilibili" },
    { url: "new-720", format: "720p", height: 720, fps: 30, downloadable: true, source: "bilibili" }
  ];
  assert.equal(matchPreferred(fresh, { url: "old-1080", format: "1080p", height: 1080, fps: 30 }).url, "new-1080-30");
  assert.equal(matchPreferred(fresh, { url: "old-1440", format: "1440p", height: 1440 }).url, "new-1080-60");
});

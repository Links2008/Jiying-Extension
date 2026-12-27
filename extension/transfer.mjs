const temporary = new Set([408, 425, 429, 500, 502, 503, 504]);
export const minParallelBytes=2*1024*1024;
export function connectionLimit(value) {
  return [1,2,4,8].includes(Number(value))?Number(value):8;
}
// 每路至少分配约 1 MiB。普通 HTTP 保留六个连接，支持多路复用时可开到八路。
export function planRanges(bytes,threads,protocol="") {
  const cap=protocol.startsWith("http/1")?6:8;
  const lanes=Math.min(connectionLimit(threads),cap,Math.max(1,Math.floor(bytes/1048576)));
  const partSize=Math.min(Math.floor(32*1048576/lanes),8*1048576,Math.ceil(bytes/lanes));
  return {lanes,partSize};
}

function pause(ms, signal) {
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", stop);
      resolve();
    }, ms);
    function stop() {
      clearTimeout(timer);
      reject(signal.reason);
    }
    signal.addEventListener("abort", stop, { once: true });
  });
}

function retryable(message, delay = 0) {
  return Object.assign(Error(message), { temporary: true, delay });
}

// 仅重试当前分片。已接收的前缀在下一次尝试中不再计入进度。
export async function fetchPart(url, options) {
  const { signal, limit, range, credentials = "omit", checkpoint, progress } = options;
  let highWater = 0;
  for (let attempt = 0; ; attempt++) {
    if (checkpoint) await checkpoint();
    if (options.cooldown) await options.cooldown();
    signal.throwIfAborted();
    const idle = new AbortController();
    let timer, reader, error;
    const reset = () => {
      clearTimeout(timer);
      timer = setTimeout(() => idle.abort(), range ? 30000 : 12000);
    };
    reset();
    try {
      const response = await fetch(url, {
        credentials, cache: "no-store", redirect: range ? "follow" : "error",
        signal: AbortSignal.any([signal, idle.signal]),
        headers: range ? { Range: "bytes=" + range.start + "-" + range.end, "If-Range": range.tag.value } : {}
      });
      reader = response.body?.getReader();
      const headers = response.headers;
      if (temporary.has(response.status)) {
        const hint = headers.get("retry-after");
        const delay = hint && /^\d+$/.test(hint) ? Number(hint) * 1000 : (Date.parse(hint) - Date.now()) || 0;
        if (response.status===429 || delay>0) {
          const backoff=Math.max(delay||0,1000*2**attempt);
          options.onThrottle?.(backoff);
          if (delay>15000 || attempt>=2)
            throw Object.assign(Error("来源暂时限流，请稍后重试。"),{rateLimited:true});
          throw retryable("来源暂时限流，正在降低并发。",backoff);
        }
        throw retryable("服务器暂时不可用（" + response.status + "）", delay);
      }
      const plain = !headers.has("content-encoding") || headers.get("content-encoding") === "identity";
      const length = plain ? Number(headers.get("content-length")) : 0;
      if (!Number.isSafeInteger(length) || length < 0) throw Error("媒体长度无效。");
      if (range) {
        if (response.status !== 206 || response.url !== range.resolvedUrl || !plain ||
            headers.get("content-range") !== "bytes " + range.start + "-" + range.end + "/" + range.size ||
            headers.get(range.tag.name) !== range.tag.value || (length && length !== limit))
          throw Error("分片范围或文件版本已变化。");
      } else if (response.status !== 200 || length > limit) {
        throw Error("流媒体请求失败或分片过大（" + response.status + "）。");
      }
      if (!reader) throw Error("媒体返回空内容。");
      const expected = range ? limit : length;
      const bytes = expected ? new Uint8Array(expected) : null;
      const chunks = [];
      let received = 0;
      while (true) {
        reset();
        const {done, value} = await reader.read();
        if (done) break;
        if (received + value.byteLength > limit || (expected && received + value.byteLength > expected))
          throw Error("媒体分片超过允许长度。");
        if (bytes) bytes.set(value, received);
        else chunks.push(value);
        received += value.byteLength;
        if (received > highWater) {
          const delta = received - highWater;
          highWater = received;
          const pending=progress?.(delta);
          if (pending) await pending;
        }
      }
      if (!received || (expected && received !== expected)) throw retryable("分片提前结束。");
      if (bytes) return bytes;
      const output = new Uint8Array(received);
      let offset = 0;
      for (const chunk of chunks) {
        output.set(chunk, offset);
        offset += chunk.byteLength;
      }
      return output;
    } catch (cause) {
      signal.throwIfAborted();
      error = idle.signal.aborted ? retryable("连接长时间无响应。") : cause;
      if (attempt >= 2 || !(error.temporary || error instanceof TypeError)) throw error;
    } finally {
      clearTimeout(timer);
      if (reader) {
        await reader.cancel().catch(() => {});
        reader.releaseLock();
      }
    }
    await pause(Math.max(error.delay || 0, 450 * 2 ** attempt), signal);
  }
}

export async function rangedDownload(file, url, range, threads, signal, report, checkpoint = async () => {},
    schedule = fn => fn(), credentials = "omit", offset = 0) {
  if (!Number.isSafeInteger(offset) || offset < 0 || offset >= range.size) throw Error("续传位置无效");
  if (offset && (await file.getFile()).size !== offset) throw Error("已下载前缀长度不一致");
  signal.throwIfAborted();
  const stop = new AbortController();
  const combined = AbortSignal.any([signal, stop.signal]);
  // 跨连接共享 32 MiB 的分片预算，限流后未分配的分片由较少的连接继续。
  const {partSize,lanes}=planRanges(range.size-offset,threads,range.protocol);
  let activeLimit=lanes, resumeAt=0;
  function slowDown(ms) {
    if (Date.now()>=resumeAt) activeLimit=Math.max(1,Math.floor(activeLimit/2));
    resumeAt=Math.max(resumeAt,Date.now()+ms);
  }
  async function waitForServer() {
    while (resumeAt>Date.now()) await pause(resumeAt-Date.now(),combined);
  }
  let next = offset, written = offset, received = offset, last = 0, failure, stream;
  function progress(count) {
    received += count;
    if (Date.now() - last >= 350 && received < range.size) {
      last = Date.now();
      return report(received, range.size, activeLimit);
    }
  }
  async function worker(_,index) {
    try {
      for (;;) {
        combined.throwIfAborted();
        const start = next;
        if (start >= range.size || index>=activeLimit) return;
        next += partSize;
        const end = Math.min(start + partSize, range.size) - 1;
        const bytes = await schedule(() => fetchPart(url, {
          signal: combined, limit: end - start + 1, range: { ...range, start, end },
          credentials, checkpoint, progress, cooldown:waitForServer,onThrottle:slowDown
        }));
        await checkpoint();
        combined.throwIfAborted();
        await stream.write({ type: "write", position: start, data: bytes });
        written += bytes.byteLength;
      }
    } catch (error) {
      failure ??= error;
      stop.abort();
    }
  }
  try {
    stream = await file.createWritable({ keepExistingData: offset > 0 });
    await Promise.all(Array.from({length: lanes}, worker));
    if (failure) throw failure;
    signal.throwIfAborted();
    if (written !== range.size) throw Error("下载分片覆盖不完整");
    await stream.close();
    stream = null;
    const result = await file.getFile();
    if (result.size !== range.size) throw Error("合并后的文件长度不正确");
    await report(range.size, range.size, activeLimit);
    return result;
  } finally {
    stop.abort();
    if (stream) await stream.abort().catch(() => {});
  }
}

export function readHls(url, limit, signal, progress) {
  return fetchPart(url, { limit, signal, progress });
}

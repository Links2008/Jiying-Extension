const temporary = new Set([408, 425, 429, 500, 502, 503, 504]);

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
        if (delay > 15000) throw Error("来源暂时限流，请稍后重试。");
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
          await progress?.(delta);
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
  // 大文件按 8 MiB 切片，四路同时读取时最多保留四个待写缓冲区。
  const partSize = Math.min(8 * 1024 * 1024, Math.ceil((range.size - offset) / threads));
  const lanes = Math.min(threads, Math.ceil((range.size - offset) / partSize));
  let next = offset, written = offset, received = offset, last = 0, failure, stream;
  async function progress(count) {
    received += count;
    if (Date.now() - last >= 350 && received < range.size) {
      last = Date.now();
      await report(received, range.size, lanes);
    }
  }
  async function worker() {
    try {
      for (;;) {
        combined.throwIfAborted();
        const start = next;
        if (start >= range.size) return;
        next += partSize;
        const end = Math.min(start + partSize, range.size) - 1;
        const bytes = await schedule(() => fetchPart(url, {
          signal: combined, limit: end - start + 1, range: { ...range, start, end },
          credentials, checkpoint, progress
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
    await report(range.size, range.size, lanes);
    return result;
  } finally {
    stop.abort();
    if (stream) await stream.abort().catch(() => {});
  }
}

export function readHls(url, limit, signal, progress) {
  return fetchPart(url, { limit, signal, progress });
}

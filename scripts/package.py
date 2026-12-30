"""先构建候选 ZIP 与校验文件。只有公开回读的 ZIP 字节完全一致才允许切换稳定清单。"""
import argparse
import hashlib
import json
import os
import re
import zipfile
from pathlib import Path

root = Path(__file__).resolve().parents[1]
source = root / "extension"
helpers = root / "updater"
manifest = json.loads((source / "manifest.json").read_text("utf-8"))
version = manifest["version"]
preview = "测试版" in manifest.get("version_name", "")
if not re.fullmatch(r"(?:0|[1-9][0-9]{0,4})(?:\.(?:0|[1-9][0-9]{0,4})){2,3}", version) or any(
        int(part) > 65535 for part in version.split(".")):
    raise ValueError("扩展版本号无效")
notes = json.loads((root / "notes.json").read_text("utf-8"))[version]
if not isinstance(notes, list) or not 1 <= len(notes) <= 10 or any(
        not isinstance(note, str) or not note.strip() or len(note.encode("utf-16-le")) > 360 for note in notes):
    raise ValueError("正式版需要 1 到 10 条更新说明，每条最多 180 个字符")
dist = root / "dist"
dist.mkdir(exist_ok=True)
output = dist / (f"即影-Chrome下载插件-{version}-本地测试版.zip" if preview else f"Jiying-Extension-{version}.zip")
allowed = {".js", ".mjs", ".html", ".css", ".json", ".txt", ".png"}
args = argparse.ArgumentParser(description=__doc__)
args.add_argument("--publish-feed", type=Path, metavar="PUBLIC_ZIP", help="比对回读包成功后写入稳定清单")
params = args.parse_args()
if params.publish_feed and (preview or params.publish_feed.resolve() == output.resolve() or not params.publish_feed.is_file()):
    raise ValueError("必须指定单独回读的正式版 ZIP，测试版不能更新稳定清单")
entries = {}
names = set()
for item in sorted(source.rglob("*")):
    if item.is_symlink() or getattr(item, "is_junction", lambda: False)():
        raise ValueError(f"不可打包链接 {item}")
    if item.is_dir() or item == source / "jiying-install.json":
        continue
    rel = item.relative_to(source)
    if not item.is_file() or item.suffix not in allowed or len(rel.parts) > 8 or len(str(rel)) > 180:
        raise ValueError(f"不应打包的文件 {item}")
    if any(re.search(r'^[.]|[. ]$|^(con|prn|aux|nul|com\d|lpt\d)(\.|$)|[<>:"|?*\x00-\x1f]', s, re.I)
           for s in rel.parts) or rel.as_posix().casefold() in names:
        raise ValueError(f"Windows 文件名异常或重复 {item}")
    if item.stat().st_size > 16 * 1024**2:
        raise ValueError(f"更新包单个文件过大 {item}")
    names.add(rel.as_posix().casefold())
    entries["即影插件/" + rel.as_posix()] = item
for needed in ["manifest.json", "panel.js", "background.js", "bili-list.js", "weibo.js", "sidepanel.html", "quick-update.html",
               "studio.html", "offscreen.html", "updates.mjs", "assets/logo.png"]:
    if "即影插件/" + needed not in entries:
        raise ValueError("缺少必要文件 " + needed)
for name in ["启用一键热更新.cmd", "install.ps1", "host.cmd", "host.ps1", "desktop.ps1"]:
    item = helpers / name
    if not item.is_file() or item.is_symlink() or not item.stat().st_size:
        raise ValueError(f"缺少本机助手文件 {item}")
    if item.suffix == ".ps1" and not item.read_bytes().startswith(b"\xef\xbb\xbf"):
        raise ValueError(f"Windows PowerShell 脚本需使用 UTF-8 BOM {item}")
    entries[name] = item
if len(entries) > 300 or sum(item.stat().st_size for item in entries.values()) > 64 * 1024**2:
    raise ValueError("内容超过助手安装限制")
candidate = output.with_suffix(".zip.part")
try:
    with zipfile.ZipFile(candidate, "w") as archive:
        for name, item in entries.items():
            info = zipfile.ZipInfo(name, date_time=(2026, 12, 29, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, item.read_bytes(), compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
    with zipfile.ZipFile(candidate) as archive:
        if archive.testzip() or archive.namelist() != list(entries) or candidate.stat().st_size > 32 * 1024**2:
            raise ValueError("压缩包完整性或大小检查失败")
        for name, item in entries.items():
            if archive.read(name) != item.read_bytes():
                raise ValueError("打包期间文件已变动 " + name)
    digest = hashlib.sha256(candidate.read_bytes()).hexdigest()
    if params.publish_feed and hashlib.sha256(params.publish_feed.read_bytes()).hexdigest() != digest:
        raise ValueError("公开包与当前源码生成的 ZIP 不一致，保留原更新清单")
    os.replace(candidate, output)
finally:
    candidate.unlink(missing_ok=True)
output.with_suffix(".zip.sha256").write_text(digest + "  " + output.name + "\n", encoding="utf-8", newline="\n")
if not preview:
    feed = dict(product="Jiying-Extension", channel="stable", version=version, notes=notes, sha256=digest)
    content = json.dumps(feed, ensure_ascii=False, indent=2) + "\n"
    (dist / f"extension-{version}.json").write_text(content, encoding="utf-8", newline="\n")
    if params.publish_feed:
        target = root / "updates" / "extension.json"
        target.parent.mkdir(exist_ok=True)
        old = json.loads(target.read_text("utf-8")) if target.exists() else {}
        def parts(value):
            return (list(map(int, value.split("."))) + [0])[:4]
        if old.get("version") and (parts(old["version"]) > parts(version) or (
                parts(old["version"]) == parts(version) and old.get("sha256") != digest)):
            raise ValueError("拒绝回退正式版或替换同版本的已发布文件")
        temp = target.with_suffix(".json.part")
        temp.write_text(content, encoding="utf-8", newline="\n")
        os.replace(temp, target)
        print("已写入正式清单", target.name)
print(output.name, len(entries), output.stat().st_size, digest)

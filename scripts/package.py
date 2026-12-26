"""将独立插件打包并生成稳定版更新清单。"""
import hashlib
import json
import zipfile
from pathlib import Path

root = Path(__file__).resolve().parents[1]
source = root / "extension"
manifest = json.loads((source / "manifest.json").read_text("utf-8"))
version = manifest["version"]
preview = "测试版" in manifest.get("version_name", "")
notes = json.loads((root / "notes.json").read_text("utf-8"))[version]
output = root / "dist" / (f"即影-Chrome下载插件-{version}-本地测试版.zip" if preview else f"Jiying-Extension-{version}.zip")
output.parent.mkdir(exist_ok=True)
files = sorted(p for p in source.rglob("*") if p.is_file())
allowed = {".js", ".mjs", ".html", ".css", ".json", ".txt", ".png"}
with zipfile.ZipFile(output, "w") as archive:
    for file in files:
        relative = file.relative_to(source)
        if file.suffix not in allowed or file.is_symlink() or any(s.startswith(".") for s in relative.parts):
            raise ValueError(f"不应打包的文件 {file}")
        info = zipfile.ZipInfo("即影插件/" + relative.as_posix(), date_time=(2026, 12, 26, 0, 0, 0))
        info.create_system = 3
        info.external_attr = 0o100644 << 16
        archive.writestr(info, file.read_bytes(), compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
with zipfile.ZipFile(output) as archive:
    if archive.testzip() or len(archive.namelist()) != len(files):
        raise ValueError("压缩包完整性检查失败")
    for file in files:
        assert archive.read("即影插件/" + file.relative_to(source).as_posix()) == file.read_bytes()
digest = hashlib.sha256(output.read_bytes()).hexdigest()
feed = dict(product="Jiying-Extension", channel="stable", version=version, notes=notes, sha256=digest)
if preview:
    output.with_suffix(".zip.sha256").write_text(digest + "  " + output.name + "\n", encoding="utf-8")
else:
    target = root / "updates" / "extension.json"
    target.parent.mkdir(exist_ok=True)
    target.write_text(json.dumps(feed, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
print(output.name, len(files), output.stat().st_size, digest)

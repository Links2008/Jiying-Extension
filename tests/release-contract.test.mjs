import {test} from "node:test";
import {existsSync,readFileSync,readdirSync} from "node:fs";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
const manifest=JSON.parse(read("extension/manifest.json"));
const files=readdirSync(new URL("../extension/",import.meta.url),{recursive:true}).map(p=>p.replaceAll("\\","/"));
const install=read("updater/install.ps1"),host=read("updater/host.ps1"),updates=read("extension/updates.mjs");
test("安装脚本、助手、扩展的身份一致，按需申请标签页和通知权限",()=>{
  const hash=createHash("sha256").update(Buffer.from(manifest.key,"base64")).digest("hex");
  const id=Array.from(hash.slice(0,32),c=>"abcdefghijklmnop"[parseInt(c,16)]).join("");
  assert.equal(id,"dgmojgapobdgjmcjocckjagngfeopjpe");
  assert.ok(install.includes("chrome-extension://"+id+"/"));
  for(const file of [host,install])assert.ok(file.includes(manifest.key));
  assert.equal(manifest.manifest_version,3);
  assert.equal(manifest.background.service_worker,"background.js");
  assert.equal(manifest.background.type,"module");
  assert.equal(manifest.side_panel.default_path,"sidepanel.html");
  assert.deepEqual(manifest.host_permissions,[]);
  assert.equal(manifest.permissions.includes("cookies"),false);
  for(const optional of ["tabs","notifications"]){
    assert.ok(manifest.optional_permissions.includes(optional));
    assert.ok(!manifest.permissions.includes(optional));
  }
  for(const api of ["nativeMessaging","alarms","downloads","sidePanel","storage"])assert.ok(manifest.permissions.includes(api));
});
test("扩展页面入口、脚本、样式及本机助手文件齐备，禁止远程脚本和内联事件",()=>{
  for(const path of files.filter(p=>p.endsWith(".html"))){
    const html=read("extension/"+path);
    for(const match of html.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)=["']([^"']+)["']/gi)){
      assert.ok(files.includes(match[1]),path+" 引用了未打包的资源 "+match[1]);
    }
    assert.doesNotMatch(html,/<script(?![^>]*\bsrc=)|\son\w+=|javascript:/i);
  }
  for(const file of ["host.ps1","host.cmd","desktop.ps1","install.ps1","启用一键热更新.cmd"]){
    assert.ok(existsSync(new URL("../updater/"+file,import.meta.url)));
    assert.ok(read("scripts/package.py").includes(file));
  }
  assert.doesNotMatch(manifest.content_security_policy.extension_pages,/unsafe-(?:eval|inline)/);
});
test("浏览器与助手使用固定正式源，包内不允许替换助手或泄露安装标记",()=>{
  const feed="https://raw.githubusercontent.com/Links2008/Jiying-Extension/main/updates/extension.json";
  const releases="https://github.com/Links2008/Jiying-Extension/releases";
  for(const script of [host,updates])assert.ok(script.includes(feed) && script.includes(releases));
  assert.match(host,/if \(-not \$full\.StartsWith\('即影插件\//);
  assert.match(host,/\$rel -eq 'jiying-install\.json'/);
  assert.match(read("scripts/package.py"),/item == source \/ "jiying-install.json"/);
  assert.match(read(".gitignore"),/extension\/jiying-install\.json/);
});
test("本地工具使用的控件都能在页面找到，ID 不重复",()=>{
  const ids=[...read("extension/studio.html").matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(ids.length,new Set(ids).size);
  for(const name of ["studio.js","caption-editor.mjs"]){
    for(const ref of read("extension/"+name).matchAll(/(?:byId|el)\("([^"]+)"\)/g))assert.ok(ids.includes(ref[1]),name+" 缺少 "+ref[1]);
  }
});
test("版本与使用说明同步，更新文案适合侧栏展示",()=>{
  const notes=JSON.parse(read("notes.json"))[manifest.version];
  assert.ok(notes.length && notes.length<=10);
  for(const line of notes)assert.ok(line.length<=180 && line.trim());
  if(manifest.version_name?.includes("测试版"))return;
  assert.ok(read("extension/使用说明.txt").includes(manifest.version));
  assert.ok(read("README.md").includes("/v"+manifest.version+"/Jiying-Extension-"+manifest.version+".zip"));
});

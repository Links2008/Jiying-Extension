// 使用 npm 安装 mediabunny@1.65.2 与 esbuild@0.25.12 后执行。运行时不需要联网加载依赖。
const path=require("node:path");
const root=path.resolve(__dirname,"..");
const fs=require("node:fs");
const verify=process.argv.includes("--check");
const out=path.join(root,"extension/clip-runtime.mjs");
const built=require("esbuild").buildSync({
  entryPoints:[path.join(root,"src/clip-runtime.js")],
  nodePaths:process.env.NODE_PATH?.split(path.delimiter) || [],
  bundle:true,platform:"browser",format:"esm",minify:true,charset:"utf8",
  banner:{js:"/* Mediabunny 1.65.2 · MPL-2.0 · 见 third-party 目录 */"},
  outfile:out,write:!verify
});
if(verify && !fs.readFileSync(out).equals(built.outputFiles[0].contents)){
  throw Error("clip-runtime.mjs 与源文件不一致，请先执行 npm run build:clip。");
}

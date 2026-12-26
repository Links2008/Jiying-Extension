// 使用 npm 安装 mediabunny@1.65.2 与 esbuild@0.25.12 后执行。运行时不需要联网加载依赖。
const path=require("node:path");
const root=path.resolve(__dirname,"..");
require("esbuild").buildSync({
  entryPoints:[path.join(root,"src/clip-runtime.js")],
  nodePaths:process.env.NODE_PATH?.split(path.delimiter) || [],
  bundle:true,platform:"browser",format:"esm",minify:true,charset:"utf8",
  banner:{js:"/* Mediabunny 1.65.2 · MPL-2.0 · 见 third-party 目录 */"},
  outfile:path.join(root,"extension/clip-runtime.mjs")
});

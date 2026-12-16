const fs=require("node:fs")
const {buildSync}=require("esbuild")
const options={bundle:true,format:"esm",minify:true}
const source=["src/online.js","src/sync.js"].map(path=>fs.readFileSync(path,"utf8")).join("\n")
buildSync({...options,stdin:{contents:source,resolveDir:process.cwd()},external:["/reports.js"],outfile:"public/app.js"})
buildSync({...options,entryPoints:["src/reports.js"],outfile:"public/reports.js"})

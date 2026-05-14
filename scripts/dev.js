import minimist from "minimist";
import { createRequire } from "module";
import * as esbuild from "esbuild";
import {dirname, resolve} from "path"
import { fileURLToPath } from "url";
const args=minimist(process.argv.slice(2))
const __filename=fileURLToPath(import.meta.url)
const __dirname=dirname(__filename)
const require=createRequire(import.meta.url)
console.log(args);
let pkg = {};
const target =args._[0]
const format =args.f//打包后的模块规范

const entry=resolve(__dirname,`../packages/${target}/src/index.ts`)

esbuild.context({
    entryPoints:[entry],
    outfile:resolve(__dirname,`../packages/${target}/dist/${target}/index.js`),
    bundle:true,
    platform:"browser",
    sourcemap:true,
    format,
    globalName:pkg.buildOptins?.globalName
}).then((ctx)=>{
    console.log('stat dev');
    return ctx.watch()
    
})

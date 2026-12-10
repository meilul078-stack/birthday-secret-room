import fs from 'node:fs/promises';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
const backendRequire=createRequire(new URL('../backend/package.json',import.meta.url));let esbuild;try{esbuild=backendRequire('esbuild');}catch{esbuild=createRequire(backendRequire.resolve('wrangler/package.json'))('esbuild');}
const root=path.resolve(fileURLToPath(new URL('../',import.meta.url))),site=path.join(root,'site'),out=path.join(site,'runtime');
await fs.mkdir(out,{recursive:true});
// Explicit stylesheet order matches the established page, including overrides.
const css=['styles.css','particle-game.css','paper-boats.css','letter-typewriter.css','november21.css','solo-gallery.css','birthday-flow.css','television-wall.css','november23.css','camera-booth.css','house-arrival.css','weibo-gallery.css','appearances-globe.css','splash-announcement.css'];
const cssSource=css.map(name=>'@import "./'+name+'";').join('\n');
const common={bundle:true,minify:true,target:['safari15','chrome100'],metafile:true,entryNames:'[name]-[hash]',logLevel:'warning'};
const js=await esbuild.build({...common,entryPoints:{boot:path.join(site,'boot.js')},outdir:out,splitting:true,format:'esm',chunkNames:'chunk-[hash]',banner:{js:'if (!globalThis.__birthdayRuntimeStarted) { globalThis.__birthdayRuntimeStarted = true;'},footer:{js:'}'}});
// The wrapper belongs only to the entry. Dynamic feature chunks keep their exports.
for(const [file,entry]of Object.entries(js.metafile.outputs))if(!entry.entryPoint?.endsWith('/boot.js')){let data=await fs.readFile(file,'utf8');data=data.replace(/^if \(!globalThis\.__birthdayRuntimeStarted\) \{ globalThis\.__birthdayRuntimeStarted = true;\n/,'').replace(/\n}\n$/,'\n');await fs.writeFile(file,data);}
const styles=await esbuild.build({...common,stdin:{contents:cssSource,resolveDir:site,sourcefile:'styles.entry.css',loader:'css'},outdir:out,plugins:[{name:'original-assets',setup(build){build.onResolve({filter:/\.(?:webp|png|jpe?g|gif|svg|woff2?|ttf|otf)(?:\?.*)?$/},args=>{if(args.path.startsWith('data:')||/^https?:/.test(args.path))return {path:args.path,external:true};const absolute=path.resolve(args.resolveDir,args.path);return {path:path.relative(out,absolute).split(path.sep).join('/'),external:true};});}}]});
const boot=Object.entries(js.metafile.outputs).find(([,x])=>x.entryPoint?.endsWith('/boot.js'));if(!boot||boot[1].imports.some(x=>x.kind==='import-statement'))throw Error('Boot must be a single independent module');
const cssFile=Object.keys(styles.metafile.outputs).find(x=>x.endsWith('.css')),files={boot:path.relative(site,path.resolve(boot[0])).split(path.sep).join('/'),css:path.relative(site,path.resolve(cssFile)).split(path.sep).join('/')};
let html=await fs.readFile(path.join(site,'index.html'),'utf8');html=html.replace(/<link rel="stylesheet" href="[^"]+">\n?/g,'').replace(/<script type="module" src="(?:loading|app)\.js[^>]*><\/script>\n?/g,'').replace(/<script type="module" src="runtime\/boot-[^>]*><\/script>\n?/g,'').replace(/<link rel="stylesheet" data-runtime-style href="[^"]+">\n?/g,'').replace(/<script data-runtime-recovery>[\s\S]*?<\/script>\n?/g,'');
const recovery=await fs.readFile(path.join(site,'runtime-recovery.js'),'utf8');
html=html.replace('</head>','<script data-runtime-recovery>globalThis.BirthdayRuntimeFiles='+JSON.stringify(files)+';\n'+recovery+'</script>\n<script type="module" src="'+files.boot+'" onerror="window.birthdayStartupFailure()"></script>\n</head>');
// Remove obsolete generated stylesheet when rebuilding the entry HTML.
html=html.replace(/<link rel="stylesheet" data-runtime-style href="runtime\/[^\"]+">\n(?=[\s\S]*<link rel="stylesheet" data-runtime-style)/g,'');
await fs.writeFile(path.join(site,'index.html'),html);
const emitted=[...Object.keys(js.metafile.outputs),...Object.keys(styles.metafile.outputs)].map(p=>path.resolve(p));
for(const file of await fs.readdir(out))if(!emitted.includes(path.join(out,file)))await fs.unlink(path.join(out,file));
await fs.writeFile(path.join(root,'outputs/runtime-build.json'),JSON.stringify({files,outputs:await Promise.all(emitted.map(async p=>({file:path.relative(site,p),bytes:(await fs.stat(p)).size})))},null,2)+'\n');console.log(JSON.stringify({files,bootBytes:boot[1].bytes,stylesBytes:styles.metafile.outputs[cssFile].bytes}));

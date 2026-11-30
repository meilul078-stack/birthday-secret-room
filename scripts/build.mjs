import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {brotliDecompressSync} from 'node:zlib';import {fileURLToPath} from 'node:url';
import {syncBackend} from './backend-files.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),cloud=path.join(root,'../birthday-room-cloud');
const out=path.join(root,'site'),base='';
if(fs.existsSync(out))throw Error('site already exists; do not overwrite a reviewed release');
fs.cpSync(path.join(cloud,'public'),out,{recursive:true});
const manifest=JSON.parse(fs.readFileSync(path.join(cloud,'r2-manifest.json'))),checked=new Set();
for(const [route,key] of Object.entries(manifest.routes)){
 const m=manifest.objects[key],src=path.join(cloud,'r2/objects',key);
 if(!checked.has(key)){if(fs.statSync(src).size!==m.size||crypto.createHash('sha256').update(fs.readFileSync(src)).digest('hex')!==m.sha256)throw Error('Media differs: '+key);checked.add(key);}
 const target=path.join(out,route.slice(1));fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(src,target);
}
function files(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(dir,e.name)):[path.join(dir,e.name)]);}
let expanded=0,rewritten=0;
for(const file of files(out)){
 if(!file.endsWith('.br'))continue;
 fs.writeFileSync(file.slice(0,-3),brotliDecompressSync(fs.readFileSync(file)));fs.unlinkSync(file);expanded++;
}
for(const file of files(out)){
 if(!/\.(?:js|mjs|html|css|json|svg)$/.test(file))continue;
 const original=fs.readFileSync(file,'utf8');
 let result=original.replace(/(["'`(])\/(assets|games|api)\//g,(_,quote,kind)=>quote+base+kind+'/');
 result=result.replace(/const birthdayRoomURL='\/#birthday'/,"const birthdayRoomURL=new URL('../../#birthday',location.href).href");
 if(['cake-journey.js','birthday-flow.js','gacha-allowance.js'].includes(path.basename(file))){if(!result.includes('import {createHandoffNonce}'))result="import {createHandoffNonce} from './handoff-nonce.js?v=1';\n"+result;result=result.replaceAll('crypto.randomUUID()','createHandoffNonce()');}
 if(result!==original){fs.writeFileSync(file,result);rewritten++;}
}
fs.rmSync(path.join(out,'_headers'),{force:true});fs.writeFileSync(path.join(out,'.nojekyll'),'');
fs.copyFileSync(path.join(root,'scripts/handoff-nonce.js'),path.join(out,'handoff-nonce.js'));
syncBackend(out);
const all=files(out),size=all.reduce((n,p)=>n+fs.statSync(p).size,0),max=Math.max(...all.map(p=>fs.statSync(p).size));
if(size>=1024**3||max>=100*1024**2)throw Error('GitHub Pages/repository file limit exceeded');
const report={base,files:all.length,siteMiB:Math.round(size/1024**2*100)/100,maxFileMiB:Math.round(max/1024**2*100)/100,mediaObjectsVerified:checked.size,brotliExpanded:expanded,rewrittenFiles:rewritten};
fs.writeFileSync(path.join(root,'BUILD.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));

import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {fileURLToPath} from 'node:url';import {execFileSync} from 'node:child_process';import {createHash} from 'node:crypto';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),source=path.join(root,'site'),templates=path.join(root,'deployment/aliyun-cn');
const archive=process.argv[2];if(!archive||!path.isAbsolute(archive)||!archive.endsWith('.tar.gz'))throw Error('Provide an absolute new .tar.gz output path');
if(fs.existsSync(archive)||fs.existsSync(archive+'.sha256'))throw Error('Output already exists; choose a new release path');
if(execFileSync('git',['status','--porcelain','--','site'],{cwd:root,encoding:'utf8'}).trim())throw Error('Commit/reconcile the reviewed frontend before packaging');
const config=JSON.parse(fs.readFileSync(path.join(root,'backend/frontend-config.json')));
if(!config.connected||config.origin!=='https://api.cfmcomjq.com')throw Error('Unexpected shared backend configuration');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'birthday-cn-frontend-'));
function walk(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>{const p=path.join(dir,e.name);if(e.isSymbolicLink())throw Error('Symlinks not allowed in package: '+p);return e.isDirectory()?walk(p):e.isFile()?[p]:[];});}
function sha(file){const hash=createHash('sha256'),buffer=Buffer.alloc(1048576),fd=fs.openSync(file,'r');try{for(let count;(count=fs.readSync(fd,buffer,0,buffer.length,null))>0;)hash.update(buffer.subarray(0,count));return hash.digest('hex');}finally{fs.closeSync(fd);}}
try{
 for(const file of walk(source))if(/(?:^|\/)(?:\.env[^/]*|[^/]*\.sqlite(?:-[^/]*)?|[^/]*\.(?:pem|key))$/.test(file))throw Error('Private/runtime file in frontend');
 fs.cpSync(source,path.join(temp,'public'),{recursive:true});fs.cpSync(path.join(templates,'nginx'),path.join(temp,'nginx'),{recursive:true});
 const indexPath=path.join(temp,'public/index.html'),index=fs.readFileSync(indexPath,'utf8'),footer=fs.readFileSync(path.join(templates,'filing-footer.html'),'utf8');
 if(index.includes('birthday-filing')||(index.match(/<\/body>/g)||[]).length!==1)throw Error('Unexpected frontend filing footer structure');
 fs.writeFileSync(indexPath,index.replace('</body>',footer+'\n</body>'));
 fs.copyFileSync(path.join(templates,'README.md'),path.join(temp,'README.md'));fs.copyFileSync(path.join(templates,'verify-package.py'),path.join(temp,'verify-package.py'));
 const entries=walk(temp).sort().map(file=>({path:path.relative(temp,file).split(path.sep).join('/'),bytes:fs.statSync(file).size,sha256:sha(file)}));
 const manifest={frontendOrigin:'https://cfmcomjq.com',backendOrigin:config.origin,overseasOrigin:'https://global.cfmcomjq.com',sourceCommit:execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),createdAt:new Date().toISOString(),icpStatus:'approved-user-reported',icpNumber:'\u8700ICP\u59072026077213\u53f7-1',icpFooterStatus:'included-on-domestic-home-routes',publiclyDeployed:false,backendIncluded:false,bytes:entries.reduce((n,e)=>n+e.bytes,0),files:entries};
 fs.writeFileSync(path.join(temp,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
 // mkdtemp creates mode 0700; tar preserves it on extraction into a release.
 // The Nginx worker must be able to traverse this public release directory.
 fs.chmodSync(temp,0o755);
 execFileSync('python3',[path.join(temp,'verify-package.py')],{stdio:'inherit'});
 fs.mkdirSync(path.dirname(archive),{recursive:true});execFileSync('tar',['-czf',archive,'-C',temp,'.'],{stdio:'inherit',env:{...process.env,COPYFILE_DISABLE:'1',LC_ALL:'C'}});
 const checksum=sha(archive);fs.writeFileSync(archive+'.sha256',checksum+'  '+path.basename(archive)+'\n');
 console.log(JSON.stringify({archive,sha256:checksum,sourceCommit:manifest.sourceCommit,files:entries.length,MiB:Math.round(manifest.bytes/1048576*100)/100,publiclyDeployed:false}));
}finally{fs.rmSync(temp,{recursive:true,force:true});}

import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export function syncBackend(directory){
 const config=JSON.parse(fs.readFileSync(path.join(root,'backend/frontend-config.json'),'utf8'));
 if(config.connected!==true)throw Error('Verify the deployed backend before connecting the frontend.');
 const endpoint=new URL(config.origin);
 if(endpoint.protocol!=='https:'||endpoint.origin!==config.origin)throw Error('Backend must be an exact HTTPS origin.');
 const version=config.version||'cf1';
 if(!/^[a-z0-9_-]{1,24}$/.test(version))throw Error('Invalid frontend configuration version.');
 fs.copyFileSync(path.join(root,'backend/pages-api.js'),path.join(directory,'pages-api.js'));
 fs.writeFileSync(path.join(directory,'backend-config.js'),'// Public API endpoint only; no deployment credentials.\nglobalThis.BIRTHDAY_BACKEND = '+JSON.stringify({origin:endpoint.origin})+';\n');
 const index=path.join(directory,'index.html'),html=fs.readFileSync(index,'utf8');
 const clean=html.replace(/<script src="(?:pages-api|backend-config)\.js[^"\n]*"><\/script>\n?/g,'');
 if(!clean.includes('<script type="module" src="loading.js'))throw Error('Cannot locate frontend bootstrap.');
 fs.writeFileSync(index,clean.replace('<script type="module" src="loading.js',`<script src="backend-config.js?v=${version}"></script>\n<script src="pages-api.js?v=${version}"></script>\n<script type="module" src="loading.js`));
}

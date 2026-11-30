// Local deployment credentials stay outside public assets and Git history.
import fs from 'node:fs';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const file=new URL('./.env.cloudflare.local',import.meta.url),env={...process.env};
if(fs.existsSync(file)){
 const stat=fs.statSync(file);
 if((stat.mode&0o077)!==0)throw Error('Set .env.cloudflare.local permissions to 600 before deployment.');
 for(const line of fs.readFileSync(file,'utf8').split(/\r?\n/)){
  const match=line.match(/^(CLOUDFLARE_API_TOKEN|CLOUDFLARE_ACCOUNT_ID)=([A-Za-z0-9_-]+)$/);
  if(match)env[match[1]]=match[2];
 }
}
if(!env.CLOUDFLARE_API_TOKEN||!/^[a-f0-9]{32}$/.test(env.CLOUDFLARE_ACCOUNT_ID||''))throw Error('Configure a Cloudflare API token and 32-character account ID locally first.');
const child=spawn(process.execPath,[fileURLToPath(new URL('./node_modules/wrangler/bin/wrangler.js',import.meta.url)),...process.argv.slice(2)],{cwd:fileURLToPath(new URL('.',import.meta.url)),env,stdio:'inherit'});
child.on('error',()=>{console.error('Could not start Wrangler.');process.exitCode=1;});
child.on('exit',code=>{process.exitCode=code??1;});

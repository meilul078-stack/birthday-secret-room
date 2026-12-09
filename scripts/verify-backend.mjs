import assert from 'node:assert/strict';
import fs from 'node:fs';
import {randomBytes} from 'node:crypto';
const {origin:base,siteURL}=JSON.parse(fs.readFileSync(new URL('../backend/frontend-config.json',import.meta.url)));
if(new URL(base).protocol!=='https:')throw Error('Production verification requires HTTPS');
const origin=new URL(siteURL||'https://meilul078-stack.github.io/birthday-secret-room/').origin,a=randomBytes(32).toString('hex'),b=randomBytes(32).toString('hex');let note;
const sharedOrigins=['https://cfmcomjq.com','https://global.cfmcomjq.com','https://cn.cfmcomjq.com'];
async function call(key,path,method='GET',body,source=origin){const r=await fetch(base+path,{method,headers:{Origin:source,Authorization:'Bearer '+key,...(body===undefined?{}:{'Content-Type':'application/json'})},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(20000)});return {status:r.status,data:await r.json(),headers:r.headers};}
try{
 const health=await fetch(base+'/healthz',{signal:AbortSignal.timeout(20000)});assert.equal(health.status,200);assert.equal((await health.json()).database,'connected');
 for(const source of new Set([origin,...sharedOrigins])){const preflight=await fetch(base+'/api/notes',{method:'OPTIONS',headers:{Origin:source,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type,authorization'},signal:AbortSignal.timeout(20000)});assert.equal(preflight.status,204);assert.equal(preflight.headers.get('Access-Control-Allow-Origin'),source);assert.equal(preflight.headers.get('Access-Control-Allow-Credentials'),null);}
 for(const source of sharedOrigins){const feed=await call(a,'/api/notes?feed=1','GET',undefined,source);assert.equal(feed.status,200);assert.equal(feed.data.totalCapacity,2000);assert.equal(feed.data.pageSize,24);assert.ok(feed.data.notes.length<=24);assert.equal(typeof feed.data.hasMore,'boolean');assert.ok(feed.data.notes.every(n=>!('owner' in n)));}
 let r=await call(a,'/api/notes','POST',{name:'连接验证',body:'部署验证，完成后自动收回。'});assert.equal(r.status,201);note=r.data.note;
 for(const source of sharedOrigins){const read=await call(a,'/api/notes','GET',undefined,source);assert.equal(read.status,200);assert.equal(read.headers.get('Access-Control-Allow-Origin'),source);assert.equal(read.data.mine.id,note.id);}
 r=await call(b,'/api/notes?feed=1');assert.ok(r.data.notes.some(n=>n.id===note.id&&!n.owned));assert.ok(r.data.notes.every(n=>!('owner' in n)));
 r=await call(b,'/api/notes/'+note.id,'PATCH',{name:'连接验证',body:'拒绝他人修改',version:note.version});assert.equal(r.status,403);
 r=await call(a,'/api/notes/'+note.id,'PATCH',{name:'连接验证',body:'已验证修改',version:note.version});assert.equal(r.status,200);note=r.data.note;
 r=await call(a,'/api/notes/'+note.id,'DELETE',{version:1});assert.equal(r.status,409);
 r=await call(a,'/api/notes','GET',undefined,'https://foreign.invalid');assert.equal(r.status,403);assert.equal(r.headers.get('Access-Control-Allow-Origin'),null);
 r=await call(b,'/api/notes','GET',undefined,'https://cfmcomjq.com');assert.equal(r.status,200);assert.equal(r.headers.get('Access-Control-Allow-Origin'),'https://cfmcomjq.com');
 console.log(JSON.stringify({health:'connected',preflight:204,create:201,crossVisitorRead:true,foreignEdit:403,ownerEdit:200,staleVersion:409,foreignOrigin:403,customDomainCors:true,sharedOrigins}));
}finally{
 if(note){const r=await call(a,'/api/notes/'+note.id,'DELETE',{version:note.version});assert.equal(r.status,200);console.log(JSON.stringify({testNoteRemoved:true}));}
}

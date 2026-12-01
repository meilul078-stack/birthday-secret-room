import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';import {webcrypto} from 'node:crypto';
const source=fs.readFileSync(new URL('../pages-api.js',import.meta.url),'utf8'),frontend='https://meilul078-stack.github.io';
const memory=()=>{const map=new Map();return {map,getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};};
function bridge({storage=memory(),endpoint='https://birthday-api.workers.dev',fetcher=async()=>Response.json({ok:true}),locks,origin=frontend}={}){
 const c=vm.createContext({URL,Request,Response,Headers,crypto:webcrypto,AbortController,DOMException,setTimeout,clearTimeout,location:{href:origin+'/birthday-secret-room/',origin},localStorage:storage,BIRTHDAY_BACKEND:{origin:endpoint},navigator:{locks},fetch:fetcher});vm.runInContext(source,c);return {fetch:c.fetch,storage};
}
test('public HTTP guestbook explains HTTPS requirement without creating or sending an identity',async()=>{
 for(const origin of ['http://cfmcomjq.com','http://cn.cfmcomjq.com']){const b=bridge({origin,fetcher:async()=>{throw Error('Unexpected request');}}),r=await b.fetch('/api/notes');assert.equal(r.status,503);assert.ok((await r.json()).error.includes(origin.replace('http:','https:')));assert.equal(b.storage.map.size,0);}
});
test('both APIs use the same stable browser identity, omit cookies and retain request semantics',async()=>{
 const calls=[],storage=memory(),b=bridge({storage,fetcher:async(url,init)=>{calls.push({url:String(url),...init});return Response.json({ok:true});}});
 await b.fetch('/api/notes?page=2');await b.fetch('/birthday-secret-room/api/cakes',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({drawing:'test'})});
 assert.equal(calls[0].url,'https://birthday-api.workers.dev/api/notes?page=2');assert.equal(calls[1].url,'https://birthday-api.workers.dev/api/cakes');assert.match(calls[0].headers.get('Authorization'),/^Bearer [a-f0-9]{64}$/);assert.equal(calls[0].headers.get('Authorization'),calls[1].headers.get('Authorization'));assert.equal(calls[1].credentials,'omit');assert.equal(calls[1].body,'{"drawing":"test"}');assert.equal(calls[1].redirect,'error');
 const reload=bridge({storage,fetcher:async(_url,init)=>{assert.equal(init.headers.get('Authorization'),calls[0].headers.get('Authorization'));return Response.json({});}});await reload.fetch('/api/notes');
});
test('non-API media is forwarded without adding visitor credentials',async()=>{
 let sent;const b=bridge({fetcher:async(input,init)=>{sent={input,init};return new Response('media');}});await b.fetch('assets/tape-01.mp4');assert.equal(sent.input,'assets/tape-01.mp4');assert.equal(sent.init,undefined);assert.equal(b.storage.map.size,0);
});
test('blocked/corrupt storage and missing/insecure endpoint cannot silently create new ownership',async()=>{
 for(const endpoint of ['', 'http://unsafe.example', 'https://backend.example/path']){const b=bridge({endpoint,fetcher:async()=>{throw Error('Unexpected request');}});assert.equal((await b.fetch('/api/notes')).status,503);}
 const storage=memory();storage.setItem('birthday-cloudflare-visitor-v1','invalid');assert.equal((await bridge({storage}).fetch('/api/notes')).status,503);assert.equal(storage.getItem('birthday-cloudflare-visitor-v1'),'invalid');
 assert.equal((await bridge({storage:{getItem(){throw Error('blocked');}}}).fetch('/api/notes')).status,503);
});
test('shared Web Locks serialize visitor identity across fresh tabs',async()=>{
 const storage=memory();let queue=Promise.resolve();const locks={request(_name,fn){const result=queue.then(fn);queue=result.catch(()=>{});return result;}};const keys=[];
 const fetcher=async(_url,init)=>{keys.push(init.headers.get('Authorization'));return Response.json({});};
 await Promise.all([bridge({storage,locks,fetcher}).fetch('/api/notes'),bridge({storage,locks,fetcher}).fetch('/api/cakes')]);assert.equal(new Set(keys).size,1);
});
test('network failures keep mutation outcome uncertain; caller cancellation is preserved',async()=>{
 const b=bridge({fetcher:async()=>{throw Error('offline');}}),r=await b.fetch('/api/notes',{method:'POST',headers:{'Content-Type':'application/json'},body:'{"body":"draft"}'});assert.equal(r.status,503);assert.match((await r.json()).error,/结果暂未确认/);
 const c=new AbortController();c.abort();await assert.rejects(b.fetch('/api/notes',{signal:c.signal}),{name:'AbortError'});
});

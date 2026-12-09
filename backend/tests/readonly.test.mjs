import test from 'node:test';
import assert from 'node:assert/strict';
import {readOnlyNotes} from '../readonly-notes.js';
const now=Date.now(),snapshot={capturedAt:new Date(now-1000).toISOString(),expiresAt:new Date(now+3600000).toISOString(),notes:Array.from({length:61},(_,i)=>({id:'note-'+String(61-i).padStart(3,'0'),name:'Local fixture',body:'Fixture '+i,color:'cream',page:Math.floor(i/24)+1,slot:i%24,version:1,createdAt:'2026-12-09T00:00:00.000Z',owner:'must-never-leave-worker'}))};
const request=(path='?feed=1',method='GET')=>new Request('https://api.cfmcomjq.com/api/notes'+path,{method});
test('public read-only feed keeps exact cursor order, size and content without identities',async()=>{
 const ids=[];let cursor='';do{const response=readOnlyNotes(request('?feed=1'+(cursor?'&cursor='+cursor:'')),snapshot,now),data=await response.json();assert.equal(response.status,200);assert.equal(data.readOnly,true);assert.equal(data.readOnlyReason,'quota');assert.equal(data.mine,null);assert.equal(data.total,61);assert.equal(data.totalCapacity,2000);assert.ok(data.notes.length<=24);for(const n of data.notes){assert.equal(n.owned,false);assert.equal('owner' in n,false);ids.push(n.id);}cursor=data.nextCursor;}while(cursor);assert.deepEqual(ids,snapshot.notes.map(n=>n.id));
});
test('old page API stays compatible and invalid cursors fail closed',async()=>{
 const data=await readOnlyNotes(request('?page=3'),snapshot,now).json();assert.equal(data.notes.length,13);assert.deepEqual(data.counts.map(c=>c.count),[24,24,13]);assert.equal(readOnlyNotes(request('?feed=1&cursor=bad'),snapshot,now).status,400);
});
test('snapshot expires at reset and never serves writes, other APIs or stale exports',()=>{
 assert.equal(readOnlyNotes(request(),snapshot,Date.parse(snapshot.expiresAt)),null);assert.equal(readOnlyNotes(request('','POST'),snapshot,now),null);assert.equal(readOnlyNotes(new Request('https://api.cfmcomjq.com/api/cakes'),snapshot,now),null);assert.equal(readOnlyNotes(request(),{...snapshot,capturedAt:new Date(now-172800000).toISOString()},now),null);
});
test('quota fallback avoids repeated D1 calls and cannot acknowledge a write',async()=>{
 globalThis.__PUBLIC_READONLY_SNAPSHOT__=snapshot;const {default:worker}=await import('../index.js?readonly-test');delete globalThis.__PUBLIC_READONLY_SNAPSHOT__;
 let calls=0;const statement={bind(){return this;}},env={ALLOWED_ORIGINS:'["https://cfmcomjq.com"]',DB:{prepare(){return statement;},batch(){calls++;throw Error("D1_ERROR: Your account has exceeded D1's free tier daily row read limit.");}}};
 const send=(method='GET')=>worker.fetch(new Request('https://api.cfmcomjq.com/api/notes?feed=1',{method,headers:{Origin:'https://cfmcomjq.com',Authorization:'Bearer '+'b'.repeat(64),'Content-Type':'application/json'},...(method==='POST'?{body:JSON.stringify({body:'Not saved'})}:{})}),env);
 assert.equal((await (await send()).json()).readOnly,true);assert.equal((await (await send()).json()).notes.length,24);assert.equal(calls,1);const refused=await send('POST');assert.equal(refused.status,503);assert.equal((await refused.json()).code,'DATABASE_DAILY_LIMIT');assert.equal(calls,1);
});

import test from 'node:test';import assert from 'node:assert/strict';import {randomBytes} from 'node:crypto';
const base=process.env.TEST_CF_ORIGIN||'http://127.0.0.1:8791',origin='https://meilul078-stack.github.io';
if(!/^http:\/\/127\.0\.0\.1:\d+$/.test(base))throw Error('Tests may only write to local D1');
const token=()=>randomBytes(32).toString('hex');
async function call(key,path,method='GET',body,source=origin){const r=await fetch(base+path,{method,headers:{Origin:source,Authorization:'Bearer '+key,...(body===undefined?{}:{'Content-Type':'application/json'})},body:body===undefined?undefined:JSON.stringify(body)});return {status:r.status,data:await r.json(),headers:r.headers};}
test('D1 health, exact CORS, bearer identity and preflight fail closed',async()=>{
 assert.equal((await fetch(base+'/healthz')).status,200);
 let r=await fetch(base+'/api/notes',{headers:{Origin:origin}});assert.equal(r.status,401);assert.equal(r.headers.get('Access-Control-Allow-Origin'),origin);
 r=await fetch(base+'/api/notes',{headers:{Origin:'https://foreign.example',Authorization:'Bearer '+token()}});assert.equal(r.status,403);assert.equal(r.headers.get('Access-Control-Allow-Origin'),null);
 r=await fetch(base+'/api/notes',{method:'OPTIONS',headers:{Origin:origin,'Access-Control-Request-Method':'PATCH','Access-Control-Request-Headers':'authorization,content-type'}});assert.equal(r.status,204);assert.equal(r.headers.get('Access-Control-Allow-Origin'),origin);assert.equal(r.headers.get('Access-Control-Allow-Credentials'),null);
 r=await fetch(base+'/api/notes',{method:'OPTIONS',headers:{Origin:origin,'Access-Control-Request-Method':'PATCH','Access-Control-Request-Headers':'x-other'}});assert.equal(r.status,400);
 const list=await call(token(),'/api/notes');assert.equal(list.status,200);assert.match(list.headers.get('Cache-Control'),/no-store/);assert.equal(list.headers.get('Set-Cookie'),null);
});
test('shared notes preserve ownership, validation, version conflicts and soft-delete recovery',async()=>{
 const a=token(),b=token();let note;
 try{
  assert.equal((await call(a,'/api/notes','POST',{body:'x'},'https://foreign.example')).status,403);
  assert.equal((await call(a,'/api/notes','POST',{body:'  '})).status,400);
  const made=await call(a,'/api/notes','POST',{name:'测试',body:'共享测试<script>text only</script>',owner:'forged'});assert.equal(made.status,201);note=made.data.note;assert.equal(note.owned,true);assert.equal('owner' in note,false);
  assert.equal((await call(a,'/api/notes','POST',{body:'duplicate'})).status,409);
  assert.equal((await call(b,'/api/notes')).data.notes.find(n=>n.id===note.id).owned,false);
  for(const method of ['PATCH','DELETE'])assert.equal((await call(b,'/api/notes/'+note.id,method,{name:'坏',body:'bad',version:note.version})).status,403);
  const edited=await call(a,'/api/notes/'+note.id,'PATCH',{name:'测试',body:'修改',version:note.version});assert.equal(edited.status,200);const old=note;note=edited.data.note;
  assert.equal((await call(a,'/api/notes/'+note.id,'DELETE',{version:old.version})).status,409);
  await call(a,'/api/notes/'+note.id,'DELETE',{version:note.version});note=null;
  const revived=await call(a,'/api/notes','POST',{body:'重新写'});assert.equal(revived.status,201);note=revived.data.note;assert.equal(note.version,4);
 }finally{if(note)await call(a,'/api/notes/'+note.id,'DELETE',{version:note.version});}
});
test('concurrent duplicate note submissions reserve only one slot',async()=>{
 const a=token(),results=await Promise.all([call(a,'/api/notes','POST',{body:'一'}),call(a,'/api/notes','POST',{body:'二'})]);assert.deepEqual(results.map(r=>r.status).sort(),[201,409]);
 const note=results.find(r=>r.status===201).data.note;await call(a,'/api/notes/'+note.id,'DELETE',{version:note.version});
});
test('a new letter arriving between cursor batches does not duplicate or skip earlier letters',async()=>{
 const made=[];try{
  for(let i=0;i<30;i++){const key=token(),r=await call(key,'/api/notes','POST',{body:'游标稳定性测试 '+i});assert.equal(r.status,201);made.push([key,r.data.note]);}
  const reader=token(),first=(await call(reader,'/api/notes?feed=1')).data;assert.equal(first.notes.length,24);
  const key=token(),r=await call(key,'/api/notes','POST',{body:'读取下一批之前到达的新祝福'});assert.equal(r.status,201);made.push([key,r.data.note]);
  const next=(await call(reader,'/api/notes?feed=1&cursor='+first.nextCursor)).data;assert.ok(!next.notes.some(n=>n.id===r.data.note.id));assert.ok(!next.notes.some(n=>first.notes.some(a=>a.id===n.id)));
  const expected=new Set(made.slice(0,30).map(([,n])=>n.id)),received=[...first.notes,...next.notes].filter(n=>expected.has(n.id));assert.equal(received.length,30);assert.equal(new Set(received.map(n=>n.id)).size,30);
 }finally{await Promise.all(made.map(([key,n])=>call(key,'/api/notes/'+n.id,'DELETE',{version:n.version})));}
});
test('exactly 2000 notes fit; cursor batches are ordered, unique and bounded; freed slots are reusable',async()=>{
 const made=[];try{
  for(let i=0;i<1992;i+=8){const values=await Promise.all(Array.from({length:Math.min(8,1992-i)},(_,j)=>{const key=token();return call(key,'/api/notes','POST',{body:'容量测试 '+(i+j)}).then(r=>({key,...r}));}));for(const r of values){assert.equal(r.status,201);made.push([r.key,r.data.note]);}}
  const tail=await Promise.all(Array.from({length:16},()=>{const key=token();return call(key,'/api/notes','POST',{body:'并发争取最后八个空位'}).then(r=>({key,...r}));}));assert.deepEqual(tail.map(r=>r.status).sort(),[201,201,201,201,201,201,201,201,409,409,409,409,409,409,409,409]);for(const r of tail)if(r.status===201)made.push([r.key,r.data.note]);
  const list=await call(token(),'/api/notes?page=84');assert.equal(list.data.counts.length,84);assert.ok(list.data.counts.every(c=>c.count===(c.page===84?8:24)));assert.equal(list.data.notes.length,8);assert.equal(list.data.totalCapacity,2000);
  const ids=[],feedVisitor=token();let cursor='',previous;
  do{const page=await call(feedVisitor,'/api/notes?feed=1'+(cursor?'&cursor='+cursor:''));assert.equal(page.status,200);assert.equal(page.data.total,2000);assert.equal(page.data.totalCapacity,2000);assert.ok(page.data.notes.length<=24);for(const n of page.data.notes){assert.equal(n.owned,false);if(previous)assert.ok(previous.createdAt>n.createdAt||previous.createdAt===n.createdAt&&previous.id>n.id);previous=n;ids.push(n.id);}cursor=page.data.nextCursor;assert.equal(page.data.hasMore,Boolean(cursor));}while(cursor);
  assert.equal(ids.length,2000);assert.equal(new Set(ids).size,2000);assert.deepEqual(new Set(ids),new Set(made.map(([,n])=>n.id)));
  for(const cursor of ['bad','%23',Buffer.from(JSON.stringify(['2026-01-01',"x' OR 1=1"])).toString('base64url')])assert.equal((await call(feedVisitor,'/api/notes?feed=1&cursor='+cursor)).status,400);
  assert.equal((await call(token(),'/api/notes','POST',{body:'已满'})).status,409);
  const [key,note]=made.pop();await call(key,'/api/notes/'+note.id,'DELETE',{version:note.version});const replacement=token(),r=await call(replacement,'/api/notes','POST',{body:'空位恢复'});assert.equal(r.status,201);made.push([replacement,r.data.note]);
 }finally{for(let i=0;i<made.length;i+=8)await Promise.all(made.slice(i,i+8).map(([key,note])=>call(key,'/api/notes/'+note.id,'DELETE',{version:note.version})));}
});
test('cake drawings preserve ownership, versions, validation and 50-slot capacity',async()=>{
 const a=token(),b=token(),made=[],drawing={version:1,strokes:[{color:'#fff9e6',width:.005,points:[[.2,.3],[.6,.7]]}]};
 try{
  assert.equal((await call(a,'/api/cakes','POST',{drawing:{version:1,strokes:[]}})).status,400);
  let r=await call(a,'/api/cakes','POST',{drawing});assert.equal(r.status,201);made.push(r.data.cake);assert.equal('owner' in r.data.cake,false);
  for(const method of ['PATCH','DELETE'])assert.equal((await call(b,'/api/cakes/'+made[0].id,method,{drawing,version:1})).status,403);
  const edits=await Promise.all([call(a,'/api/cakes/'+made[0].id,'PATCH',{drawing,version:1}),call(a,'/api/cakes/'+made[0].id,'PATCH',{drawing,version:1})]);assert.deepEqual(edits.map(r=>r.status).sort(),[200,409]);made[0]=edits.find(r=>r.status===200).data.cake;
  for(let i=1;i<49;i++){r=await call(a,'/api/cakes','POST',{drawing});assert.equal(r.status,201);made.push(r.data.cake);}
  const end=await Promise.all([call(a,'/api/cakes','POST',{drawing}),call(a,'/api/cakes','POST',{drawing})]);assert.deepEqual(end.map(r=>r.status).sort(),[201,409]);made.push(end.find(r=>r.status===201).data.cake);
  assert.equal((await call(b,'/api/cakes')).data.cakes.length,50);const deleted=made.pop();await call(a,'/api/cakes/'+deleted.id,'DELETE',{version:deleted.version});r=await call(a,'/api/cakes','POST',{drawing});assert.equal(r.status,201);made.push(r.data.cake);
 }finally{for(const cake of made)await call(a,'/api/cakes/'+cake.id,'DELETE',{version:cake.version});}
});
test('invalid and oversized JSON is rejected before reaching SQL',async()=>{
 const key=token();for(const body of ['null','[]','invalid']){const r=await fetch(base+'/api/notes',{method:'POST',headers:{Origin:origin,Authorization:'Bearer '+key,'Content-Type':'application/json'},body});assert.equal(r.status,400);}
 const body=new ReadableStream({start(c){c.enqueue(new TextEncoder().encode(JSON.stringify({body:'x'.repeat(6000)})));c.close();}});
 const r=await fetch(base+'/api/notes',{method:'POST',headers:{Origin:origin,Authorization:'Bearer '+key,'Content-Type':'application/json'},body,duplex:'half'});assert.equal(r.status,413);
});

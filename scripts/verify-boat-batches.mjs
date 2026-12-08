// Run against scripts/preview-guestbook.mjs with the local 480-note fixture.
import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {createHash} from 'node:crypto';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE),base=process.env.BIRTHDAY_VERIFY_BASE||'http://127.0.0.1:8088/';
if(!/^http:\/\/127\.0\.0\.1:\d+\/$/.test(base))throw Error('Batch preview tests only run on loopback');
const out=process.env.BIRTHDAY_BATCH_OUTPUT||fs.mkdtempSync(path.join(os.tmpdir(),'birthday-batches-'));
fs.mkdirSync(out,{recursive:true});
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}),contexts=[],errors=[];
async function visitor(width,key){const c=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});contexts.push(c);if(key)await c.addCookies([{name:'birthday_preview',value:key,url:base}]);const p=await c.newPage();p.setDefaultTimeout(30000);p.on('pageerror',e=>errors.push(e.message));await p.goto(base+'#guestbook',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>document.querySelector('.river-write')?.disabled===false);return p;}
const sections=p=>p.locator('.river-world').evaluate(e=>Number(e.style.getPropertyValue('--river-sections')));
const jump=(p,n)=>p.locator('.river-viewport').evaluate((e,n)=>e.scrollTo({left:n*e.clientWidth,behavior:'instant'}),n);
try{
 const p=await visitor(1440),responses=[],pending=[];let requests=1,maxBoats=0;
 p.on('request',r=>{if(r.url().includes('/api/notes?feed=1'))requests++;});
 p.on('response',r=>{if(r.url().includes('/api/notes?feed=1'))pending.push(r.json().then(d=>responses.push(d)));});
 assert.equal(await sections(p),25);assert.equal(await p.locator('.river-archive b').textContent(),'480');assert.ok(await p.locator('.river-boat').count()<=7);
 let fail=true;await p.route('**/api/notes?feed=1&cursor=*',r=>{if(fail){fail=false;return r.abort('failed');}return r.continue();});
 await jump(p,20);await p.locator('[data-more-retry]').waitFor();assert.equal(await sections(p),25);assert.equal(requests,2);
 const id=await p.locator('.river-boat').evaluateAll(nodes=>nodes.find(b=>{const r=b.getBoundingClientRect();return r.left+r.width/2>0&&r.left+r.width/2<innerWidth;}).dataset.note);
 await p.locator('[data-note="'+id+'"]').click();await p.locator('.letter-body').waitFor();await p.locator('.dialog-x').click();
 await p.locator('[data-more-retry]').click();await p.waitForFunction(()=>Number(document.querySelector('.river-world').style.getPropertyValue('--river-sections'))===49);
 for(let n=0;n<30;n++){const before=await sections(p);maxBoats=Math.max(maxBoats,await p.locator('.river-boat').count());if(before===480)break;await jump(p,before-4);await p.waitForFunction(v=>Number(document.querySelector('.river-world').style.getPropertyValue('--river-sections'))>v||Number(document.querySelector('.river-world').style.getPropertyValue('--river-sections'))===480,before);}
 assert.equal(await sections(p),480);assert.ok(maxBoats<=7);await Promise.all(pending);assert.ok(responses.every(r=>r.notes.length<=24&&r.totalCapacity===1300));
 const ids=responses.flatMap(r=>r.notes.map(n=>n.id));assert.equal(ids.length,456);assert.equal(new Set(ids).size,456);assert.equal(requests,21);
 await jump(p,0);await p.locator('[data-note="preview-0480"]').waitFor();assert.ok(await p.locator('.river-boat').count()<=7);
 await p.screenshot({path:path.join(out,'desktop.png')});const beforeArchive=requests;await p.locator('.river-archive').click();assert.equal(await p.locator('.floating-letter').count(),24);await p.locator('.archive-more').click();assert.equal(await p.locator('.floating-letter').count(),48);assert.equal(requests,beforeArchive);await p.locator('.dialog-x').click();
 await p.locator('.river-write').click();await p.locator('#letter-name').fill('本地预览测试');await p.locator('#letter-body').fill('仅测试分批加载，完成后自动收回。');await p.locator('.letter-send').click();await p.getByRole('button',{name:'我的纸船',exact:true}).waitFor();await p.locator('.river-write').click();await p.locator('[data-delete]').click();await p.locator('[data-confirm-delete]').click();await p.getByRole('button',{name:'写一封信',exact:true}).waitFor();assert.equal(await sections(p),25);assert.equal(await p.locator('.river-archive b').textContent(),'480');
 const owner=await visitor(1440,createHash('sha256').update('preview-visitor-0').digest('hex'));await owner.getByRole('button',{name:'我的纸船',exact:true}).click();await owner.locator('[data-edit]').click();const original=await owner.locator('#letter-body').inputValue();await owner.locator('#letter-body').fill('本地测试：未加载到水面的旧信也能修改。');await owner.locator('.letter-send').click();await owner.locator('.letter-body').filter({hasText:'未加载到水面的旧信也能修改'}).waitFor();assert.equal(await sections(owner),25);assert.equal(await owner.locator('[data-note="preview-0001"]').count(),0);
 await owner.evaluate(async body=>{const data=await(await fetch('/api/notes?feed=1')).json();const r=await fetch('/api/notes/'+data.mine.id,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:data.mine.name,body,version:data.mine.version})});if(!r.ok)throw Error('Could not restore fixture');},original);
 const mobile=await visitor(390);assert.equal(await sections(mobile),25);await jump(mobile,20);await mobile.waitForFunction(()=>Number(document.querySelector('.river-world').style.getPropertyValue('--river-sections'))===49);assert.ok(await mobile.locator('.river-boat').count()<=7);await mobile.screenshot({path:path.join(out,'mobile.png')});
 assert.deepEqual(errors,[]);console.log(JSON.stringify({firstBatch:24,totalFixture:480,totalCapacity:1300,feedRequestsIncludingOneRetry:21,maxRenderedBoats:maxBoats,noDuplicateOrMissingPages:true,failedBatchLeavesExistingBoatsReadable:true,retry:true,backScrollUsesCache:true,archiveLoadsInBatches:true,createAndDelete:true,oldUnloadedOwnLetterEditable:true,mobileWidth:390,scriptErrors:errors,output:out}));
}finally{for(const c of contexts)await c.close();await browser.close();if(!process.env.BIRTHDAY_BATCH_OUTPUT)fs.rmSync(out,{recursive:true,force:true});}

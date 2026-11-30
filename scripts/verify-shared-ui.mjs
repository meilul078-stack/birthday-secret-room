import fs from 'node:fs';
import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE);
const config=JSON.parse(fs.readFileSync(new URL('../backend/frontend-config.json',import.meta.url))),base=config.siteURL||'https://meilul078-stack.github.io/birthday-secret-room/',version=config.version||'cf1';
const mode=config.connected?'live':'staged';
if(mode==='live'){
 const deadline=Date.now()+300000;let ready=false,lastError='';
 while(Date.now()<deadline){
  try{const r=await fetch(base+'?backend-check='+Date.now(),{signal:AbortSignal.timeout(15000)});const html=await r.text();
   if(r.ok&&html.includes('backend-config.js?v='+version)&&html.includes('pages-api.js?v='+version)){ready=true;break;}
  }catch(error){lastError=error.cause?.code||error.name;}
  await new Promise(resolve=>setTimeout(resolve,5000));
 }
 assert.ok(ready,'Public HTTPS frontend/bridge is not ready: '+lastError);
}
const browser=await chromium.launch({headless:true}),contexts=[],errors=[];let a,note;
async function visitor(width){
 const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});contexts.push(context);
 const network=[];let intercepted=0;
 if(mode==='staged'){
  await context.addInitScript(value=>globalThis.BIRTHDAY_BACKEND=value,{origin:config.origin});
  await context.route('**/pages-api.js*',route=>{intercepted++;return route.fulfill({path:new URL('../backend/pages-api.js',import.meta.url).pathname,contentType:'application/javascript'});});
 }
 const page=await context.newPage();page.setDefaultTimeout(25000);page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{if(r.url().startsWith(config.origin)||r.status()>=400)network.push({url:r.url(),status:r.status()});});
 page.on('requestfailed',r=>network.push({url:r.url(),failure:r.failure()?.errorText}));
 await page.goto(base+'?check='+Date.now()+'#guestbook');
 try{await page.waitForFunction(()=>document.querySelector('.river-write')&&!document.querySelector('.river-write').disabled,undefined,{timeout:45000});}
 catch(error){console.log(JSON.stringify({mode,intercepted,network,scriptErrors:errors,state:await page.locator('.river-state').textContent().catch(()=>null),title:await page.title()}));throw error;}
 return page;
}
const writeResponse=(page,method)=>page.waitForResponse(r=>r.url().startsWith(config.origin+'/api/notes')&&r.request().method()===method);
try{
 a=await visitor(1280);await a.locator('.river-write').click();
 await a.locator('#letter-name').fill('浏览器验证');await a.locator('#letter-body').fill('跨访客共享验证，完成后自动收回。');
 let response=writeResponse(a,'POST');await a.locator('.letter-send').click();let r=await response;assert.equal(r.status(),201);note=(await r.json()).note;
 await a.locator('[data-note="'+note.id+'"]').waitFor();
 const b=await visitor(390);await b.locator('.river-archive').click();await b.locator('[data-archive-note="'+note.id+'"]').click();
 assert.equal(await b.locator('.letter-body').textContent(),note.body);assert.equal(await b.locator('[data-edit]').count(),0);assert.equal(await b.locator('[data-delete]').count(),0);
 await b.keyboard.press('Escape');
 await a.reload();await a.getByRole('button',{name:'我的纸船',exact:true}).waitFor();await a.locator('.river-write').click();await a.locator('[data-edit]').click();
 await a.locator('#letter-body').fill('修改后刷新仍然保留。');response=writeResponse(a,'PATCH');await a.locator('.letter-send').click();r=await response;assert.equal(r.status(),200);note=(await r.json()).note;
 await a.locator('.letter-body').filter({hasText:note.body}).waitFor();
 await a.locator('[data-edit]').click();await a.locator('#letter-body').fill('连接失败时保留这份草稿。');
 await a.context().route(config.origin+'/api/notes/'+note.id,route=>route.abort('failed'));
 await a.locator('.letter-send').click();await a.locator('.letter-error').filter({hasText:'结果暂未确认'}).waitFor();
 assert.equal(await a.locator('#letter-body').inputValue(),'连接失败时保留这份草稿。');assert.equal(await a.locator('.letter-send').isEnabled(),true);
 await a.context().unroute(config.origin+'/api/notes/'+note.id);await a.keyboard.press('Escape');
 await a.locator('.river-write').click();await a.locator('[data-delete]').click();response=writeResponse(a,'DELETE');await a.locator('[data-confirm-delete]').click();r=await response;assert.equal(r.status(),200);const id=note.id;note=null;
 await a.getByRole('button',{name:'写一封信',exact:true}).waitFor();await b.reload();await b.waitForFunction(()=>document.querySelector('.river-write')&&!document.querySelector('.river-write').disabled);
 assert.equal(await b.locator('[data-note="'+id+'"]').count(),0);assert.deepEqual(errors,[]);
 console.log(JSON.stringify({mode,crossOriginBrowserSave:true,secondVisitorReads:true,otherVisitorHasNoEditControls:true,reloadPreservesOwnership:true,edit:true,failedSavePreservesDraft:true,delete:true,mobileWidth:390,scriptErrors:0,testNoteRemoved:true}));
}finally{
 if(note&&a){
  await a.context().unrouteAll({behavior:'wait'});
  await a.evaluate(async()=>{const r=await fetch('api/notes?page=1'),data=await r.json();if(data.mine)await fetch('api/notes/'+data.mine.id,{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({version:data.mine.version})});}).catch(()=>{});
 }
 for(const context of contexts)await context.close();await browser.close();
}

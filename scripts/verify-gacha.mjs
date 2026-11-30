import fs from 'node:fs';import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE),config=JSON.parse(fs.readFileSync(new URL('../backend/frontend-config.json',import.meta.url)));
const base=process.env.BIRTHDAY_VERIFY_BASE||config.siteURL;
let ready=false,lastError='';
for(const until=Date.now()+300000;Date.now()<until;){
 try{const r=await fetch(base+'?gacha-ready='+Date.now(),{signal:AbortSignal.timeout(15000)}),html=await r.text();if(r.ok&&html.includes('backend-config.js?v='+config.version)){ready=true;break;}lastError='Updated frontend is not published yet';}catch(e){lastError=e.cause?.code||e.message;}
 await new Promise(resolve=>setTimeout(resolve,5000));
}
assert.ok(ready,lastError);
const browser=await chromium.launch({headless:true});
const context=await browser.newContext({viewport:{width:1280,height:900},reducedMotion:'reduce'}),page=await context.newPage(),errors=[];
page.setDefaultTimeout(45000);page.on('pageerror',e=>errors.push(e.message));
// Reproduce browsers/HTTP origins that offer getRandomValues but no randomUUID.
await context.addInitScript(()=>Object.defineProperty(crypto,'randomUUID',{value:undefined,configurable:true}));
try{
 await page.goto(base+'?gacha-check='+Date.now()+'#mp3d');
 const turn=page.locator('[data-gacha-turn]'),prize=page.locator('[data-gacha-open]'),chances=page.locator('.gacha-chances');
 await page.waitForFunction(()=>{const b=document.querySelector('[data-gacha-turn]');return b&&!b.disabled;});
 await turn.click();await page.waitForFunction(()=>document.querySelector('.gashapon-stage')?.dataset.phase==='ready');assert.match(await chances.textContent(),/2/);
 // An unopened draw must resume after reload without spending another chance.
 await page.reload();await page.waitForFunction(()=>document.querySelector('.gashapon-stage')?.dataset.phase==='ready');assert.match(await chances.textContent(),/2/);
 await prize.click();await page.waitForFunction(()=>document.querySelector('.gashapon-stage')?.dataset.phase==='opened');
 for(let n=0;n<2;n++){await turn.click();await page.waitForFunction(()=>document.querySelector('.gashapon-stage')?.dataset.phase==='ready');await prize.click();await page.waitForFunction(()=>document.querySelector('.gashapon-stage')?.dataset.phase==='opened');}
 assert.equal(await page.locator('[data-gacha-history]').count(),3);assert.equal(await turn.isDisabled(),true);assert.match(await chances.textContent(),/三次机会已用完/);
 await page.reload();await chances.filter({hasText:'三次机会已用完'}).waitFor();assert.equal(await turn.isDisabled(),true);assert.equal(await page.locator('[data-gacha-history]').count(),3);
 const records=await page.evaluate(()=>JSON.parse(localStorage.getItem('birthday-gacha-three-v1')).draws);assert.equal(new Set(records.map(d=>d.id)).size,3);assert.ok(records.every(d=>/^[a-f0-9]{32}$/.test(d.id)&&d.opened));assert.deepEqual(errors,[]);
 console.log(JSON.stringify({base,secureContext:await page.evaluate(()=>isSecureContext),withoutRandomUUID:true,drawOpen:true,pendingDrawResumed:true,threeDrawLimitPersists:true,historyCount:3,scriptErrors:0}));
}catch(error){console.log(JSON.stringify({url:page.url(),status:await page.locator('.gacha-status').textContent().catch(()=>null),errors}));throw error;}
finally{await context.close();await browser.close();}

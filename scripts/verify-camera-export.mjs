import os from 'node:os';import path from 'node:path';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE);
import fs from 'node:fs';import assert from 'node:assert/strict';
const config=JSON.parse(fs.readFileSync(new URL('../backend/frontend-config.json',import.meta.url))),base=process.env.BIRTHDAY_VERIFY_BASE||config.siteURL;
const out=process.env.BIRTHDAY_EXPORT_OUTPUT||fs.mkdtempSync(path.join(os.tmpdir(),'birthday-export-check-'));fs.mkdirSync(out,{recursive:true});
const b=await chromium.launch({args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']}),c=await b.newContext({permissions:['camera'],viewport:{width:1440,height:1000},reducedMotion:'reduce',acceptDownloads:true}),p=await c.newPage(),errors=[];
p.setDefaultTimeout(30000);p.on('pageerror',e=>errors.push(e.message));const results=[];
try{
 await p.goto(base+'#camera');await p.locator('#camera-start').click();await p.waitForFunction(()=>document.querySelector('#camera-capture')?.disabled===false);
 for(const key of ['initial','brown','pudding','icecream','chocolate']){
  if(key!=='initial'){await p.locator('#camera-retake').click();await p.locator('[data-camera-frame="'+key+'"]').click();await p.waitForFunction(()=>document.querySelector('#camera-capture')?.disabled===false);}
  await p.locator('#camera-capture').click();await p.locator('#camera-save').waitFor({state:'visible'});
  const stats=await p.evaluate(async()=>{const blob=await(await fetch(document.querySelector('#camera-save').href)).blob(),image=await createImageBitmap(blob),cv=document.createElement('canvas');cv.width=image.width;cv.height=image.height;const ctx=cv.getContext('2d');ctx.drawImage(image,0,0);const pixel=(x,y)=>[...ctx.getImageData(x,y,1,1).data];return {type:blob.type,width:cv.width,height:cv.height,corners:[[0,0],[cv.width-1,0],[0,cv.height-1],[cv.width-1,cv.height-1]].map(([x,y])=>pixel(x,y)),center:pixel(Math.floor(cv.width/2),Math.floor(cv.height/2)),leftBackground:pixel(8,Math.floor(cv.height/2))};});
  assert.equal(stats.type,'image/png');assert.equal(stats.width,1600);assert.equal(stats.height,1203);assert.ok(stats.corners.every(p=>p[3]===0),key+' corner background');assert.equal(stats.leftBackground[3],0,key+' side background');assert.equal(stats.center[3],255,key+' photo center');
  const pending=p.waitForEvent('download');await p.locator('#camera-save').click();const d=await pending;await d.saveAs(out+'/'+key+'.png');results.push({key,...stats});
 }
 assert.deepEqual(errors,[]);await p.screenshot({path:out+'/page-after-capture.png'});fs.writeFileSync(out+'/verification.json',JSON.stringify({results,scriptErrors:errors,device:'simulated camera'},null,2)+'\n');console.log(JSON.stringify({frames:results.map(r=>r.key),dimensions:'1600x1203',allCornersAndOutsideTransparent:true,photoCentersOpaque:true,actualSaveDownloads:5,scriptErrors:errors}));
}finally{await b.close();if(!process.env.BIRTHDAY_EXPORT_OUTPUT)fs.rmSync(out,{recursive:true,force:true});}

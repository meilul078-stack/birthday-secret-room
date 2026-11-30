import fs from 'node:fs';import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE),config=JSON.parse(fs.readFileSync(new URL('../backend/frontend-config.json',import.meta.url)));
const base=config.siteURL||'https://meilul078-stack.github.io/birthday-secret-room/';
const browser=await chromium.launch({headless:true,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce',permissions:['camera']});
const page=await context.newPage(),errors=[];page.setDefaultTimeout(45000);page.on('pageerror',e=>errors.push(e.message));
const result={secureContext:false,cameraDevice:'simulated browser device, no real user camera',cameraCapture:false,cameraRetake:false,cameraStopsOnExit:false,mazeStarts:false,mazeModeSwitch:false,cakeCompleteJourney:false,gestureModelReady:false,gestureCamera:false,gestureController:false};
try{
 await page.goto(base+'?features='+Date.now()+'#camera');await page.locator('#camera-start').waitFor();
 result.secureContext=await page.evaluate(()=>isSecureContext&&typeof crypto.randomUUID==='function');assert.equal(result.secureContext,true);
 await page.locator('#camera-start').click();await page.waitForFunction(()=>{const b=document.querySelector('#camera-capture');return b&&!b.hidden&&!b.disabled;});
 assert.ok(await page.locator('#camera-stream').evaluate(v=>v.videoWidth>0));await page.locator('#camera-capture').click();
 await page.locator('#camera-save').waitFor({state:'visible'});assert.match(await page.locator('#camera-save').getAttribute('href'),/^blob:/);await page.waitForFunction(()=>{const i=document.querySelector('#camera-still');return i?.complete&&i.naturalWidth>0;});result.cameraCapture=true;
 await page.locator('#camera-retake').click();await page.waitForFunction(()=>{const v=document.querySelector('#camera-stream');return v?.srcObject?.getVideoTracks()[0]?.readyState==='live';});result.cameraRetake=true;
 const track=await page.evaluateHandle(()=>document.querySelector('#camera-stream').srcObject.getVideoTracks()[0]);await page.evaluate(()=>location.hash='room');await page.locator('[data-scene="room"]').waitFor();assert.equal(await track.evaluate(t=>t.readyState),'ended');result.cameraStopsOnExit=true;
 await page.evaluate(()=>location.hash='birthdayMaze');const maze=page.frameLocator('.birthday-maze iframe');await maze.locator('#start').waitFor();
 const mazeFrame=page.frames().find(f=>f.url().includes('/assets/heart-garden/'));assert.ok(mazeFrame);await mazeFrame.waitForFunction(()=>window.mazeGame?.snapshot.ready);
 await maze.locator('#start').click();await mazeFrame.waitForFunction(()=>window.mazeGame.snapshot.state==='playing');result.mazeStarts=true;
 await maze.locator('#mode-switch').click();await mazeFrame.waitForFunction(()=>window.mazeGame.snapshot.view==='overhead');result.mazeModeSwitch=true;
 await page.locator('.maze-back').click();await page.waitForURL(url=>url.hash==='#room');
 await page.evaluate(()=>{globalThis.__verificationUUID=crypto.randomUUID;Object.defineProperty(crypto,'randomUUID',{value:undefined,configurable:true,writable:true});});
 await page.evaluate(()=>location.hash='cakeGame');const cake=page.frameLocator('.cake-journey iframe');await cake.getByRole('button',{name:'START',exact:true}).click();
 assert.equal(await cake.locator('.buddy').count(),10);await cake.getByRole('button',{name:'开始制作',exact:true}).click();await cake.getByRole('button',{name:'放入蛋糕胚',exact:true}).click();
 await cake.getByRole('button',{name:'自动铺满',exact:true}).click();await cake.getByRole('button',{name:'下一步',exact:true}).click();await cake.getByRole('button',{name:'帮我装饰',exact:true}).click();await cake.getByRole('button',{name:'完成装饰',exact:true}).click();
 await cake.getByRole('button',{name:'插蜡烛',exact:true}).click();await cake.getByRole('button',{name:'点亮蜡烛',exact:true}).click();await cake.getByRole('button',{name:'吹灭蜡烛',exact:true}).click();await cake.getByRole('button',{name:'下一步，生日快乐',exact:true}).click();await page.waitForURL(url=>url.hash==='#birthday');result.cakeCompleteJourney=true;result.secureNonceFallback=true;
 await page.evaluate(()=>{crypto.randomUUID=globalThis.__verificationUUID;delete globalThis.__verificationUUID;});
 await page.evaluate(()=>location.hash='game');const gesture=page.frameLocator('.particle-game-frame');await gesture.locator('#camera-toggle').waitFor();
 await page.waitForFunction(()=>document.querySelector('.particle-game-state')?.hidden===true);const gestureFrame=page.frames().find(f=>f.url().includes('/assets/palm-stardust/'));assert.ok(gestureFrame);
 await gesture.locator('#camera-toggle').click();await gestureFrame.waitForFunction(()=>document.querySelector('#camera-indicator')?.classList.contains('on'),undefined,{timeout:120000});result.gestureModelReady=true;
 await gestureFrame.waitForFunction(()=>document.querySelector('#video')?.videoWidth>0&&document.querySelector('#hand-count')?.textContent==='等待双手进入画面',undefined,{timeout:30000});result.gestureCamera=true;
 result.gestureController=await gestureFrame.evaluate(async()=>{
  const {GestureController}=await import('./gesture.js');let switches=0;const g=new GestureController(()=>switches++);
  const hand=open=>{const a=Array.from({length:21},()=>({x:.5,y:.6,z:0}));a[0]={x:.5,y:.9,z:0};for(const n of [8,12,16,20])a[n]={x:.5,y:open?.15:.78,z:0};return a;};
  const open=hand(true),closed=hand(false);g.update([open],100);g.update([open],300);g.update([closed],400);g.update([closed],600);g.update([closed],1200);
  const shifted=open.map(p=>({...p,x:p.x+.3})),r=g.update([open,shifted],1500);return switches===1&&r.count===2&&r.scale>.55&&r.spread>.5;
 });assert.equal(result.gestureController,true);
 await gesture.getByRole('button',{name:/关闭手势互动/}).click();await gestureFrame.waitForFunction(()=>document.querySelector('#video').srcObject===null);
 assert.deepEqual(errors,[]);console.log(JSON.stringify({...result,scriptErrors:0,gestureScope:'Real MediaPipe initialization/inference pipeline with simulated camera; controller exercised with synthetic landmarks.'}));
}catch(error){console.log(JSON.stringify({featureProgress:result,scriptErrors:errors,url:page.url(),cameraStatus:await page.locator('#camera-message').textContent().catch(()=>null)}));throw error;}
finally{await context.close();await browser.close();}

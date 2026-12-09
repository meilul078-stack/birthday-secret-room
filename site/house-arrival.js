const sequence='assets/arrival/original/sequence.json';
export const houseArrivalMarkup='<section class="house-arrival" aria-label="生日房间加载动画" aria-busy="true" data-arrival-state="loading"><canvas class="house-arrival-animation" width="1280" height="931" role="img" aria-label="两个人走近、拥抱，最后变成一颗爱心" hidden></canvas><p class="house-arrival-status sr-only" role="status">正在准备生日房间…</p><div class="house-arrival-recovery" hidden><p role="status">加载动画暂时未能打开。</p><button type="button" data-arrival-retry>重新加载动画</button><button type="button" data-arrival-continue hidden>继续进入</button></div></section>';
export function mountHouseArrival(root,enter,{allowContinue=false,quiet=false}={}){
 const canvas=root.querySelector('canvas'),context=canvas.getContext('2d',{alpha:false}),recovery=root.querySelector('.house-arrival-recovery'),status=root.querySelector('.house-arrival-status'),controller=new AbortController(),signal=controller.signal,urls=new Set();
 let alive=true,entered=false,deadline=0,slowTimer=0,frame=0,request,generation=0,images=[],durations=[],index=0,elapsed=0,previous=0;
 const continueButton=root.querySelector('[data-arrival-continue]'),message=recovery.querySelector('p');
 function clearTimers(){clearTimeout(deadline);clearTimeout(slowTimer);}
 function release(){cancelAnimationFrame(frame);frame=0;for(const image of images)image.removeAttribute('src');images=[];for(const url of urls)URL.revokeObjectURL(url);urls.clear();}
 function failed(){if(!alive||entered)return;if(quiet){if(allowContinue){continueEntry();return;}clearTimers();request?.abort();release();root.dataset.arrivalState='waiting';canvas.hidden=true;status.classList.remove('sr-only');status.textContent='正在加载';return;}clearTimers();request?.abort();release();root.setAttribute('aria-busy','false');root.dataset.arrivalState='error';recovery.hidden=false;continueButton.hidden=!allowContinue;message.textContent=allowContinue?'动画暂时未能加载，可以重试或继续进入。':'加载动画暂时未能打开。';status.textContent=message.textContent;}
 function continueEntry(){if(!alive||entered||!allowContinue)return;entered=true;generation++;clearTimers();request?.abort();release();root.setAttribute('aria-busy','false');root.dataset.arrivalState='skipped';recovery.hidden=true;enter();}
 function paint(){context.drawImage(images[index],0,0,canvas.width,canvas.height);root.dataset.arrivalFrame=String(index);}
 function tick(now){
  frame=0;if(!alive||entered||root.dataset.arrivalState!=='playing'||document.hidden){previous=0;return;}
  if(previous)elapsed+=now-previous;previous=now;
  if(elapsed>=durations[index]){
   // Advance only one original frame per tick; every frame is actually painted
   // and the final heart gets its own complete 500ms hold before navigation.
   if(index===images.length-1){entered=true;root.dataset.arrivalState='complete';enter();return;}
   index++;elapsed=0;paint();
  }
  frame=requestAnimationFrame(tick);
 }
 function wake(){if(alive&&!entered&&!document.hidden&&!frame&&root.dataset.arrivalState==='playing'){previous=0;frame=requestAnimationFrame(tick);}}
 async function loadImage(src,active){
  const response=await fetch(src,{signal:active.signal});if(!response.ok)throw Error('Frame unavailable');const blob=await response.blob();if(active.signal.aborted)throw Error('Aborted');
  const url=URL.createObjectURL(blob);urls.add(url);const image=new Image();
  await new Promise((resolve,reject)=>{
   const cleanup=()=>{image.onload=image.onerror=null;active.signal.removeEventListener('abort',abort);};
   const abort=()=>{cleanup();image.removeAttribute('src');reject(Error('Aborted'));};
   image.onload=()=>{cleanup();resolve();};image.onerror=()=>{cleanup();reject(Error('Frame decode failed'));};active.signal.addEventListener('abort',abort,{once:true});image.src=url;
  });return image;
 }
 async function load(){
  request?.abort();release();request=new AbortController();const active=request,visit=++generation;
  clearTimers();canvas.hidden=true;recovery.hidden=true;continueButton.hidden=true;root.setAttribute('aria-busy','true');root.dataset.arrivalState='loading';delete root.dataset.arrivalFrame;
  deadline=setTimeout(failed,20000);
  if(allowContinue)slowTimer=setTimeout(()=>{if(!alive||entered||root.dataset.arrivalState!=='loading')return;if(quiet){continueEntry();return;}message.textContent='网络有些慢，可以继续等待动画，或先进入页面。';status.textContent=message.textContent;continueButton.hidden=false;recovery.hidden=false;},8000);
  try{
   const response=await fetch(sequence,{signal:active.signal});if(!response.ok)throw Error('Sequence unavailable');const data=await response.json();
   if(!Number.isFinite(data.width)||!Number.isFinite(data.height)||!Array.isArray(data.frames)||!data.frames.length||data.frames.some(f=>typeof f.src!=='string'||!Number.isFinite(f.duration)||f.duration<=0))throw Error('Invalid sequence');
   const loaded=await Promise.all(data.frames.map(f=>loadImage(f.src,active)));
   if(!alive||visit!==generation)return;
   images=loaded;durations=data.frames.map(f=>f.duration);canvas.width=data.width;canvas.height=data.height;index=0;elapsed=0;previous=0;clearTimers();
   root.setAttribute('aria-busy','false');root.dataset.arrivalState='playing';recovery.hidden=true;paint();canvas.hidden=false;status.textContent='正在准备生日房间…';wake();
  }catch{if(alive&&visit===generation)failed();}
 }
 root.querySelector('[data-arrival-retry]').addEventListener('click',load,{signal});
 continueButton.addEventListener('click',continueEntry,{signal});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;previous=0;}else wake();},{signal});load();
 return()=>{alive=false;generation++;controller.abort();request?.abort();clearTimers();release();};
}

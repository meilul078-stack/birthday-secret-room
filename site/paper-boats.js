import {typewriterMarkup,mountTypewriter} from './letter-typewriter.js?v=49';
import {esc} from './art.js?v=49';
import {dialog} from './dialogs.js?v=49';
import {boatArt,foldLetter} from './paper-fold.js?v=49';

export function guestbookContent(){return `<section class="boat-river" aria-label="纸船留言"><div class="river-water" aria-hidden="true"></div><canvas class="river-sunlight" aria-hidden="true"></canvas><header class="river-header"><a href="#chalkboard" class="river-back">‹ 返回黑板</a><button type="button" class="river-write" disabled>写一封信</button></header><div class="river-viewport" tabindex="0" role="region" aria-label="纸船水面，向右滑动或使用左右方向键浏览更早的留言"><div class="river-world"></div></div><div class="river-state" role="status">正在迎接水面上的纸船…</div><button type="button" class="river-archive" disabled aria-label="查看全部留言">${boatArt()}<span class="sr-only">所有留言 <b>0</b></span></button></section>`;}

export function mountGuestbook(page){
 const root=page.querySelector('.boat-river'),viewport=root.querySelector('.river-viewport'),world=root.querySelector('.river-world'),state=root.querySelector('.river-state'),write=root.querySelector('.river-write'),archive=root.querySelector('.river-archive');
 const controller=new AbortController(),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let alive=true,loading=false,notes=[],mine=null,ready=false,modal=null,pendingId=null,composerBusy=false,launchNode,launchAnimation;
 let stopWater=()=>{};
 import('./paper-sea.js?v=49').then(({mountPaperSea})=>{if(alive&&root.isConnected)stopWater=mountPaperSea(root,reduced);}).catch(()=>{if(alive)stopWater=mountSunlight(root,reduced);});
 function showState(message,retry=false){state.innerHTML=`<p>${esc(message)}</p>${retry?'<button type="button" data-retry>重新打开水面</button>':''}`;state.hidden=!message;}
 async function api(path,method='GET',body){
  const response=await fetch(path,{method,credentials:'same-origin',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined,signal:controller.signal});
  let result;try{result=await response.json();}catch{throw Error('水面暂时没有回应，请稍后重试。');}
  if(!response.ok){const error=Error((result.error||'暂时无法保存，请重试。').replaceAll('便利贴','信').replaceAll('留言板','水面'));error.status=response.status;throw error;}
  return result;
 }
 function paint(){
  // New letters start at the left bank; older letters continue to the right.
  notes.sort((a,b)=>b.createdAt.localeCompare(a.createdAt)||b.id.localeCompare(a.id));
  const mobile=innerWidth<700;
  world.style.setProperty('--river-sections',Math.max(1,notes.length));
  world.innerHTML=notes.map((n,i)=>{
   const seed=[...n.id].reduce((s,c)=>s+c.charCodeAt(0),0),section=i;
   return `<button type="button" class="river-boat${n.id===pendingId?' awaiting-launch':''}" data-note="${esc(n.id)}" style="left:calc(${section} * var(--river-screen) + ${50+(seed%9-4)*.6} * var(--river-screen) / 100);top:${62+(seed%7-3)}%;--boat-turn:${seed%19-9}deg;--boat-time:${5+seed%30/10}s;--boat-delay:-${seed%40/10}s;--boat-size:${mobile?'clamp(168px,54vw,215px)':'clamp(230px,24vw,340px)'}" aria-label="阅读${esc(n.name)}的留言${n.owned?'，我的纸船':''}"><span class="boat-reflection" aria-hidden="true">${boatArt()}</span><span class="boat-float">${boatArt()}</span><span class="boat-author">${esc(n.name)}${n.owned?'<i>我的信</i>':''}</span></button>`;
  }).join('');
  write.textContent=mine?'我的纸船':'写一封信';write.disabled=!ready;
  archive.disabled=!ready;archive.querySelector('b').textContent=notes.length;
  if(!notes.length&&ready)showState('');else showState('');
 }
 async function load(){
  if(loading||!alive)return;loading=true;write.disabled=true;archive.disabled=true;showState('正在迎接水面上的纸船…');
  try{
   // Establish the anonymous cookie before requesting the other occupied pages.
   const first=await api('/birthday-secret-room/api/notes?page=1');
   const others=await Promise.all(first.counts.filter(c=>c.page!==1&&c.count>0).map(c=>api('/birthday-secret-room/api/notes?page='+c.page)));
   if(!alive)return;
   notes=[...new Map([first,...others].flatMap(d=>d.notes).map(n=>[n.id,n])).values()];mine=first.mine;ready=true;paint();
  }catch(error){if(alive&&error.name!=='AbortError')showState(error.message,true);}
  finally{loading=false;if(alive){write.disabled=!ready;archive.disabled=!ready;}}
 }
 function makeDialog(title,content,opener=write,extra=''){
  modal?.close();modal=dialog(title,content,opener);modal.classList.add('letter-dialog');if(extra)modal.classList.add(extra);return modal;
 }
 function read(note,opener=write){
  const d=makeDialog(note.name+'的信',`<article class="river-letter"><p class="letter-body">${esc(note.body)}</p><footer>— ${esc(note.name)}</footer></article>${note.owned?'<div class="letter-actions"><button type="button" data-edit>修改我的信</button><button type="button" data-delete>收回纸船</button></div>':''}`,opener);
  d.querySelector('[data-edit]')?.addEventListener('click',()=>compose(note,opener));
  d.querySelector('[data-delete]')?.addEventListener('click',()=>{
   const actions=d.querySelector('.letter-actions');actions.innerHTML='<p>确定收回这只纸船并删除自己的留言？</p><button type="button" data-confirm-delete>确认收回</button><button type="button" data-cancel-delete>保留纸船</button><p class="letter-error" role="status"></p>';
   actions.querySelector('[data-cancel-delete]').addEventListener('click',()=>read(note,opener));
   actions.querySelector('[data-confirm-delete]').addEventListener('click',async e=>{
    const button=e.currentTarget;button.disabled=true;
    try{await api('/birthday-secret-room/api/notes/'+encodeURIComponent(note.id),'DELETE',{version:note.version});if(!alive)return;d.close();await load();}
    catch(error){if(d.isConnected){actions.querySelector('[role=status]').textContent=error.message;button.disabled=false;}if(error.status===409)load();}
   });
  });
 }
 function compose(note,opener=write){
  if(composerBusy)return;
  const d=makeDialog(note?'修改我的信':'写一封信',`<form class="letter-form" novalidate><div class="river-letter"><h2>${note?'修改留言':'写一封信'}</h2>${typewriterMarkup}<div class="letter-signature"><label for="letter-name">落款</label><input id="letter-name" name="name" maxlength="24" autocomplete="nickname" placeholder="你的名字（可不填）" value="${esc(note?.name||'')}"></div><small class="letter-count">0 / 500</small></div><p class="letter-error" role="status"></p><button class="letter-send" type="submit">${note?'保存这封信':'折成纸船，放入水面'} <span aria-hidden="true">↗</span></button><p class="letter-rule">每个浏览器保留一封信，可以修改或收回自己的纸船。</p></form>`,opener,'platen-dialog');
  d.querySelector('#letter-body').value=note?.body||'';const disposeTypewriter=mountTypewriter(d.querySelector('.platen-machine'),d.querySelector('#letter-body'));d.addEventListener('close',disposeTypewriter,{once:true});
  const form=d.querySelector('form'),submit=form.querySelector('[type=submit]'),errorText=form.querySelector('[role=status]');let composing=false,saving=false;
  const count=()=>form.querySelector('.letter-count').textContent=`${form.elements.body.value.length} / 500`;
  form.elements.body.addEventListener('input',count);count();
  form.addEventListener('compositionstart',()=>{composing=true;});form.addEventListener('compositionend',()=>{composing=false;});
  d.addEventListener('cancel',e=>{if(saving)e.preventDefault();});
  form.addEventListener('submit',async e=>{
   e.preventDefault();if(composing||saving||!alive)return;
   const body={name:form.elements.name.value.trim()||'访客',body:form.elements.body.value.trim(),color:'cream',version:note?.version};
   if(!body.body){errorText.textContent='先写下一句话，再把信放入水面。';form.elements.body.focus();return;}
   saving=true;composerBusy=true;submit.disabled=true;form.elements.body.readOnly=true;form.elements.name.readOnly=true;d.querySelector('.dialog-x').disabled=true;errorText.textContent='正在保存你的信…';
   // Lock backdrop dismissal until the server has acknowledged this one write.
   d.style.pointerEvents='none';form.style.pointerEvents='auto';
   try{
    const result=await api(note?'/birthday-secret-room/api/notes/'+encodeURIComponent(note.id):'/birthday-secret-room/api/notes',note?'PATCH':'POST',body);
    if(!alive)return;
    mine=result.note;notes=notes.filter(n=>n.id!==result.note.id);notes.push(result.note);
    saving=false;d.style.pointerEvents='';d.querySelector('.dialog-x').disabled=false;
    if(note){d.close();paint();read(result.note,opener);return;}
    pendingId=result.note.id;paint();viewport.scrollLeft=0;
    const foldAbort=new AbortController();const cancelFold=()=>foldAbort.abort();d.addEventListener('close',cancelFold,{once:true});controller.signal.addEventListener('abort',cancelFold,{once:true});
    const content=d.querySelector('.dialog-content');d.classList.add('folding-dialog');
    await foldLetter(content,body.body,{signal:foldAbort.signal,reduced});
    controller.signal.removeEventListener('abort',cancelFold);
    if(!alive)return;d.close();await launch(result.note.id);if(!alive)return;pendingId=null;paint();
    const target=world.querySelector(`[data-note="${CSS.escape(result.note.id)}"]`);target?.classList.add('just-landed');target?.focus({preventScroll:true});
   }catch(error){
    if(alive&&d.isConnected){errorText.textContent=error.message;form.elements.body.readOnly=false;form.elements.name.readOnly=false;submit.disabled=false;d.querySelector('.dialog-x').disabled=false;d.style.pointerEvents='';}
    if(error.status===409)load();
   }finally{saving=false;composerBusy=false;}
  });
 }
 async function launch(id){
  const target=world.querySelector(`[data-note="${CSS.escape(id)}"]`);if(!target||!alive)return;
  const r=target.getBoundingClientRect();launchNode=document.createElement('div');launchNode.className='launching-paper-boat';launchNode.innerHTML=boatArt();document.body.append(launchNode);
  if(!reduced&&launchNode.animate){
   launchAnimation=launchNode.animate([{transform:`translate(${innerWidth/2-110}px,${innerHeight/2-70}px) scale(1.5)`,opacity:1},{transform:`translate(${r.left}px,${r.top}px) scale(${r.width/220})`,opacity:1}],{duration:1350,easing:'cubic-bezier(.24,.62,.28,1)',fill:'forwards'});
   try{await launchAnimation.finished;}catch{/* Navigation cancels a completed save's visual only. */}
  }
  launchNode?.remove();launchNode=null;launchAnimation=null;
 }
 function allLetters(){
  const d=makeDialog('水面上的所有留言',`<div class="floating-letters">${notes.length?notes.map((n,i)=>`<button type="button" class="floating-letter" onclick="this.dispatchEvent(new Event('read-archived-letter',{bubbles:true}))" data-archive-note="${esc(n.id)}" style="--letter-turn:${i%5-2}deg;--letter-delay:-${i%7}s"><span class="letter-number">${n.owned?'我的信':''}</span><span class="archive-excerpt">${esc(n.body)}</span><span class="archive-author">— ${esc(n.name)}</span><span class="archive-read">展开信纸 ↗</span></button>`).join(''):'<p class="archive-empty">还没有纸船，第一封祝福可以从你开始。</p>'}</div>`,archive,'letters-archive');
  d.querySelector('.floating-letters').addEventListener('read-archived-letter',e=>{const id=e.target.closest('[data-archive-note]')?.dataset.archiveNote,n=notes.find(n=>n.id===id);if(n)read(n,archive);});
 }
 const onWrite=()=>{if(ready&&!loading&&!composerBusy)mine?read(mine):compose();};
 write.addEventListener('click',onWrite);archive.addEventListener('click',allLetters);
 world.addEventListener('click',e=>{const id=e.target.closest('[data-note]')?.dataset.note,n=notes.find(n=>n.id===id);if(n)read(n,e.target.closest('[data-note]'));});
 state.addEventListener('click',e=>{if(e.target.closest('[data-retry]'))load();});
 viewport.addEventListener('keydown',e=>{if(e.target!==viewport)return;const step=viewport.clientWidth*.7;if(['ArrowRight','ArrowLeft','Home','End'].includes(e.key)){e.preventDefault();viewport.scrollTo({left:e.key==='Home'?0:e.key==='End'?world.scrollWidth:viewport.scrollLeft+(e.key==='ArrowRight'?step:-step),behavior:reduced?'instant':'smooth'});}});
 viewport.addEventListener('wheel',e=>{if(Math.abs(e.deltaY)>Math.abs(e.deltaX)&&world.scrollWidth>viewport.clientWidth){e.preventDefault();viewport.scrollLeft+=e.deltaY;}},{passive:false});
 let drag;
 viewport.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button!==0||e.target.closest('button'))return;drag={id:e.pointerId,x:e.clientX,left:viewport.scrollLeft};viewport.style.scrollBehavior='auto';viewport.setPointerCapture(e.pointerId);});
 viewport.addEventListener('pointermove',e=>{if(drag&&drag.id===e.pointerId)viewport.scrollLeft=drag.left+drag.x-e.clientX;});
 const endDrag=()=>{drag=null;viewport.style.scrollBehavior='';};viewport.addEventListener('pointerup',endDrag);viewport.addEventListener('pointercancel',endDrag);
 let mobile=innerWidth<700;const onResize=()=>{const next=innerWidth<700;if(next!==mobile){mobile=next;paint();}};window.addEventListener('resize',onResize);
 load();
 return()=>{alive=false;controller.abort();modal?.close();launchAnimation?.cancel();launchNode?.remove();stopWater();window.removeEventListener('resize',onResize);};
}

function mountSunlight(root,reduced){
 const canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d');if(!ctx)return()=>{};
 let frame,w=0,h=0,last=0;const motes=Array.from({length:74},(_,i)=>({x:((i*73.37)%100)/100,y:((i*37.83)%100)/100,phase:i*2.31,r:1+i%4}));
 function resize(){w=canvas.width=Math.min(innerWidth,1400);h=canvas.height=Math.round(innerHeight*w/innerWidth);}
 function draw(now){
  if(now-last<40&&!reduced){frame=requestAnimationFrame(draw);return;}last=now;ctx.clearRect(0,0,w,h);const t=reduced?0:now*.0004;
  for(const m of motes){const pulse=Math.max(0,Math.sin(t*2+m.phase))**8,x=(m.x+.012*Math.sin(t+m.phase))*w,y=(m.y+.006*Math.cos(t*1.3+m.phase))*h,r=m.r*(.6+pulse),a=.12+.8*pulse;
   const glow=ctx.createRadialGradient(x,y,0,x,y,r*5);glow.addColorStop(0,`rgba(255,255,245,${a})`);glow.addColorStop(.2,`rgba(225,255,251,${a*.5})`);glow.addColorStop(1,'rgba(214,255,251,0)');ctx.fillStyle=glow;ctx.fillRect(x-r*5,y-r*5,r*10,r*10);
   if(pulse>.5){ctx.strokeStyle=`rgba(255,255,250,${pulse*.8})`;ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(x-r*2,y);ctx.lineTo(x+r*2,y);ctx.moveTo(x,y-r*3);ctx.lineTo(x,y+r*3);ctx.stroke();}
  }
  if(!reduced)frame=requestAnimationFrame(draw);
 }
 function visibility(){cancelAnimationFrame(frame);if(!document.hidden)frame=requestAnimationFrame(draw);}
 resize();frame=requestAnimationFrame(draw);window.addEventListener('resize',resize);document.addEventListener('visibilitychange',visibility);
 return()=>{cancelAnimationFrame(frame);window.removeEventListener('resize',resize);document.removeEventListener('visibilitychange',visibility);};
}

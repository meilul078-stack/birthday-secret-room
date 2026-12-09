import {unlockSound} from './soundscape.js?v=49';
export const particleGameMarkup=`<section class="particle-game" aria-label="掌心星屑手势粒子游戏"><iframe class="particle-game-frame" src="assets/palm-stardust/index.html?v=recovery1" title="掌心星屑 · 手势粒子剧场" allow="camera; fullscreen" allowfullscreen></iframe><div class="particle-game-state" role="status"><p>正在打开掌心星屑…</p><button type="button" data-retry hidden onclick="this.dispatchEvent(new Event('retry-particle-game',{bubbles:true}))">重新打开游戏</button><a href="#home">‹ 返回首页</a></div></section>`;

export function mountParticleGame(host,returnHome){
 const iframe=host.querySelector('iframe'),status=host.querySelector('.particle-game-state');let alive=true,timer,childDocument;
 const unbindInput=()=>{childDocument?.removeEventListener('pointerdown',unlockSound);childDocument?.removeEventListener('keydown',unlockSound);childDocument=null;};
 const bindInput=()=>{unbindInput();childDocument=iframe.contentDocument;childDocument?.addEventListener('pointerdown',unlockSound,{passive:true});childDocument?.addEventListener('keydown',unlockSound);};
 const failed=()=>{if(!alive)return;clearTimeout(timer);status.hidden=false;status.querySelector('p').textContent='游戏暂时未能打开，请重试。';status.querySelector('button').hidden=false;};
 const wait=()=>{clearTimeout(timer);status.hidden=false;status.querySelector('p').textContent='正在打开掌心星屑…';status.querySelector('button').hidden=true;timer=setTimeout(failed,20000);};
 const message=event=>{
  if(!alive||event.origin!==location.origin||event.source!==iframe.contentWindow)return;
  if(event.data?.type==='birthday-particle-home'){returnHome();return;}
  if(event.data?.type==='birthday-particle-ready'){clearTimeout(timer);status.hidden=true;bindInput();iframe.focus({preventScroll:true});}
  if(event.data?.type==='birthday-particle-error')failed();
 };
 const disposeChild=()=>{unbindInput();try{iframe.contentWindow?.BirthdayParticleGameDispose?.();}catch{/* A failed frame has no live game to dispose. */}};
 const retry=()=>{disposeChild();wait();iframe.src='assets/palm-stardust/index.html?v=recovery1&retry='+Date.now();};
 window.addEventListener('message',message);iframe.addEventListener('error',failed);status.addEventListener('retry-particle-game',retry);wait();
 return()=>{alive=false;clearTimeout(timer);window.removeEventListener('message',message);iframe.removeEventListener('error',failed);disposeChild();iframe.src='about:blank';iframe.remove();};
}

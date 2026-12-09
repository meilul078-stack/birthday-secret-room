import {alternateAsset} from './static-assets.js?v=recovery1';
export const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const pct=r=>`left:${r[0]}%;top:${r[1]}%;width:${r[2]}%;height:${r[3]}%`;
export function target(label,action,rect,extra=''){return `<button class="art-target" data-action="${action}" onclick="this.dispatchEvent(new Event('art-action',{bubbles:true}))" aria-label="${esc(label)}" style="${pct(rect)}" ${extra}></button>`;}
export function link(label,route,rect,extra=''){return `<a class="art-target" href="#${route}" aria-label="${esc(label)}" style="${pct(rect)}" ${extra}></a>`;}
export function scene(key,spec,content='',extra=''){return `<section class="scene scene-${key} image-pending" data-scene="${key}" aria-busy="true" aria-label="${esc(spec.label||key)}" ${extra}><div class="art-stage" tabindex="-1"><img class="scene-art" src="${spec.src}" width="${spec.width}" height="${spec.height}" alt="${esc(spec.label||key)}" draggable="false" fetchpriority="high" decoding="async">${content}</div><div class="scene-loading">${window.BirthdayLoading.forPage(key)}</div></section>`;}
// Keep the original composition hidden until its background AND every overlay
// image are decoded. A backup races a slow request without cancelling progress.
export function waitForArtwork(root,ready,selector='img'){
 let alive=true,finishing=false;const images=[...root.querySelectorAll(selector)].filter(img=>!!img.getAttribute('src')),probes=new Map(),disposers=[];
 // CSS backgrounds are part of the artwork too, including pseudo-elements.
 for(const element of [root,...root.querySelectorAll('*')])for(const pseudo of [null,'::before','::after']){
  const style=getComputedStyle(element,pseudo),background=style.backgroundImage;if(style.display==='none'||pseudo&&style.content==='none')continue;
  for(const match of background.matchAll(/url\(["']?([^"')]+)["']?\)/g)){
   const url=match[1];if(!/^https?:/.test(url))continue;
   const image=new Image();image.src=url;images.push(image);probes.set(image,{element,pseudo,url});
  }
 }
 const remaining=new Set(images);
 const finish=()=>{if(alive&&!remaining.size&&!finishing){finishing=true;Promise.allSettled([...(document.fonts||[])].filter(face=>face.status==='loading').map(face=>face.loaded)).then(()=>{if(alive)ready();});}};
 for(const img of images){
  const primary=new URL(img.getAttribute('src'),document.baseURI).href;
  const backup=alternateAsset(primary);
  let done=false,checking=false,alternate=null,slow=0,retry=0,deadline=0,attempt=0;
  const clear=()=>{clearTimeout(slow);clearTimeout(retry);clearTimeout(deadline);};
  const discard=()=>{if(alternate){alternate.onload=alternate.onerror=null;alternate.removeAttribute('src');alternate=null;}};
  async function loaded(){
   if(!alive||done||checking||!img.complete||!img.naturalWidth)return;
   checking=true;try{await img.decode();}catch{/* Some engines reject decode after a cache hit; load + dimensions remain valid. */}checking=false;
   if(!alive||done||!img.complete||!img.naturalWidth)return;
   done=true;clear();discard();
   const probe=probes.get(img);if(probe&&img.src!==primary){
    if(probe.pseudo){const id='asset-'+Math.random().toString(36).slice(2);probe.element.setAttribute('data-asset-probe',id);const rule=document.createElement('style');rule.textContent='[data-asset-probe="'+id+'"]'+probe.pseudo+'{background-image:'+getComputedStyle(probe.element,probe.pseudo).backgroundImage.replaceAll(probe.url,img.src)+'!important}';probe.element.append(rule);disposers.push(()=>rule.remove());}
    else probe.element.style.backgroundImage=getComputedStyle(probe.element).backgroundImage.replaceAll(probe.url,img.src);
   }
   remaining.delete(img);finish();
  }
  function again(){
   if(!alive||done||retry)return;
   retry=setTimeout(()=>{retry=0;if(!alive||done)return;discard();const url=new URL(primary);url.searchParams.set('image-retry',String(++attempt));img.removeAttribute('crossorigin');img.src=url.href;arm();},20000);
  }
  function fallback(){
   if(!alive||done||alternate)return;
   if(!backup){again();return;}
   alternate=new Image();const candidate=alternate;candidate.crossOrigin='anonymous';
   candidate.onload=()=>{if(!alive||done||alternate!==candidate)return;clearTimeout(deadline);img.crossOrigin='anonymous';img.src=candidate.src;};
   candidate.onerror=()=>{clearTimeout(deadline);discard();again();};candidate.src=backup;
   deadline=setTimeout(()=>{discard();again();},30000);
  }
  function arm(){clearTimeout(slow);slow=setTimeout(fallback,12000);}
  const failed=()=>{if(!alive||done)return;clearTimeout(slow);if(alternate&&img.src===alternate.src){discard();again();}else fallback();};
  img.addEventListener('load',loaded);img.addEventListener('error',failed);img.loading='eager';
  if(img.complete&&img.naturalWidth)loaded();else if(img.complete)failed();else arm();
  disposers.push(()=>{clear();discard();img.removeEventListener('load',loaded);img.removeEventListener('error',failed);});
 }
 finish();return()=>{alive=false;disposers.forEach(dispose=>dispose());probes.forEach((_,image)=>image.removeAttribute('src'));};
}
export function fitArtwork(page,spec){
 const stage=page.querySelector('.art-stage');let frame,previousOverflow=0,lastW=0,lastH=0;
 const fit=()=>{const w=page.getBoundingClientRect().width,h=page.getBoundingClientRect().height;if(w<1||h<1||Math.abs(w-lastW)<.5&&Math.abs(h-lastH)<.5)return;lastW=w;lastH=h;const anchor=previousOverflow>1?page.scrollLeft/previousOverflow:(spec.alignX??.5);const contained=spec.fitMode==='contain-desktop'&&w>=700;const scale=(contained?Math.min:Math.max)(w/spec.width,h/spec.height);const iw=spec.width*scale,ih=spec.height*scale;stage.style.width=iw+'px';stage.style.height=ih+'px';stage.style.left=(contained?(w-iw)/2:0)+'px';stage.style.top=(h-ih)/2+'px';stage.style.setProperty('--scene-unit',iw/100+'px');page.classList.toggle('pan-scene',iw>w+1);previousOverflow=Math.max(0,iw-w);page.scrollLeft=previousOverflow*anchor;page.dataset.scale=scale;};
 const update=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(fit);};const observer=new ResizeObserver(update);observer.observe(page);
 const dispose=waitForArtwork(stage,()=>{page.classList.remove('image-pending');page.setAttribute('aria-busy','false');page.querySelector('.scene-loading')?.remove();page.dispatchEvent(new Event('artwork-ready'));update();});fit();
 return()=>{dispose();observer.disconnect();cancelAnimationFrame(frame);};
}
export function baseNav(kind){
 if(kind==='desk'||kind==='wall')return link('返回房间','room',[2,84,10.3,4.3])+target('上一步','back',[2,91.3,10.3,4.3]);
 if(kind==='radio')return link('Tabletop，返回桌面','desk',[1.6,84.6,11,4.5])+link('House，返回房间','room',[1.6,92,11,4.8]);
 if(kind==='mp3a')return link('Tabletop，返回桌面','desk',[1.8,83,11,4.6])+link('House，返回房间','room',[1.8,91,11,4.8]);
 if(kind==='mp3b')return target('返回上一步','back',[1.8,84,11,4.7])+link('Tabletop，返回桌面','desk',[1.8,91.7,11,4.7]);
 if(kind==='mp3d')return target('返回上一步','back',[7.5,64,22,11])+link('Tabletop，返回桌面','desk',[1.8,91,29,8]);
 if(kind==='mp3c')return target('返回上一步','back',[1.8,83,11,4.8])+link('Tabletop，返回桌面','desk',[1.8,91,11,4.8]);
 return '';
}

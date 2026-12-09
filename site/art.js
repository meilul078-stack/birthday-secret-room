export const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const pct=r=>`left:${r[0]}%;top:${r[1]}%;width:${r[2]}%;height:${r[3]}%`;
export function target(label,action,rect,extra=''){return `<button class="art-target" data-action="${action}" onclick="this.dispatchEvent(new Event('art-action',{bubbles:true}))" aria-label="${esc(label)}" style="${pct(rect)}" ${extra}></button>`;}
export function link(label,route,rect,extra=''){return `<a class="art-target" href="#${route}" aria-label="${esc(label)}" style="${pct(rect)}" ${extra}></a>`;}
export function scene(key,spec,content='',extra=''){return `<section class="scene scene-${key} image-pending" data-scene="${key}" aria-label="${esc(spec.label||key)}" ${extra}><div class="art-stage" tabindex="-1"><img class="scene-art" src="${spec.src}" width="${spec.width}" height="${spec.height}" alt="${esc(spec.label||key)}" draggable="false" fetchpriority="high" decoding="async">${content}</div><div class="scene-loading">${window.BirthdayLoading.markup}</div></section>`;}
export function fitArtwork(page,spec){
 const stage=page.querySelector('.art-stage'),img=stage.querySelector('.scene-art');let frame,previousOverflow=0,lastW=0,lastH=0,alive=true,timer=0,slowTimer=0,notice=null,alternate=false;
 const primary=new URL(spec.src,document.baseURI).href,backup=spec.src.startsWith('assets/')&&location.hostname!=='global.cfmcomjq.com'?new URL(spec.src,'https://global.cfmcomjq.com/').href:null;
 const clear=()=>{clearTimeout(timer);clearTimeout(slowTimer);};
 function recovery(message){
  if(!alive)return;
  if(!notice){notice=document.createElement('div');notice.className='asset-error';notice.setAttribute('role','status');const p=document.createElement('p'),retry=document.createElement('button'),back=document.createElement('a');retry.type='button';retry.textContent='重新加载画面';retry.addEventListener('click',()=>begin(false,true));back.href=page.dataset.scene==='splash'?'#home':'#splash';back.textContent=page.dataset.scene==='splash'?'前往首页':'返回开屏';back.style.cssText='display:inline-block;margin:10px;color:inherit;text-decoration:underline';notice.append(p,retry,back);page.append(notice);}
  notice.querySelector('p').textContent=message;
 }
 function arm(){clear();slowTimer=setTimeout(()=>recovery('画面加载较慢，可以稍候、重试或返回。'),8000);timer=setTimeout(()=>{if(!alternate&&backup){recovery('画面加载较慢，正在尝试备用线路…');begin(true);}else recovery('这张画面暂时未能加载，可以重试或返回。');},alternate?15000:12000);}
 function begin(useBackup,fresh=false){if(!alive)return;alternate=useBackup;clear();img.removeAttribute('crossorigin');if(alternate)img.crossOrigin='anonymous';const source=new URL(alternate?backup:primary);if(fresh)source.searchParams.set('retry',String(Date.now()));img.src=source.href;arm();}
 const fit=()=>{const w=page.getBoundingClientRect().width,h=page.getBoundingClientRect().height;if(w<1||h<1||Math.abs(w-lastW)<.5&&Math.abs(h-lastH)<.5)return;lastW=w;lastH=h;const anchor=previousOverflow>1?page.scrollLeft/previousOverflow:(spec.alignX??.5);const contained=spec.fitMode==='contain-desktop'&&w>=700;const scale=(contained?Math.min:Math.max)(w/spec.width,h/spec.height);const iw=spec.width*scale,ih=spec.height*scale;stage.style.width=iw+'px';stage.style.height=ih+'px';stage.style.left=(contained?(w-iw)/2:0)+'px';stage.style.top=(h-ih)/2+'px';stage.style.setProperty('--scene-unit',iw/100+'px');page.classList.toggle('pan-scene',iw>w+1);previousOverflow=Math.max(0,iw-w);page.scrollLeft=previousOverflow*anchor;page.dataset.scale=scale;};
 const update=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(fit);};const observer=new ResizeObserver(update);observer.observe(page);const loaded=()=>{if(!alive||!img.complete||!img.naturalWidth)return;clear();notice?.remove();notice=null;page.classList.remove('image-pending');page.querySelector('.scene-loading')?.remove();update();};
 const failed=()=>{if(!alive)return;clear();if(!alternate&&backup){recovery('正在尝试备用画面线路…');begin(true);}else recovery('这张画面暂时未能加载，可以重试或返回。');};
 img.addEventListener('load',loaded);img.addEventListener('error',failed);if(img.complete&&img.naturalWidth)loaded();else if(img.complete)failed();else arm();fit();
 return ()=>{alive=false;clear();notice?.remove();observer.disconnect();cancelAnimationFrame(frame);img.removeEventListener('load',loaded);img.removeEventListener('error',failed);};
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

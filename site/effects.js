import {mountRefraction} from './water.js?v=49';
export const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let audio;
export function sparkle(){
 const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
 try{audio||=new A();audio.resume().catch(()=>{});const now=audio.currentTime;[1318.51,1975.53,2637.02].forEach((f,i)=>{const o=audio.createOscillator(),g=audio.createGain();o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(0,now+i*.037);g.gain.linearRampToValueAtTime(.025/(i+1),now+i*.037+.008);g.gain.exponentialRampToValueAtTime(.0001,now+i*.037+.27);o.connect(g).connect(audio.destination);o.start(now+i*.037);o.stop(now+i*.037+.3);});}catch{/* Audio unavailable does not block navigation. */}
}
export function pulse(el,event){if(reduced.matches||el.disabled)return;el.querySelector(':scope > .surface-pulse')?.remove();const r=el.getBoundingClientRect(),w=document.createElement('span');w.className='surface-pulse';w.setAttribute('aria-hidden','true');w.style.setProperty('--px',(event.detail?event.clientX-r.left:r.width/2)+'px');w.style.setProperty('--py',(event.detail?event.clientY-r.top:r.height/2)+'px');w.style.setProperty('--diam',Math.hypot(r.width,r.height)*2+'px');w.innerHTML='<i></i>';el.append(w);w.addEventListener('animationend',()=>w.remove(),{once:true});}
export function snow(){return `<div class="snow" aria-hidden="true">${Array.from({length:76},(_,i)=>`<i class="${i%5===0?'crystal':''}" style="left:${(i*37+5)%100}%;--size:${i%5===0?12+i%9:2+i%3}px;--time:${10+i%12}s;--delay:-${i*.73}s;--drift:${(i%2?-1:1)*(20+i%30)}px">${i%5===0?'❄':''}</i>`).join('')}</div>`;}
export function fireflies(){return `<div class="fireflies" aria-hidden="true">${Array.from({length:136},(_,i)=>`<i style="left:${(i*31+7)%99}%;top:${(i*43+13)%97}%;--size:${3+i%4}px;--time:${6+i%8}s;--delay:-${i*.83}s;--dx:${i%2?-18:24}px"></i>`).join('')}</div>`;}
function fallbackWater(canvas){
 const ctx=canvas.getContext('2d');let rings=[],raf,last=0,alive=true;const page=canvas.closest('.scene');
 const size=()=>{canvas.width=Math.round(canvas.clientWidth);canvas.height=Math.round(canvas.clientHeight);};size();const ro=new ResizeObserver(size);ro.observe(canvas);
 function disturb(e){if(reduced.matches)return;const now=performance.now();if(now-last<55)return;last=now;const r=canvas.getBoundingClientRect();rings.push({x:e.clientX-r.left,y:e.clientY-r.top,time:now});if(rings.length>28)rings.shift();}
 page.addEventListener('pointermove',disturb);page.addEventListener('pointerdown',disturb);
 function draw(now){if(!alive)return;ctx.clearRect(0,0,canvas.width,canvas.height);rings=rings.filter(r=>now-r.time<1600);for(const r of rings){const t=(now-r.time)/1600;for(let i=0;i<3;i++){const rad=t*170-i*15;if(rad<=0)continue;ctx.beginPath();ctx.ellipse(r.x,r.y,rad,rad*.54,0,0,Math.PI*2);ctx.strokeStyle=`rgba(232,250,255,${(1-t)*.42})`;ctx.lineWidth=1.3;ctx.shadowBlur=6;ctx.shadowColor='#dafaff';ctx.stroke();}}raf=requestAnimationFrame(draw);}
 raf=requestAnimationFrame(draw);return()=>{alive=false;cancelAnimationFrame(raf);ro.disconnect();page.removeEventListener('pointermove',disturb);page.removeEventListener('pointerdown',disturb);};
}
export function illuminateOriginal(canvas,image,threshold=150){
 function paint(){if(!canvas.isConnected)return;canvas.width=1200;canvas.height=Math.round(1200*image.naturalHeight/image.naturalWidth);const c=canvas.getContext('2d',{willReadFrequently:true});c.drawImage(image,0,0,canvas.width,canvas.height);try{const p=c.getImageData(0,0,canvas.width,canvas.height);for(let n=0;n<p.data.length;n+=4){const low=Math.min(p.data[n],p.data[n+1],p.data[n+2]);p.data[n+3]=Math.max(0,Math.min(210,(low-threshold)*(threshold>240?26:4)));}c.putImageData(p,0,0);}catch{canvas.hidden=true;}}
 if(image.complete&&image.naturalWidth)paint();else image.addEventListener('load',paint,{once:true});
}

function mountRingWater(canvas){
 if(reduced.matches)return()=>{};
 // A capped, event-driven 2D surface avoids WebKit GPU texture reallocation.
 const c=canvas.getContext('2d');let rings=[],raf=0,alive=true,last=0;
 const page=canvas.closest('.scene');
 const size=()=>{const r=canvas.getBoundingClientRect(),scale=Math.min(1,1400/Math.max(r.width,r.height));const w=Math.max(1,Math.round(r.width*scale)),h=Math.max(1,Math.round(r.height*scale));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}};
 const draw=now=>{raf=0;if(!alive)return;c.clearRect(0,0,canvas.width,canvas.height);rings=rings.filter(r=>now-r.t<1250);for(const r of rings){const t=(now-r.t)/1250;for(let i=0;i<2;i++){const radius=t*100-i*12;if(radius<=0)continue;c.beginPath();c.ellipse(r.x,r.y,radius,radius*.55,0,0,Math.PI*2);c.strokeStyle=`rgba(230,249,255,${(1-t)*.35})`;c.lineWidth=1;c.stroke();}}if(rings.length)raf=requestAnimationFrame(draw);};
 const move=e=>{if(document.hidden||performance.now()-last<75)return;last=performance.now();const r=canvas.getBoundingClientRect();rings.push({x:(e.clientX-r.left)*canvas.width/r.width,y:(e.clientY-r.top)*canvas.height/r.height,t:last});if(rings.length>12)rings.shift();if(!raf)raf=requestAnimationFrame(draw);};
 size();const ro=new ResizeObserver(size);ro.observe(canvas);page.addEventListener('pointermove',move,{passive:true});page.addEventListener('pointerdown',move,{passive:true});
 return()=>{alive=false;cancelAnimationFrame(raf);ro.disconnect();page.removeEventListener('pointermove',move);page.removeEventListener('pointerdown',move);};
}

export function mountWater(canvas){return mountRefraction(canvas,reduced,mountRingWater);}

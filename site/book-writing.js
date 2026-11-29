import {esc} from './art.js?v=49';
import {reduced} from './effects.js?v=49';
import {typeSound,pageSound} from './soundscape.js?v=49';
function tokensFrom(node,color){const tokens=[];function walk(n,c){if(n.nodeType===3){for(const char of Array.from(n.textContent))tokens.push({char,color:c});return;}if(n.nodeType!==1)return;const next=n.style.color||c;if(n.tagName==='BR'){tokens.push({char:'\n',color:next});return;}for(const child of n.childNodes)walk(child,next);}walk(node,color);return tokens;}
function markup(tokens){let result='',color=null,text='';const flush=()=>{if(text)result+=`<span style="color:${esc(color)}">${text}</span>`;text='';};for(const t of tokens){if(t.color!==color){flush();color=t.color;}text+=t.char==='\n'?'<br>':esc(t.char);}flush();return result;}
export function mountBookWriting(page){
 const box=page.querySelector('.book-question-copy,.echo-reader');if(!box)return()=>{};
 const body=box.querySelector('.handwritten-copy')||box.querySelector(':scope > div');if(!body)return()=>{};
 const source=body.innerHTML,tokens=tokensFrom(body,getComputedStyle(body).color);if(!tokens.length)return()=>{};
 const originalTabindex=box.getAttribute('tabindex');box.tabIndex=0;body.style.visibility='hidden';
 let pages=[],index=0,cursor=0,timer,flipTimer,resizeTimer,alive=true,paused=reduced.matches,lastW=0,lastH=0,started=false;
 box.style.overflow='hidden';
 const update=()=>box.dispatchEvent(new Event('book-sheet',{bubbles:true}));
 const paint=()=>{body.innerHTML=markup((pages[index]||[]).slice(0,cursor));box.scrollTop=0;body.style.visibility='visible';};
 function show(n,manual=false){clearTimeout(timer);clearTimeout(flipTimer);if(!alive||!pages[n])return;index=n;cursor=manual||reduced.matches?pages[index].length:0;if(manual)paused=true;paint();update();if(!paused)tick();}
 function nextAutomatic(){if(index>=pages.length-1)return;flipTimer=setTimeout(()=>{if(!alive||paused)return;pageSound();box.classList.remove('sheet-turn');void box.offsetWidth;box.classList.add('sheet-turn');show(index+1);},1150);}
 function tick(){if(!alive||paused||!pages[index])return;if(cursor<pages[index].length){cursor=Math.min(cursor+2,pages[index].length);paint();if(cursor%6===0)typeSound();timer=setTimeout(tick,46);}else {update();nextAutomatic();}}
 function layout(){if(!alive||!box.isConnected)return;clearTimeout(timer);clearTimeout(flipTimer);const oldOffset=pages.slice(0,index).reduce((n,p)=>n+p.length,0)+cursor;lastW=box.clientWidth;lastH=box.clientHeight;pages=[];let offset=0;
  while(offset<tokens.length){let lo=1,hi=tokens.length-offset,best=1;while(lo<=hi){const middle=Math.floor((lo+hi)/2);body.innerHTML=markup(tokens.slice(offset,offset+middle));if(box.scrollHeight<=box.clientHeight+1){best=middle;lo=middle+1;}else hi=middle-1;}pages.push(tokens.slice(offset,offset+best));offset+=best;}
  if(!pages.length)pages=[[]];let remaining=oldOffset;index=0;while(index<pages.length-1&&remaining>pages[index].length){remaining-=pages[index].length;index++;}cursor=started?Math.min(remaining,pages[index].length):0;started=true;if(paused)cursor=pages[index].length;paint();update();if(!paused)tick();
 }
 const step=dir=>{if(index+dir<0||index+dir>=pages.length)return false;pageSound();show(index+dir,true);return true;};
 box._bookWriter={canStep:dir=>index+dir>=0&&index+dir<pages.length,step};
 const browse=e=>{if(['ArrowLeft','ArrowRight','PageUp','PageDown'].includes(e.key)&&step(e.key==='ArrowLeft'||e.key==='PageUp'?-1:1))e.preventDefault();};box.addEventListener('keydown',browse);

 const ro=new ResizeObserver(()=>{if(Math.abs(box.clientWidth-lastW)<1&&Math.abs(box.clientHeight-lastH)<1)return;clearTimeout(resizeTimer);resizeTimer=setTimeout(layout,100);});ro.observe(box);
 document.fonts.ready.then(()=>{if(alive)layout();});
 return()=>{alive=false;clearTimeout(timer);clearTimeout(flipTimer);clearTimeout(resizeTimer);ro.disconnect();box.removeEventListener('keydown',browse);if(originalTabindex===null)box.removeAttribute('tabindex');else box.setAttribute('tabindex',originalTabindex);delete box._bookWriter;body.innerHTML=source;};
}

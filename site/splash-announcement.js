export function mountSplashAnnouncement(page){
 const notice=document.createElement('aside');
 notice.className='splash-announcement';
 notice.setAttribute('role','dialog');notice.setAttribute('aria-modal','true');notice.setAttribute('aria-labelledby','splash-announcement-title');notice.tabIndex=-1;
 notice.innerHTML=`<div class="splash-announcement-card"><h1 id="splash-announcement-title">公告</h1><div class="splash-announcement-copy"><p>此网页作为生日网页会在12月18日后停止展示其他内容更改为只展示纸船留言页面，谢谢大家的喜欢和支持！</p><p>如需留言询问：微博：cfmco；小红书：-ChefMagico-；抖音：MCCCCC</p><p>不要用网址去获取利益（各种层面上的利益）</p><p>最后祝大家玩得开心，祝嘉祺24岁生日快乐，好好吃饭，好好生活💗</p></div><p class="splash-announcement-hint">点击页面任意位置关闭公告</p></div>`;
 notice.hidden=true;page.parentElement.append(notice);
 let dismissed=false,previousFocus;
 function removeListeners(){window.removeEventListener('click',dismiss,true);window.removeEventListener('keydown',onKey,true);page.removeEventListener('artwork-ready',show);}
 function dismiss(event){
  if(notice.hidden||dismissed)return;
  event?.preventDefault();event?.stopImmediatePropagation();dismissed=true;removeListeners();notice.remove();
  if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});
 }
 function onKey(event){if(event.key==='Tab'){event.preventDefault();notice.focus({preventScroll:true});}else if(['Escape','Enter',' '].includes(event.key))dismiss(event);}
 function show(){
  if(dismissed||!page.isConnected)return;
  notice.hidden=false;previousFocus=document.activeElement;notice.focus({preventScroll:true});
  // Consume the dismissal click before the original opening-page controls run.
  window.addEventListener('click',dismiss,true);window.addEventListener('keydown',onKey,true);
 }
 if(page.classList.contains('image-pending'))page.addEventListener('artwork-ready',show,{once:true});else show();
 return()=>{dismissed=true;removeListeners();notice.remove();};
}

import {guestbookContent,mountGuestbook} from './paper-boats.js?v=49';
const app=document.querySelector('#app');
let mounted=false;
function normalizeRoute(){if(location.hash!=='#guestbook')history.replaceState(null,'',location.pathname+location.search+'#guestbook');}
normalizeRoute();addEventListener('hashchange',normalizeRoute);
function enter(){
 if(mounted)return;mounted=true;
 app.innerHTML=guestbookContent();
 const back=app.querySelector('.river-back'),archive=app.querySelector('.river-archive');
 const all=document.createElement('button');all.type='button';all.className='river-back';all.textContent='所有留言';all.disabled=true;back.replaceWith(all);
 all.addEventListener('click',()=>archive.click());
 const observer=new MutationObserver(()=>all.disabled=archive.disabled);observer.observe(archive,{attributes:true,attributeFilter:['disabled']});
 mountGuestbook(app);
}
addEventListener('guestbook-enter',enter,{once:true});if(globalThis.BirthdayGuestbookEntered)enter();

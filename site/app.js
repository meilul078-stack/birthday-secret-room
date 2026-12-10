import {readStaticJSON} from './static-assets.js?v=recovery1';
import {createReliableMedia} from './reliable-media.js?v=recovery1';
import {mountSplashAnnouncement} from './splash-announcement.js';
import {cakeJourneyMarkup,mountCakeJourney} from './cake-journey.js?v=secure2';
import {mountNotebookVoices} from './notebook-voices.js?v=audio1';
import {appearancesMarkup,mountAppearances} from './appearances-globe.js?v=58';
import {weiboMarkup,mountWeibo} from './weibo-gallery.js?v=domain1';
import {installPointerFeedback} from './pointer-feedback.js?v=49';
installPointerFeedback();
import {televisionMarkup,mountTelevisions} from './television-wall.js?v=domain1';
import {cakeStudioMarkup,mountCakeStudio} from './cake-studio.js?v=domain1';
import {mazeMarkup,mountBirthdayMaze,birthdayContent,mountBirthday} from './birthday-flow.js?v=load2';
import {crystalMarkup,mountCrystals} from './crystal-gallery.js?v=crystal1';
import {particleGameMarkup,mountParticleGame} from './particle-game.js?v=49';
import {gateContent,mountGate} from './gate.js?v=49';
import {unlockSound,musicToggle,soundButton,syncSoundButton,setRoomSound,pageSound} from './soundscape.js?v=49';
import {mountBookWriting} from './book-writing.js?v=50';
import {wallContent,mountCamera,mountChalkboard,guestbookContent,mountGuestbook} from './wall-interactions.js?v=quota2';
import {scene,fitArtwork,waitForArtwork,target,link,baseNav,esc,pct} from './art.js?v=load2';
import {sparkle,snow,fireflies,mountWater,illuminateOriginal,reduced} from './effects.js?v=49';
import {journalContent} from './journal.js?v=60';
import {musicContent,mountRail,mountPreview} from './music-gallery.js?v=49';
const app=document.querySelector('#app');
const state={sceneSpecs:{},tapes:[],works:{tracks:[]},echoes:{topics:[]},door:false,loaded:null,railIndex:0,soloIndex:0,solos:[]};
let cleanup=()=>{},current='',trail=[],navTimer;
const aliases={album:'mp3a',notebook:'bookCover',end:'birthdayGarden'};
const labels={splash:'开屏，任意位置点击进入',home:'首页，回答三个问题进入房间',room:'生日森林房间',desk:'桌面收藏',wall:'房间墙面',radio:'有时间，海中的磁带收音机',screening:'有时间，视频播放',mp3a:'音乐入口',mp3b:'音乐作品专辑轨道',mp3c:'音乐作品试听',mp3d:'Solo 飘雪水晶球',bookCover:'有回声，复古手帐封面',bookIndex:'生日手帐',bookQuestion:'有回声，主题问题',camera:'生日照相馆',chalkboard:'生日黑板',guestbook:'生日留言板',bookReader:'有回声，手写正文'};
function routeParts(path){const [name,query='']=path.split('?');return {name:aliases[name]||name,params:new URLSearchParams(query)};}
function go(path,remember=true){if(path===current)return;if(remember&&current)trail.push(current);location.hash=path;}
function back(){go(trail.pop()||fallback(current),false);}
function fallback(path){const r=routeParts(path).name;return r.startsWith('book')?'desk':r.startsWith('mp3')?'mp3a':r==='radio'?'desk':'room';}
function homeContent(){return snow()+gateContent();}
function cassette(t,i){const points=[[17,34,-17],[20,66,14],[39,82,-12],[66,77,21],[79,56,-17],[79,30,12],[59,22,-14],[41,23,16],[7.5,57,-8],[84,80,20]];const [x,y,rot]=points[i];return `<button class="sea-tape ${t.src?'':'reserved'}" style="left:${x}%;top:${y}%;--tilt:${rot}deg" data-tape="${t.id}" onclick="this.dispatchEvent(new Event('cassette-select',{bubbles:true}))" draggable="${!!t.src}" aria-label="磁带 ${String(t.id).padStart(2,'0')}${t.src?'':'，视频待补充'}" ${t.src?'':'disabled'}><img class="cassette-sprite" src="assets/revision/cassette-v7.webp" alt=""><small class="tape-id">${String(t.id).padStart(2,'0')}</small></button>`;}
function radioContent(){return baseNav('radio')+state.tapes.map(cassette).join('')+`<button class="sea-radio ${state.door?'is-open':''}" id="sea-radio" onclick="this.dispatchEvent(new Event('radio-toggle',{bubbles:true}))" aria-label="${state.door?'关闭磁带仓':'打开磁带仓'}" aria-expanded="${state.door}"><img src="assets/revision/vintage-radio.webp" alt="" draggable="false"><span class="radio-bay" aria-hidden="true"><i></i></span><span class="radio-waterline" aria-hidden="true"></span></button><canvas class="original-lights" aria-hidden="true"></canvas><p class="sr-only" id="radio-state" role="status">${state.door?'磁带仓已打开，请选择或拖入一盘磁带':'点击收音机打开磁带仓，再选择磁带'}</p>`;}
function screeningContent(params){const id=Number(params.get('tape'))||1,t=state.tapes.find(t=>t.id===id);return `<video class="scene-film" id="scene-film" controls playsinline preload="metadata" ${t?.src?'src="'+esc(t.src)+'"':''} aria-label="第 ${id} 盘磁带视频"></video>${link('关闭视频，回到收音机','radio',[80.7,13.9,3.2,5.4])}<div class="film-state" role="status"><span id="film-state-text"></span><button id="retry-film" type="button" onclick="this.dispatchEvent(new Event('film-retry',{bubbles:true}))" hidden>重新加载</button></div>`;}
function content(name,params){
 if(name==='splash')return snow()+`<canvas class="water-surface" aria-hidden="true"></canvas><button class="splash-enter" data-action="enter-home" onclick="this.dispatchEvent(new Event('art-action',{bubbles:true}))" aria-label="任意位置点击，进入首页"></button>`;
 if(name==='home')return homeContent();
 if(name==='room')return '<a class="room-end-link" href="#end" aria-label="End，进入结束页">End</a>'+fireflies()+link('电脑，马嘉祺的外务地球相册','appearances',[31.8,68.2,6.8,12.5])+target('红帽小人，寻找心室钥匙','birthdayMaze',[35.5,47,11.5,23])+link('首页','home',[.4,67.2,12.5,9.6])+target('墙面','wall',[49.2,15.5,18.2,44],'room-wall')+target('木桌','desk',[53.5,53.5,13,21],'room-desk')+target('紫色绸带包装的蛋糕，生日照相馆','camera',[39.3,73.2,10.6,13.5],'room-camera');
 if(name==='desk')return fireflies()+baseNav('desk')+target('收音机，有时间','radio',[8.6,23,39.6,38],'desk-radio')+target('紫色 MP3，音乐','mp3a',[18.6,67.5,15,16.4],'desk-mp3')+target('有回声，本子','bookCover',[38.2,63.5,58.5,36],'desk-notebook');
 if(name==='wall')return fireflies()+baseNav('wall')+target('蓝色人物海报，旧电视放映室','televisions',[66.5,3.3,17.8,41])+'<a class="art-target" href="#cakeGame" aria-label="紫色日历，制作生日蛋糕" style="'+pct([13.2,65,16,25])+'"></a>'+target('绿色相框，微博回忆','weibo',[31.7,19.5,16.2,40.5])+target('生日黑板','chalkboard',[53.1,46.7,38.5,51.5]);
 if(name==='camera'||name==='chalkboard')return wallContent(name);
 if(name==='radio')return radioContent();
 if(name==='screening')return screeningContent(params);
 if(name.startsWith('mp3'))return musicContent(name,params,state.works,state);
 if(name.startsWith('book'))return journalContent(name,params,state.echoes);
 return '';
}
function mountHome(page){return mountGate(page,enterRoom,()=>go('game'));}
function mountRadio(page){const radio=page.querySelector('#sea-radio');const status=page.querySelector('#radio-state');let pending=false,timer;
 const toggle=()=>{if(pending)return;state.door=!state.door;radio.classList.toggle('is-open',state.door);radio.setAttribute('aria-expanded',String(state.door));radio.setAttribute('aria-label',state.door?'关闭磁带仓':'打开磁带仓');status.textContent=state.door?'磁带仓已打开，请选择或拖入一盘磁带':'磁带仓已关闭';};radio.addEventListener('radio-toggle',toggle);
 const insert=id=>{const t=state.tapes.find(t=>t.id===id);if(!t?.src||pending)return;pending=true;state.door=true;radio.classList.add('is-open');radio.setAttribute('aria-expanded','true');status.textContent='磁带正在放入';const from=page.querySelector(`[data-tape="${id}"]`);const ghost=from.cloneNode(true);ghost.removeAttribute('data-tape');ghost.disabled=true;ghost.classList.add('inserting-cassette');ghost.setAttribute('aria-hidden','true');page.querySelector('.art-stage').append(ghost);timer=setTimeout(()=>{state.loaded=id;state.door=false;go('screening?tape='+id);},reduced.matches?0:680);};
 page.querySelectorAll('[data-tape]').forEach(b=>{b.addEventListener('cassette-select',()=>insert(Number(b.dataset.tape)));b.addEventListener('dragstart',e=>{e.dataTransfer.setData('text/plain',b.dataset.tape);e.dataTransfer.effectAllowed='copy';});});radio.addEventListener('dragover',e=>{e.preventDefault();radio.classList.add('drop-ready');});radio.addEventListener('dragleave',()=>radio.classList.remove('drop-ready'));radio.addEventListener('drop',e=>{e.preventDefault();radio.classList.remove('drop-ready');sparkle();insert(Number(e.dataTransfer.getData('text/plain')));});illuminateOriginal(page.querySelector('.original-lights'),page.querySelector('.scene-art'));return()=>clearTimeout(timer);
}
function mountFilm(page){
 const video=page.querySelector('video'),message=page.querySelector('#film-state-text'),retry=page.querySelector('#retry-film'),source=video.getAttribute('src');
 const player=createReliableMedia(video,source,state=>{message.textContent=['loading','buffering','switching'].includes(state)?'正在加载':state==='blocked'?'轻按视频播放键继续。':state==='error'?'视频暂时无法加载，请重试。':'';retry.hidden=state!=='error';});
 retry.addEventListener('film-retry',()=>player.play());player.play();const escape=e=>{if(e.key==='Escape')go('radio',false);};document.addEventListener('keydown',escape);return()=>{document.removeEventListener('keydown',escape);player.dispose();};
}
function mountReader(page){
 const reader=page.querySelector('.echo-reader'),up=page.querySelector('button[data-reader-step="-1"]'),down=page.querySelector('button[data-reader-step="1"]');
 const update=()=>{if(up)up.disabled=!reader._bookWriter?.canStep(-1)&&reader.scrollTop<2;if(down)down.disabled=!reader._bookWriter?.canStep(1)&&reader.scrollTop+reader.clientHeight>=reader.scrollHeight-2;};
 const observer=new ResizeObserver(update);observer.observe(reader);reader.addEventListener('scroll',update,{passive:true});reader.addEventListener('book-sheet',update);update();document.fonts.ready.then(()=>{if(reader.isConnected)update();});return()=>{observer.disconnect();reader.removeEventListener('scroll',update);reader.removeEventListener('book-sheet',update);};
}
const catalogs={tapes:{path:'assets/tapes.json?v=49',valid:Array.isArray},works:{path:'assets/works.json?v=49',valid:data=>Array.isArray(data?.tracks)},echoes:{path:'assets/echoes.json?v=49',valid:data=>Array.isArray(data?.topics)}};
let renderVisit=0;
function catalogFor(name){return ['radio','screening'].includes(name)?'tapes':['mp3b','mp3c'].includes(name)?'works':['bookQuestion','bookReader'].includes(name)?'echoes':null;}
async function loadCatalog(key){
 const catalog=catalogs[key];if(catalog.loaded)return;
 if(!catalog.pending)catalog.pending=readJSON(catalog.path).then(data=>{if(!catalog.valid(data))throw Error('Invalid catalog');state[key]=data;catalog.loaded=true;}).finally(()=>{catalog.pending=null;});
 return catalog.pending;
}
function render(){
 const visit=++renderVisit,path=location.hash.slice(1)||'splash',key=catalogFor(routeParts(path).name);
 if(!key||catalogs[key].loaded){renderPage();return;}
 cleanup();cleanup=()=>{};clearTimeout(navTimer);current=path;setRoomSound(false);
 app.innerHTML=window.BirthdayLoading.markup;
 loadCatalog(key).then(()=>{if(visit===renderVisit)renderPage();}).catch(()=>{
  if(visit!==renderVisit)return;
  app.innerHTML=window.BirthdayLoading.markup;
  navTimer=setTimeout(()=>{if(visit===renderVisit)render();},4000);
 });
}
function withBackground(root,unmount){
 const loading=document.createElement('div');loading.className='page-loading';loading.setAttribute('role','status');loading.textContent='正在加载';app.append(loading);root.classList.add('artwork-pending');
 const dispose=waitForArtwork(root,()=>{Promise.resolve(unmount?.ready).then(()=>{if(!root.isConnected)return;root.classList.remove('artwork-pending');loading.remove();});},'img[data-page-art]');
 return()=>{dispose();loading.remove();unmount?.();};
}
function renderPage(){
 cleanup();cleanup=()=>{};clearTimeout(navTimer);let path=location.hash.slice(1)||'splash';let {name,params}=routeParts(path);if(!state.sceneSpecs[name]&&!['chalkboard','guestbook','game','cakeStudio','cakeGame','birthdayMaze','birthday','birthdayGarden','televisions','houseArrival','weibo','appearances'].includes(name)){name='splash';params=new URLSearchParams();path='splash';}current=path;
 if(name==='houseArrival'){go('room',false);return;}
 if(name==='appearances'){app.innerHTML=appearancesMarkup+soundButton();document.title='外务地球相册 · 12月12日';setRoomSound(false);cleanup=withBackground(app.querySelector('.appearances-page'),mountAppearances(app.querySelector('.appearances-page')));syncSoundButton();return;}
 if(name==='weibo'){app.innerHTML=weiboMarkup+soundButton();document.title='微博回忆 · 12月12日';setRoomSound(false);cleanup=withBackground(app.querySelector('.weibo-gallery'),mountWeibo(app.querySelector('.weibo-gallery')));syncSoundButton();return;}
 if(name==='televisions'){app.innerHTML=televisionMarkup+soundButton();document.title='旧电视放映室 · 12月12日';setRoomSound(false);cleanup=mountTelevisions(app.querySelector('.television-room'));syncSoundButton();return;}
 if(name==='cakeGame'){app.innerHTML=cakeJourneyMarkup+soundButton();document.title='制作生日蛋糕 · 12月12日';setRoomSound(false);cleanup=mountCakeJourney(app,()=>go('birthday'));syncSoundButton();return;}
 if(name==='cakeStudio'){app.innerHTML=cakeStudioMarkup+soundButton();document.title='粉笔蛋糕 · 12月12日';setRoomSound(false);cleanup=mountCakeStudio(app);syncSoundButton();return;}
 if(name==='birthdayMaze'){app.innerHTML=mazeMarkup+soundButton();document.title='寻找心室的钥匙 · 12月12日';setRoomSound(false);cleanup=mountBirthdayMaze(app,()=>go('room'));syncSoundButton();return;}
 if(name==='birthday'||name==='birthdayGarden'){const next=name==='birthdayGarden',view=birthdayContent(next);app.innerHTML=view.markup+soundButton();document.title=(next?'End':'生日快乐')+' · 12月12日';setRoomSound(false);cleanup=mountBirthday(app,view.spec,next);syncSoundButton();return;}
 if(name==='game'){app.innerHTML=particleGameMarkup+soundButton();syncSoundButton();cleanup=mountParticleGame(app.querySelector('.particle-game'),()=>go('home'));document.title='Game · 12月12日';setRoomSound(false);return;}
 if(name==='chalkboard'){app.innerHTML=wallContent(name)+window.BirthdayLoading.markup+soundButton();const board=app.querySelector('.full-chalkboard');board.classList.add('artwork-pending');document.title=labels[name]+' · 12月12日';setRoomSound(false);const dispose=waitForArtwork(board,()=>{board.classList.remove('artwork-pending');app.querySelector('.page-loading')?.remove();});const unmount=mountChalkboard(app);cleanup=()=>{dispose();unmount();};syncSoundButton();return;}
 if(name==='guestbook'){app.innerHTML=guestbookContent()+soundButton();document.title=labels[name]+' · 12月12日';setRoomSound(false);const dispose=mountGuestbook(app);cleanup=withBackground(app.querySelector('.boat-river'),dispose);syncSoundButton();return;}
 const spec={...(state.sceneSpecs[name]||state.sceneSpecs.wall),label:labels[name],alignX:name==='home'?1:.5};const sceneMarkup=scene(name,spec,content(name,params));app.innerHTML=(name==='mp3d'?'<div class="solo-scroll" tabindex="0" aria-label="Solo 水晶球，整页向下浏览">'+sceneMarkup+crystalMarkup+'</div>':sceneMarkup)+soundButton();document.title=labels[name]+' · 12月12日';const page=app.querySelector('.scene');const clean=[fitArtwork(page,spec)];setRoomSound(name==='room');syncSoundButton();
 if(name==='camera')clean.push(mountCamera(page));if(name==='chalkboard')clean.push(mountChalkboard(page));if(name==='bookQuestion'||name==='bookReader')clean.push(mountBookWriting(page));
 if(name==='splash'){clean.push(mountWater(page.querySelector('canvas')));const enter=event=>{if(!event.target.closest('.scene-loading'))enterHome();};page.addEventListener('click',enter);clean.push(()=>page.removeEventListener('click',enter),mountSplashAnnouncement(page));}
 if(name==='bookIndex')clean.push(mountNotebookVoices(page));
 if(name==='home')clean.push(mountHome(page));
 if(name==='radio')clean.push(mountRadio(page));
 if(name==='screening')clean.push(mountFilm(page));
 if(name==='mp3b')clean.push(mountRail(page,state.works,state,go));
 if(name==='mp3d')clean.push(mountCrystals(app.querySelector('.solo-scroll')));
 if(name==='mp3c')clean.push(mountPreview(page,params,state.works));
 if(name==='bookReader'){clean.push(mountReader(page));const e=e=>{if(e.key==='Escape')go('bookQuestion?topic='+(params.get('topic')||1),false);};document.addEventListener('keydown',e);clean.push(()=>document.removeEventListener('keydown',e));}

 cleanup=()=>clean.forEach(f=>f?.());page.querySelector('.art-stage').focus({preventScroll:true});
}
function enterHome(){if(location.hash!=='#home')go('home');}
function enterRoom(){go('room');}
document.addEventListener('click',event=>{
 const musicControl=event.target.closest('[data-action=toggle-music]');if(!musicControl)unlockSound();if(!event.target.closest('[data-notebook-voice]'))sparkle();const control=event.target.closest('button,a,[role="slider"]');if(!control||control.disabled)return;
 if(control.dataset.readerStep){const reader=app.querySelector('.echo-reader'),dir=Number(control.dataset.readerStep);if(reader?._bookWriter?.canStep(dir)){event.preventDefault();reader._bookWriter.step(dir);return;}if(reader&&((dir>0&&reader.scrollTop+reader.clientHeight<reader.scrollHeight-2)||(dir<0&&reader.scrollTop>2))){event.preventDefault();reader.scrollBy({top:dir*reader.clientHeight*.87,behavior:reduced.matches?'auto':'smooth'});return;}}

 const a=control.closest('a[href^="#"]');if(a){event.preventDefault();if(current.startsWith('book')||a.getAttribute('href').startsWith('#book'))pageSound();const to=a.getAttribute('href').slice(1);navTimer=setTimeout(()=>go(to),reduced.matches?0:240);}
},true);
app.addEventListener('art-action',event=>{
 const control=event.target.closest('[data-action]');if(!control||control.disabled)return;
 const action=control.dataset.action;if(action==='toggle-music'){musicToggle();return;}if(action==='enter-home'){enterHome();return;}if(action==='back'){back();return;}if(action==='open-book'){pageSound();const p=app.querySelector('.scene');p.classList.add('book-opening');navTimer=setTimeout(()=>go('bookIndex'),reduced.matches?0:850);return;}if(state.sceneSpecs[action]||['chalkboard','guestbook','cakeStudio','cakeGame','birthdayMaze','televisions','weibo'].includes(action))navTimer=setTimeout(()=>go(action),reduced.matches?0:240);
});
let initialized=false;addEventListener('hashchange',()=>{if(initialized)render();});
async function readJSON(path){return readStaticJSON(path);}
async function start(){
 try{
  const scenes=await readJSON('assets/scenes.json?v=58');if(!scenes?.splash?.src||!scenes?.home?.src)throw Error('Invalid scenes');state.sceneSpecs=scenes;await window.BirthdayStylesReady;
  const initialSpec=scenes[routeParts(location.hash.slice(1)||'splash').name];if(initialSpec){const image=new Image();image.src=initialSpec.src;}
  await window.BirthdayLoading.ready;initialized=true;render();window.BirthdayLoading.dismiss();
 }catch{window.BirthdayLoading.dismiss(true);app.innerHTML=window.BirthdayLoading.markup;setTimeout(start,4000);}
}
let viewportFrame,lastViewportHeight=0;function syncViewport(){const v=window.visualViewport;if(v&&v.scale!==1)return;const h=Math.round(v?.height||innerHeight);if(Math.abs(h-lastViewportHeight)<2)return;lastViewportHeight=h;document.documentElement.style.setProperty('--app-height',h+'px');}const scheduleViewport=()=>{cancelAnimationFrame(viewportFrame);viewportFrame=requestAnimationFrame(syncViewport);};addEventListener('resize',scheduleViewport);window.visualViewport?.addEventListener('resize',scheduleViewport);syncViewport();
start();

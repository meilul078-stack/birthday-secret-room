(function(){
'use strict';
const $=id=>document.getElementById(id),data=window.MAZE_DATA,canvas=$('maze'),bookCanvas=$('maze-overhead'),modes=GameModes.create(data,window.DUAL_MAZE_DATA);
let session=modes.active,engine=session.engine;const overview=()=>session.id==='overview';
const defaults={title:'寻找心室的钥匙',intro:'沿着绿篱间的小路，\n找到那把，为你而留的钥匙。',hedge:'#a7df4c',path:'#f2dfa1',speed:180,bookHedge:'#a6b88c',bookPath:'#e9e5db'};
const directions=['up','right','down','left'],names=['北','东','南','西'];
let prefs={...defaults},renderer=null,bookRenderer=null,ready=false,winTimer=null,facing=2,camera={x:.5,z:.5,yaw:Math.PI,bob:0},tween=null,turn=null,held=null,heldAt=0,holdDelay=0,elapsed=0,hintUntil=0,lastPaint=0,lastTimer=0,pending=[],palette={};
const media=matchMedia('(prefers-reduced-motion: reduce)');
function sound(kind){window.GameAudio?.play(kind)}
function notify(t){$('status').textContent=t}
function validPrefs(raw){return {bookHedge:/^#[0-9a-f]{6}$/i.test(raw.bookHedge)?raw.bookHedge:defaults.bookHedge,bookPath:/^#[0-9a-f]{6}$/i.test(raw.bookPath)?raw.bookPath:defaults.bookPath,title:typeof raw.title==='string'&&raw.title.trim()?raw.title.trim().slice(0,30):defaults.title,intro:typeof raw.intro==='string'?raw.intro.slice(0,80):defaults.intro,hedge:/^#[0-9a-f]{6}$/i.test(raw.hedge)?raw.hedge:defaults.hedge,path:/^#[0-9a-f]{6}$/i.test(raw.path)?raw.path:defaults.path,speed:Number.isFinite(+raw.speed)?Math.min(260,Math.max(100,+raw.speed)):180}}
try{const stored=localStorage.getItem('heart-garden-settings-v1');if(stored){const raw=JSON.parse(stored);if(raw.hedge==='#c8d877'||raw.hedge==='#a7df4c'||raw.hedge==='#a9bd74'||raw.hedge==='#9aca74')raw.hedge=defaults.hedge;if(raw.path==='#a6b67a'||raw.path==='#86c956'||raw.path==='#a2b878'||raw.path==='#b4c889')raw.path=defaults.path;if(raw.bookHedge?.toLowerCase()==='#c8d877')raw.bookHedge=defaults.bookHedge;if(raw.bookPath?.toLowerCase()==='#a6b67a')raw.bookPath=defaults.bookPath;prefs=validPrefs(raw)}}catch{}
function applyPrefs(){document.title=prefs.title;const h=$('game-title');h.textContent='';h.textContent=prefs.title;$('intro-text').textContent=prefs.intro;document.documentElement.style.setProperty('--hedge',prefs.hedge);document.documentElement.style.setProperty('--path',prefs.path);const css=getComputedStyle(document.documentElement);palette={hedge:prefs.hedge,path:prefs.path,side:css.getPropertyValue('--side').trim()}}
const segments={0:'abcedf',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgecd',7:'abc',8:'abcdefg',9:'abfgcd'};
const segmentPaths={a:'4,1 16,1 19,4 16,7 4,7 1,4',b:'17,5 20,8 20,16 17,19 14,16 14,8',c:'17,21 20,24 20,32 17,35 14,32 14,24',d:'4,33 16,33 19,36 16,39 4,39 1,36',e:'1,21 4,24 4,32 1,35 -2,32 -2,24',f:'1,5 4,8 4,16 1,19 -2,16 -2,8',g:'4,17 16,17 19,20 16,23 4,23 1,20'};
let lastDigits={};
function updateDigits(){for(const name of ['timer','steps']){const value=$(name).textContent;if(lastDigits[name]===value)continue;lastDigits[name]=value;let x=3,shapes='';for(const c of value){if(c===':'){shapes+='<g fill="#7b887b"><rect x="'+x+'" y="11" width="4" height="4"/><rect x="'+x+'" y="26" width="4" height="4"/></g>';x+=10;continue}for(const [k,p] of Object.entries(segmentPaths))shapes+='<polygon transform="translate('+x+',0)" points="'+p+'" fill="'+(segments[c]?.includes(k)?'#7b887b':'#ece9dd')+'"/>';x+=25}const svg=$(name+'-digits');svg.setAttribute('viewBox','0 0 '+x+' 40');svg.innerHTML=shapes}}
function position(u){const n=session.data.size;return {x:u%n+.5,z:Math.floor(u/n)+.5}}
function activeReady(){return overview()?!!bookRenderer:ready}
function activeCanvas(){return overview()?bookCanvas:canvas}
function bookPalette(){const css=getComputedStyle(document.documentElement);return {hedge:prefs.bookHedge,path:prefs.bookPath,side:css.getPropertyValue('--book-side').trim(),paper:css.getPropertyValue('--book-paper').trim(),ink:css.getPropertyValue('--book-ink').trim()}}
function timeFormat(ms){const s=Math.floor(ms/1000);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
function updateControls(){const playing=engine.snapshot.state==='playing',available=activeReady();$('hint').disabled=!playing||!available;$('restart').disabled=engine.snapshot.state==='ready'||!available;$('start').disabled=!ready||playing||engine.snapshot.state==='won';$('mode-switch').disabled=!document.body.classList.contains('game-started');document.querySelectorAll('[data-dir]').forEach(b=>{b.disabled=!playing||!available;const d=b.dataset.dir,labels=overview()?{up:'向上走',down:'向下走',left:'向左走',right:'向右走'}:{up:'前进',down:'后退',left:'向左转',right:'向右转'};b.setAttribute('aria-label',labels[d]);b.title=labels[d]})}
function displayMode(){$('start-text').textContent=engine.snapshot.state==='won'?'已找到心室的钥匙':'探索进行中';document.body.classList.toggle('overhead-mode',overview());canvas.hidden=overview();bookCanvas.hidden=!overview();const text=overview()?'切换回第一人称玩法':'切换到绘本俯视玩法';$('mode-switch').setAttribute('aria-label',text);$('mode-switch').setAttribute('title',text);$('mode-switch').setAttribute('aria-pressed',String(overview()));$('compass').textContent=overview()?'绘本俯视 · 双径迷宫':'面向'+names[facing];$('instructions-copy').textContent=overview()?'W / ↑ 向上　S / ↓ 向下　A / ← 向左　D / → 向右':'W / ↑ 前进　S / ↓ 后退　A / ← 左转　D / → 右转';updateControls()}
function resetVisuals(){tween=null;turn=null;pending=[];facing=2;camera={...position(engine.snapshot.position),yaw:Math.PI,bob:0};hintUntil=0;$('view-hint').hidden=true}
function begin(){if(!activeReady())return;clearTimeout(winTimer);clearHeld();modes.begin(performance.now());if(!overview())renderer?.resetWildlife?.();sound('start');elapsed=0;resetVisuals();$('steps').textContent='000';$('timer').textContent='00:00';$('ready-note').hidden=true;document.body.classList.add('game-started');$('start').hidden=true;activeCanvas().tabIndex=0;$('start-text').textContent='探索进行中';displayMode();notify(overview()?'绘本迷宫开始了。方向键直接控制行走；右上圆钮可以切回原玩法。':'你已走进迷宫。↑↓ 前进后退，←→ 转身。右上圆钮可切换绘本玩法。');activeCanvas().focus({preventScroll:true})}
function switchMode(){if($('mode-switch').disabled||$('settings').open||$('victory').open)return;const target=overview()?'classic':'overview';if(target==='classic'&&!ready){notify('3D画面暂未恢复，可以继续游玩绘本迷宫。');return}if(target==='overview'&&!bookRenderer){notify('绘本画面暂未准备好，请刷新页面后重试。');return}clearTimeout(winTimer);clearHeld();session.facing=facing;pending=[];tween=null;turn=null;session=modes.activate(target,performance.now());engine=session.engine;resetVisuals();facing=session.facing??2;camera.yaw=facing*Math.PI/2;if(!session.started){begin();return}elapsed=modes.time(performance.now());$('steps').textContent=String(engine.snapshot.steps).padStart(3,'0');$('timer').textContent=timeFormat(elapsed);displayMode();activeCanvas().tabIndex=0;activeCanvas().focus({preventScroll:true});sound('turn');notify(overview()?'已切换到绘本俯视玩法，进度已恢复。方向键直接控制上下左右。':'已切回第一人称玩法，进度已恢复。↑↓ 前进后退，←→ 转身。')}
function busy(now){return (tween&&now-tween.at<tween.duration)||(turn&&now-turn.at<turn.duration)}
function action(dir,now=performance.now()){
 if(!activeReady()||$('settings').open||$('victory').open||engine.snapshot.state!=='playing')return;
 if(busy(now)){if(pending.length<2)pending.push(dir);return}
 if(!overview()&&(dir==='left'||dir==='right')){
   sound('turn');const sign=dir==='right'?1:-1;facing=(facing+sign+4)%4;turn={a:camera.yaw,b:camera.yaw+sign*Math.PI/2,at:now,duration:media.matches?0:prefs.speed};hintUntil=0;activeCanvas().setAttribute('aria-busy',String(!!busy(now)));$('compass').textContent='面向'+names[facing];notify('已向'+(dir==='right'?'右':'左')+'转，面向'+names[facing]+'。');return;
 }
 if(overview())facing=directions.indexOf(dir);
 const direction=overview()?dir:directions[(facing+(dir==='down'?2:0))%4],result=engine.move(direction);
 if(!result.moved){sound('blocked');notify(overview()?'这边是篱笆，换一个方向试试。':'前方是篱笆。试着转身，看看另一条路。');return}
 sound('step');const a=position(result.from),b=position(result.to);if(result.won)b.z=session.data.size+.2;
 tween={a,b,at:now,duration:media.matches?0:Math.max(80,prefs.speed)};hintUntil=0;activeCanvas().setAttribute('aria-busy',String(!!busy(now)));$('steps').textContent=String(engine.snapshot.steps).padStart(3,'0');
 if(result.won){sound('win');elapsed=modes.finish(now);clearHeld();updateControls();$('start-text').textContent='已找到心室的钥匙';$('win-time').textContent=timeFormat(elapsed);$('win-steps').textContent=String(engine.snapshot.steps);notify('恭喜你获得打开心室的钥匙！');winTimer=setTimeout(()=>{if(engine.snapshot.state==='won'&&!$('victory').open)$('victory').showModal()},media.matches?0:prefs.speed+40)}else notify(overview()?'沿着绿篱间的草色小路，寻找右下角的钥匙。':'沿着眼前的小路慢慢走。篱笆后的世界，等你转过弯再发现。');
}
function frame(now){
 requestAnimationFrame(frame);if(now-lastPaint<1000/45)return;lastPaint=now;
 let moving=false;
 if(tween){let t=Math.min(1,(now-tween.at)/tween.duration);if(media.matches||!Number.isFinite(t))t=1;const e=t*t*(3-2*t);camera.x=tween.a.x+(tween.b.x-tween.a.x)*e;camera.z=tween.a.z+(tween.b.z-tween.a.z)*e;moving=t<1;if(!moving)tween=null}
 if(turn){let t=Math.min(1,(now-turn.at)/turn.duration);if(media.matches||!Number.isFinite(t))t=1;const e=t*t*(3-2*t);camera.yaw=turn.a+(turn.b-turn.a)*e;if(t===1)turn=null}
 if(pending.length&&!busy(now)&&!$('settings').open&&!$('victory').open){const next=pending.shift();action(next,now)}
 camera.bob=moving&&!media.matches?Math.sin((now%400)/400*Math.PI*2)*.008:0;
 elapsed=modes.time(now);
 if(now-lastTimer>200){$('timer').textContent=timeFormat(elapsed);lastTimer=now}
 $('view-hint').hidden=now>hintUntil;updateDigits();
 if(held&&engine.snapshot.state==='playing'&&!$('settings').open&&!$('victory').open&&now-heldAt>=holdDelay){action(held,now);heldAt=now;holdDelay=prefs.speed+90}
 activeCanvas().setAttribute('aria-busy',String(!!busy(now)));camera.active=engine.snapshot.state==='playing'&&!document.hidden;if(overview()){if(bookRenderer)bookRenderer.render({...camera,heading:directions[facing],moving,hint:now<hintUntil?session.hintDir:null},now,bookPalette(),media.matches)}else if(ready&&renderer)renderer.render(camera,now,palette,media.matches);
}
function clearHeld(){held=null;document.querySelectorAll('.pressed').forEach(b=>b.classList.remove('pressed'))}
function press(dir){if(engine.snapshot.state!=='playing')return;held=dir;heldAt=performance.now();holdDelay=prefs.speed+140;action(dir,heldAt)}
const keys={ArrowUp:'up',ArrowRight:'right',ArrowDown:'down',ArrowLeft:'left',w:'up',d:'right',s:'down',a:'left'};
window.addEventListener('keydown',e=>{if(e.isComposing||e.ctrlKey||e.metaKey||e.altKey||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)||$('settings').open||$('victory').open)return;const d=keys[e.key]||keys[e.key.toLowerCase()];if(!d||engine.snapshot.state!=='playing')return;e.preventDefault();if(!e.repeat){press(d);document.querySelectorAll('[data-dir]').forEach(b=>{if(b.dataset.dir===d)b.classList.add('pressed')})}});
window.addEventListener('keyup',e=>{const d=keys[e.key]||keys[e.key.toLowerCase()];if(d&&held===d){clearHeld();e.preventDefault()}});window.addEventListener('blur',clearHeld);document.addEventListener('visibilitychange',()=>{if(document.hidden)clearHeld()});
for(const b of document.querySelectorAll('[data-dir]')){b.addEventListener('pointerdown',e=>{if(b.disabled)return;e.preventDefault();b.setPointerCapture(e.pointerId);b.classList.add('pressed');press(b.dataset.dir)});b.addEventListener('pointerup',clearHeld);b.addEventListener('pointercancel',clearHeld);b.addEventListener('lostpointercapture',clearHeld);b.addEventListener('click',e=>{if(e.detail===0)action(b.dataset.dir)})}
function setExpanded(value){document.body.classList.toggle('screen-expanded',value);$('expand').setAttribute('aria-pressed',String(value));$('expand').textContent=value?'恢复大小':'适合屏幕';clearHeld();pending=[]}
$('expand').addEventListener('click',()=>setExpanded(!document.body.classList.contains('screen-expanded')));
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('settings').open&&!$('victory').open)setExpanded(false)});
$('mode-switch').addEventListener('click',switchMode);$('start').addEventListener('click',begin);$('restart').addEventListener('click',begin);
$('hint').addEventListener('click',()=>{const dir=engine.hint();if(!dir)return;sound('hint');const delta=(directions.indexOf(dir)-facing+4)%4;session.hintDir=dir;const text=overview()?({up:'下一步：向上走',right:'下一步：向右走',down:'下一步：向下走',left:'下一步：向左走'}[dir]):['下一步：向前走','下一步：先向右转，再向前走','下一步：先转身，再向前走','下一步：先向左转，再向前走'][delta];$('view-hint').textContent=text;hintUntil=performance.now()+3500;notify(text+'。')});
$('play-again').addEventListener('click',()=>{$('victory').close();begin()});for(const b of document.querySelectorAll('[data-close]'))b.addEventListener('click',()=>$(b.dataset.close).close());
function populateSettings(v){$('title-input').value=v.title;$('intro-input').value=v.intro.replace(/\n/g,' ');$('hedge-input').value=overview()?v.bookHedge:v.hedge;$('path-input').value=overview()?v.bookPath:v.path;$('speed-input').value=v.speed;showSpeed()}
function showSpeed(){$('speed-output').value=+$('speed-input').value<=140?'轻快':+$('speed-input').value>=220?'悠闲':'适中'}
$('settings-open').addEventListener('click',()=>{clearHeld();pending=[];populateSettings(prefs);$('form-error').textContent='';$('settings').showModal()});$('speed-input').addEventListener('input',showSpeed);$('restore').addEventListener('click',()=>{populateSettings(defaults);$('form-error').textContent='默认内容已填入，点击保存修改即可应用。'});
$('settings-form').addEventListener('submit',e=>{e.preventDefault();const name=$('title-input').value.trim();if(!name){$('form-error').textContent='给你的花园起个名字吧。';$('title-input').setAttribute('aria-invalid','true');$('title-input').setAttribute('aria-describedby','form-error');$('title-input').focus();return}$('title-input').removeAttribute('aria-invalid');prefs=validPrefs({...prefs,title:name,intro:$('intro-input').value,[overview()?'bookHedge':'hedge']:$('hedge-input').value,[overview()?'bookPath':'path']:$('path-input').value,speed:+$('speed-input').value});applyPrefs();let msg='花园已换上你喜欢的样子。';try{localStorage.setItem('heart-garden-settings-v1',JSON.stringify(prefs))}catch{msg='修改已应用；浏览器未允许保存，关闭页面后会恢复默认。'}$('settings').close();notify(msg)});
for(const id of ['settings','victory'])$(id).addEventListener('close',clearHeld);
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;clearHeld();pending=[];updateControls();notify('3D画面暂时中断，正在等待浏览器恢复。')});
function init3D(){try{renderer=Garden3D.create(canvas,data);ready=true;$('start-text').textContent=engine.snapshot.state==='ready'?'开始游戏':'探索进行中';updateControls();notify('点击屏幕上的 START 开始；左右两侧的按键都可以操作。')}catch(err){ready=false;updateControls();$('start-text').textContent='浏览器暂不支持3D';notify('未能启用3D画面。请用支持WebGL的浏览器打开，如Safari、Chrome或Edge。')}}
canvas.addEventListener('webglcontextrestored',init3D);
window.mazeGame={get snapshot(){return {...engine.snapshot,elapsed:modes.time(performance.now()),facing,view:overview()?'overhead':'first-person',mode:session.id,ready:activeReady()}},action,start:begin,switchMode};
applyPrefs();try{bookRenderer=GardenOverview.create(bookCanvas,window.DUAL_MAZE_DATA)}catch(e){notify('绘本画面暂时无法打开。')}init3D();requestAnimationFrame(frame);
})();

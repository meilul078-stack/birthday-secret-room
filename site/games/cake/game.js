'use strict';
// Calendar journey adds a continuation only after the existing final cake stage.
const birthdayJourney=new URLSearchParams(location.search).get('journey')==='birthday';
const birthdayRoomURL=new URL('../../#birthday',location.href).href;
const journeyNonce=new URLSearchParams(location.search).get('handoff');
function nextBirthday(){if(state.stage!=='final')return;if(parent!==window&&journeyNonce)parent.postMessage({type:'cake-studio-next',nonce:journeyNonce,version:1},location.origin);else location.assign(birthdayRoomURL);}
const canvas=document.querySelector('#scene'),ctx=canvas.getContext('2d'),ui=document.querySelector('#ui'),live=document.querySelector('#live');
ctx.imageSmoothingEnabled=false;ctx.setTransform(4,0,0,4,0,0);
const palette=getComputedStyle(document.documentElement);
const C=Object.fromEntries(Object.entries({ink:'ink',pink:'pink',soft:'soft',yellow:'yellow',blue:'blue',cream:'cream'}).map(([k,v])=>[k,palette.getPropertyValue('--'+v).trim()]));C.red='#ef4754';C.white='#fffaf0';
const names=['红帽小蓝','甜圈星星','红帽水管工','方块眼镜','银色别针','护耳小蓝','煎蛋超人','小狗针织帽','红礼帽','豹纹蝴蝶结'];
const ingredients=['鸡蛋','牛奶','面粉','白砂糖','黄油'];
const colors=['#fff5df','#ff9ac5','#89523e','#b09ae0','#9dbb67','#7cd5ed','#ffe4a0'];
const colorNames=['原味奶油','草莓粉','巧克力','蓝莓紫','抹茶绿','天蓝色','奶油黄'];
const decorNames=['草莓','樱桃','蓝莓','巧克力','甜甜圈','糖果','星星','爱心','蝴蝶结','彩色糖珠','生日插牌','12.12','数字 2','数字 4','巧克力棒','柴犬饼干','小猫饼干','葡萄','草莓切片','猕猴桃','橙子','芒果','香蕉','水果软糖','花朵饼干','小熊饼干','爱心饼干','奶油花'];
decorNames[29]='菠萝切片';
const FOOD_IDS=[0,28,18,2,17,19,20,21,22,1,33,43,42,30,23,31,32,27,47,48,49,50,51,52,25,26,44,34,40,24,14,41,45,46,39,53,54,35,8,37];
const FOOD_NAMES=['整颗草莓','草莓半片','草莓切片','蓝莓','葡萄','猕猴桃','橙子','芒果','香蕉','樱桃','树莓','蜜桃','荔枝','薄荷叶','草莓果冻','青提果冻','橙味果冻','奶油花','波浪奶油','扇形奶油','贝壳奶油','白玫瑰奶油','粉玫瑰奶油','蝴蝶结奶油','小熊饼干','爱心饼干','星星饼干','蝴蝶饼干','兔兔奶油','雏菊','巧克力棒','条纹蜡烛','草莓挞','草莓果酱罐','冰淇淋甜筒','草莓马卡龙','抹茶马卡龙','三角彩旗','粉色蝴蝶结','榛果巧克力'];
FOOD_IDS.forEach((id,i)=>decorNames[id]=FOOD_NAMES[i]);
const FOOD_SIZES=[[21,29],[22,29],[29,19],[24,17],[28,32],[25,17],[27,17],[26,20],[29,15],[21,27],[20,27],[26,17],[27,22],[23,13],[17,17],[17,17],[17,17],[23,27],[35,13],[28,17],[37,16],[27,20],[27,20],[31,17],[27,40],[29,29],[28,29],[31,24],[29,35],[29,25],[23,38],[9,39],[31,26],[25,34],[23,40],[27,16],[27,16],[41,33],[31,25],[25,25]];
const coverCakeImage=new Image();coverCakeImage.src='assets/cover-ribbon-cake.png';
const creamSprites=colors.map((_,i)=>{const im=new Image();im.src=`assets/cream-${Math.min(i,5)}.png`;return im;});
const foodSprites={};FOOD_IDS.forEach((id,i)=>{const im=new Image();im.src=`assets/food-${String(i+1).padStart(2,'0')}.png`;foodSprites[id]={im,size:FOOD_SIZES[i]};});
const COVER_PROP_IDS=[55,56,57,58,59,60,61,62];
const COVER_PROP_NAMES=['红格纹蝴蝶结','黄色四角星','蓝色糖珠圈','封面樱桃','焦糖饼干','粉色珍珠花边','白色蜡烛','封面奶油'];
const COVER_PROP_SIZES=[[86,90],[25,25],[89,33],[24,32],[36,34],[122,24],[7,29],[36,37]];
COVER_PROP_IDS.forEach((id,i)=>{decorNames[id]=COVER_PROP_NAMES[i];const im=new Image();im.src=`assets/cover-prop-${i+1}.png`;foodSprites[id]={im,size:COVER_PROP_SIZES[i],foot:i===0?64:i===5?48:2,depth:i===0?40:i===5?-14:0};});
const NEW_NAMES=['猫咪饼干','小马饼干','黑色柴犬饼干','数字2蜡烛','数字4蜡烛',...names.map(n=>n+'饼干')];
const NEW_SIZES=[[28,27],[39,35],[29,28],[18,43],[20,43],...names.map(()=>[31,43])];
NEW_NAMES.forEach((name,i)=>{const id=63+i;decorNames[id]=name;const im=new Image();im.src=`assets/new-topper-${i+1}.png`;foodSprites[id]={im,size:NEW_SIZES[i]};});
const isNumberCandle=type=>type===66||type===67;
const candleCount=()=>state.candles.length+state.decor.filter(d=>isNumberCandle(d.type)).length;
const MAX_CANDLES=7;
let jelly={start:0,force:0},pouring={active:false,auto:false,point:{x:183,y:245},last:0,saved:0};
let decorPage=0,settingsOpen=false,motion=null,spreadActive=false,transitionTimer=null;
const SPONGES=[['香草','#f3d479','#c58d40','#f6dc8b','#e9b957'],['巧克力','#936046','#5e392c','#ac7951','#845334'],['抹茶','#b4c47d','#778346','#ccda98','#a5b56b'],['红丝绒','#c87970','#8c4945','#d99a83','#b9655e']];
const FILLINGS=[0,28,18,2,17,19,20,22,21,29,33,42,1,30,23,31,32];
const GROUPS=[[0,28,18,2,17,19,20,21,22,1,33,43,42,30,23,31,32],[27,47,48,49,50,51,52],[25,26,44,34,40,24,63,64,65],[14,45,46,39,53,54,35,8,37,66,67],[55,56,57,58,59,60,62],[68,69,70,71,72,73,74,75,76,77]];
const CAKE={x:183,y:245,rx:76,ry:34};
const FLOW=['sponge','cream','decor','wish','final'];
const steps=['选择蛋糕胚','涂抹奶油','自由装饰','点亮蜡烛','生日快乐'];
const fresh=()=>({version:4,flavor:0,baseFlavor:0,topFlavor:0,spongePlaced:false,topPlaced:false,filling:[],innerPaint:[],outerPaint:[],innerColor:0,stage:'cover',buddy:0,added:[],mix:0,bake:'batter',bakeStart:0,strokes:[],frosting:null,pourFlow:null,sideCoat:false,decor:[],candles:[],lit:false,color:0,tool:0,music:true,sound:true});
let state=fresh(),history=[],drag=null,pointer=null,stroke=null,lastAngle=null,selected=-1,particles=[],toast='',toastUntil=0,ac=null,musicTimer=null,musicIndex=0,saveTimer,storageOK=true,spreadUntil=0;
try{const old=JSON.parse(localStorage.getItem('cake-studio-v2'));if(old&&[2,3,4].includes(old.version)){
 const stage=['ingredients','mix','bake'].includes(old.stage)?'sponge':['top','frost'].includes(old.stage)?'cream':old.stage==='filling'?'decor':old.stage;
 const moved=old.version<4&&['filling','top'].includes(old.stage)?(old.filling??[]):[];
 const migrated={...old,stage,version:4,topPlaced:false,topFlavor:old.baseFlavor??old.flavor??0,filling:[],decor:[...(old.decor??[]),...moved]};
 const oldDecorCandles=migrated.decor.filter(d=>d.type===41||d.type===61);migrated.decor=migrated.decor.filter(d=>d.type!==41&&d.type!==61);migrated.candles=[...(Array.isArray(old.candles)?old.candles:[]),...oldDecorCandles.map(d=>({x:d.x,y:d.y}))].slice(0,MAX_CANDLES);
 if(old.stage==='frost')migrated.innerPaint=old.outerPaint??[];
 if(['cover','select',...FLOW].includes(stage))state={...fresh(),...migrated};
}}catch{storageOK=false;}
// A stored recipe never decides the entry screen. START begins a fresh cake.
state.stage='cover';
window.addEventListener('pageshow',e=>{if(e.persisted)showCover();});
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const sprites={};for(let i=0;i<10;i++){sprites[i]={};for(const mood of ['idle','happy','stir','cheer','wish','celebrate']){const im=new Image();im.src=`assets/buddy-${String(i+1).padStart(2,'0')}-${mood}.png?v=9`;sprites[i][mood]=im;}}
function save(){clearTimeout(saveTimer);saveTimer=setTimeout(()=>{try{localStorage.setItem('cake-studio-v2',JSON.stringify(state));}catch{storageOK=false;message('本机存储不可用，请在离开前保存纪念卡');}},100);}
window.addEventListener('pagehide',()=>{clearTimeout(saveTimer);try{localStorage.setItem('cake-studio-v2',JSON.stringify(state));}catch{storageOK=false;}});
function remember(){history.push(JSON.stringify(state));if(history.length>45)history.shift();}
function undo(){if(history.length){clearTimeout(transitionTimer);pouring.active=false;jelly.force=0;motion=null;pointer=null;drag=null;spreadActive=false;state=JSON.parse(history.pop());selected=-1;save();renderUI();message('已撤销上一步');}}
function message(s){toast=s;toastUntil=performance.now()+2800;live.textContent=s;}
function tone(freq=660,duration=.08,type='square',volume=.025){if(!state.sound||!ac)return;const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(volume,ac.currentTime);g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+duration);o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+duration);}
function audio(){if(!ac){try{ac=new(window.AudioContext||window.webkitAudioContext)();}catch{return;}}ac.resume();if(!musicTimer)musicTimer=setInterval(()=>{if(!state.music||document.hidden)return;const melody=[523,659,784,659,698,659,587,392,523,659,880,784,698,659,587,659];const f=melody[musicIndex++%melody.length];const o=ac.createOscillator(),g=ac.createGain();o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(.013,ac.currentTime);g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+.2);o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+.22);},260);}
function chime(){[523,659,784,1047].forEach((f,i)=>setTimeout(()=>tone(f,.18),i*100));}
function burst(x,y,n=12){for(let i=0;i<n;i++)particles.push({x,y,vx:(Math.random()-.5)*3,vy:-1-Math.random()*3,life:80,color:[C.pink,C.yellow,C.blue,'#ac8bd8'][i%4],kind:i%3});}
function r(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x*2)/2,Math.round(y*2)/2,Math.round(w*2)/2,Math.round(h*2)/2);}
function box(x,y,w,h,c,b=C.ink){r(x,y,w,h,b);r(x+1,y+1,w-2,h-2,c);r(x+2,y+2,w-4,.5,'#fff8');}
function ellipse(x,y,rx,ry,c){
 // One stepped silhouette avoids seams between scanlines during squash/stretch.
 const rows=[];x=Math.round(x*2)/2;y=Math.round(y*2)/2;
 for(let iy=-Math.floor(ry*2)/2;iy<=ry;iy+=.5){const dx=Math.floor(rx*Math.sqrt(Math.max(0,1-iy*iy/(ry*ry)))*2)/2;rows.push({y:y+iy,l:x-dx,r:x+dx+.5});}
 ctx.fillStyle=c;ctx.beginPath();rows.forEach((row,i)=>{if(!i)ctx.moveTo(row.r,row.y);else ctx.lineTo(row.r,row.y);ctx.lineTo(row.r,row.y+.5);});for(let i=rows.length-1;i>=0;i--){const row=rows[i];ctx.lineTo(row.l,row.y+.5);ctx.lineTo(row.l,row.y);}ctx.closePath();ctx.fill();
}
function oval(x,y,rx,ry,c){ellipse(x,y,rx,ry,C.ink);ellipse(x,y-.5,rx-1,ry-1,c);}
function text(s,x,y,size=8,color=C.ink,align='center'){ctx.fillStyle=color;ctx.font=`bold ${size}px "Courier New", "PingFang SC", monospace`;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(s,Math.round(x),Math.round(y));}
function star(x,y,s=1,c=C.yellow){const rows=['00100','01110','11111','01110','01010'];rows.forEach((row,iy)=>[...row].forEach((v,ix)=>{if(v==='1')r(x+(ix-2)*s,y+(iy-2)*s,s,s,c);}));}
function heart(x,y,s=1,c=C.pink){['0110110','1111111','1111111','0111110','0011100','0001000'].forEach((row,iy)=>[...row].forEach((v,ix)=>{if(v==='1')r(x+(ix-3)*s,y+(iy-3)*s,s,s,c);}));}
function buddy(x,y,scale=1,mood='idle',id=state.buddy,time=performance.now()){const im=sprites[id]?.[mood];if(!im?.complete||!im.naturalWidth)return;let f=reduced?0:Math.floor(time/300)%4;let bob=reduced?0:Math.round(Math.sin(time/700)*.4);ctx.drawImage(im,f*320,0,320,320,Math.round(x-9*scale),Math.round(y+bob),66*scale,66*scale);if(mood==='happy'||mood==='celebrate'){heart(x+53*scale,y+17*scale,.8,C.pink);}if(mood==='stir'){const hand= Math.floor(time/200)%2;r(x+46*scale,y+54*scale+hand,2,9,'#9f8d74');oval(x+47*scale,y+64*scale+hand,3,4,'#d8c7a6');}}
function kitchen(t){
 r(0,0,480,360,C.soft);box(5,5,470,350,'#fff2d6');
 // Reference-inspired cottage kitchen in the unchanged cocoa/caramel palette.
 r(9,42,462,173,'#cfae82');
 for(let x=9;x<471;x+=28){r(x,42,2,172,'#e1c89e');r(x+4,42,1,172,'#b99066');for(let y=51;y<162;y+=30){r(x+16,y+5,1,13,'#9b9d70');r(x+13,y+12,4,1,'#9b9d70');ellipse(x+16,y+2,4,3,'#b99066');ellipse(x+16,y+2,2,1,'#e1c89e');}}
 r(9,174,462,41,'#b68660');r(9,174,462,3,'#9b775d');
 // Tall refrigerator and weighing scales at the left.
 box(20,99,48,111,'#b68660');box(23,102,42,35,'#e1cfaf');box(23,140,42,66,'#e1cfaf');r(27,112,2,19,'#fff0d8');r(27,148,2,29,'#fff0d8');r(24,138,40,2,C.ink);
 oval(44,88,12,10,C.cream);r(43,82,1,8,C.ink);r(43,88,6,1,C.ink);r(38,95,12,4,'#b68660');ellipse(44,75,16,3,C.ink);r(39,77,10,3,'#b99066');
 // Small curtained window, hanging utensils and shelf of pans/jars.
 box(80,69,65,65,'#9b775d');r(84,73,57,57,'#c6cfbf');r(110,73,3,57,'#fff0d8');r(84,100,57,3,'#fff0d8');r(78,64,69,5,C.pink);for(let x=81;x<146;x+=9){r(x,69,6,11,'#e1cfaf');r(x,80,6,3,'#fff0d8');}
 r(154,87,54,3,'#9b775d');for(let x=159;x<206;x+=12){r(x,91,2,19,C.ink);ellipse(x+1,113,4,7,'#8f8d78');}
 box(217,71,89,6,'#b68660');for(let x=226;x<300;x+=24){box(x,57,12,14,C.cream);r(x+2,55,8,3,C.pink);r(x+3,61,6,5,'#9b9d70');r(x+4,80,1,14,C.ink);ellipse(x+4,103,10,11,x===250?C.ink:'#b47c55');}
 // Back worktop with sink and cream cooker.
 box(77,164,224,50,'#ffcf9f');r(76,159,227,6,C.cream);for(let x=82;x<232;x+=51){box(x,174,47,38,'#ffe9bb');r(x+17,181,11,2,'#cb9564');}
 oval(183,159,27,5,'#bdc2ad');r(196,141,3,16,'#8f8d78');r(183,138,16,3,'#8f8d78');r(182,140,3,8,'#8f8d78');
 box(247,144,53,70,C.cream);r(250,148,47,11,'#674734');for(let x=256;x<295;x+=16)ellipse(x,153,5,3,C.ink);for(let x=255;x<295;x+=10)ellipse(x,168,2,2,C.ink);box(253,179,41,28,'#674734');r(257,183,33,19,'#3e2b25');r(258,175,30,2,'#9b775d');
 // Coffee corner, mixer and shaded lamp at the right.
 box(310,169,51,45,'#ffe9bb');r(308,164,55,6,C.cream);box(314,128,23,35,'#b68660');r(317,132,17,5,'#e1cfaf');r(321,139,4,13,C.ink);oval(325,157,8,3,C.cream);r(317,122,16,6,C.ink);
 r(343,139,6,19,'#b68660');ellipse(345,139,10,6,'#e1cfaf');r(336,142,16,5,'#e1cfaf');oval(345,161,12,5,C.cream);r(350,147,2,10,'#8f8d78');
 r(326,48,1,15,C.ink);for(let y=0;y<12;y++)r(326-5-y/2,63+y,10+y,1,'#e1cfaf');ellipse(326,76,12,2,'#fff0d8');
 oval(346,99,11,11,C.cream);r(346,92,1,8,C.ink);r(347,99,5,1,C.ink);
 worktop();
}
function worktop(){
 // gingham work surface
 r(9,215,462,111,'#eddbbd');for(let y=215;y<326;y+=16)for(let x=9;x<471;x+=16){if(((x-9)/16+(y-215)/16)%2===0)r(x,y,16,16,'#ba9270');else r(x,y,16,16,'#efdfc5');}for(let y=215;y<326;y+=32)for(let x=9;x<471;x+=32)r(x,y,16,16,'#a97d59');
 r(9,213,462,3,C.ink);r(9,217,462,2,'#fff7ef');
}
function counterBuddy(mood,t){ctx.save();ctx.beginPath();ctx.rect(10,60,352,155);ctx.clip();buddy(128,63,2.5,mood,state.buddy,t);ctx.restore();}
function inventoryPanel(){box(364,44,105,280,'#fff3df');}
function frame(){box(9,9,462,31,C.pink);r(13,13,454,1,'#dabc97');for(let x=16;x<463;x+=10)r(x,36,5,1,'#f3dec0');box(9,328,462,23,C.yellow);}
function bowl(x=183,y=261){oval(x,y,77,25,'#d9b58b');ellipse(x,y+7,70,20,'#b78456');for(let iy=0;iy<38;iy++){const w=66-iy*.65;r(x-w,y+iy,w*2,1,C.ink);r(x-w+2,y+iy,w*2-4,1,iy>25?'#8b5e3c':'#c59769');}oval(x,y,76,23,'#f0d7b6');ellipse(x,y+1,70,18,state.added.length?'#ffdd83':'#b8825b');if(state.added.length){ellipse(x-10,y-4,40,8,state.mix>50?'#ffe9aa':'#fff0d2');if(state.mix<70){ellipse(x+28,y+4,12,6,'#fff8df');ellipse(x-32,y,10,5,'#ffbd4d');}}r(x-54,y+17,3,10,'#f2d4b0');r(x-51,y+26,3,6,'#f2d4b0');}
function kickJelly(force=.055){if(reduced)return;jelly={start:performance.now(),force};}
function jellyShape(t=performance.now()){const elapsed=(t-jelly.start)/1000;if(reduced||elapsed>1.2||elapsed<0)return {sx:1,sy:1};const q=Math.sin(elapsed*24)*Math.exp(-elapsed*4.8)*jelly.force;return {sx:1+q,sy:1-q*.9};}
function toCakePoint(p){const {sx,sy}=jellyShape();return{x:CAKE.x+(p.x-CAKE.x)/sx,y:CAKE.y+66+(p.y-CAKE.y-66)/sy};}
function fromCakePoint(p){const {sx,sy}=jellyShape();return{x:CAKE.x+(p.x-CAKE.x)*sx,y:CAKE.y+66+(p.y-CAKE.y-66)*sy};}
function cake(x=183,y=245,scale=1,all=true,preview=false){
 ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(scale,scale);
 const bread=SPONGES[state.baseFlavor??state.flavor??0];
 // A single tall, round sponge with a broad oval top and straight vertical walls.
 ellipse(0,61,96,15,'#886747');ellipse(0,59,96,15,'#d5b58b');ellipse(0,57,90,13,'#fff0d5');ellipse(0,55,82,11,'#ebd6b4');
 ctx.save();if(all&&x===CAKE.x&&y===CAKE.y){const shape=jellyShape();ctx.translate(0,66);ctx.scale(shape.sx,shape.sy);ctx.translate(0,-66);}
 ellipse(0,35,76,34,bread[2]);r(-76,0,153,36,bread[2]);
 ellipse(-2,33,73,32,bread[4]);r(-73,0,147,34,bread[4]);
 r(-70,5,9,34,'#f5d47b');r(-58,12,5,27,'#f3cf73');r(61,1,8,34,'#d79f43');r(69,0,4,30,'#c8923d');
 // Sponge crumb follows the cylinder; there is no cut sandwich stripe.
 for(let k=0;k<65;k++){const xx=-67+(k*29)%133,yy=7+(k*17)%48;const front=yy<33||((xx/72)**2+((yy-33)/29)**2<1);if(front)r(xx,yy, .5+(k%3===0)*.5,.5,k%2?'#dba94e':'#f6d887');}
 ellipse(0,0,76,34,bread[2]);ellipse(0,-1,74,32,bread[1]);ellipse(-8,-5,62,25,bread[3]);
 for(let k=0;k<42;k++){const a=k*2.4,rad=10+(k*13)%53;const xx=Math.cos(a)*rad,yy=Math.sin(a)*rad*.39;r(xx,yy-3,.5,.5,k%3?'#efd080':'#fbe8a7');}
 for(let k=0;k<110;k++){const xx=-69+(k*17.3)%138,yy=4+(k*7.7)%49;if((xx/72)**2+((yy-30)/33)**2<1)r(xx,yy,.5,.5,k%2?'#ffffff33':'#70462722');}
 if(state.sideCoat&&all){ellipse(0,35,74,32,'#e1cdb0');r(-74,0,149,35,'#f6e8d4');ellipse(0,34,73,31,'#fff1df');r(-70,7,2,29,'#fff7e7');}
 const iced=preview||(all&&state.frosting!==null&&state.frosting!==undefined);const frosting=preview?colors[0]:colors[state.frosting??0];
 if(iced)drawIcing(frosting,1,{x:183,y:245});
 if(all&&state.pourFlow)drawIcing(colors[state.pourFlow.color],state.pourFlow.amount,state.pourFlow.origin);

 if(all){
  ctx.save();ctx.beginPath();ctx.ellipse(0,-1,73,31,0,0,Math.PI*2);ctx.clip();
  const paint=state.stage==='cream'?state.innerPaint:[];
  for(const mark of paint){ellipse(mark.x-183,mark.y-245,13,9,colors[mark.color]);}
  for(const st of state.strokes)drawStroke(st,-183,-245);ctx.restore();
  const objects=state.decor;
  const layers=objects.map((d,i)=>({d,i,kind:'decor'})).concat((['wish','final'].includes(state.stage)?state.candles:[]).map((d,i)=>({d,i,kind:'candle'}))).sort((a,b)=>objectDepth(a.d)-objectDepth(b.d)||a.i-b.i);
  for(const layer of layers){const d=layer.d;if(drag?.kind==='move'&&drag.index===layer.i&&layer.kind==='decor')continue;ctx.save();ctx.translate(d.x-183,d.y-245);ctx.rotate((d.rot??0)*Math.PI/180);if(layer.kind==='candle')candle(0,0,state.lit);else{if(motion?.kind==='drop'&&motion.index===layer.i){const f=Math.min(1,(performance.now()-motion.start)/motion.duration);ctx.translate(0,-Math.sin(f*Math.PI)*3);}deco(d.type,0,0,d.scale??1);}ctx.restore();}
 }

 ctx.restore();ctx.restore();
}
function drawIcing(color,coverage=1,origin={x:183,y:245}){
 const p=Math.max(0,Math.min(1,coverage)),edgeProgress=Math.max(0,(p-.62)/.38),ox=(origin.x-183)*(1-p),oy=(origin.y-245)*(1-p);
 if(edgeProgress>0){const edgeRows=[];for(let xx=-74;xx<=74;xx+=.5){const edge=Math.sqrt(Math.max(0,1-(xx/75)**2))*33-2;
  const length=(5+6*(1+Math.cos((xx+71)*Math.PI/12))/2+2*(1+Math.sin(xx*.14)))*edgeProgress;edgeRows.push({x:xx,top:edge-1,bottom:edge+length});}
  ctx.beginPath();edgeRows.forEach((row,i)=>{if(!i)ctx.moveTo(row.x,row.top);else ctx.lineTo(row.x,row.top);});for(let i=edgeRows.length-1;i>=0;i--){const row=edgeRows[i];ctx.lineTo(row.x,row.bottom);}ctx.closePath();const edgeGlaze=ctx.createLinearGradient(0,0,0,49);edgeGlaze.addColorStop(0,color);edgeGlaze.addColorStop(.78,color);edgeGlaze.addColorStop(1,shadeColor(color,.86));ctx.fillStyle=edgeGlaze;ctx.fill();
 }
 ctx.save();ctx.beginPath();ctx.ellipse(0,-1,74,33,0,0,Math.PI*2);ctx.clip();
 const glaze=ctx.createLinearGradient(0,-33,0,36);glaze.addColorStop(0,shadeColor(color,1.09));glaze.addColorStop(.45,color);glaze.addColorStop(1,shadeColor(color,.92));
 const spread=Math.sqrt(p);ellipse(ox,oy-1,8+69*spread,5+31*spread,glaze);
 if(p>.25){ctx.globalAlpha=.5;ellipse(-24*spread,-12*spread,12*spread,2.3*spread,'#fffdf0');ellipse(-37*spread,-9*spread,3*spread,1.7*spread,'#fffdf0');ctx.globalAlpha=.18;ellipse(13*spread,-17*spread,13*spread,2*spread,'#fffdf0');}
 ctx.restore();
 if(p>.92){ctx.save();ctx.globalAlpha=.6;ctx.strokeStyle='#fffdf1';ctx.lineWidth=.85;ctx.beginPath();for(let xx=-58;xx<=53;xx+=.5){const yy=Math.sqrt(1-(xx/74)**2)*31-1;if(xx===-58)ctx.moveTo(xx,yy);else ctx.lineTo(xx,yy);}ctx.stroke();ctx.restore();}
}
function shadeColor(hex,factor){const rgb=[1,3,5].map(i=>Math.min(255,Math.round(parseInt(hex.slice(i,i+2),16)*factor)));return `rgb(${rgb.join(',')})`;}
function rosette(x,y,color,size=1){
 const im=creamSprites[Math.max(0,colors.indexOf(color))];if(im?.complete&&im.naturalWidth){ctx.drawImage(im,x-7*size,y-13*size,14*size,16*size);return;}
 ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(size,size);
 ellipse(0,1,7,4,'#c3a684');ellipse(0,0,7,4,color);ellipse(-1,-3,6,4,color);ellipse(0,-6,4,3,color);r(0,-10,2,4,color);r(1,-11,2,2,color);
 r(-5,-2,2,3,'#fff9ea');r(-3,-5,2,2,'#fff9ea');r(0,-8,2,1,'#fff9ea');r(1,-4,4,1,'#d7c4a855');r(-1,0,6,1,'#d7c4a855');ctx.restore();
}
function dollop(x,y,color){rosette(x,y,color,.6);}
function beginPour(point={x:183,y:245},auto=false){
 if(pouring.active)return;remember();if(!state.pourFlow||state.pourFlow.color!==state.color)state.pourFlow={amount:0,color:state.color,origin:{...point}};
 pouring={active:true,auto,point:{...point},last:performance.now(),saved:performance.now()};spreadActive=!auto;
 const next=[...ui.querySelectorAll('button')].find(b=>b.textContent==='下一步');if(next)next.disabled=true;save();
}
function stopPour(){if(pouring.auto)return;pouring.active=false;spreadActive=false;save();renderUI();}
function fillCream(){beginPour({x:183,y:245},true);}
function paintCream(p){if(pouring.active)pouring.point={...p};}
function updatePour(t){if(!pouring.active||!state.pourFlow)return;const dt=Math.min(50,Math.max(0,t-pouring.last));pouring.last=t;state.pourFlow.amount=Math.min(1,state.pourFlow.amount+dt/(pouring.auto?1750:2300));
 if(t-pouring.saved>180){pouring.saved=t;save();}
 if(state.pourFlow.amount>=1){state.frosting=state.pourFlow.color;state.innerPaint=[];state.strokes=[];state.pourFlow=null;pouring.active=false;spreadActive=false;kickJelly(.035);tone(800,.12,'triangle');save();renderUI();}
}
function drawPourJug(t){if(!pouring.active||!state.pourFlow)return;const p=fromCakePoint(pouring.point),wobble=reduced?0:Math.sin(t/65)*.7;
 // A tilted little metal pitcher pours a continuous stream into the growing puddle.
 ctx.save();ctx.strokeStyle=colors[state.pourFlow.color];ctx.lineWidth=3;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(p.x-5,p.y-32);ctx.quadraticCurveTo(p.x-2+wobble,p.y-15,p.x,p.y);ctx.stroke();
 ctx.translate(p.x-23,p.y-42+wobble);ctx.rotate(-.45);ellipse(-14,-2,8,9,'#806c59');ellipse(-14,-2,5,6,'#eee9da');r(-11,-13,27,25,'#8f8a7c');r(-9,-13,24,24,'#d9dbcf');ellipse(2,11,12,4,'#b0b6aa');ellipse(2,-13,13,5,'#eeefe2');ellipse(2,-13,9,3,colors[state.pourFlow.color]);r(-6,-8,4,15,'#fffbed');r(14,-9,7,6,'#dadcce');r(19,-6,5,4,'#dadcce');ctx.restore();
}
function placeSponge(){if(motion?.kind==='sponge')return;remember();motion={kind:'sponge',start:performance.now(),duration:550};transitionTimer=setTimeout(()=>{state.spongePlaced=true;state.baseFlavor=state.flavor;state.topPlaced=false;advance('cream');kickJelly(.085);},reduced?0:550);}
function nextStage(){if(pouring.active||state.pourFlow)return;const next=FLOW[FLOW.indexOf(state.stage)+1];if(next)advance(next);}

function coverDesign(){remember();state.frosting=6;state.color=6;state.pourFlow=null;state.sideCoat=true;state.strokes=[];state.decor=[{type:60,x:183,y:245},{type:57,x:183,y:243},{type:59,x:196,y:230},{type:62,x:183,y:238},{type:58,x:182,y:216},{type:56,x:144,y:242},{type:56,x:222,y:243},{type:55,x:183,y:244}];selected=-1;kickJelly(.065);save();renderUI();}
function objectDepth(d){return d.y+(foodSprites[d.type]?.depth??0);}
function prettyDecor(){remember();state.frosting=state.frosting??0;state.decor=[{type:14,x:145,y:231},{type:24,x:210,y:234},{type:0,x:133,y:248},{type:0,x:166,y:262},{type:0,x:217,y:258},{type:17,x:239,y:243},{type:2,x:190,y:266},{type:25,x:181,y:243}];state.strokes=[];selected=-1;burst(183,244,20);chime();save();renderUI();message('已摆好装饰');}

function drawStroke(s,ox=0,oy=0){for(let i=0;i<s.points.length;i++)dollop(s.points[i].x+ox,s.points[i].y+oy,s.color);}
function item(type,x,y,scale=1){ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(scale,scale);
 if(type===0){oval(0,0,7,10,'#fff0cb');r(-3,-6,2,4,'#fffdf5');ellipse(2,5,3,2,'#edc395');}
 if(type===1){box(-9,-11,18,25,'#dbf7ff');r(-9,-11,18,8,'#43b8e8');r(-6,-17,12,6,C.cream);r(-6,-17,12,2,C.ink);r(-6,4,12,7,'#64c9ed');text('MILK',0,0,5,'#3185b6');}
 if(type===2||type===3){box(-10,-13,20,28,type===2?'#fff7dc':'#b9e8fa');r(-10,-13,20,5,type===2?'#d8ac70':'#56b8de');box(-6,-4,12,12,'#fff6de');if(type===2){r(-1,-5,2,11,'#ba854a');for(let i=0;i<3;i++){r(-4,i*3-4,3,2,'#d9a75d');r(1,i*3-3,3,2,'#d9a75d');}}else text('S',0,3,8,'#ed6d9d');}
 if(type===4){oval(0,10,15,5,'#e4f4f5');box(-9,-6,18,16,'#ffcf54');r(-7,-4,14,6,'#ffe798');r(2,2,5,7,'#e5aa3e');}
 ctx.restore();}
function deco(type,x,y,s=1){const asset=foodSprites[type];if(asset?.im.complete&&asset.im.naturalWidth){const [w,h]=asset.size;ctx.save();ctx.translate(x,y);ctx.scale(s,s);if(![55,60].includes(type))ellipse(0,2,w*.34,2,'#92745222');ctx.drawImage(asset.im,-w/2,-h+(asset.foot??2),w,h);if(isNumberCandle(type)&&state.lit){const f=reduced?0:Math.floor(performance.now()/160)%2;ellipse(0,-h-4,3,5+f,'#ffb32e');ellipse(0,-h-3,1.5,3,'#fff4a6');}ctx.restore();return;}ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(s,s);ellipse(0,5,type===10?24:9,3,'#a1835a33');
 if(type===0){
  ellipse(0,-3,10,13,'#983124');ellipse(0,-5,9,12,'#d94439');ellipse(-2,-7,7,9,'#ef5e47');ellipse(-4,-10,3,4,'#ff9b73');
  r(-4,6,8,2,'#b2322a');for(const [xx,yy]of[[-5,-10],[2,-12],[6,-7],[-2,-5],[-6,-2],[3,0],[0,5]]){r(xx,yy,1,2,'#ffe7a5');r(xx+1,yy+1,1,1,'#b96431');}
  r(-9,-17,18,3,'#407444');r(-5,-20,3,6,'#5b9348');r(2,-19,3,5,'#74a74a');r(-1,-23,2,6,'#537635');
 }
 if(type===1){r(0,-12,1,10,'#578543');r(1,-12,5,1,'#578543');ellipse(-4,1,5,6,C.ink);ellipse(4,2,5,6,C.ink);ellipse(-4,0,4,5,'#ec395d');ellipse(4,1,4,5,'#ed5771');r(-6,-2,2,2,'#fff4d6');}
 if(type===2){for(const [xx,yy]of[[-5,1],[5,0],[0,-7]]){ellipse(xx,yy,6,6,'#3d416c');ellipse(xx-1,yy-1,5,5,'#62699e');ellipse(xx-2,yy-3,2,2,'#a7b6d6');r(xx-1,yy-4,3,1,'#46547c');r(xx,yy-5,1,3,'#46547c');}}
 if(type===3){box(-12,-15,24,22,'#714332');for(let yy=-12;yy<4;yy+=8)for(let xx=-9;xx<10;xx+=10){r(xx,yy,8,6,'#a76642');r(xx,yy,8,1,'#d19565');r(xx,yy+1,1,4,'#c48a5d');}r(11,-12,2,20,'#513124');}
 if(type===4){oval(0,0,10,9,'#de9c5a');ellipse(0,-1,8,6,'#ff8bb7');ellipse(0,0,3,3,C.ink);ellipse(0,0,2,2,'#edbb73');r(-6,-4,2,1,C.yellow);r(4,-3,2,1,C.blue);r(4,3,1,2,C.white);}
 if(type===5){box(-6,-5,12,11,'#86d6e7');r(-11,-4,5,9,'#ef729d');r(6,-4,5,9,'#ef729d');r(-3,-3,2,7,'#fff0da');r(1,-3,2,7,'#fff0da');}
 if(type===6){star(0,0,3,C.ink);star(0,-1,2,C.yellow);}
 if(type===7){heart(0,0,2,C.ink);heart(0,-1,1.5,'#ff76ab');r(-4,-4,2,2,'#ffd7e5');}
 if(type===8){box(-12,-7,10,14,'#e95992');box(2,-7,10,14,'#e95992');box(-3,-4,6,8,'#ba9270');r(-9,-4,3,2,'#ba9270');r(6,-4,3,2,'#ba9270');}
 if(type===9){for(let k=0;k<9;k++){const a=k*2.4;ellipse(Math.cos(a)*10,Math.sin(a)*7,1,1,[C.pink,C.blue,C.yellow,'#9765b9'][k%4]);}}
 if(type===10||type===11){r(-12,0,2,19,'#b5875c');r(12,0,2,19,'#b5875c');box(-30,-13,60,17,type===10?'#ffdb65':'#ace5ed');text(type===10?'HAPPY BIRTHDAY!!!':'12.12',0,-4,type===10?5:8);}
 if(type===12||type===13){r(-1,4,2,11,'#bb8f57');text(type===12?'2':'4',0,-3,22,C.pink);r(-1,-18,2,3,C.ink);}
 if(type===14){
  // Two striped chocolate wafer rolls, leaning at distinct angles.
  for(let j=0;j<2;j++){ctx.save();ctx.translate(j*11-5,j?1:-1);ctx.rotate(j?.13:-.18);r(-3,-40,7,43,'#835231');r(-2,-39,5,40,'#e9bd7e');for(let yy=-36;yy<1;yy+=9){r(-2,yy,5,4,'#8d5636');r(-2,yy-1,2,2,'#fff1c9');}ellipse(0,-40,3,2,'#8b5838');ellipse(0,-40,1,1,'#eac185');ctx.restore();}
 }
 if(type===15||type===16){
  const dog=type===15;const biscuit=dog?'#b87b3e':'#e4c78a';
  // Upright baked animal cookies: dark crisp edge, pale piped muzzle and tiny faces.
  ellipse(0,-10,14,15,'#98602e');ellipse(0,-11,12,14,biscuit);
  if(dog){for(let k=0;k<10;k++){r(-13+k*.4,-29+k,2+k*.7,1,'#93592c');r(11-k*1.1,-29+k,2+k*.7,1,'#93592c');}r(-10,-24,3,6,'#dca461');r(8,-24,3,6,'#dca461');}
  else{for(let k=0;k<10;k++){r(-13+k*.3,-29+k,2+k*.7,1,'#b18a50');r(11-k,-29+k,2+k*.7,1,'#b18a50');}r(-10,-24,3,5,'#f3d9aa');r(8,-24,3,5,'#f3d9aa');}
  ellipse(-5,-6,6,7,'#fff2cf');ellipse(5,-6,6,7,'#fff2cf');ellipse(0,-2,8,5,'#fff2cf');
  r(-7,-13,3,3,'#4d3227');r(5,-13,3,3,'#4d3227');r(-6,-12,1,1,'#fff6d8');r(6,-12,1,1,'#fff6d8');r(-1,-7,3,2,'#54352b');r(0,-5,1,3,'#54352b');r(-3,-2,3,1,'#54352b');r(1,-2,3,1,'#54352b');
  if(!dog){r(-12,-8,4,1,'#a78554');r(9,-8,4,1,'#a78554');}
  r(-9,-5,3,2,'#e3a57b');r(8,-5,3,2,'#e3a57b');r(-8,-21,3,1,'#f2d49b');
 }
 if(type===17){
  r(0,-25,2,7,'#6a8545');r(1,-24,8,2,'#6a8545');ellipse(8,-25,5,3,'#8da457');
  for(const [xx,yy]of[[0,1],[-5,-6],[5,-6],[-9,-14],[0,-15],[9,-14]]){ellipse(xx,yy,6,6,'#55416a');ellipse(xx-1,yy-1,5,5,'#89669b');ellipse(xx-2,yy-3,2,2,'#c9a4c6');r(xx+3,yy+2,1,2,'#624579');}
 }
 if(type===18){for(let j=0;j<3;j++){ctx.save();ctx.translate(j*6-6,-j);ctx.rotate(-.3);ellipse(0,-7,7,10,'#c95146');ellipse(0,-8,6,9,'#ffe0c4');ellipse(0,-7,4,7,'#ef8f7a');r(-1,-11,2,7,'#fff2db');ctx.restore();}}
 if(type===19){ellipse(0,-5,12,9,'#9b8647');ellipse(0,-6,11,8,'#c6d785');ellipse(0,-6,8,6,'#a5bc62');ellipse(0,-6,3,3,'#f6e9b1');for(let k=0;k<10;k++){const a=k/10*6.28;r(Math.cos(a)*6,-6+Math.sin(a)*4,1,1,'#484332');}}
 if(type===20){ellipse(0,-4,13,9,'#d68a37');ellipse(0,-5,12,8,'#ffd175');for(let k=0;k<5;k++){ctx.save();ctx.translate(0,-5);ctx.rotate(k*.65);r(0,0,10,1,'#fff1bd');ctx.restore();}}
 if(type===21){for(const [xx,yy]of[[-7,-2],[3,-7],[8,2]]){box(xx-5,yy-7,10,10,'#eaa33c','#bb7b29');r(xx-3,yy-6,7,3,'#ffd475');r(xx-4,yy-5,2,6,'#f7bf50');}}
 if(type===22){for(let j=0;j<3;j++){ellipse(j*7-7,-5-j%2*3,7,5,'#d6b771');ellipse(j*7-7,-6-j%2*3,6,4,'#fff0ba');r(j*7-8,-7,2,2,'#d6b986');}}
 if(type===23){for(const [xx,yy,c]of[[-7,0,'#db596c'],[3,-6,'#9cac59'],[8,2,'#e8a24d']]){box(xx-4,yy-7,9,9,c,'#b58b57');r(xx-2,yy-6,5,1,'#ffffffaa');}}
 if(type===24){for(let k=0;k<7;k++){const a=k/7*6.28;ellipse(Math.cos(a)*9,-8+Math.sin(a)*8,5,7,'#d4b47f');ellipse(Math.cos(a)*9,-9+Math.sin(a)*8,4,6,'#fff0cd');}ellipse(0,-9,5,5,'#e2b65f');}
 if(type===25){ellipse(-10,-22,6,6,'#a77340');ellipse(10,-22,6,6,'#a77340');ellipse(0,-10,14,15,'#b77e48');ellipse(0,-8,11,11,'#dfb77c');ellipse(0,-3,7,5,'#fff0c4');r(-7,-14,3,3,'#493229');r(5,-14,3,3,'#493229');r(-1,-7,3,2,'#493229');r(0,-5,1,4,'#493229');}
 if(type===26){heart(0,-6,3,'#c99660');heart(0,-7,2.6,'#f1b9b5');for(const [xx,yy]of[[-6,-10],[5,-10],[-1,-2]])r(xx,yy,2,2,'#fff4d7');}
 if(type===27){rosette(0,-1,colors[state.color],1.5);}
 if(type===29){ellipse(0,-7,11,8,'#e6bd50');ellipse(0,-8,10,7,'#ffe68a');ellipse(0,-8,3,2,'#f3d277');for(let i=0;i<6;i++)r(-7+i*3,-10+(i%2)*4,.5,.5,'#d89a37');}
 ctx.restore();}
function candle(x,y,lit){box(x-2.5,y-20,5,24,'#fffef5','#d0c9b8');r(x-1.5,y-18,1,19,'#ffffff');r(x+1,y-18,.7,20,'#e5e0d3');r(x,y-24,.7,4,'#685145');if(lit){const f=reduced?0:Math.floor(performance.now()/160)%2;ellipse(x,y-29,3.3,6+f,'#ffb32e');ellipse(x,y-28,1.6,3.7,'#fff4a6');}}
function addCandle(point){if(state.lit||candleCount()>=MAX_CANDLES)return false;remember();const slots=[{x:153,y:248},{x:169,y:239},{x:185,y:234},{x:201,y:239},{x:217,y:248},{x:174,y:258},{x:199,y:258}];state.candles.push(point?{...point}:slots[candleCount()]);kickJelly(.025);save();renderUI();return true;}
function oven(t){box(87,164,192,143,'#ba8a61');box(94,172,178,24,'#efdbbd');for(let i=0;i<3;i++)oval(108+i*25,184,7,7,'#fff3d9');box(205,177,56,14,'#634835');const phase=state.bake;let elapsed=phase==='baking'?Math.min(8,(Date.now()-state.bakeStart)/1000):0;text(phase==='baking'?`00:0${Math.ceil(8-elapsed)}`:phase==='done'?'READY!':'12:12',233,184,8,C.yellow);
 box(100,201,166,97,'#624637');box(108,208,150,80,phase==='baking'?'#f2aa51':'#3f2b24');r(115,268,136,3,'#c5a5a0');r(115,273,136,3,'#a07f80');if(['baking','done'].includes(phase)){ctx.save();ctx.translate(184,257);ctx.scale(.62,.4+elapsed/32);cake(0,0,1,false);ctx.restore();}r(117,211,5,28,'#ffffff55');box(114,204,135,6,'#f8dac5');}
// Inventory icons use their own PNG assets. Never sample the live kitchen canvas:
// Safari can snapshot a previous composited frame while assets are still decoding.
function iconAsset(type,isDecor=false){if(type>=63&&type<=77)return `assets/new-topper-${type-62}.png`;const coverIndex=COVER_PROP_IDS.indexOf(type);if(coverIndex>=0)return `assets/cover-prop-${coverIndex+1}.png`;const index=FOOD_IDS.indexOf(type);return index>=0?`assets/food-${String(index+1).padStart(2,'0')}.png`:'assets/food-01.png';}
function pos(e){const b=canvas.getBoundingClientRect();return{x:(e.clientX-b.left)*480/b.width,y:(e.clientY-b.top)*360/b.height};}
function onCake(p){return ((p.x-CAKE.x)/(CAKE.rx-6))**2+((p.y-CAKE.y)/(CAKE.ry-4))**2<1;}
function button(label,x,y,w,h,fn,cls='',extra=''){const b=document.createElement('button');b.type='button';b.className='btn '+cls;b.style.cssText=`left:${x/4.8}%;top:${y/3.6}%;width:${w/4.8}%;height:${h/3.6}%`;b.innerHTML=label;b.setAttribute('aria-label',extra||label.replace(/<[^>]*>/g,''));if(extra)b.title=extra;b.addEventListener('click',()=>{audio();tone();fn();});ui.append(b);return b;}
function label(s,x,y,w,h,cls=''){const d=document.createElement('div');d.className='label '+cls;d.style.cssText=`left:${x/4.8}%;top:${y/3.6}%;width:${w/4.8}%;height:${h/3.6}%`;d.textContent=s;ui.append(d);}
function advance(stage){pouring.active=false;state.stage=stage;if(stage==='filling')state.tool=FILLINGS[0];if(stage==='decor'){decorPage=0;state.tool=GROUPS[0][0];}motion=null;settingsOpen=false;drag=null;pointer=null;stroke=null;selected=-1;save();renderUI();}
function stageIndex(){return FLOW.indexOf(state.stage);}
function addIngredient(i){if(state.added.includes(i))return;remember();state.added.push(i);tone(350+i*90,.14);burst(183,247);save();renderUI();message(`${ingredients[i]}已加入，${state.added.length}/5`);}
function bakeAction(){if(state.bake==='batter'){remember();state.bake='mold';message('蛋糕糊已倒入模具，把模具放入烤箱吧');}else if(state.bake==='mold'){remember();state.bake='baking';state.bakeStart=Date.now();message('烤箱暖起来了，蛋糕正在慢慢膨胀');}else if(state.bake==='done'){state.bake='out';chime();advance('cream');return;}save();renderUI();}
function resetStage(){remember();if(state.stage==='ingredients')state.added=[];if(state.stage==='mix')state.mix=0;if(state.stage==='bake')state.bake='batter';if(state.stage==='cream'){state.strokes=[];state.frosting=null;}if(state.stage==='decor')state.decor=[];if(state.stage==='wish'){state.candles=[];state.lit=false;}save();renderUI();message('本关已重置，可撤销恢复');}
function showCover(){clearTimeout(transitionTimer);pouring.active=false;spreadActive=false;jelly.force=0;motion=null;drag=null;pointer=null;stroke=null;selected=-1;settingsOpen=false;history=[];particles=[];toast='';toastUntil=0;state.stage='cover';renderUI();}
function newGame(){history=[];const {music,sound}=state;state={...fresh(),music,sound,stage:'select'};save();renderUI();}
function finish(){remember();if(!state.decor.length){state.decor=[{type:0,x:151,y:246},{type:0,x:215,y:246},{type:2,x:166,y:260},{type:2,x:200,y:260},{type:10,x:183,y:225}];}state.lit=false;advance('final');burst(240,120,90);chime();message('生日快乐！这份甜蜜，专属于你。');}
function renderUI(){
 ui.replaceChildren();const idx=stageIndex();document.title=`${state.stage==='cover'?'Birthday Cake Studio':state.stage==='select'?'选择烘焙搭档':steps[idx]} · 12.12`;
 button('♪',437,16,25,16,()=>{settingsOpen=!settingsOpen;renderUI();},'','声音设置');
 if(settingsOpen){button(state.music?'音乐 开':'音乐 关',370,43,90,23,()=>{state.music=!state.music;save();renderUI();});button(state.sound?'音效 开':'音效 关',370,71,90,23,()=>{state.sound=!state.sound;save();renderUI();});}
 if(state.stage==='cover'){label('BIRTHDAY\nCAKE STUDIO',40,62,400,70,'title');label('12.12',170,140,140,17,'sub');button('START',174,331,132,18,newGame,'primary');return;}
 if(state.stage==='select'){label('选择你的烘焙搭档',70,58,340,22);for(let i=0;i<10;i++){const b=button(`<img src="assets/buddy-${String(i+1).padStart(2,'0')}.png?v=9" alt="">`,31+i%5*85,102+Math.floor(i/5)*97,77,87,()=>{state.buddy=i;save();renderUI();},'buddy'+(state.buddy===i?' active':''),`选择${names[i]}`);b.setAttribute('aria-pressed',String(state.buddy===i));}button('开始制作',327,332,135,15,()=>advance('sponge'),'primary');return;}
 label(state.stage==='wish'&&state.lit?'MAKE A WISH':steps[idx],20,17,220,16,'header-label');
 if(history.length&&state.stage!=='final')button('撤销',18,332,48,15,undo);if(['cream','decor'].includes(state.stage))button('晃一晃',248,332,86,15,()=>kickJelly(.11));
 if(state.stage==='sponge'){
  SPONGES.forEach((flavor,i)=>{const b=button(`<i class="sponge-preview" style="--sponge:${flavor[1]};--crust:${flavor[2]}"></i>`,381,91+i*50,75,41,()=>{state.flavor=i;save();renderUI();},'tool'+(state.flavor===i?' active':''),flavor[0]+'蛋糕胚');b.setAttribute('aria-pressed',String(state.flavor===i));attachToolDrag(b,'sponge',i);});
  button('放入蛋糕胚',335,332,127,15,placeSponge,'primary');
 }else if(state.stage==='cream'){
  colorNames.forEach((name,i)=>{const b=button(`<i class="cream-pot" style="--frost:${colors[i]}"></i>`,374+i%3*30,97+Math.floor(i/3)*48,27,37,()=>{pouring.active=false;spreadActive=false;state.color=i;save();renderUI();},'tool'+(state.color===i?' active':''),name);b.setAttribute('aria-pressed',String(state.color===i));});
  const hold=button('按住淋奶油',377,252,83,20,fillCream);hold.addEventListener('pointerdown',e=>{hold.setPointerCapture(e.pointerId);beginPour({x:183,y:245},false);});hold.addEventListener('pointerup',()=>{stopPour();hold.addEventListener('click',e=>e.stopImmediatePropagation(),{capture:true,once:true});});hold.addEventListener('pointercancel',stopPour);button('自动铺满',377,281,83,20,fillCream);if(state.frosting!==null&&!state.pourFlow)button('下一步',350,332,112,15,nextStage,'primary');
 }else if(state.stage==='decor'){
  ['水果','奶油','饼干','小物','封面','角色'].forEach((name,i)=>button(name,372+i*15,59,14,19,()=>{decorPage=i;state.tool=GROUPS[i][0];selected=-1;renderUI();},'category '+(decorPage===i?'active':'')));
  const types=GROUPS[decorPage];types.forEach((type,j)=>{const b=button(`<img src="${iconAsset(type,true)}" alt="">`,373+j%3*30,91+Math.floor(j/3)*(types.length>12?31:43),28,types.length>12?28:35,()=>{state.tool=type;selected=-1;save();renderUI();},'tool'+(state.tool===type?' active':''),decorNames[type]);b.setAttribute('aria-pressed',String(state.tool===type));attachToolDrag(b,'decor',type);});
  if(selected>=0&&!drag){const d=currentObjects()[selected];if(d){const y=332,x=83;[['−',()=>adjustSelected('scale',-.15),'缩小'],['+',()=>adjustSelected('scale',.15),'放大'],['转',()=>adjustSelected('rot',15),'旋转'],['删',deleteSelected,'删除选中']].forEach(([name,fn,aria],i)=>button(name,x+i*27,y,24,17,fn,'',aria));}}
  button(decorPage===4?'封面同款':'帮我装饰',377,277,83,23,decorPage===4?coverDesign:prettyDecor);button('完成装饰',350,332,112,15,nextStage,'primary');
 }else if(state.stage==='wish'){
  const add=button(candleCount()>=MAX_CANDLES?'已放七根':'插蜡烛',378,99,81,26,()=>addCandle());add.disabled=state.lit||candleCount()>=MAX_CANDLES;
  if(candleCount()&&!state.lit)button('点亮蜡烛',350,332,112,15,light,'primary');if(state.lit)button('吹灭蜡烛',350,332,112,15,finish,'primary');
 }else if(state.stage==='final'){
  label('HAPPY BIRTHDAY!!!',28,48,325,22,'title birthday-title');label('12.12',101,75,177,21,'sub');button('保存纪念卡',376,122,86,30,downloadCard,'primary');button('再做一个',376,174,86,24,newGame);if(birthdayJourney)button('下一步',376,222,86,24,nextBirthday,'','下一步，生日快乐');
 }
}
function attachToolDrag(b,kind,type){b.addEventListener('pointerdown',e=>{audio();drag={kind,type,start:pos(e),...pos(e),moved:false};b.setPointerCapture(e.pointerId);});b.addEventListener('pointermove',e=>{if(!drag||drag.kind!==kind)return;const p=pos(e);drag.moved=drag.moved||Math.hypot(p.x-drag.start.x,p.y-drag.start.y)>4;Object.assign(drag,p);});b.addEventListener('pointerup',e=>{if(!drag||drag.kind!==kind)return;const d=drag,p=toCakePoint(pos(e));drag=null;if(d.moved){e.preventDefault();if(onCake(p)){if(kind==='sponge'){state.flavor=type;placeSponge();}else placeDecor(type,p);}else message('拖到蛋糕上放置');b.addEventListener('click',e=>e.stopImmediatePropagation(),{capture:true,once:true});}});b.addEventListener('pointercancel',()=>{drag=null;renderUI();});}
function currentObjects(){return state.decor;}
function adjustSelected(key,delta){const d=currentObjects()[selected];if(!d)return;remember();d[key]=key==='scale'?Math.max(.5,Math.min(1.8,(d.scale??1)+delta)):((d.rot??0)+delta)%360;save();renderUI();}
function mixAdd(n){if(state.stage!=='mix')return;state.mix=Math.min(100,state.mix+n);tone(180+state.mix*4,.04,'triangle');save();if(state.mix>=100){chime();message('面糊细腻又均匀，准备送入烤箱！');advance('bake');}else renderUI();}
function decorHit(d,p){const a=-(d.rot??0)*Math.PI/180,scale=d.scale??1,dx=(p.x-d.x)/scale,dy=(p.y-d.y)/scale;const x=dx*Math.cos(a)-dy*Math.sin(a),y=dx*Math.sin(a)+dy*Math.cos(a);const asset=foodSprites[d.type],size=asset?.size;if(size){const foot=asset.foot??2;return Math.abs(x)<size[0]/2+2&&y>=-size[1]+foot-2&&y<foot+5;}const w=[10,11].includes(d.type)?32:15;const h=d.type===14?43:[15,16,17,24,25,26].includes(d.type)?32:d.type===0?24:17;return Math.abs(x)<w&&y>-h&&y<14;}
function placeDecor(type,p){if(isNumberCandle(type)&&candleCount()>=MAX_CANDLES){message('最多放七根蜡烛');return;}remember();kickJelly(.055);const objects=currentObjects();objects.push({type,x:p.x,y:p.y,scale:1,rot:0});selected=objects.length-1;motion={kind:'drop',start:performance.now(),duration:250,index:selected};tone(750,.045);save();renderUI();}
function deleteSelected(){const objects=currentObjects();if(selected<0||!objects[selected])return;remember();objects.splice(selected,1);selected=-1;save();renderUI();}
function light(){if(!candleCount()||state.lit)return;remember();state.lit=true;chime();save();renderUI();}
canvas.addEventListener('pointerdown',e=>{audio();const p=toCakePoint(pos(e));pointer=p;canvas.setPointerCapture(e.pointerId);
 if(state.stage==='cream'){if(onCake(p))beginPour(p,false);else if(p.x>104&&p.x<263&&p.y>260&&p.y<312)kickJelly(.1);}
 if(state.stage==='decor'){
  const objects=currentObjects(),order=objects.map((d,i)=>({d,i})).sort((a,b)=>objectDepth(b.d)-objectDepth(a.d)||b.i-a.i);const found=order.find(({d})=>decorHit(d,p));
  if(found){remember();selected=found.i;drag={kind:'move',index:selected,ox:p.x-found.d.x,oy:p.y-found.d.y,start:{...found.d},...p};renderUI();}else if(onCake(p))placeDecor(state.tool,p);else{selected=-1;if(p.x>106&&p.x<260&&p.y>268&&p.y<312)kickJelly(.1);renderUI();}
 }
 if(state.stage==='sponge'&&onCake(p))placeSponge();
 if(state.stage==='wish'){const found=state.candles.some(c=>Math.abs(c.x-p.x)<8&&p.y>c.y-30&&p.y<c.y+5)||state.decor.some(d=>isNumberCandle(d.type)&&decorHit(d,p));if(found)light();else if(onCake(p)&&!state.lit)addCandle(p);}
});
canvas.addEventListener('pointermove',e=>{if(!pointer)return;const p=toCakePoint(pos(e));if(spreadActive)paintCream(p);
 if(drag?.kind==='move'){const next={x:p.x-drag.ox,y:p.y-drag.oy};Object.assign(currentObjects()[drag.index],next);Object.assign(drag,p);}pointer=p;
});
function pointerEnd(e){if(drag?.kind==='move'&&!onCake(currentObjects()[drag.index]))Object.assign(currentObjects()[drag.index],drag.start);if(!pouring.auto)pouring.active=false;if(drag?.kind==='move')kickJelly(.045);pointer=null;spreadActive=false;drag=null;save();renderUI();}
canvas.addEventListener('pointerup',pointerEnd);canvas.addEventListener('pointercancel',()=>{if(drag?.kind==='move')Object.assign(currentObjects()[drag.index],drag.start);if(!pouring.auto)pouring.active=false;pointer=null;spreadActive=false;drag=null;save();renderUI();});
window.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key==='z'){e.preventDefault();undo();return;}if(e.target instanceof HTMLButtonElement)return;if(e.code==='Space'&&state.stage==='cream'){e.preventDefault();fillCream();}if(e.key==='Delete')deleteSelected();if(state.stage==='decor'&&selected>=0&&e.key.startsWith('Arrow')){e.preventDefault();const d=currentObjects()[selected],p={x:d.x+(e.key==='ArrowRight'?2:e.key==='ArrowLeft'?-2:0),y:d.y+(e.key==='ArrowDown'?2:e.key==='ArrowUp'?-2:0)};if(onCake(p)){remember();Object.assign(d,p);save();renderUI();}}});
function downloadCard(){const output=document.createElement('canvas');output.width=960;output.height=720;const target=output.getContext('2d');ctx.save();r(0,0,480,360,'#b78966');for(let y=0;y<360;y+=12)for(let x=0;x<480;x+=12)if((x+y)%24===0)r(x,y,12,12,'#d3b18b');box(18,18,444,324,'#fff0d5');box(25,25,430,310,'#fff8e8');for(let i=0;i<26;i++){star(35+(i*47)%410,37+(i*71)%280,1,[C.pink,C.blue,C.yellow][i%3]);}text('HAPPY BIRTHDAY!!!',240,63,27,C.pink);text('12.12',240,95,18,C.ink);cake(244,200,1.25);buddy(48,168,1.55,'celebrate');text('MADE WITH LOVE, JUST FOR YOU',240,307,10,C.ink);target.imageSmoothingEnabled=false;target.drawImage(canvas,0,0,960,720);ctx.restore();output.toBlob(blob=>{if(!blob){message('图片生成失败，请再试一次');return;}const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Birthday-Cake-12.12.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);message('纪念卡已生成，请查看下载文件');},'image/png');}
function draw(t){
 updatePour(t);kitchen(t);const stage=state.stage;
 if(stage==='select'){box(19,45,442,275,'#efdfc5');}
 else if(stage==='cover'){
  r(31,50,419,88,'#a06c4a');r(34,53,413,82,'#b88963');
  buddy(68,174,1.5,'happy',0,t);buddy(349,174,1.5,'cheer',9,t);
  if(coverCakeImage.complete&&coverCakeImage.naturalWidth){const h=166,w=h*coverCakeImage.naturalWidth/coverCakeImage.naturalHeight;ctx.drawImage(coverCakeImage,240-w/2,156,w,h);}else cake(240,245,1,false,true);
 }

 else{
  counterBuddy(stage==='wish'&&state.lit?'wish':stage==='final'?'celebrate':'idle',t);worktop();inventoryPanel();
  if(stage==='sponge'){ellipse(183,303,98,16,'#bda17c');ellipse(183,300,95,15,'#fff2d9');ellipse(183,298,82,11,'#e9d7b9');text('放入蛋糕胚',183,297,8,'#a3825e');}
  else cake();
  if(motion&&motion.kind==='sponge'){const f=Math.min(1,(t-motion.start)/motion.duration),yy=CAKE.y-((1-f)**2)*80;ellipse(CAKE.x,yy,75,32,SPONGES[state.flavor][2]);r(CAKE.x-75,yy-6,150,8,SPONGES[state.flavor][1]);ellipse(CAKE.x,yy-7,75,32,SPONGES[state.flavor][1]);}
  if(stage==='cream')drawPourJug(t);
  if(stage==='wish'&&state.lit){r(10,42,352,282,'#24180fbb');counterBuddy('wish',t);ctx.save();ctx.globalAlpha=.14;ellipse(183,246,95,75,'#ffe5a6');ctx.restore();cake();}
 }
 frame();if(stageIndex()>=0){const idx=stageIndex();for(let i=0;i<FLOW.length;i++)r(273+i*9,23,5,4,i<=idx?'#fff0b5':'#643e2c');}
 if(drag?.kind==='move'){const d=currentObjects()[drag.index];if(d){const p=fromCakePoint(d);ctx.save();ctx.translate(p.x,p.y);ctx.rotate((d.rot??0)*Math.PI/180);deco(d.type,0,-2,d.scale??1);ctx.restore();}}
 if(drag?.kind==='decor'&&drag.moved)deco(drag.type,drag.x,drag.y,1);
 if(drag?.kind==='sponge'&&drag.moved){ctx.save();ctx.translate(drag.x,drag.y);ellipse(0,0,28,10,SPONGES[drag.type][2]);r(-28,-8,56,9,SPONGES[drag.type][1]);ellipse(0,-9,28,10,SPONGES[drag.type][1]);ctx.restore();}
 if(toast&&t<toastUntil){box(62,310,282,14,'#fff4c5');text(toast,203,317,7);}
 if(!reduced){particles=particles.filter(p=>p.life-->0);for(const p of particles){p.x+=p.vx;p.y+=p.vy;p.vy+=.055;if(p.kind===0)star(p.x,p.y,1,p.color);else if(p.kind===1)heart(p.x,p.y,.6,p.color);else r(p.x,p.y,3,5,p.color);}}
 requestAnimationFrame(draw);
}
renderUI();requestAnimationFrame(draw);

if(parent!==window&&journeyNonce)parent.postMessage({type:'cake-studio-ready',nonce:journeyNonce,version:1},location.origin);

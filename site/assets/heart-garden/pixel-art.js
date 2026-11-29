/* Native pixel artwork: eight distance-driven gait frames and irregular wall flowers. */
(function(root){'use strict';
const FRAME=128,COLS=8,ROWS=3;
// Diagonal pairs alternate; four feet have distinct positions in every pose.
function gait(frame){const phase=(frame%8)/8*Math.PI*2;return [0,Math.PI,Math.PI,0].map((offset,i)=>{const a=phase+offset;return {x:Math.round(Math.cos(a)*3),lift:Math.max(0,Math.round(Math.sin(a)*3)),far:i<2}})}
function makeAtlas(){const canvas=document.createElement('canvas');canvas.width=FRAME*COLS;canvas.height=FRAME*ROWS;const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
function rect(color,x,y,w,h){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)}
function poly(color,points){const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);c.fillStyle=color;for(let y=Math.min(...ys);y<Math.max(...ys);y++)for(let x=Math.min(...xs);x<Math.max(...xs);x++){let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[i],b=points[j];if((a[1]>y+.5)!==(b[1]>y+.5)&&x+.5<(b[0]-a[0])*(y+.5-a[1])/(b[1]-a[1])+a[0])inside=!inside}if(inside)c.fillRect(x,y,1,1)}}
// Reference-led charcoal kitten and black-and-tan Shiba. The editable
// pixel source owns the whole gait atlas; backgrounds and watermarks are absent.
for(let species=0;species<2;species++)for(let frame=0;frame<8;frame++){
 c.save();c.translate(frame*FRAME,species*FRAME);const dog=species===0,feet=gait(frame),bounce=frame%4===1?1:0;
 const ink='#090d0a',black='#20221e',shade='#141712',light='#373a33',cream='#fff2cb',tan='#d6a05e',gold='#dfb65b';
 function leg(i){const f=feet[i],x=(i%2===0?37:88)+f.x*2,y=88-bounce,footY=123-f.lift*2;poly(ink,[[x-4,y],[x+8,y],[x+7,footY],[x+4,footY+2],[x-7,footY+2],[x-8,footY-3]]);rect(i<2?shade:black,x-2,y,8,footY-y-1);if(dog){rect(i<2?'#ae936d':tan,x-2,footY-16,8,12);rect(i<2?'#d6cab0':cream,x-5,footY-5,11,5)}else{rect(light,x-4,footY-5,10,4)}rect(ink,x-2,footY-2,1,4);rect(ink,x+3,footY-2,1,4)}
 leg(0);leg(1);
 // Rounded flanks and a real curled Shiba tail / raised kitten tail.
 poly(ink,[[22,69],[33,59],[68,58],[94,69],[101,92],[92,103],[37,105],[22,94]]);
 poly(black,[[25,70],[35,63],[68,62],[91,72],[96,91],[88,99],[38,101],[25,92]]);
 poly(light,[[31,67],[60,63],[76,68],[56,70],[38,73]]);
 if(dog){poly(ink,[[28,75],[17,74],[8,64],[7,51],[14,40],[30,39],[41,47],[42,59],[34,66],[24,62],[24,55],[31,54],[32,50],[25,46],[17,47],[14,55],[18,63],[30,65]]);poly(cream,[[13,49],[18,43],[29,43],[36,48],[36,54],[31,51],[25,47],[18,49],[16,56],[18,62],[13,59]]);
  // Tiger fabric, dark broad chest strap and small gold hardware.
  poly('#986437',[[31,66],[64,63],[88,73],[94,91],[84,101],[43,100],[28,88]]);
  for(let j=0;j<7;j++)poly('#292a22',[[33+j*7,66],[37+j*7,68],[31+j*7,83],[40+j*7,98],[35+j*7,98],[27+j*7,84]]);
  poly(ink,[[29,79],[85,83],[90,93],[41,94],[27,88]]);poly('#303330',[[31,81],[83,85],[85,90],[41,91],[30,87]]);rect('#61645b',38,84,5,1);rect('#61645b',50,85,5,1);rect('#61645b',63,86,5,1);
 }else{poly(light,[[29,76],[41,69],[54,73],[48,78],[67,83],[61,88],[43,84],[32,91],[27,85]]);poly(ink,[[28,75],[18,73],[10,63],[10,43],[14,28],[23,22],[31,24],[34,30],[29,37],[23,35],[21,45],[20,59],[24,65],[32,67]]);poly(black,[[25,71],[17,68],[14,61],[14,44],[18,30],[24,26],[29,28],[29,31],[21,32],[18,47],[18,61],[22,67],[29,68]]);rect(light,16,40,2,17)}
 leg(2);leg(3);c.save();c.translate(0,-bounce);
 const face=[[48,36],[46,10],[52,6],[70,21],[89,20],[111,8],[118,12],[118,39],[123,49],[125,64],[120,75],[110,83],[88,87],[65,82],[53,72],[48,59]];
 poly(ink,face);poly(black,[[51,37],[50,13],[54,11],[71,25],[88,24],[111,13],[114,15],[114,41],[120,50],[121,64],[116,73],[108,78],[87,82],[66,77],[57,69],[52,57]]);
 poly(light,[[59,34],[70,27],[87,26],[94,29],[78,31],[70,37],[61,42],[55,46]]);poly(light,[[56,59],[62,56],[69,61],[65,67],[58,66]]);poly(light,[[112,50],[116,54],[117,62],[112,66],[106,62]]);
 if(dog){poly(tan,[[52,13],[65,24],[55,35]]);poly(cream,[[54,16],[61,25],[55,30]]);poly(tan,[[112,15],[113,32],[101,24]]);poly(cream,[[110,19],[110,27],[105,24]]);
  poly(cream,[[53,55],[61,58],[69,64],[79,65],[88,62],[95,63],[109,55],[118,55],[119,67],[110,77],[94,81],[76,78],[63,74],[55,67]]);
  poly(tan,[[76,62],[84,57],[95,60],[100,65],[93,69],[82,68]]);poly('#cebf9d',[[65,71],[77,73],[90,77],[104,72],[111,71],[108,76],[94,79],[78,76]]);
  poly(tan,[[63,44],[67,39],[75,41],[78,46],[70,47]]);rect(cream,65,41,8,3);poly(tan,[[100,40],[106,38],[112,41],[111,46],[103,46]]);rect(cream,103,40,6,3);
  for(const [x,y]of [[68,50],[104,49]]){poly(ink,[[x-2,y],[x+2,y-2],[x+7,y],[x+9,y+6],[x+6,y+11],[x,y+11],[x-3,y+7]]);rect('#352c20',x,y+4,6,5);rect('#fffdf0',x+1,y,3,3);rect('#9c9b81',x+6,y+7,1,2)}
  poly(ink,[[86,65],[92,63],[100,64],[102,68],[96,72],[90,71]]);rect('#717469',91,65,5,1);rect(ink,94,70,2,5);rect(ink,82,75,19,1);rect('#9b8a69',80,69,1,1);rect('#9b8a69',84,70,1,1);rect(gold,85,85,5,6);
 }else{poly(light,[[52,13],[65,24],[54,35]]);poly(shade,[[55,18],[61,25],[55,30]]);poly(light,[[112,15],[114,35],[101,24]]);poly(shade,[[110,20],[110,28],[105,24]]);
  // Large violet irises, cream lower rims and square white catchlights.
  for(const [x,y]of [[66,48],[103,47]]){poly(ink,[[x-5,y-1],[x+3,y-4],[x+11,y],[x+12,y+11],[x+6,y+17],[x-2,y+16],[x-6,y+10]]);poly('#fff0d0',[[x-3,y+6],[x+9,y+6],[x+9,y+13],[x+4,y+15],[x-1,y+13]]);poly('#592475',[[x-2,y],[x+4,y-2],[x+9,y+2],[x+9,y+10],[x+5,y+13],[x,y+11]]);rect('#a64fc2',x+1,y+7,7,5);rect('#200f30',x+1,y,5,9);rect('#fffdf2',x+3,y,4,4)}
  poly(light,[[75,67],[83,63],[89,65],[95,64],[104,69],[101,76],[93,77],[87,74],[81,76],[74,73]]);poly(ink,[[85,66],[92,65],[95,68],[91,71],[87,70]]);rect(ink,89,70,1,4);rect(ink,84,74,5,1);rect(ink,90,74,7,1);
  poly(ink,[[66,79],[83,84],[106,78],[110,83],[88,90],[72,86]]);rect('#5a5540',87,87,2,4);poly('#9a783a',[[84,91],[92,90],[96,94],[95,100],[89,103],[83,99],[82,95]]);rect(gold,85,93,8,7);rect('#fff0b1',87,93,4,2);
 }
 c.restore();c.restore();
}
const petals=['#ef91bc','#b92a79','#899be0','#f4b39e'],shadow=['#cc5f9d','#7f215c','#5e6db8','#db897a'];
for(let k=0;k<4;k++){c.save();c.translate(k*FRAME,FRAME*2);c.scale(2,2);rect('#315c3b',31,33,3,25);rect('#60813c',32,36,2,19);poly('#528742',[[33,46],[43,40],[44,43],[35,49]]);poly('#669e4b',[[31,51],[23,44],[21,45],[29,54]]);
 if(k===2){for(let j=0;j<5;j++){const x=25+(j%2)*9,y=13+j*6;rect(shadow[k],x,y,9,7);rect(petals[k],x-2,y-2,8,6);rect('#c0c7f4',x,y-2,3,3)}}else{const shape=[[28,8],[35,8],[37,17],[44,12],[49,16],[44,25],[54,27],[54,34],[43,36],[47,45],[41,49],[34,40],[29,50],[22,47],[24,37],[14,39],[11,32],[22,28],[16,20],[21,14],[28,19]];poly(shadow[k],shape.map(([x,y])=>[x+1,y+2]));poly(petals[k],shape);rect('#ffd98a',27,25,12,12);rect('#90612b',30,27,8,8);rect('#e3ac40',29,26,3,3);rect('#d5a149',34,31,2,2);rect(k===1?'#e05caa':'#ffd1d4',23,17,3,6)}c.restore()}
return canvas;}
function scatter(segments,height=1.32,thickness=.085){let seed=163891;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};const flowers=[];
 for(const [x0,z0,x1,z1] of segments){const horizontal=z0===z1;
  for(const side of [-1,1]){const count=rand()<.18?0:1+Math.floor(rand()*3);const used=[];for(let j=0;j<count;j++){const u=.11+rand()*.78,y=.20+rand()*(height-.31),size=.075+rand()*.075;if(used.some(p=>Math.hypot(p.u-u,p.y-y)<.18))continue;used.push({u,y});flowers.push({x:x0+(x1-x0)*u+(horizontal?0:side*(thickness+.002)),z:z0+(z1-z0)*u+(horizontal?side*(thickness+.002):0),y,size,kind:Math.floor(rand()*4),horizontal,side,top:false})}}
  if(rand()<.24){const u=.1+rand()*.8;flowers.push({x:x0+(x1-x0)*u,z:z0+(z1-z0)*u,y:height+.003,size:.085+rand()*.055,kind:Math.floor(rand()*4),horizontal,side:1,top:true})}
 }return flowers;}
root.PixelArt={makeAtlas,scatter,gait,frameSize:FRAME,columns:COLS,rows:ROWS};
})(window);

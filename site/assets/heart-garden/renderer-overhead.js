/* Quiet printed-storybook garden. Same canonical wall graph, no answer lines. */
(function(root){'use strict';
const BASE=1000,M=40,SPAN=920;
function rng(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
function create(canvas,data){const ctx=canvas.getContext('2d');if(!ctx)throw new Error('2D canvas unavailable');const bg=document.createElement('canvas');bg.width=bg.height=1400;const N=data.size,C=SPAN/N,segments=root.Garden3D.wallSegments(data);let cached='',spriteReady=false;const sprite=new Image();sprite.onload=()=>{spriteReady=true};sprite.src='assets/character-directions.webp';
 function pos(x,z){return {x:M+x*C,y:M+z*C}}
 function key(g,x,y,size){g.save();g.translate(x,y);g.scale(size/24,size/24);g.strokeStyle='#b5953e';g.lineWidth=2.2;g.beginPath();g.moveTo(12,9);g.bezierCurveTo(-1,2,6,-4,12,3);g.bezierCurveTo(18,-4,25,2,12,9);g.lineTo(12,24);g.moveTo(12,17);g.lineTo(18,17);g.moveTo(12,22);g.lineTo(16,22);g.stroke();g.restore()}
 function background(palette){
  const g=bg.getContext('2d');g.setTransform(1.4,0,0,1.4,0,0);g.clearRect(0,0,BASE,BASE);g.fillStyle=palette.paper;g.fillRect(0,0,BASE,BASE);g.fillStyle=palette.path;g.fillRect(M-5,M-5,SPAN+10,SPAN+10);const r=rng(81229);
  // Watercolour paper and pale, worn gravel. The roads have no grass strokes.
  for(let i=0;i<46000;i++){const x=r()*BASE,y=r()*BASE;g.fillStyle=r()>.28?'rgba(255,255,250,.24)':'rgba(96,88,70,.055)';g.fillRect(x,y,r()*1.7+.2,r()*1.4+.2)}
  for(let i=0;i<4800;i++){const x=M+r()*SPAN,y=M+r()*SPAN;g.fillStyle=r()>.5?'rgba(255,255,248,.24)':'rgba(121,113,91,.055)';g.beginPath();g.ellipse(x,y,r()*1.9+.4,r()*.7+.25,r()*Math.PI,0,Math.PI*2);g.fill()}
  // Every hand-drawn stroke follows an existing wall segment. Small organic
  // deviations stay within .23 cell of that wall, leaving all road centres clear.
  const walls=new Path2D(),leafMarks=[];
  for(const [x0,z0,x1,z1] of segments){const dx=x1-x0,dz=z1-z0;walls.moveTo(M+x0*C,M+z0*C);for(let j=1;j<=18;j++){const t=j/18,jitter=j===18?0:(r()-.5)*C*.045;walls.lineTo(M+(x0+dx*t)*C-dz*jitter,M+(z0+dz*t)*C+dx*jitter)}for(let j=0;j<30;j++){const t=r(),o=(r()-.5)*C*.23;leafMarks.push([M+(x0+dx*t)*C-dz*o,M+(z0+dz*t)*C+dx*o,r()])}}
  g.lineCap='round';g.lineJoin='round';g.save();g.translate(C*.07,C*.13);g.strokeStyle='rgba(69,67,49,.11)';g.lineWidth=C*.39;g.stroke(walls);g.restore();g.save();g.translate(C*.035,C*.075);g.strokeStyle=palette.side;g.lineWidth=C*.34;g.stroke(walls);g.restore();
  // Ink contours, overlapping muted-green washes, broken leaf highlights.
  g.strokeStyle=palette.ink;g.globalAlpha=.76;g.lineWidth=C*.335;g.stroke(walls);g.globalAlpha=1;
  const leaf=document.createElement('canvas');leaf.width=leaf.height=1400;const h=leaf.getContext('2d');h.setTransform(1.4,0,0,1.4,0,0);h.lineCap='round';h.lineJoin='round';h.strokeStyle=palette.hedge;h.lineWidth=C*.285;h.stroke(walls);h.globalCompositeOperation='source-atop';
  h.save();h.translate(-C*.025,-C*.035);h.strokeStyle='rgba(232,241,210,.28)';h.lineWidth=C*.19;h.stroke(walls);h.restore();
  for(const [x,y,v] of leafMarks){h.fillStyle=v<.32?'rgba(52,75,43,.24)':v<.7?'rgba(232,240,209,.60)':'rgba(119,148,93,.37)';h.beginPath();h.ellipse(x,y,C*(.018+r()*.033),C*(.012+r()*.022),r()*Math.PI,0,Math.PI*2);h.fill();if(v>.86){h.strokeStyle='rgba(57,72,48,.32)';h.lineWidth=.52;h.beginPath();h.moveTo(x-C*.035,y+C*.015);h.quadraticCurveTo(x,y-C*.03,x+C*.035,y);h.stroke()}}
  for(let i=0;i<42000;i++){h.fillStyle=r()>.5?'rgba(254,255,239,.18)':'rgba(40,64,35,.10)';h.fillRect(M-7+r()*(SPAN+14),M-7+r()*(SPAN+14),r()*1.2+.2,r()*1.2+.2)}g.drawImage(leaf,0,0,BASE,BASE);
  // The surrounding paper is intentionally empty: no perimeter trees or shrubs.
  g.fillStyle=palette.ink;g.font='16px "Songti SC",serif';g.textAlign='left';g.fillText('起点',M+C*.95,25);g.textAlign='right';g.fillText('终点',M+SPAN-C*.95,986);g.strokeStyle=palette.ink;g.lineWidth=1.7;g.beginPath();g.moveTo(M+C/2,10);g.lineTo(M+C/2,32);g.moveTo(M+C/2-4,26);g.lineTo(M+C/2,32);g.lineTo(M+C/2+4,26);g.stroke();const e=pos(N-.5,N-.5);key(g,e.x,e.y-9,C*.7);g.beginPath();g.moveTo(e.x,968);g.lineTo(e.x,991);g.moveTo(e.x-4,985);g.lineTo(e.x,991);g.lineTo(e.x+4,985);g.stroke();cached=JSON.stringify(palette);
 }
 function render(state,now,palette,reduced){const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight),ratio=Math.min(devicePixelRatio||1,2);if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)}if(cached!==JSON.stringify(palette))background(palette);ctx.setTransform(ratio,0,0,ratio,0,0);ctx.fillStyle=palette.paper;ctx.fillRect(0,0,w,h);const scale=Math.min(w,h)/BASE,ox=(w-BASE*scale)/2,oy=(h-BASE*scale)/2;ctx.translate(ox,oy);ctx.scale(scale,scale);ctx.drawImage(bg,0,0,BASE,BASE);
  const p=pos(state.x,state.z);if(state.hint){const d=root.MazeEngine.DIRS[state.hint];ctx.strokeStyle='#fff5b0';ctx.lineWidth=C*.12;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x+d.dx*C*.45,p.y+d.dy*C*.45);ctx.stroke();ctx.save();ctx.translate(p.x+d.dx*C*.45,p.y+d.dy*C*.45);ctx.rotate(Math.atan2(d.dy,d.dx));ctx.beginPath();ctx.moveTo(-C*.16,-C*.12);ctx.lineTo(0,0);ctx.lineTo(-C*.16,C*.12);ctx.stroke();ctx.restore()}
  ctx.strokeStyle='#fff8c5b0';ctx.lineWidth=C*.06;ctx.beginPath();ctx.ellipse(p.x,p.y+C*.13,C*.40,C*.19,0,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#26391c35';ctx.beginPath();ctx.ellipse(p.x,p.y+C*.20,C*.25,C*.10,0,0,Math.PI*2);ctx.fill();
  const bob=state.moving&&!reduced?Math.sin(now/75)*C*.025:0;ctx.save();ctx.translate(p.x,p.y+C*.29+bob);if(state.moving&&!reduced)ctx.rotate(Math.sin(now/75)*.045);if(spriteReady){const sw=sprite.naturalWidth/4,sh=sprite.naturalHeight,frame={down:0,left:1,right:2,up:3}[state.heading],dh=C*1.10,dw=dh*sw/sh;ctx.imageSmoothingEnabled=true;ctx.drawImage(sprite,frame*sw,0,sw,sh,-dw/2,-dh,dw,dh)}else{ctx.fillStyle='#b82b24';ctx.fillRect(-C*.2,-C*.65,C*.4,C*.22);ctx.fillStyle='#a6c5d9';ctx.fillRect(-C*.16,-C*.43,C*.32,C*.32)}ctx.restore();
 }
 return {render,wallSegments:segments};}
root.GardenOverview={create};
})(window);

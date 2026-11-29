/* 无外部依赖的 WebGL 三维花园：真实墙体、深度测试、第一人称相机。 */
(function(root){
'use strict';
const VERT=`attribute vec3 aPosition;attribute vec3 aNormal;attribute vec2 aUV;attribute float aMaterial;
uniform mat4 uProjection;uniform mat4 uView;uniform mat4 uModel;varying vec3 vPosition;varying vec3 vNormal;varying vec2 vUV;varying float vMaterial;
void main(){vec4 world=uModel*vec4(aPosition,1.0);vPosition=world.xyz;vNormal=mat3(uModel)*aNormal;vUV=aUV;vMaterial=aMaterial;gl_Position=uProjection*uView*world;}`;
const FRAG=`precision mediump float;varying vec3 vPosition;varying vec3 vNormal;varying vec2 vUV;varying float vMaterial;
uniform sampler2D uTexture;uniform sampler2D uCreatures;uniform sampler2D uDetails;uniform vec3 uEye;uniform vec3 uHedge;uniform vec3 uSide;uniform vec3 uFloor;uniform vec3 uSky;
void main(){if(vMaterial>3.5){vec4 sprite=texture2D(uDetails,vUV);if(sprite.a<.2)discard;gl_FragColor=sprite;return;}if(vMaterial>2.5){vec4 sprite=texture2D(uCreatures,vUV);if(sprite.a<.2)discard;gl_FragColor=sprite;return;}vec3 n=normalize(vNormal);vec3 base;vec2 tile=fract(vUV*2.0);float leaf=texture2D(uTexture,vec2(tile.x*.5,tile.y)).r;
if(vMaterial>1.5){base=vec3(1.,.78,.15);base*=.78+.22*max(0.,dot(n,normalize(vec3(-.6,1.,.3))));}
else if(vMaterial>.5){base=mix(uSide,uHedge,step(.70,leaf)*.74);base*=.62+leaf*.64;base=mix(base,uHedge,smoothstep(1.19,1.32,vPosition.y)*.7);base*=.84+.16*max(0.,dot(n,normalize(vec3(-.4,.8,.4))));base=mix(vec3(.39,.34,.15),base,smoothstep(0.,.07,vPosition.y));}
else{float grass=texture2D(uTexture,vec2(.5+tile.x*.5,tile.y)).r;base=uFloor*(.68+grass*.58);}
float dist=length(vPosition.xz-uEye.xz);float fog=clamp((dist-5.)/20.,0.,.52);gl_FragColor=vec4(mix(base,uSky,fog),1.);}`;
const I=()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
function hex(s){return [1,3,5].map(i=>parseInt(s.slice(i,i+2),16)/255)}
function makeMesh(){const verts=[];
function quad(a,b,c,d,n,uv,mat){for(const i of [0,1,2,0,2,3]){const p=[a,b,c,d][i],t=uv[i];verts.push(...p,...n,...t,mat)}}
function box(x0,y0,z0,x1,y1,z1,mat=1){
 quad([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1],[[x0,y0],[x1,y0],[x1,y1],[x0,y1]],mat);
 quad([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],[0,0,-1],[[x1,y0],[x0,y0],[x0,y1],[x1,y1]],mat);
 quad([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0],[[z0,y0],[z1,y0],[z1,y1],[z0,y1]],mat);
 quad([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[1,0,0],[[z1,y0],[z0,y0],[z0,y1],[z1,y1]],mat);
 quad([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],[0,1,0],[[x0,z1],[x1,z1],[x1,z0],[x0,z0]],mat);
}
return {verts,quad,box}}
function shader(gl,type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error('3D shader compilation failed: '+gl.getShaderInfoLog(s));return s}
function wallSegments(data){
 const N=data.size,segments=[];
 function add(x0,z0,x1,z1){segments.push([x0,z0,x1,z1])}
 for(let z=0;z<N;z++)for(let x=0;x<N;x++){
  const u=z*N+x;if(z===0&&x!==0)add(x,z,x+1,z);if(x===0)add(x,z,x,z+1);
  if(x===N-1||!(data.cells[u]&2))add(x+1,z,x+1,z+1);
  if(z===N-1){if(x!==N-1)add(x,z+1,x+1,z+1)}else if(!(data.cells[u]&4))add(x,z+1,x+1,z+1);
 }
 return segments;
}
function create(canvas,data){
 const gl=canvas.getContext('webgl',{antialias:false,alpha:true,powerPreference:'low-power'});if(!gl)throw new Error('WebGL unavailable');
 const program=gl.createProgram();gl.attachShader(program,shader(gl,gl.VERTEX_SHADER,VERT));gl.attachShader(program,shader(gl,gl.FRAGMENT_SHADER,FRAG));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('3D program link failed');gl.useProgram(program);
 const attrs=['aPosition','aNormal','aUV','aMaterial'].map(name=>gl.getAttribLocation(program,name));const U={};['uProjection','uView','uModel','uTexture','uCreatures','uDetails','uEye','uHedge','uSide','uFloor','uSky'].forEach(n=>U[n]=gl.getUniformLocation(program,n));
 const world=makeMesh(),N=data.size,t=.085,H=1.32,segments=wallSegments(data);
 for(const [x0,z0,x1,z1] of segments)world.box(x0-t,0,z0-t,x1+t,H,z1+t);
 // A landing beyond the single exit is visible but is not a second walkable map.
 world.box(-50,-.10,-50,50,0,50,0);
 const key=makeMesh();key.box(-.018,-.24,-.018,.018,.08,.018,2);key.box(0,-.18,-.018,.10,-.145,.018,2);key.box(0,-.24,-.018,.07,-.205,.018,2);
 // A gold heart-shaped bow is a 3D tube, independent from the maze wall mesh.
 const count=64,radius=.018;
 function heart(t){return [Math.pow(Math.sin(t),3)*.115,(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))*.008+.16]}
 for(let i=0;i<count;i++)for(let j=0;j<8;j++){
   const pts=[],normals=[];
   for(const [a,b] of [[i,j],[i+1,j],[i+1,j+1],[i,j+1]]){const t0=a/count*Math.PI*2,p=heart(t0),p2=heart(t0+.001),dx=p2[0]-p[0],dy=p2[1]-p[1],len=Math.hypot(dx,dy)||1,ang=b/8*Math.PI*2;const nx=dy/len*Math.cos(ang),ny=-dx/len*Math.cos(ang),nz=Math.sin(ang);pts.push([p[0]+nx*radius,p[1]+ny*radius,nz*radius]);normals.push([nx,ny,nz])}
   key.quad(...pts,normals[0],[[0,0],[1,0],[1,1],[0,1]],2);
 }
 function buffer(mesh){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh.verts),gl.STATIC_DRAW);return {buffer:b,count:mesh.verts.length/9}}
 const scene=buffer(world),gold=buffer(key);
 const wildlife=root.PixelWildlife.create(data);let wildlifeNow=null;
 const creatureMeshes=[];for(let i=0;i<4;i++){const m=makeMesh(),u=(i%2)*.5,v=Math.floor(i/2)*.5;m.quad([-.5,0,0],[.5,0,0],[.5,1,0],[-.5,1,0],[0,0,1],[[u,v+.5],[u+.5,v+.5],[u+.5,v],[u,v]],3);creatureMeshes.push(buffer(m))}
 const creatureTexture=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,creatureTexture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,0]));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);let creaturesReady=false;const creatureImage=new Image();creatureImage.onload=()=>{gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,creatureTexture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,creatureImage);creaturesReady=true};creatureImage.src='assets/pixel-wildlife.webp';

 const details=root.PixelArt.makeAtlas(),petMeshes=[];
 function detailUV(index){const u=index%8/8,v=Math.floor(index/8)/3;return [[u,v+1/3],[u+1/8,v+1/3],[u+1/8,v],[u,v]]}
 for(let index=0;index<16;index++){const m=makeMesh();m.quad([-.5,-.045,0],[.5,-.045,0],[.5,.955,0],[-.5,.955,0],[0,0,1],detailUV(index),4);petMeshes.push(buffer(m))}
 const flowerMesh=makeMesh(),flowerPlacements=root.PixelArt.scatter(segments,H,t);
 for(const f of flowerPlacements){const r=f.size/2,uv=detailUV(16+f.kind),x=f.x,y=f.y,z=f.z;
  if(f.top)flowerMesh.quad([x-r,y,z+r],[x+r,y,z+r],[x+r,y,z-r],[x-r,y,z-r],[0,1,0],uv,4);
  else if(f.horizontal)flowerMesh.quad([x-r,y-r,z],[x+r,y-r,z],[x+r,y+r,z],[x-r,y+r,z],[0,0,f.side],uv,4);
  else flowerMesh.quad([x,y-r,z-r],[x,y-r,z+r],[x,y+r,z+r],[x,y+r,z-r],[f.side,0,0],uv,4);
 }
 const blossoms=buffer(flowerMesh);gl.activeTexture(gl.TEXTURE2);const detailTexture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,detailTexture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,details);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);

 // Two hand-built 32px tiles: clustered foliage and separate grass blades.
 const atlas=document.createElement('canvas');atlas.width=64;atlas.height=32;const nc=atlas.getContext('2d');
 nc.imageSmoothingEnabled=false;let seed=8423;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 nc.fillStyle='#424242';nc.fillRect(0,0,32,32);
 const leafShape=[[2,0],[6,0],[6,1],[8,1],[8,3],[9,3],[9,6],[7,6],[7,8],[2,8],[2,7],[0,7],[0,3],[2,3]];
 for(let row=-1;row<5;row++)for(let col=-1;col<5;col++){
  const x=col*8+(row%2?4:0),y=row*8;nc.fillStyle=rand()>.5?'#8c8c8c':'#a0a0a0';nc.beginPath();leafShape.forEach(([a,b],i)=>i?nc.lineTo(x+a,y+b):nc.moveTo(x+a,y+b));nc.closePath();nc.fill();
  nc.fillStyle='#d4d4d4';nc.fillRect(x+3,y+1,3,2);nc.fillRect(x+1,y+3,2,2);nc.fillStyle='#666666';nc.fillRect(x+5,y+5,3,2);
 }
 nc.fillStyle='#a0a0a0';nc.fillRect(32,0,32,32);
 for(let i=0;i<42;i++){const x=32+Math.floor(rand()*30),y=Math.floor(rand()*31);nc.fillStyle=i%3?'#959595':'#b8b8b8';nc.fillRect(x,y,3,2)}
 for(const [x,y] of [[3,5],[17,3],[24,15],[8,22],[21,27]]){nc.fillStyle='#686868';nc.fillRect(32+x,y,1,3);nc.fillRect(31+x,y+1,3,1);nc.fillStyle='#c9c9c9';nc.fillRect(31+x,y,1,1)}
 gl.activeTexture(gl.TEXTURE0);const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.uniform1i(U.uTexture,0);gl.uniform1i(U.uCreatures,1);gl.uniform1i(U.uDetails,2);
 function drawMesh(mesh,model){gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buffer);let offset=0;for(let i=0;i<attrs.length;i++){const size=[3,3,2,1][i];gl.enableVertexAttribArray(attrs[i]);gl.vertexAttribPointer(attrs[i],size,gl.FLOAT,false,36,offset*4);offset+=size}gl.uniformMatrix4fv(U.uModel,false,model);gl.drawArrays(gl.TRIANGLES,0,mesh.count)}
 function render(camera,now,palette,reduced){
   const dt=wildlifeNow===null?0:Math.max(0,(now-wildlifeNow)/1000);wildlifeNow=now;const animals=camera.active&&!reduced?wildlife.advance(dt):wildlife.sample();

   const pixelRatio=Math.min(devicePixelRatio||1,1.0),w=Math.max(1,Math.round(canvas.clientWidth*pixelRatio)),h=Math.max(1,Math.round(canvas.clientHeight*pixelRatio));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}gl.viewport(0,0,w,h);
   const sky=[.66,.87,.98];gl.clearColor(...sky,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);
   const f=1/Math.tan(78*Math.PI/360),near=.04,far=40;const projection=new Float32Array([f/(w/h),0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0]);
   const sin=Math.sin(camera.yaw),cos=Math.cos(camera.yaw),eyeY=.61+camera.bob;const eye=[camera.x,eyeY,camera.z];
   const view=new Float32Array([cos,0,-sin,0,0,1,0,0,sin,0,cos,0,-cos*eye[0]-sin*eye[2],-eye[1],sin*eye[0]-cos*eye[2],1]);
   gl.uniformMatrix4fv(U.uProjection,false,projection);gl.uniformMatrix4fv(U.uView,false,view);gl.uniform3fv(U.uEye,eye);gl.uniform3fv(U.uHedge,hex(palette.hedge));gl.uniform3fv(U.uSide,hex(palette.side));gl.uniform3fv(U.uFloor,hex(palette.path));gl.uniform3fv(U.uSky,sky);drawMesh(scene,I());drawMesh(blossoms,I());
   const rot=reduced?0:now/1000,co=Math.cos(rot),si=Math.sin(rot),model=new Float32Array([co,0,-si,0,0,1,0,0,si,0,co,0,19.5,.52+(reduced?0:Math.sin(now/800)*.035),19.5,1]);drawMesh(gold,model);
   {gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
   function animal(kind,x,y,z,size,flip=1,pet=false){if(Math.hypot(x-camera.x,z-camera.z)>5.5)return;const co=Math.cos(camera.yaw),si=Math.sin(camera.yaw);drawMesh(pet?petMeshes[kind]:creatureMeshes[kind],new Float32Array([co*size*flip,0,si*size*flip,0,0,size,0,0,-si*size,0,co*size,0,x,y,z,1]));}
   for(const a of animals.walkers){const dx=a.to%20-a.from%20,dz=Math.floor(a.to/20)-Math.floor(a.from/20),right=dx*Math.cos(camera.yaw)+dz*Math.sin(camera.yaw);animal(a.kind*8+(reduced?0:a.frame),a.x,.002,a.z,.48,right<0?-1:1,true)}
   if(creaturesReady)for(const b of animals.birds)animal(reduced?2:b.kind,b.x,b.y,b.z,.28);gl.disable(gl.BLEND);}

 }
 return {render,resetWildlife:()=>{wildlife.reset();wildlifeNow=null},wallHeight:H,wallThickness:t*2,wallSegments:segments.length};
}
root.Garden3D={create,wallSegments};
})(window);

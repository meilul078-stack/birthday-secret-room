import * as T from './assets/three.module.js';

const waveGLSL=`
float swell(vec2 p,float t){return .055*sin(p.x*.73+p.y*.81+t*.72)+.035*sin(p.x*1.27-p.y*.49-t*.91)+.018*sin(p.y*2.3+p.x*.42+t*1.1);}
float ripple(vec2 p,float t){return swell(p,t)+.014*sin(p.x*5.7+p.y*3.3+t*1.3)+.009*sin(p.x*8.3-p.y*5.9-t*1.9)+.006*sin(p.x*13.7+p.y*9.1+t*2.1);}
`;
const waterVertex=`uniform float time;varying vec3 world;${waveGLSL}
void main(){vec3 p=position;vec4 w=modelMatrix*vec4(p,1.);w.y+=swell(w.xz,time);world=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const waterFragment=`precision highp float;uniform float time;varying vec3 world;${waveGLSL}
vec2 hash2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
float caustic(vec2 p){vec2 cell=floor(p),uv=fract(p);float first=8.,second=8.;for(int j=-1;j<=1;j++){for(int i=-1;i<=1;i++){vec2 g=vec2(float(i),float(j));vec2 o=hash2(cell+g);o=.5+.38*sin(time*.23+6.2831*o);vec2 r=g+o-uv;float d=dot(r,r);if(d<first){second=first;first=d;}else{second=min(second,d);}}}return 1.-smoothstep(.025,.16,second-first);}
void main(){
 vec2 p=world.xz;float e=.035;float h=ripple(p,time);
 vec3 n=normalize(vec3((h-ripple(p+vec2(e,0.),time))/e,1.,(h-ripple(p+vec2(0.,e),time))/e));
 vec3 v=normalize(cameraPosition-world);float distanceToEye=length(cameraPosition-world);
 float fresnel=.025+.975*pow(1.-max(dot(n,v),0.),5.);
 vec2 bottom=p+n.xz*1.35;vec2 warp=bottom*.64+vec2(sin(bottom.y*.91+time*.19),sin(bottom.x*.78-time*.17))*.32;
 float lightNet=caustic(warp);float fineNet=caustic(warp*1.77+7.2);
 float sandGrain=sin(bottom.x*2.1+sin(bottom.y*1.3))*.025+sin(bottom.y*3.7+bottom.x*.9)*.018;
 vec3 sand=vec3(.69,.77,.65)+sandGrain;
 float depth=clamp(distanceToEye*.014,0.,.78);
 vec3 under=mix(sand*vec3(.32,.78,.85),vec3(.025,.27,.38),depth);
 under+=vec3(.18,.23,.19)*(lightNet*.53+fineNet*.16)*(1.-depth);
 vec3 reflected=mix(vec3(.035,.25,.39),vec3(.12,.48,.63),clamp(n.z*.7+.25,0.,1.));
 vec3 color=mix(under,reflected,clamp(fresnel*.58,.03,.7));
 vec3 sun=normalize(vec3(-.02,.62,-.9));vec3 halfRay=normalize(v+sun);
 float spec=pow(max(dot(n,halfRay),0.),230.);float little=pow(max(dot(n,halfRay),0.),850.);
 color+=vec3(1.,.98,.85)*(spec*.95+little*1.8);
 float horizon=1.-exp(-distanceToEye*.0026);color=mix(color,vec3(.018,.22,.34),horizon);
 gl_FragColor=vec4(color,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;

function paperGeometry(){
 // Open hull, raised pointed ends, visible inner paper, and the central fold.
 const L=[-2.15,1.05,0],R=[2.15,1.05,0],F=[0,.48,.94],B=[0,.56,-.94];
 const LF=[-1.22,.02,.38],RF=[1.22,.02,.38],LB=[-1.22,.02,-.38],RB=[1.22,.02,-.38];
 const C=[0,.015,.38],CB=[0,.015,-.38],I=[0,.14,0],S=[0,1.58,-.025];
 const faces=[
  [L,F,LF,0],[F,C,LF,0],[F,R,RF,1],[F,RF,C,1],
  [L,LB,B,2],[B,LB,CB,2],[B,RB,R,3],[B,CB,RB,3],
  [L,I,F,4],[F,I,R,4],[L,B,I,5],[B,R,I,5],
  [[-.92,.15,0],S,[0,.18,.12],6],[S,[.92,.15,0],[0,.18,.12],7],
  [LF,RF,LB,2],[RF,RB,LB,2]
 ];
 const positions=[];const geometry=new T.BufferGeometry();
 faces.forEach((face,index)=>{positions.push(...face[0],...face[1],...face[2]);geometry.addGroup(index*3,3,face[3]);});
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.computeVertexNormals();
 const lines=new T.BufferGeometry().setFromPoints([L,F,F,R,R,B,B,L,L,LF,LF,RF,RF,R,F,C,B,CB,[-.92,.15,0],S,S,[.92,.15,0],S,[0,.18,.12]].map(p=>new T.Vector3(...p)));
 return {geometry,lines};
}

function shadowTexture(){
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=128;const c=canvas.getContext('2d');
 c.fillStyle='#174944';c.filter='blur(7px)';c.beginPath();c.moveTo(10,61);c.lineTo(88,14);c.lineTo(163,17);c.lineTo(244,62);c.lineTo(165,113);c.lineTo(82,111);c.closePath();c.fill();
 return new T.CanvasTexture(canvas);
}

export function mountPaperSea(root,reduced){
 const canvas=root.querySelector('canvas');let renderer;
 try{renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'});}catch{return()=>{};}
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.13;
 const scene=new T.Scene();renderer.setClearColor(0x000000,0);
 const camera=new T.PerspectiveCamera(44,1,.1,900);camera.position.set(0,3.8,13);camera.lookAt(0,1.9,-12);
 scene.add(new T.HemisphereLight('#ffffff','#b2d7d3',2.5));const sun=new T.DirectionalLight('#fffdf3',3.2);sun.position.set(-8,18,-22);scene.add(sun);const fill=new T.DirectionalLight('#ffffff',1.35);fill.position.set(2,7,16);scene.add(fill);
 const waterGeometry=new T.PlaneGeometry(1500,1500,180,180);waterGeometry.rotateX(-Math.PI/2);
 const waterMaterial=new T.ShaderMaterial({vertexShader:waterVertex,fragmentShader:waterFragment,uniforms:{time:{value:0}}});const water=new T.Mesh(waterGeometry,waterMaterial);scene.add(water);
 const paper=paperGeometry(),colors=['#eaf0f1','#f5f6f4','#d9e4e7','#edf1ef','#ffffff','#fafbf8','#fdfdfa','#e5e9e8'];
 const materials=colors.map(color=>new T.MeshStandardMaterial({color,roughness:.87,metalness:0,side:T.DoubleSide}));
 const edgeMaterial=new T.LineBasicMaterial({color:'#798d94',transparent:true,opacity:.2});
 const shadowMap=shadowTexture(),shadowGeometry=new T.PlaneGeometry(4.6,2.5);shadowGeometry.rotateX(-Math.PI/2);
 const shadowMaterial=new T.MeshBasicMaterial({map:shadowMap,transparent:true,opacity:.24,depthWrite:false,depthTest:false});
 const world=root.querySelector('.river-world'),viewport=root.querySelector('.river-viewport');
 const boats=new Map(),ray=new T.Raycaster(),surface=new T.Plane(new T.Vector3(0,1,0),0),hit=new T.Vector3();let visible=[],frame=0,scheduled=0,alive=true,last=0,w=0,h=0;
 function make(id){const group=new T.Group();group.add(new T.Mesh(paper.geometry,materials));group.add(new T.LineSegments(paper.lines,edgeMaterial));scene.add(group);const shadow=new T.Mesh(shadowGeometry,shadowMaterial);shadow.renderOrder=1;scene.add(shadow);const seed=[...id].reduce((s,c)=>s+c.charCodeAt(0),0);const boat={group,shadow,seed};boats.set(id,boat);return boat;}
 function sync(){
  scheduled=0;if(!alive)return;visible=[];const present=new Set();
  world.querySelectorAll('.river-boat').forEach(button=>{
   const id=button.dataset.note;present.add(id);let boat=boats.get(id);const r=button.getBoundingClientRect();
   if(r.right< -160||r.left>w+160||button.classList.contains('awaiting-launch')){if(boat){boat.group.visible=false;boat.shadow.visible=false;}return;}
   if(!boat)boat=make(id);ray.setFromCamera(new T.Vector2((r.left+r.width/2)/w*2-1,1-(r.top+r.height*.74)/h*2),camera);
   if(!ray.ray.intersectPlane(surface,hit)||hit.distanceTo(camera.position)>400){boat.group.visible=false;boat.shadow.visible=false;return;}
   const scale=r.width*(2*hit.distanceTo(camera.position)*Math.tan(T.MathUtils.degToRad(22))/h)/4.4;
   boat.x=hit.x;boat.z=hit.z;boat.scale=scale;boat.group.scale.setScalar(scale);boat.shadow.scale.set(scale,scale,scale);boat.group.visible=true;boat.shadow.visible=true;visible.push(boat);
  });
  for(const [id,boat]of boats){if(!present.has(id)){scene.remove(boat.group,boat.shadow);boats.delete(id);}}
  if(reduced)draw(0);
 }
 function requestSync(){if(!scheduled)scheduled=requestAnimationFrame(sync);}
 function resize(){w=innerWidth;h=innerHeight;renderer.setPixelRatio(Math.min(devicePixelRatio,1.2,1600/w));renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();camera.updateMatrixWorld();sync();}
 function wave(x,z,t){return .055*Math.sin(x*.73+z*.81+t*.72)+.035*Math.sin(x*1.27-z*.49-t*.91)+.018*Math.sin(z*2.3+x*.42+t*1.1);}
 function draw(now){
  if(!alive)return;if(!reduced&&now-last<33){frame=requestAnimationFrame(draw);return;}last=now;
  const time=reduced?0:now*.001;waterMaterial.uniforms.time.value=time;
  for(const boat of visible){
   const phase=boat.seed*.17,x=boat.x+(reduced?0:Math.sin(time*.37+phase)*.12*boat.scale),z=boat.z+(reduced?0:Math.cos(time*.29+phase)*.15*boat.scale);
   const y=wave(x,z,time);boat.group.position.set(x,y+.025,z);
   const sx=(wave(x+.2,z,time)-y)/.2,sz=(wave(x,z+.2,time)-y)/.2;
   boat.group.rotation.set(reduced?0:sz*.7+Math.sin(time*.61+phase)*.025,Math.PI*.04+(boat.seed%13-6)*.022+(reduced?0:Math.sin(time*.34+phase)*.045),reduced?0:-sx*.7+Math.cos(time*.52+phase)*.03);
   boat.shadow.position.set(x+.2*boat.scale,-.12,z+.7*boat.scale);boat.shadow.rotation.y=boat.group.rotation.y;
  }
  renderer.render(scene,camera);if(!reduced)frame=requestAnimationFrame(draw);
 }
 function visibility(){cancelAnimationFrame(frame);if(!document.hidden)frame=requestAnimationFrame(draw);}
 function lost(e){e.preventDefault();cancelAnimationFrame(frame);root.classList.remove('sea-ready');}
 function restored(){resize();root.classList.add('sea-ready');visibility();}
 const observer=new MutationObserver(requestSync);observer.observe(world,{childList:true,subtree:true,attributes:true,attributeFilter:['class','style']});
 viewport.addEventListener('scroll',requestSync,{passive:true});window.addEventListener('resize',resize);document.addEventListener('visibilitychange',visibility);canvas.addEventListener('webglcontextlost',lost);canvas.addEventListener('webglcontextrestored',restored);
 resize();root.classList.add('sea-ready');if(!reduced)frame=requestAnimationFrame(draw);
 return()=>{alive=false;cancelAnimationFrame(frame);cancelAnimationFrame(scheduled);observer.disconnect();viewport.removeEventListener('scroll',requestSync);window.removeEventListener('resize',resize);document.removeEventListener('visibilitychange',visibility);canvas.removeEventListener('webglcontextlost',lost);canvas.removeEventListener('webglcontextrestored',restored);waterGeometry.dispose();waterMaterial.dispose();paper.geometry.dispose();paper.lines.dispose();materials.forEach(m=>m.dispose());edgeMaterial.dispose();shadowMap.dispose();shadowGeometry.dispose();shadowMaterial.dispose();renderer.dispose();renderer.forceContextLoss();};
}

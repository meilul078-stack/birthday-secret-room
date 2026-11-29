import * as T from './assets/three.module.js';

// One scissored renderer supplies real glass, porcelain and snow for visible records.
export function mountCrystalRenderer(scroller,groups,reduced){
 const canvas=document.createElement('canvas');canvas.className='crystal-webgl';canvas.setAttribute('aria-hidden','true');
 let renderer;try{renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.35));renderer.setClearColor(0x000000,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1/1.21,.1,30);camera.position.set(0,.08,4.35);camera.lookAt(0,-.16,0);
 scene.add(new T.HemisphereLight(0xeaf6ff,0x435253,1.3));const key=new T.DirectionalLight(0xfffaf2,2.5);key.position.set(-3,4,5);scene.add(key);const fill=new T.DirectionalLight(0xdaefff,.9);fill.position.set(3,1,3);scene.add(fill);
 const room=new T.Scene();room.background=new T.Color(0x17222a);
 function panel(x,y,z,w,h,color,intensity){const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(intensity),side:T.DoubleSide}));mesh.position.set(x,y,z);mesh.lookAt(0,0,0);room.add(mesh);}
 panel(-3,2,3,1.2,4,0xf8ffff,4);panel(3,3,2,2.7,1.7,0xd2e4ff,2.5);panel(0,5,0,4,3,0xfdfbf5,3);panel(-1,-2,3,3,.4,0xa0b7bb,.9);
 const pmrem=new T.PMREMGenerator(renderer),environment=pmrem.fromScene(room,.025);scene.environment=environment.texture;
 room.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
 const ballGeometry=new T.SphereGeometry(1,64,48),innerGeometry=new T.SphereGeometry(.992,64,48);
 const profile=[[0,-1.32],[.68,-1.32],[.76,-1.30],[.80,-1.27],[.815,-1.23],[.81,-1.19],[.78,-1.16],[.755,-.87],[.75,-.83],[.73,-.79],[.70,-.775],[0,-.775]].map(([x,y])=>new T.Vector2(x,y));
 const baseGeometry=new T.LatheGeometry(profile,80),rimGeometry=new T.TorusGeometry(.71,.022,12,80),footGeometry=new T.TorusGeometry(.78,.029,12,80);
 const porcelain=new T.MeshStandardMaterial({color:0xe8ecea,roughness:.26,metalness:.035,envMapIntensity:.7});
 const rimMaterial=new T.MeshStandardMaterial({color:0xe7efed,roughness:.18,metalness:.1,envMapIntensity:1});
 const glass=new T.MeshPhysicalMaterial({color:0xf4fdff,metalness:0,roughness:.045,transparent:true,opacity:.07,envMapIntensity:1.2,clearcoat:1,clearcoatRoughness:.035,depthWrite:false});
 const reflections=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:`varying vec3 n;varying vec3 vn;varying vec3 vp;void main(){n=normal;vn=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);vp=-p.xyz;gl_Position=projectionMatrix*p;}`,fragmentShader:`varying vec3 n;varying vec3 vn;varying vec3 vp;void main(){vec3 face=normalize(n);float edge=pow(1.-max(0.,dot(normalize(vn),normalize(vp))),2.8);float a=exp(-pow((face.x+.60)/.11,2.)-pow((face.y-.42)/.53,2.))*smoothstep(.15,.5,face.z);float b=exp(-pow((face.x-.65)/.08,2.)-pow((face.y-.36)/.37,2.))*smoothstep(.12,.5,face.z);gl_FragColor=vec4(mix(vec3(.64,.79,.86),vec3(.96,.99,1.),min(1.,a+b)),edge*.30+a*.26+b*.19);}`});
 const textures=new Map(),textureLoader=new T.TextureLoader(),items=[];let alive=true,frame=0,clock=0,last=0,previous=0,needsPaint=true;
 function texture(src){if(!textures.has(src)){const t=textureLoader.load(src,()=>{if(!alive){t.dispose();return;}needsPaint=true;wake();});t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());textures.set(src,t);}return textures.get(src);}
 const vertex=`varying vec3 local;void main(){local=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
 const fragment=`uniform sampler2D picture;varying vec3 local;void main(){vec2 uv=local.xy*.455+.5;vec4 art=texture2D(picture,uv);float curve=.91+.09*sqrt(max(0.,1.-dot(local.xy,local.xy)));gl_FragColor=vec4(art.rgb*curve,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`;
 const snowMaterial=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{scale:{value:1}},vertexShader:`attribute float size;attribute float alpha;varying float opacity;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(size*95./-p.z,1.,5.);opacity=alpha;}`,fragmentShader:`varying float opacity;void main(){float d=length(gl_PointCoord-.5);float a=(1.-smoothstep(.2,.5,d))*opacity;if(a<.02)discard;gl_FragColor=vec4(.96,.985,1.,a);}`});
 for(const [i,article]of [...scroller.querySelectorAll('.crystal-record')].entries()){
  const group=new T.Group(),art=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms:{picture:{value:texture(groups[i].images[0].src)}},side:T.BackSide});
  const inside=new T.Mesh(innerGeometry,art);inside.renderOrder=0;group.add(inside);
  const body=new T.Mesh(baseGeometry,porcelain);group.add(body);const rim=new T.Mesh(rimGeometry,rimMaterial);rim.rotation.x=Math.PI/2;rim.position.y=-.777;group.add(rim);const foot=new T.Mesh(footGeometry,rimMaterial);foot.rotation.x=Math.PI/2;foot.position.y=-1.235;group.add(foot);
  const count=330,positions=new Float32Array(count*3),sizes=new Float32Array(count),alphas=new Float32Array(count),seeds=[];
  for(let n=0;n<count;n++){const x=Math.sin(n*26.31+i)*.92,z=Math.cos(n*18.73+i)*Math.sqrt(Math.max(0,.9*.9-x*x))*.94,limit=Math.sqrt(Math.max(.02,.94*.94-x*x-z*z)),phase=(n*.618034+i*.13)%1;seeds.push({x,z,limit,phase,speed:.055+(n%13)*.007});positions.set([x,(phase*2-1)*limit,z],n*3);sizes[n]=.065+(n%7)*.012;alphas[n]=.35+(n%9)*.065;}
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(positions,3));geometry.setAttribute('size',new T.BufferAttribute(sizes,1));geometry.setAttribute('alpha',new T.BufferAttribute(alphas,1));const flakes=new T.Points(geometry,snowMaterial);flakes.renderOrder=1;group.add(flakes);
  const shell=new T.Mesh(ballGeometry,glass);shell.renderOrder=3;group.add(shell);const shine=new T.Mesh(ballGeometry,reflections);shine.scale.setScalar(1.001);shine.renderOrder=4;group.add(shine);scene.add(group);group.visible=false;items.push({article,box:article.querySelector('.snow-globe'),group,art,geometry,positions,seeds});
 }
 function paint(now){
  frame=0;if(!alive||document.hidden)return;if(now-last<33&&!needsPaint){frame=requestAnimationFrame(paint);return;}
  if(previous)clock+=Math.min(now-previous,90)/1000;previous=now;last=now;needsPaint=false;
  const width=scroller.clientWidth,height=innerHeight;if(canvas.width!==Math.round(width*renderer.getPixelRatio())||canvas.height!==Math.round(height*renderer.getPixelRatio()))renderer.setSize(width,height,false);
  renderer.setScissorTest(false);renderer.setViewport(0,0,width,height);renderer.clear();renderer.setScissorTest(true);let showing=0;
  for(const item of items){const r=item.box.getBoundingClientRect();if(r.bottom<0||r.top>height||r.width<1)continue;showing++;
   const {group,positions,seeds,geometry}=item;if(!reduced)for(let n=0;n<seeds.length;n++){const s=seeds[n],phase=(s.phase+clock*s.speed) % 1;positions[n*3]=s.x+Math.sin(clock*.45+n)*.012;positions[n*3+1]=(1-phase*2)*s.limit;}geometry.attributes.position.needsUpdate=true;
   const d=(r.top+r.height/2-height/2)/height;group.rotation.y=reduced?0:Math.max(-.13,Math.min(.13,-d*.15));group.rotation.z=reduced?0:Math.max(-.025,Math.min(.025,d*.025));group.visible=true;
   camera.aspect=r.width/r.height;camera.updateProjectionMatrix();renderer.setViewport(r.left,height-r.bottom,r.width,r.height);renderer.setScissor(Math.max(0,r.left),Math.max(0,height-r.bottom),Math.min(r.right,width)-Math.max(0,r.left),Math.min(r.bottom,height)-Math.max(0,r.top));renderer.render(scene,camera);group.visible=false;
  }
  if(showing&&!reduced)frame=requestAnimationFrame(paint);
 }
 function wake(){needsPaint=true;if(alive&&!document.hidden&&!frame)frame=requestAnimationFrame(paint);}
 const changed=event=>{const input=event.target.closest('[data-crystal-switch]');if(!input)return;const i=Number(input.dataset.crystalSwitch);items[i].art.uniforms.picture.value=texture(groups[i].images[Number(input.value)].src);wake();};
 const visible=()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;previous=0;}else wake();};
 const lost=event=>{event.preventDefault();dispose();};
 function dispose(){if(!alive)return;alive=false;cancelAnimationFrame(frame);scroller.classList.remove('has-crystal-3d');scroller.removeEventListener('scroll',wake);scroller.removeEventListener('input',changed);window.removeEventListener('resize',wake);document.removeEventListener('visibilitychange',visible);canvas.removeEventListener('webglcontextlost',lost);for(const item of items){item.geometry.dispose();item.art.dispose();}for(const t of textures.values())t.dispose();for(const g of [ballGeometry,innerGeometry,baseGeometry,rimGeometry,footGeometry])g.dispose();for(const m of [porcelain,rimMaterial,glass,reflections,snowMaterial])m.dispose();environment.dispose();pmrem.dispose();renderer.dispose();renderer.forceContextLoss();canvas.remove();}
 scroller.append(canvas);scroller.classList.add('has-crystal-3d');scroller.addEventListener('scroll',wake,{passive:true});scroller.addEventListener('input',changed);window.addEventListener('resize',wake);document.addEventListener('visibilitychange',visible);canvas.addEventListener('webglcontextlost',lost);wake();return dispose;
 }catch{/* Keep the native glass/snow view usable on a limited graphics device. */renderer?.dispose();renderer?.forceContextLoss();canvas.remove();scroller.classList.remove('has-crystal-3d');return()=>{};}
}

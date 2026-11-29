export const names=['生日蛋糕','心动小人','星球小人','紫色烟花','拍照小人'];
export const descriptions=['每一颗星屑，都是一个小小的愿望。','把小小的心动，捧成漫天星光。','你的小小宇宙，正在闪闪发亮。','让所有值得庆祝的瞬间，尽情绽放。','把这一刻的喜欢，留在镜头里。'];
const white=[.94,.95,1],yellow=[1,.72,.19];
export function cake(count){
  const p=[],c=[]; const add=(x,y,z,color=white)=>{p.push(x,y,z);c.push(...color)};
  const cylinder=(radius,base,height,n)=>{for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2;const cap=Math.random()<.28;const r=cap?Math.sqrt(Math.random())*radius:radius;add(Math.cos(a)*r,cap?base+height:base+Math.random()*height,Math.sin(a)*r)}};
  cylinder(2.25,-1.35,.18,Math.floor(count*.1));
  cylinder(1.95,-1.13,1.05,Math.floor(count*.31));
  cylinder(1.45,-.04,.9,Math.floor(count*.25));
  for(const [r,y]of [[1.96,-1.05],[1.96,-.16],[1.46,.78],[1.46,.05]]){for(let i=0;i<count*.035;i++){const a=Math.random()*Math.PI*2;const rr=r+.032*Math.sin(a*32);add(rr*Math.cos(a),y+.025*Math.sin(a*32),rr*Math.sin(a))}}
  // Raised frosting rosettes on each tier.
  for(let i=0;i<count*.055;i++){const a=Math.random()*Math.PI*2;const tier=Math.random()>.5;const r=tier?1.73:1.28;const y=tier?-.03:.87;const k=Math.floor(a/Math.PI/2*22);const theta=k/22*Math.PI*2;const u=Math.random()*Math.PI*2;const v=Math.random()*Math.PI;add(r*Math.cos(theta)+.10*Math.cos(u)*Math.sin(v),y+.09*Math.cos(v),r*Math.sin(theta)+.10*Math.sin(u)*Math.sin(v))}
  for(const [x,z]of [[-.65,0],[0,-.25],[.65,0]]){for(let i=0;i<count*.022;i++){const a=Math.random()*Math.PI*2;add(x+.053*Math.cos(a),.92+Math.random()*.59,z+.053*Math.sin(a))}for(let i=0;i<count*.024;i++){const t=Math.random();const a=Math.random()*Math.PI*2;const r=.105*Math.sin(Math.PI*t)*(1-t*.6)*Math.sqrt(Math.random());add(x+r*Math.cos(a),1.55+t*.39,z+r*Math.sin(a),yellow)}}
  // Normalize to fixed count without changing the ratio of flames.
  return resample(p,c,count);
}
export function resample(p,c,n){const out=new Float32Array(n*3),colors=new Float32Array(n*3),len=p.length/3;for(let i=0;i<n;i++){const k=Math.floor(i/n*len)*3;out.set(p.slice(k,k+3),i*3);colors.set(c.slice(k,k+3),i*3)}return {positions:out,colors}}
async function imageParticles(src,regions,count){const image=new Image();image.src=src;await image.decode();const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0);const data=ctx.getImageData(0,0,canvas.width,canvas.height).data;
return regions.map(([x0,y0,x1,y1])=>{const pixels=[];for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const k=(y*canvas.width+x)*4;if(data[k]>105&&data[k+1]>105&&data[k+2]>105&&data[k+3]>105)pixels.push([x,y])}if(!pixels.length)throw new Error('参考图没有可用的轮廓');const p=new Float32Array(count*3),c=new Float32Array(count*3);for(let i=0;i<count;i++){const [x,y]=pixels[Math.floor(Math.random()*pixels.length)];p[i*3]=(x-(x0+x1)/2)/(y1-y0)*4.65+(Math.random()-.5)*.009;p[i*3+1]=((y0+y1)/2-y)/(y1-y0)*4.65;p[i*3+2]=(Math.random()-.5)*.13;c.set(white,i*3)}return {positions:p,colors:c}})}
export function characters(count){return imageParticles('./assets/characters.png',[[80,28,266,217],[60,260,266,452]],count)}
export async function photographer(count){const [shape]=await imageParticles('./assets/photographer.png',[[412,1196,1191,2026]],count);return shape}
export function fireworks(count){const p=new Float32Array(count*3),c=new Float32Array(count*3),meta=new Float32Array(count*3);const centers=[[-.8,.5,0],[1.3,1,-.7],[.5,-.9,.7]];for(let i=0;i<count;i++){const j=i%3;const strand=Math.floor(i/3)%110;const a=strand*2.39996+j;const cos=1-2*(strand+.5)/110;const sin=Math.sqrt(1-cos*cos);const r=.18+Math.random()*2.1;const k=i*3;const v=[Math.cos(a)*sin,cos,Math.sin(a)*sin];p.set(centers[j].map((x,d)=>x+v[d]*r),k);meta.set([j,r/2.28,Math.random()],k);const brightness=.55+Math.random()*.45;c.set([.65*brightness,.3*brightness,1*brightness],k)}return {positions:p,colors:c,meta}}

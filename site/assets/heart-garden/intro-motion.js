/* Only local opening-screen pixels animate; gameplay and its controls retain ownership. */
(function(root){'use strict';
const W=1570,H=1001,starRects=[[376,450,174,153,464,537],[974,350,131,120,1030,405],[1037,577,150,111,1119,638]],eyeRects=[[730,486,61,55],[807,452,58,56]];
function pose(ms,reduced=false){const phase=((ms%4600)+4600)%4600;return {closed:!reduced&&phase>=1700&&phase<1870,stars:starRects.map((_,i)=>{const t=ms/1000,p=i*1.87;return {x:reduced?0:Math.sin(t*1.35+p)*2,y:reduced?0:Math.sin(t*1.12+p)*3,angle:reduced?0:Math.sin(t*1.5+p)*Math.PI/45,brightness:reduced?1:.72+.46*(.5+.5*Math.sin(t*2.05+p))}})}}
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function patch(image,rect,feather){const [x,y,w,h]=rect,c=canvas(w,h),g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(image,x/W*image.naturalWidth,y/H*image.naturalHeight,w/W*image.naturalWidth,h/H*image.naturalHeight,0,0,w,h);if(feather){g.globalCompositeOperation='destination-in';for(const vertical of [false,true]){const n=vertical?h:w,grad=g.createLinearGradient(0,0,vertical?0:w,vertical?h:0);grad.addColorStop(0,'transparent');grad.addColorStop(feather/n,'#000');grad.addColorStop(1-feather/n,'#000');grad.addColorStop(1,'transparent');g.fillStyle=grad;g.fillRect(0,0,w,h)}}return c}
function prepare(base,alternate){const stars=starRects.map(rect=>{const raw=patch(base,rect,0),g=raw.getContext('2d'),pixels=g.getImageData(0,0,raw.width,raw.height);const width=raw.width,height=raw.height,mask=new Uint8Array(width*height),outside=new Uint8Array(width*height),queue=[];
for(let n=0;n<mask.length;n++){const i=n*4,p=pixels.data;mask[n]=p[i]>=p[i+1]*.9&&p[i]>p[i+2]*1.2?1:0}
function flood(n){if(n<0||n>=mask.length||mask[n]||outside[n])return;outside[n]=1;queue.push(n)}
for(let x=0;x<width;x++){flood(x);flood((height-1)*width+x)}for(let y=0;y<height;y++){flood(y*width);flood(y*width+width-1)}
for(let head=0;head<queue.length;head++){const n=queue[head],x=n%width;if(x)flood(n-1);if(x<width-1)flood(n+1);flood(n-width);flood(n+width)}
// Keep white highlights enclosed by the gold outline; only the exterior sky/clouds become transparent.
for(let n=0;n<mask.length;n++)if(!mask[n]&&outside[n])pixels.data[n*4+3]=0;
const tones=[];for(let k=0;k<9;k++){const c=canvas(raw.width,raw.height),ctx=c.getContext('2d'),out=ctx.createImageData(raw.width,raw.height),gain=.72+k*.0575;for(let i=0;i<pixels.data.length;i+=4){for(let ch=0;ch<3;ch++)out.data[i+ch]=Math.min(255,Math.round(pixels.data[i+ch]*gain));out.data[i+3]=pixels.data[i+3]}ctx.putImageData(out,0,0);tones.push(c)}return {rect,tones,back:patch(alternate,rect,10)}});return {stars,eyes:eyeRects.map(rect=>({rect,image:patch(alternate,rect,2)}))}}
function draw(c,assets,ms,reduced=false){const g=c.getContext('2d');g.clearRect(0,0,W,H);if(reduced){c.dataset.eyes='open';c.dataset.starLight='1,1,1';return;}const p=pose(ms);g.imageSmoothingEnabled=false;for(const s of assets.stars)g.drawImage(s.back,s.rect[0],s.rect[1]);for(let i=0;i<3;i++){const s=assets.stars[i],v=p.stars[i],[x,y,,,cx,cy]=s.rect,frame=Math.max(0,Math.min(8,Math.round((v.brightness-.72)/.0575)));g.save();g.translate(Math.round(cx+v.x),Math.round(cy+v.y));g.rotate(v.angle);g.drawImage(s.tones[frame],x-cx,y-cy);g.restore()}if(p.closed)for(const e of assets.eyes)g.drawImage(e.image,e.rect[0],e.rect[1]);c.dataset.eyes=p.closed?'closed':'open';c.dataset.starLight=p.stars.map(s=>s.brightness.toFixed(2)).join(',')}
function loaded(image){return new Promise((resolve,reject)=>{if(image.complete&&image.naturalWidth)return resolve();image.addEventListener('load',resolve,{once:true});image.addEventListener('error',reject,{once:true})})}
function mount(c,base){const alternate=new Image(),media=matchMedia('(prefers-reduced-motion: reduce)');let assets=null,raf=0,clock=0,last=0,paintAt=0;
 function stop(){if(raf)cancelAnimationFrame(raf);raf=0;last=0}
 function enabled(){return !document.hidden&&!document.body.classList.contains('game-started')&&!media.matches}
 function tick(now){if(!enabled()){sync();return}if(last)clock+=Math.min(100,now-last);last=now;if(now-paintAt>=1000/24){draw(c,assets,clock);paintAt=now}raf=requestAnimationFrame(tick)}
 function sync(){stop();if(!assets)return;if(media.matches){draw(c,assets,0,true);c.dataset.animationState='static';return}if(enabled()){c.dataset.animationState='running';raf=requestAnimationFrame(tick)}else c.dataset.animationState='paused'}
 alternate.src='assets/intro-blink-clean.webp';Promise.all([loaded(base),loaded(alternate)]).then(()=>{assets=prepare(base,alternate);c.dataset.ready='true';sync()}).catch(()=>{c.dataset.animationState='unavailable'});
 new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']});document.addEventListener('visibilitychange',sync);media.addEventListener('change',sync);window.addEventListener('pagehide',stop);
 return {stop};}
root.IntroMotion={pose,prepare,draw,mount,starRects,eyeRects};
if(typeof document!=='undefined'){const c=document.getElementById('intro-motion'),base=document.querySelector('.handheld-skin');if(c&&base)mount(c,base)}
})(window);

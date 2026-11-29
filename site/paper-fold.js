// The same final folded geometry is used in the river, archive, and launch.
export function boatArt(){return `<svg viewBox="0 0 240 160" aria-hidden="true" focusable="false"><path fill="#eef3f3" d="m12 42 102 27 114-21-128 64Z"/><path fill="#fffefa" d="m12 42 88 70 14-43Z"/><path fill="#f7f8f5" d="m114 69 114-21-128 64Z"/><path fill="#fffefa" d="m114 20-33 71 35 8Z"/><path fill="#dce4e7" d="m114 20 2 79 42-9Z"/><path fill="#e1e9eb" d="m12 42 88 70 19 28-66-7Z"/><path fill="#f2f3f0" d="m100 112 128-64-45 83-64 9Z"/><path fill="none" stroke="#82959b" stroke-opacity=".25" stroke-width=".7" d="m12 42 88 70 128-64M114 20l2 79m-16 13 19 28"/></svg>`;}

// Eight paper panels share vertices through each crease. Interpolating these
// panels shows the folds closing, opening into a diamond, and pulling apart.
const mesh=(a,b,c,d,e,f,g,h)=>[a,b,c,d,e,f,g,h];
const stages=[
 {label:'把想说的话，留在这张信纸上',faces:mesh([[40,25],[160,25],[160,105]],[[40,25],[160,105],[40,105]],[[160,25],[280,25],[160,105]],[[280,25],[280,105],[160,105]],[[40,105],[160,105],[40,185]],[[160,105],[160,185],[40,185]],[[160,105],[280,105],[280,185]],[[160,105],[280,185],[160,185]])},
 {label:'先把信纸对折',faces:mesh([[40,105],[160,105],[160,185]],[[40,105],[160,185],[40,185]],[[160,105],[280,105],[160,185]],[[280,105],[280,185],[160,185]],[[40,105],[160,105],[40,185]],[[160,105],[160,185],[40,185]],[[160,105],[280,105],[280,185]],[[160,105],[280,185],[160,185]])},
 {label:'两个角，沿中线折下来',faces:mesh([[160,47],[160,153],[54,153]],[[160,47],[54,153],[107,100]],[[160,47],[266,153],[160,153]],[[160,47],[213,100],[266,153]],[[40,153],[160,153],[40,185]],[[160,153],[160,185],[40,185]],[[160,153],[280,153],[280,185]],[[160,153],[280,185],[160,185]])},
 {label:'把下沿向上翻起',faces:mesh([[160,47],[160,153],[54,153]],[[160,47],[54,153],[107,100]],[[160,47],[266,153],[160,153]],[[160,47],[213,100],[266,153]],[[40,153],[160,153],[54,126]],[[160,153],[160,126],[54,126]],[[160,153],[280,153],[266,126]],[[160,153],[266,126],[160,126]])},
 {label:'撑开纸帽，轻轻压成菱形',faces:mesh([[160,30],[160,110],[80,110]],[[160,30],[80,110],[120,70]],[[160,30],[240,110],[160,110]],[[160,30],[200,70],[240,110]],[[80,110],[160,110],[160,190]],[[160,110],[160,190],[120,150]],[[160,110],[240,110],[160,190]],[[160,110],[160,190],[200,150]])},
 {label:'再把下面的角向上对折',faces:mesh([[160,30],[160,110],[80,110]],[[160,30],[80,110],[120,70]],[[160,30],[240,110],[160,110]],[[160,30],[200,70],[240,110]],[[80,110],[160,110],[160,30]],[[160,110],[160,30],[120,70]],[[160,110],[240,110],[160,30]],[[160,110],[160,30],[200,70]])},
 {label:'再次撑开，握住左右两个角',faces:mesh([[160,35],[160,110],[85,110]],[[160,35],[85,110],[122,72]],[[160,35],[235,110],[160,110]],[[160,35],[197,72],[235,110]],[[85,110],[160,110],[160,185]],[[160,110],[160,185],[122,148]],[[160,110],[235,110],[160,185]],[[160,110],[160,185],[197,148]])},
 {label:'轻轻拉开，迎接一只纸船',faces:mesh([[52,57],[154,84],[140,127]],[[154,84],[268,63],[140,127]],[[154,35],[121,106],[156,114]],[[154,35],[156,114],[198,105]],[[52,57],[140,127],[93,148]],[[140,127],[159,155],[93,148]],[[140,127],[268,63],[223,146]],[[140,127],[223,146],[159,155]])}
];

export function foldLetter(container,body,{signal,reduced=false}={}){
 return new Promise(resolve=>{
  container.innerHTML=`<div class="fold-scene"><svg viewBox="0 0 320 220" role="img" aria-label="信纸依次对折、折角、撑开，成为纸船"><g class="fold-panels">${stages[0].faces.map((_,i)=>`<polygon fill="${['#fffefa','#f4f4ef','#fdfdf8','#e6eeeb','#f8faf5','#e2eae7','#f3f6f0','#d9e4df'][i]}" stroke="#adbbb3" stroke-width=".65"/>`).join('')}</g><foreignObject x="64" y="45" width="190" height="120"><p xmlns="http://www.w3.org/1999/xhtml" class="fold-letter-ink"></p></foreignObject></svg></div><p class="fold-caption" role="status"></p><button type="button" class="fold-skip">直接放入水面</button>`;
  const polygons=[...container.querySelectorAll('polygon')],ink=container.querySelector('foreignObject'),caption=container.querySelector('.fold-caption');
  container.querySelector('.fold-letter-ink').textContent=body;
  let frame,start,done=false;
  const finish=()=>{if(done)return;done=true;cancelAnimationFrame(frame);signal?.removeEventListener('abort',finish);resolve();};
  container.querySelector('.fold-skip').addEventListener('click',finish,{once:true});
  signal?.addEventListener('abort',finish,{once:true});
  if(signal?.aborted){finish();return;}
  const step=reduced?60:820;
  function draw(now){
   if(!start)start=now;
   const t=(now-start)/step,part=Math.min(stages.length-1,Math.floor(t)),prev=stages[Math.max(0,part-1)],next=stages[part];
   const f=part===0?0:Math.min(1,(t-part)/.78),ease=f*f*(3-2*f);
   polygons.forEach((p,i)=>p.setAttribute('points',next.faces[i].map((point,j)=>point.map((v,k)=>prev.faces[i][j][k]+(v-prev.faces[i][j][k])*ease).join(',')).join(' ')));
   ink.style.opacity=part===0?'1':'0';caption.textContent=next.label;
   container.dataset.foldStep=String(part);
   if(t>=stages.length){finish();return;}
   frame=requestAnimationFrame(draw);
  }
  frame=requestAnimationFrame(draw);
 });
}

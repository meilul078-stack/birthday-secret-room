// Keep the original recording and one media element across bounded route retries.
export function createReliableAudio(audio,source,onState=()=>{}){
 const controller=new AbortController(),signal=controller.signal;
 const primary=new URL(source,document.baseURI).href;
 const secondary=source.startsWith('assets/')?new URL(source,location.hostname==='global.cfmcomjq.com'?'https://cfmcomjq.com/':'https://global.cfmcomjq.com/').href:null;
 let alive=true,wanted=false,alternate=false,state='idle',timer=0,visit=0,resumeAt=0;
 const emit=next=>{if(!alive)return;state=next;onState(next);};
 const clear=()=>{clearTimeout(timer);timer=0;};
 const arm=()=>{if(!timer)timer=setTimeout(()=>{timer=0;fail();},12000);};
 function rejected(error,active){
  if(!alive||!wanted||active!==visit)return;
  if(error?.name==='NotAllowedError'){clear();wanted=false;audio.pause();emit('blocked');}
  else fail();
 }
 function requestPlay(){const active=visit;try{Promise.resolve(audio.play()).catch(error=>rejected(error,active));}catch(error){rejected(error,active);}}
 function attempt(){
  clear();visit++;audio.pause();audio.src=alternate?secondary:primary;audio.preload='none';audio.load();
  emit(alternate?'switching':'loading');arm();requestPlay();
 }
 function fail(){
  if(!alive||!wanted)return;
  clear();resumeAt=Number.isFinite(audio.currentTime)&&audio.currentTime>0?audio.currentTime:resumeAt;
  if(!alternate&&secondary&&secondary!==primary){alternate=true;attempt();return;}
  wanted=false;visit++;audio.pause();audio.removeAttribute('src');audio.load();emit('error');
 }
 audio.addEventListener('loadedmetadata',()=>{if(resumeAt>0){try{audio.currentTime=Number.isFinite(audio.duration)?Math.min(resumeAt,Math.max(0,audio.duration-.05)):resumeAt;}catch{/* Retry keeps its original recording even if seeking is unavailable. */}}},{signal});
 audio.addEventListener('playing',()=>{if(wanted){clear();resumeAt=0;emit('playing');}},{signal});
 for(const event of ['waiting','stalled'])audio.addEventListener(event,()=>{if(wanted){if(state!=='switching')emit('buffering');arm();}},{signal});
 audio.addEventListener('error',()=>{if(audio.error)fail();},{signal});
 audio.addEventListener('pause',()=>{if(wanted&&state==='playing'&&audio.paused){wanted=false;clear();emit('paused');}},{signal});
 audio.addEventListener('ended',()=>{wanted=false;clear();resumeAt=0;emit('ended');},{signal});
 return {
  get state(){return state;},
  play(){
   if(!alive||wanted&&!audio.paused)return;
   wanted=true;
   if(['idle','error','ended'].includes(state)||!audio.getAttribute('src')){alternate=false;attempt();}
   else{visit++;emit('loading');arm();requestPlay();}
  },
  pause(){if(!alive)return;wanted=false;visit++;clear();audio.pause();emit('paused');},
  dispose(){if(!alive)return;alive=false;wanted=false;visit++;clear();controller.abort();audio.pause();audio.removeAttribute('src');audio.load();}
 };
}

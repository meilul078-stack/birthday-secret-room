import {alternateAsset} from './static-assets.js?v=recovery1';
// Keep the original recording and one media element across bounded route retries.
export function createReliableMedia(audio,source,onState=()=>{}){
 const controller=new AbortController(),signal=controller.signal;
 const primary=new URL(source,document.baseURI).href;
 const secondary=alternateAsset(source);
 let alive=true,wanted=false,alternate=false,state='idle',timer=0,visit=0,resumeAt=0;
 const emit=next=>{if(!alive)return;state=next;onState(next);};
 const clear=()=>{clearTimeout(timer);timer=0;};
 const arm=()=>{if(!timer)timer=setTimeout(()=>{timer=0;fail();},18000);};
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
 function restorePosition(){
  if(!alive||resumeAt<=0||audio.readyState<1)return;
  const target=Number.isFinite(audio.duration)?Math.min(resumeAt,Math.max(0,audio.duration-.05)):resumeAt;
  if(Math.abs(audio.currentTime-target)>.2&&!audio.seeking)try{audio.currentTime=target;}catch{/* Try again when enough media data is available. */}
 }
 function playing(){
  if(!wanted||audio.readyState<3)return;
  if(resumeAt>0&&audio.currentTime<resumeAt-.2){restorePosition();return;}
  clear();resumeAt=0;emit('playing');
 }
 for(const event of ['loadedmetadata','loadeddata','canplay'])audio.addEventListener(event,restorePosition,{signal});
 audio.addEventListener('seeked',()=>{if(!audio.paused)playing();},{signal});
 audio.addEventListener('play',()=>{if(alive&&!wanted){wanted=true;visit++;emit('loading');arm();}},{signal});
 audio.addEventListener('playing',playing,{signal});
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

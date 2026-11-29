import {releaseMedia} from './soundscape.js?v=49';
// One complete user-supplied recording per activation, with no visible player.
const clips=Array.from({length:9},(_,i)=>'assets/notebook-voices-v60/voice-'+String(i+1).padStart(2,'0')+'.m4a');
export function mountNotebookVoices(page){
 const controller=new AbortController();let current=null;
 function stop(){if(!current)return;const audio=current;current=null;audio.pause();releaseMedia(audio);audio.removeAttribute('src');audio.load();audio.remove();}
 function play(){stop();if(document.hidden)return;const audio=document.createElement('audio');audio.hidden=true;audio.setAttribute('aria-hidden','true');audio.preload='auto';audio.src=clips[Math.floor(Math.random()*clips.length)];current=audio;page.append(audio);for(const event of ['ended','error'])audio.addEventListener(event,()=>{if(current===audio)stop();},{once:true});audio.play().catch(()=>{if(current===audio)stop();});}
 page.addEventListener('art-action',e=>{if(e.target.hasAttribute('data-notebook-voice'))play();},{signal:controller.signal});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();},{signal:controller.signal});
 return()=>{controller.abort();stop();};
}

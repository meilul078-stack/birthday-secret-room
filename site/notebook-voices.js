import {releaseMedia} from './soundscape.js?v=49';
import {createReliableAudio} from './reliable-audio.js?v=audio1';
// One complete user-supplied recording per activation, with no visible player.
const clips=Array.from({length:9},(_,i)=>'assets/notebook-voices-v60/voice-'+String(i+1).padStart(2,'0')+'.m4a');
export function mountNotebookVoices(page){
 const controller=new AbortController();let current=null,session=null,noticeTimer=0;
 const notice=document.createElement('div');notice.className='notebook-audio-status';notice.hidden=true;notice.setAttribute('role','status');
 notice.style.cssText='position:fixed;z-index:110;left:50%;bottom:7%;transform:translateX(-50%);width:max-content;max-width:85vw;padding:10px 14px;border-radius:8px;background:#142d27ee;color:#fff8e4;text-align:center;font:15px/1.5 sans-serif';page.append(notice);
 function status(phase){
  clearTimeout(noticeTimer);notice.hidden=true;notice.replaceChildren();
  if(['playing','paused','ended'].includes(phase)){if(phase==='ended')stop();return;}
  const message=document.createElement('span');message.textContent=phase==='blocked'?'请再点一次播放声音。':phase==='error'?'声音暂时未能加载，请重试。':phase==='switching'?'网络有些慢，正在换一条音频线路…':'声音正在加载…';notice.append(message);
  if(['error','blocked'].includes(phase)){const button=document.createElement('button');button.type='button';button.textContent='重试播放';button.style.cssText='margin-left:10px;padding:5px 8px;color:inherit;background:transparent;border:1px solid #fff8;border-radius:5px';button.addEventListener('click',()=>session?.play());notice.append(button);notice.hidden=false;}
  else noticeTimer=setTimeout(()=>{notice.hidden=false;},phase==='switching'?0:1200);
 }
 function stop(){clearTimeout(noticeTimer);notice.hidden=true;if(!current)return;const audio=current;current=null;session?.dispose();session=null;releaseMedia(audio);audio.remove();}
 function play(){stop();if(document.hidden)return;const audio=document.createElement('audio');audio.hidden=true;audio.setAttribute('aria-hidden','true');audio.preload='none';current=audio;page.append(audio);session=createReliableAudio(audio,clips[Math.floor(Math.random()*clips.length)],status);session.play();}
 page.addEventListener('art-action',e=>{if(e.target.hasAttribute('data-notebook-voice'))play();},{signal:controller.signal});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();},{signal:controller.signal});
 return()=>{controller.abort();stop();notice.remove();};
}

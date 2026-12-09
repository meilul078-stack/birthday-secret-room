import {createReliableAudio} from './reliable-audio.js?v=audio1';
let ctx,wind,flutter,roomGain,roomOn=false;
const context=()=>{const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;ctx||=new C();ctx.resume().catch(()=>{});return ctx;};
function noise(seconds=.2){const a=context();if(!a)return;const b=a.createBuffer(1,Math.ceil(a.sampleRate*seconds),a.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return b;}
// One piano performance survives every SPA route; videos temporarily take the foreground.
let piano,pianoSession,enabled=true,soundUnlocked=false;
try{enabled=localStorage.getItem('birthday-piano-enabled')!=='false';}catch{/* Storage is optional. */}
const foreground=new Set(),audioFocus=new Set();
export function releaseMedia(media){foreground.delete(media);updatePianoVolume();}
export function setAudioFocus(owner,on){on?audioFocus.add(owner):audioFocus.delete(owner);updatePianoVolume();}
function updatePianoVolume(){for(const media of foreground)if(!media.isConnected||media.paused||media.ended||media.muted)foreground.delete(media);if(piano)piano.volume=(foreground.size||audioFocus.size)?.045:.24;}
function getPiano(){
 if(piano)return piano;
 piano=document.createElement('audio');piano.id='background-piano';piano.loop=true;piano.preload='none';piano.hidden=true;piano.setAttribute('aria-hidden','true');document.body.append(piano);updatePianoVolume();
 pianoSession=createReliableAudio(piano,'assets/sound/piano-background.mp3?v=49',syncSoundButton);
 for(const event of ['playing','pause','error','ended'])piano.addEventListener(event,syncSoundButton);
 return piano;
}
function startPiano(){
 if(!enabled||!soundUnlocked||document.querySelector('#initial-loading')||document.hidden)return;
 getPiano();pianoSession.play();
}
export function unlockSound(){if(document.querySelector('#initial-loading'))return;soundUnlocked=true;context();startPiano();}
export function musicToggle(){
 const track=getPiano();enabled=['error','blocked'].includes(pianoSession.state)||track.paused||!enabled;
 try{localStorage.setItem('birthday-piano-enabled',String(enabled));}catch{/* Storage is optional. */}
 if(enabled)unlockSound();else pianoSession.pause();syncSoundButton();
}
export function soundButton(){return '<button type="button" class="sound-toggle" data-action="toggle-music" onclick="this.dispatchEvent(new Event(\'art-action\',{bubbles:true}))" aria-label="播放背景钢琴乐" aria-pressed="false"><span aria-hidden="true">♪</span></button>';}
export function syncSoundButton(){
 const phase=pianoSession?.state,playing=phase==='playing'&&!piano.paused,waiting=['loading','buffering','switching'].includes(phase),retry=['error','blocked'].includes(phase);
 document.querySelectorAll('.sound-toggle').forEach(button=>{const label=phase==='blocked'?'轻点播放背景钢琴乐':retry?'钢琴乐暂时无法载入，点击重试':phase==='switching'?'正在切换背景音乐线路，点击暂停':waiting?'背景音乐加载中，点击暂停':playing?'暂停背景钢琴乐':'播放背景钢琴乐';button.setAttribute('aria-label',label);button.setAttribute('aria-pressed',String(playing));button.title=label;button.dataset.audioState=phase||'idle';button.classList.toggle('is-playing',playing);button.innerHTML='<span aria-hidden="true">'+(waiting?'…':retry?'↻':playing?'♫':'♪')+'</span>';});
}
function watchMedia(event){
 const media=event.target;if(!(media instanceof HTMLMediaElement)||media===piano)return;
 if(!media.paused&&!media.ended&&!media.muted&&media.volume>0&&media.isConnected)foreground.add(media);else foreground.delete(media);
 for(const other of foreground)if(!other.isConnected||other.paused||other.ended||other.muted)foreground.delete(other);
 updatePianoVolume();
}
for(const event of ['play','playing','pause','ended','volumechange','emptied'])document.addEventListener(event,watchMedia,true);
document.addEventListener('pointerdown',event=>{if(!event.target.closest?.('[data-action="toggle-music"]'))unlockSound();},{passive:true});
document.addEventListener('keydown',event=>{if(!event.repeat&&!event.ctrlKey&&!event.metaKey&&!event.altKey&&!event.target.closest?.('[data-action="toggle-music"]'))unlockSound();});
export function setRoomSound(on){roomOn=on;if(!on&&!ctx)return;const a=context();if(!a)return;if(!wind){roomGain=a.createGain();roomGain.gain.value=0;roomGain.connect(a.destination);wind=a.createBufferSource();wind.buffer=noise(5);wind.loop=true;const f=a.createBiquadFilter();f.type='lowpass';f.frequency.value=600;wind.connect(f).connect(roomGain);wind.start();const l=a.createOscillator(),g=a.createGain();l.frequency.value=.13;g.gain.value=160;l.connect(g).connect(f.frequency);l.start();flutter=setInterval(()=>{if(roomOn&&!document.hidden)tone(1100+Math.random()*1400,.1,.004);},1900);}roomGain.gain.setTargetAtTime(on?.022:0,a.currentTime,.8);}
function tone(f,d=.15,v=.01){const a=context();if(!a)return;const o=a.createOscillator(),g=a.createGain();o.frequency.value=f;g.gain.setValueAtTime(v,a.currentTime);g.gain.exponentialRampToValueAtTime(.0001,a.currentTime+d);o.connect(g).connect(a.destination);o.start();o.stop(a.currentTime+d);}
function rush(duration,volume,frequency){const a=context();if(!a)return;const s=a.createBufferSource(),g=a.createGain(),f=a.createBiquadFilter();s.buffer=noise(duration);f.type='bandpass';f.frequency.value=frequency;g.gain.setValueAtTime(.0001,a.currentTime);g.gain.linearRampToValueAtTime(volume,a.currentTime+.025);g.gain.exponentialRampToValueAtTime(.0001,a.currentTime+duration);s.connect(f).connect(g).connect(a.destination);s.start();}
// Isolated from the user-supplied video section labelled “书本翻页声”.
let pageBuffer,pageBufferPromise,pageSource,pageRequest=0;
function loadPageSound(a){
 if(pageBuffer)return Promise.resolve(pageBuffer);
 pageBufferPromise||=fetch('assets/sound/book-page-turn.wav').then(r=>{if(!r.ok)throw Error('Page sound unavailable');return r.arrayBuffer();}).then(bytes=>a.decodeAudioData(bytes)).then(buffer=>pageBuffer=buffer).catch(()=>{pageBufferPromise=null;return null;});
 return pageBufferPromise;
}
export function pageSound(){
 if(document.hidden)return;
 const a=context();if(!a)return;const request=++pageRequest;
 loadPageSound(a).then(buffer=>{
  if(!buffer||request!==pageRequest||document.hidden)return;
  if(pageSource){try{pageSource.stop();}catch{/* Already ended. */}}
  const source=a.createBufferSource(),gain=a.createGain();source.buffer=buffer;gain.gain.value=.38;
  source.connect(gain).connect(a.destination);pageSource=source;
  source.onended=()=>{source.disconnect();gain.disconnect();if(pageSource===source)pageSource=null;};source.start();
 });
}
export const typeSound=()=>{if(document.hidden)return; rush(.022,.016,1800);};
export const candleSound=()=>{rush(.17,.06,2000);tone(350,.09,.015);};
export function flameSound(){const a=context();if(!a)return()=>{};const s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();s.buffer=noise(3);s.loop=true;f.type='lowpass';f.frequency.value=450;g.gain.value=.008;s.connect(f).connect(g).connect(a.destination);s.start();return()=>{g.gain.setTargetAtTime(.0001,a.currentTime,.2);setTimeout(()=>s.stop(),500);};}
document.addEventListener('visibilitychange',()=>{if(document.hidden){pianoSession?.pause();ctx?.suspend().catch(()=>{});if(roomGain)roomGain.gain.setTargetAtTime(0,ctx.currentTime,.1);}else{startPiano();ctx?.resume().catch(()=>{});if(roomGain)roomGain.gain.setTargetAtTime(roomOn?.022:0,ctx.currentTime,.4);}});

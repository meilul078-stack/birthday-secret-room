/* Original score: “花间水声”. No recordings or external audio files. */
(function(root){
'use strict';
const $=id=>document.getElementById(id),KEY='heart-garden-audio-v1';
let enabled=true,musicVolume=.48,effectsVolume=.65,ctx=null,master,music,effects,noiseBuffer,timer=null,next=0,tick=0,activated=false,failed=false,foot=0,blockedAt=-10;
let lastEffect='none',pendingEffects=[];const voices=new Set(),bpm=68,eighth=60/bpm/2;
// Sixteen original bars: bright C-major melody, with a quieter answering phrase.
const melody=[
[72,null,null,76,null,null,79,null],[76,null,null,null,74,null,null,null],
[77,null,null,81,null,null,79,null],[74,null,null,null,72,null,null,null],
[76,null,null,79,null,null,81,null],[79,null,null,76,null,null,72,null],
[74,null,null,77,null,null,76,null],[72,null,null,null,null,null,null,null],
[79,null,null,84,null,null,83,null],[81,null,null,null,79,null,null,null],
[77,null,null,81,null,null,84,null],[79,null,null,null,76,null,null,null],
[76,null,null,79,null,null,74,null],[72,null,null,76,null,null,79,null],
[77,null,null,74,null,null,71,null],[72,null,null,null,null,null,null,null]
];
const harmony=[[48,55,60,64],[45,52,57,60],[41,48,53,57],[43,50,55,59]];
try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s){enabled=s.enabled!==false;if(Number.isFinite(s.music))musicVolume=Math.max(0,Math.min(1,s.music));if(Number.isFinite(s.effects))effectsVolume=Math.max(0,Math.min(1,s.effects))}}catch{}
function save(){try{localStorage.setItem(KEY,JSON.stringify({enabled,music:musicVolume,effects:effectsVolume}))}catch{}}
function ui(){const b=$('sound-toggle');if(!b)return;b.textContent=failed?'声音不可用':enabled?'声音：开':'声音：关';b.setAttribute('aria-pressed',String(enabled&&!failed));b.disabled=failed;b.dataset.audioState=failed?'unavailable':!enabled?'muted':ctx?.state==='running'?'running':activated?'paused':'waiting';b.dataset.lastSound=lastEffect;b.title=failed?'当前浏览器无法播放声音，请换用支持声音的浏览器':enabled?'关闭背景音乐和音效':'打开背景音乐和音效';for(const [name,value] of [['music',musicVolume],['effects',effectsVolume]]){if($(name+'-volume'))$(name+'-volume').value=Math.round(value*100);if($(name+'-volume-output'))$(name+'-volume-output').value=Math.round(value*100)+'%'}if($('sound-note'))$('sound-note').textContent=failed?'声音无法启用，仍可正常玩迷宫。':'音乐和音效音量分别调整，立即生效。切换到其他页面时会暂停声音。'}
function setLevel(g,v){if(!ctx||!g)return;g.gain.cancelScheduledValues(ctx.currentTime);g.gain.setTargetAtTime(v,ctx.currentTime,.025)}
function init(){if(ctx||failed)return;try{const C=root.AudioContext||root.webkitAudioContext;if(!C)throw Error('Audio unavailable');ctx=new C();master=ctx.createGain();master.gain.value=enabled?.6:0;music=ctx.createGain();music.gain.value=musicVolume;effects=ctx.createGain();effects.gain.value=effectsVolume;const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-18;limiter.knee.value=12;limiter.ratio.value=4;limiter.attack.value=.003;limiter.release.value=.16;music.connect(master);effects.connect(master);master.connect(limiter);limiter.connect(ctx.destination);noiseBuffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*4.2),ctx.sampleRate);const a=noiseBuffer.getChannelData(0);let seed=9137;for(let i=0;i<a.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;a[i]=seed/2147483648-1}ctx.addEventListener('statechange',()=>{if(ctx.state!=='running')stopClock();else if(enabled&&!document.hidden)startClock();ui()})}catch{failed=true;ui()}}
function track(source,nodes){voices.add(source);source.onended=()=>{voices.delete(source);for(const n of [source,...nodes]){try{n.disconnect()}catch{}}}}
function tone(midi,at,duration,volume,type='triangle',bus=music){if(!ctx||!bus||voices.size>100)return;const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.value=440*Math.pow(2,(midi-69)/12);g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(volume,at+Math.min(.06,duration*.12));g.gain.exponentialRampToValueAtTime(Math.max(.0001,volume*.25),at+duration*.65);g.gain.linearRampToValueAtTime(0,at+duration);o.connect(g);if(type==='square'){const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=1800;g.connect(f);f.connect(bus);track(o,[g,f])}else{g.connect(bus);track(o,[g])}o.start(at);o.stop(at+duration+.015)}
function rustle(at,duration,volume,frequency,bus=effects){if(!ctx||voices.size>100)return;const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=noiseBuffer;f.type='bandpass';f.frequency.value=frequency;f.Q.value=.65;g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(volume,at+Math.min(.4,duration*.15));g.gain.exponentialRampToValueAtTime(.0001,at+duration);s.connect(f);f.connect(g);g.connect(bus);track(s,[f,g]);s.start(at);s.stop(at+duration+.01)}
function bird(at,up=true){if(!ctx||voices.size>90)return;const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.setValueAtTime(up?1700:2600,at);o.frequency.exponentialRampToValueAtTime(up?2900:1800,at+.13);g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(.026,at+.035);g.gain.exponentialRampToValueAtTime(.0001,at+.23);o.connect(g);g.connect(music);track(o,[g]);o.start(at);o.stop(at+.25)}
function schedule(i,t){const bar=Math.floor(i/8)%16,beat=i%8,chord=harmony[bar%4],m=melody[bar][beat];if(m!==null){tone(m,t,eighth*2.9,.105,'sine');tone(m+12,t,eighth*2.2,.009,'sine')}if(beat===0){chord.forEach((n,j)=>tone(n+12,t+j*.035,eighth*7,.020,'sine'));tone(chord[0],t,eighth*6,.035,'triangle');if(bar%2===0)rustle(t,3.5,.035,520,music)}if(beat===4)tone(chord[2]+12,t,eighth*2.4,.018,'triangle');if(beat===5&&bar%3===1)rustle(t,1.8,.021,2400,music);if(beat===2&&bar%4===1){bird(t);bird(t+.29,false)}if(beat===6&&bar%5===3)bird(t,false)}
function pump(){if(!ctx||ctx.state!=='running'||!enabled||document.hidden)return;if(next<ctx.currentTime-.2)next=ctx.currentTime+.05;while(next<ctx.currentTime+.16){schedule(tick,next);tick=(tick+1)%128;next+=eighth}}
function startClock(){if(timer!==null||!ctx||ctx.state!=='running'||!enabled||document.hidden)return;next=ctx.currentTime+.05;pump();timer=setInterval(pump,50)}
function stopClock(){if(timer!==null){clearInterval(timer);timer=null}}
async function unlock(){activated=true;if(!enabled||failed){ui();return}init();if(!ctx)return;try{if(ctx.state!=='running')await ctx.resume();if(!enabled||document.hidden){setLevel(master,0);pendingEffects=[];ui();return}setLevel(master,.6);startClock();const queued=pendingEffects;pendingEffects=[];queued.forEach(play);ui()}catch{ui()}}
function play(kind){if(!enabled||document.hidden||effectsVolume===0)return;if(ctx&&ctx.state!=='running'){if(pendingEffects.length<4)pendingEffects.push(kind);return}if(!ctx)return;const t=ctx.currentTime+.008;lastEffect=kind;ui();switch(kind){
case 'button':tone(79,t,.075,.035,'sine',effects);tone(84,t+.025,.07,.018,'sine',effects);break;
case 'step':foot++;tone(foot%2?43:45,t,.12,.09,'sine',effects);rustle(t,.14,.05,foot%2?1200:1600);break;
case 'splash':tone(58,t,.15,.065,'sine',effects);rustle(t,.25,.075,650);rustle(t+.07,.18,.04,1900);break;
case 'turn':rustle(t,.055,.026,2300);break;
case 'blocked':if(t-blockedAt<.2)return;blockedAt=t;tone(49,t,.085,.075,'triangle',effects);break;
case 'hint':[79,83,86].forEach((n,i)=>tone(n,t+i*.09,.2,.10,'sine',effects));break;
case 'start':[72,76,79,84].forEach((n,i)=>tone(n,t+i*.13,.34,.085,'sine',effects));break;
case 'win':setLevel(music,musicVolume*.3);music.gain.setTargetAtTime(musicVolume,t+2.1,.2);[72,76,79,84,83,84,88].forEach((n,i)=>tone(n,t+i*.15,i===6?.8:.3,.10,'sine',effects));[48,55,60,64].forEach(n=>tone(n,t+.9,1,.07,'sine',effects));break;
}}
function buttonFrom(e){const b=e.target.closest?.('button');return b&&!b.disabled&&!b.hidden?b:null}
document.addEventListener('pointerdown',e=>{void unlock().then(()=>{const b=buttonFrom(e);if(b&&b.id!=='sound-toggle')play('button')})},true);
document.addEventListener('keydown',e=>{if(!e.isComposing&&!e.ctrlKey&&!e.metaKey&&!e.altKey)void unlock()},true);
document.addEventListener('click',e=>{if(e.detail===0){const b=buttonFrom(e);if(b&&b.id!=='sound-toggle')void unlock().then(()=>play('button'))}},true);
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopClock();if(ctx)void ctx.suspend().catch(()=>{});}else if(activated&&enabled)void unlock();ui()});
root.addEventListener('pagehide',()=>{stopClock();if(ctx)void ctx.suspend().catch(()=>{})});root.addEventListener('pageshow',()=>{if(activated&&enabled)void unlock()});
$('sound-toggle').addEventListener('click',()=>{enabled=!enabled;save();if(enabled)void unlock();else{pendingEffects=[];setLevel(master,0);stopClock()}ui()});
for(const name of ['music','effects'])$(name+'-volume').addEventListener('input',()=>{const v=Math.max(0,Math.min(100,+$(name+'-volume').value))/100;if(name==='music'){musicVolume=v;setLevel(music,v)}else{effectsVolume=v;setLevel(effects,v)}save();ui();if(name==='effects')play('button')});
root.GameAudio=Object.freeze({unlock,play});ui();
})(window);

import {houseArrivalMarkup,mountHouseArrival} from './house-arrival.js?v=49';

// The complete original animation is the loading experience, never a room gate.
const initial=document.querySelector('#initial-loading');
initial.innerHTML=houseArrivalMarkup;
let resolveReady,finished=false;
const ready=new Promise(resolve=>resolveReady=resolve);
const disposeInitial=mountHouseArrival(initial.querySelector('.house-arrival'),()=>{finished=true;resolveReady();});
const active=new Map();
const markup='<div class="birthday-loader" aria-label="页面加载中">'+houseArrivalMarkup+'</div>';
window.BirthdayLoading={markup,delayMs:0,ready,dismiss(){if(!finished)return;disposeInitial();initial.remove();}};
function sync(){const loaders=new Set(document.querySelectorAll('#app .birthday-loader'));for(const [node,dispose]of active)if(!loaders.has(node)){dispose();active.delete(node);}for(const node of loaders)if(!active.has(node)){const scene=node.querySelector('.house-arrival');if(scene)active.set(node,mountHouseArrival(scene,()=>{}));}}
const observer=new MutationObserver(sync);observer.observe(document.querySelector('#app'),{childList:true,subtree:true});
addEventListener('pagehide',()=>{observer.disconnect();disposeInitial();active.forEach(dispose=>dispose());active.clear();},{once:true});

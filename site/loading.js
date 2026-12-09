import {houseArrivalMarkup,mountHouseArrival} from './house-arrival.js?v=load2';

const text='<div class="page-loading" role="status">正在加载</div>';
const animated='<div class="birthday-loader" aria-label="页面加载中">'+houseArrivalMarkup+'</div>';
const isEntry=key=>key==='splash'||key==='home';
const initial=document.querySelector('#initial-loading'),route=location.hash.slice(1).split('?')[0]||'splash';
let resolveReady,finished=!initial||!isEntry(route);
const ready=new Promise(resolve=>resolveReady=resolve);
if(finished)resolveReady();
if(initial)initial.innerHTML=isEntry(route)?houseArrivalMarkup:text;
const disposeInitial=initial&&isEntry(route)?mountHouseArrival(initial.querySelector('.house-arrival'),()=>{finished=true;resolveReady();},{allowContinue:true,quiet:true}):()=>{};
const active=new Map();
window.BirthdayLoading={markup:text,forPage:key=>isEntry(key)?animated:text,delayMs:0,ready,dismiss(force=false){if(!finished&&!force)return;finished=true;resolveReady();disposeInitial();initial?.remove();}};
function sync(){const loaders=new Set(document.querySelectorAll('#app .scene-splash .birthday-loader,#app .scene-home .birthday-loader'));for(const [node,dispose]of active)if(!loaders.has(node)){dispose();active.delete(node);}for(const node of loaders)if(!active.has(node)){const scene=node.querySelector('.house-arrival');if(scene)active.set(node,mountHouseArrival(scene,()=>{},{quiet:true}));}}
const observer=new MutationObserver(sync);observer.observe(document.querySelector('#app'),{childList:true,subtree:true});
addEventListener('pagehide',()=>{observer.disconnect();disposeInitial();active.forEach(dispose=>dispose());active.clear();},{once:true});

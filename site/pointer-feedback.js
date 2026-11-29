const installed=new WeakSet();
export function installPointerFeedback(doc=document){
 if(!doc?.documentElement||installed.has(doc))return;
 installed.add(doc);const root=doc.documentElement;root.dataset.inputModality='pointer';
 doc.addEventListener('pointerdown',()=>root.dataset.inputModality='pointer',{capture:true,passive:true});
 doc.addEventListener('keydown',e=>{if(!e.metaKey&&!e.ctrlKey&&!e.altKey)root.dataset.inputModality='keyboard';},true);
 const style=doc.createElement('style');style.textContent='html[data-input-modality="pointer"] :is(button,a,input,textarea,select,canvas,[tabindex],[role="button"],[role="slider"]):focus,html[data-input-modality="pointer"] :is(button,a,input,textarea,select,canvas,[tabindex],[role="button"],[role="slider"]):focus-visible{outline:none!important}button,a,input,canvas,[tabindex]{-webkit-tap-highlight-color:transparent}';(doc.head||root).append(style);
 const apply=frame=>{try{if(frame.contentDocument)installPointerFeedback(frame.contentDocument);}catch{/* Cross-origin player owns its controls. */}};
 doc.querySelectorAll('iframe').forEach(apply);doc.addEventListener('load',e=>{if(e.target?.tagName==='IFRAME')apply(e.target);},true);
}

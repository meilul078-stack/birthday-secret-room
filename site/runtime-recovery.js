// The generated boot module contains no static imports. Its global guard allows
// a slow entry request and its identical mirror to race without running twice.
(()=>{
 const config=globalThis.BirthdayRuntimeFiles,head=document.head;let cssReady=false,bootMirror=false,resolveStyles;globalThis.BirthdayStylesReady=new Promise(resolve=>resolveStyles=resolve);
 const origin=location.hostname==='global.cfmcomjq.com'?'https://cfmcomjq.com/':'https://global.cfmcomjq.com/';
 const mirror=path=>new URL(path,origin).href;
 function backupBoot(){if(globalThis.__birthdayRuntimeStarted||bootMirror)return;bootMirror=true;import(mirror(config.boot)).catch(()=>{bootMirror=false;setTimeout(backupBoot,10000);});}
 const primary=document.createElement('link');primary.rel='stylesheet';primary.href=config.css;primary.dataset.runtimeStyle='';const sheets=[primary];
 function loaded(sheet){if(cssReady){if(sheet!==sheets[0])sheet.remove();return;}cssReady=true;resolveStyles();sheets.filter(s=>s!==sheet).forEach(s=>{s.disabled=true;s.href='data:text/css,';s.remove();});}
 function backupCSS(){if(cssReady||sheets.length>1)return;const link=document.createElement('link');link.rel='stylesheet';link.href=mirror(config.css);link.onload=()=>loaded(link);link.onerror=()=>{link.remove();sheets.pop();setTimeout(backupCSS,10000);};sheets.push(link);head.append(link);}
 sheets[0].addEventListener('load',()=>loaded(sheets[0]));sheets[0].addEventListener('error',backupCSS);head.append(primary);
 globalThis.birthdayStartupFailure=()=>{if(!globalThis.__birthdayRuntimeStarted)backupBoot();};
 setTimeout(backupBoot,10000);setTimeout(backupCSS,8000);
})();

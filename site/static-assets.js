// Only public static assets use the alternate frontend; private API requests never do.
export function alternateAsset(source){
 const url=new URL(source,document.baseURI);
 if(!/^\/(?:assets|api\/media)\//.test(url.pathname))return null;
 const origin=url.hostname==='global.cfmcomjq.com'?'https://cfmcomjq.com':'https://global.cfmcomjq.com';
 if(url.origin===origin)return null;return origin+url.pathname+url.search;
}
function readPublicAsset(source,parse,{signal,timeout=15000,onSource=()=>{}}={}){
 return new Promise((resolve,reject)=>{
  const controllers=[],backup=alternateAsset(source);let settled=false,secondary=false,slow=0,deadline=0;
  function finish(error,value){if(settled)return;settled=true;clearTimeout(slow);clearTimeout(deadline);signal?.removeEventListener('abort',abort);controllers.forEach(c=>c.abort());error?reject(error):resolve(value);}
  const abort=()=>finish(signal.reason||new DOMException('Aborted','AbortError'));
  async function run(url){const controller=new AbortController();controllers.push(controller);try{const response=await fetch(url,{signal:controller.signal,credentials:'omit'});if(!response.ok)throw Error('Static catalog unavailable');const data=await parse(response);if(!settled)onSource(url);finish(null,data);}catch(error){if(settled)return;if(!secondary&&backup){secondary=true;run(backup);}else if(controllers.length===1)finish(error);}}
  signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted){abort();return;}
  deadline=setTimeout(()=>finish(new DOMException('Static catalog timeout','TimeoutError')),timeout);
  slow=setTimeout(()=>{if(!settled&&!secondary&&backup){secondary=true;run(backup);}},6000);run(new URL(source,document.baseURI).href);
 });
}

export const readStaticJSON=(source,options)=>readPublicAsset(source,async response=>{const data=await response.json();if(!data||typeof data!=='object')throw Error('Invalid catalog');return data;},options);
export const readStaticBytes=(source,options)=>readPublicAsset(source,async response=>new Uint8Array(await response.arrayBuffer()),options);

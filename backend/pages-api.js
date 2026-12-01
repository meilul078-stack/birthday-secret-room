// One transport owner for the existing guestbook and drawing UI.
// Browser-scoped visitor capabilities avoid cross-site cookie dependencies.
(()=>{
 const original=globalThis.fetch.bind(globalThis),storageKey='birthday-cloudflare-visitor-v1';
 const unavailable=(error,status=503)=>new Response(JSON.stringify({error}),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});
 async function identity(){
  const create=()=>{
   let key=localStorage.getItem(storageKey);
   if(key!==null&&!/^[a-f0-9]{64}$/.test(key))throw Error('Invalid visitor storage');
   if(!key){key=[...crypto.getRandomValues(new Uint8Array(32))].map(n=>n.toString(16).padStart(2,'0')).join('');localStorage.setItem(storageKey,key);if(localStorage.getItem(storageKey)!==key)throw Error('Visitor storage failed');}
   return key;
  };
  return globalThis.navigator?.locks?globalThis.navigator.locks.request('birthday-cloudflare-identity',create):create();
 }
 globalThis.fetch=async(input,init)=>{
  const url=new URL(typeof input==='string'||input instanceof URL?input:input.url,location.href);
  const match=url.pathname.match(/^\/(?:birthday-secret-room\/)?(api\/(?:notes|cakes)(?:\/[A-Za-z0-9-]{1,50})?)$/);
  if(url.origin!==location.origin||!match)return original(input,init);
  if(url.protocol!=='https:'&&!['localhost','127.0.0.1','[::1]'].includes(url.hostname))return unavailable('留言需要使用 HTTPS 安全网址。请通过 '+url.origin.replace(/^http:/,'https:')+' 打开后重试。');
  let endpoint;
  try{endpoint=new URL(globalThis.BIRTHDAY_BACKEND?.origin||'');if(endpoint.protocol!=='https:'||endpoint.username||endpoint.password||endpoint.pathname!=='/'||endpoint.search||endpoint.hash)throw Error();}catch{return unavailable('共享留言和画作保存尚未连接数据库，请稍后再来。');}
  let token;try{token=await identity();}catch{return unavailable('浏览器暂时无法保存访问身份，请允许本站存储后重试。');}
  const request=new Request(input instanceof Request?input:url,init),target=new URL('/'+match[1]+url.search,endpoint);
  if(request.signal.aborted)throw request.signal.reason;
  const headers=new Headers(request.headers);headers.set('Authorization','Bearer '+token);
  const controller=new AbortController(),abort=()=>controller.abort(request.signal.reason),timer=setTimeout(()=>controller.abort(new DOMException('Timeout','TimeoutError')),15000);
  request.signal.addEventListener('abort',abort,{once:true});
  try{
   const response=await original(target,{method:request.method,headers,body:['GET','HEAD'].includes(request.method)?undefined:await request.text(),credentials:'omit',redirect:'error',signal:controller.signal});
   return response;
  }catch(error){
   if(request.signal.aborted)throw request.signal.reason||error;
   return unavailable(request.method==='GET'?'暂时无法连接留言服务，请稍后重试。':'保存结果暂未确认，请保留内容并刷新查看后再试。',controller.signal.aborted?504:503);
  }finally{clearTimeout(timer);request.signal.removeEventListener('abort',abort);}
 };
})();

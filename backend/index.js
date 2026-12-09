import {api} from './core.js';
import {readOnlyNotes} from './readonly-notes.js';
const publicSnapshot=typeof __PUBLIC_READONLY_SNAPSHOT__==='undefined'?null:__PUBLIC_READONLY_SNAPSHOT__;
let quotaUntil=0;
function quotaResponse(){const reset=new Date();reset.setUTCHours(24,0,0,0);return Response.json({error:`留言服务今日的免费访问额度已用完，请保留文字，于北京时间${reset.getUTCMonth()+1}月${reset.getUTCDate()}日早上8点后重试。`,code:'DATABASE_DAILY_LIMIT',retryAt:reset.toISOString()},{status:503,headers:{'Cache-Control':'no-store','Retry-After':String(Math.max(1,Math.ceil((reset-Date.now())/1000)))}});}
const methods=['GET','POST','PATCH','DELETE'];
const reply=(error,status)=>Response.json({error},{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
function origins(env){try{const values=JSON.parse(env.ALLOWED_ORIGINS||'[]');return Array.isArray(values)?values.filter(v=>typeof v==='string'&&v!=='*'&&new URL(v).origin===v):[];}catch{return [];}}
function cors(response,origin){const headers=new Headers(response.headers);headers.set('Access-Control-Allow-Origin',origin);headers.set('Vary','Origin, Authorization');headers.set('Cache-Control','private, no-store');headers.set('X-Content-Type-Options','nosniff');return new Response(response.body,{status:response.status,headers});}
async function checkedBody(request,limit){
 if(Number(request.headers.get('Content-Length'))>limit)return {error:413};
 if(!request.headers.get('Content-Type')?.startsWith('application/json'))return {error:415};
 const reader=request.body?.getReader();if(!reader)return {error:400};
 let size=0;const parts=[];
 try{
  for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit){await reader.cancel();return {error:413};}parts.push(value);}
  const bytes=new Uint8Array(size);let offset=0;for(const part of parts){bytes.set(part,offset);offset+=part.byteLength;}
  const text=new TextDecoder().decode(bytes),value=JSON.parse(text);if(!value||typeof value!=='object'||Array.isArray(value))return {error:400};
  return {text};
 }catch{return {error:400};}finally{reader.releaseLock();}
}
export default {async fetch(request,env){
 const url=new URL(request.url),origin=request.headers.get('Origin'),allowed=origins(env).includes(origin);
 if(url.pathname==='/healthz'&&['GET','HEAD'].includes(request.method)){
  let status=200,body={status:'ok',database:'connected'};
  try{if(!env.DB)throw Error();await env.DB.batch([env.DB.prepare('SELECT id FROM notes LIMIT 1'),env.DB.prepare('SELECT id FROM cakes LIMIT 1')]);}catch{status=503;body={status:'unavailable',database:'unavailable'};}
  const response=Response.json(body,{status,headers:{'Cache-Control':'no-store'}});return allowed?cors(response,origin):response;
 }
 if(!/^\/api\/(notes|cakes)(?:\/[A-Za-z0-9-]{1,50})?$/.test(url.pathname))return reply('没有找到这个页面。',404);
 if(!allowed)return reply('请从本站页面访问。',403);
 if(request.method==='OPTIONS'){
  const requested=request.headers.get('Access-Control-Request-Method'),headers=(request.headers.get('Access-Control-Request-Headers')||'').split(',').map(h=>h.trim().toLowerCase()).filter(Boolean);
  if(!methods.includes(requested)||headers.some(h=>!['authorization','content-type'].includes(h)))return cors(reply('请求格式不受支持。',400),origin);
  return new Response(null,{status:204,headers:{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':methods.join(', '),'Access-Control-Allow-Headers':'Authorization, Content-Type','Access-Control-Max-Age':'600',Vary:'Origin, Access-Control-Request-Method, Access-Control-Request-Headers'}});
 }
 if(!methods.includes(request.method))return cors(reply('请求方式不受支持。',405),origin);
 if(!/^Bearer [a-f0-9]{64}$/.test(request.headers.get('Authorization')||''))return cors(reply('浏览器访问身份无效，请刷新后重试。',401),origin);
 if(!env.DB)return cors(reply('留言板暂时未连接，请稍后再来。',503),origin);
 if(Date.now()<quotaUntil)return cors(readOnlyNotes(request,publicSnapshot)||quotaResponse(),origin);
 let normalized=request;
 if(request.method!=='GET'){
  const body=await checkedBody(request,url.pathname.startsWith('/api/cakes')?180000:5000);
  if(body.error)return cors(reply(body.error===413?'提交内容过长。':'提交格式有误。',body.error),origin);
  const headers=new Headers(request.headers);headers.delete('Content-Length');normalized=new Request(request.url,{method:request.method,headers,body:body.text});
 }
 try{return cors(await api(normalized,env),origin);}catch(error){
  const detail=String(error)+' '+String(error?.cause||'');
  if(/exceeded D1's free tier daily row (read|write) limit/i.test(detail)){
   const fallback=readOnlyNotes(request,publicSnapshot);if(fallback){quotaUntil=Date.parse(publicSnapshot.expiresAt);return cors(fallback,origin);}
   return cors(quotaResponse(),origin);
  }
  return cors(reply('页面暂时无法读取，请稍后重试。',503),origin);
 }
}};

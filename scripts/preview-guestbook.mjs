// Loopback-only preview. Uses the isolated local Worker, never the live API.
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {randomBytes} from 'node:crypto';import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../site/',import.meta.url)),port=8088,backend='http://127.0.0.1:8791';
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.mjs':'application/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2','.wasm':'application/wasm','.mp4':'video/mp4','.mp3':'audio/mpeg'};
const server=http.createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://127.0.0.1:'+port);
  if(url.pathname.startsWith('/api/')){
   if(req.headers.origin&&req.headers.origin!==url.origin){res.writeHead(403);res.end();return;}
   const cookie=req.headers.cookie?.match(/(?:^|;\s*)birthday_preview=([a-f0-9]{64})(?:;|$)/)?.[1],key=cookie||randomBytes(32).toString('hex');
   const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>180000){res.writeHead(413);res.end();return;}chunks.push(chunk);}
   const response=await fetch(backend+url.pathname+url.search,{method:req.method,headers:{Origin:url.origin,Authorization:'Bearer '+key,...(req.headers['content-type']?{'Content-Type':req.headers['content-type']}:{})},body:['GET','HEAD'].includes(req.method)?undefined:Buffer.concat(chunks),signal:AbortSignal.timeout(15000)});
   res.writeHead(response.status,{'Content-Type':'application/json','Cache-Control':'no-store',...(!cookie?{'Set-Cookie':'birthday_preview='+key+'; HttpOnly; SameSite=Strict; Path=/'}:{})});res.end(Buffer.from(await response.arrayBuffer()));return;
  }
  if(url.pathname==='/pages-api.js'){res.writeHead(200,{'Content-Type':'application/javascript','Cache-Control':'no-store'});res.end('// Preview API is served only by the loopback proxy.');return;}
  if(url.pathname==='/backend-config.js'){res.writeHead(200,{'Content-Type':'application/javascript','Cache-Control':'no-store'});res.end('globalThis.BIRTHDAY_BACKEND={connected:false,origin:""};');return;}
  const rel=decodeURIComponent(url.pathname),file=path.resolve(root,'.'+rel+(rel.endsWith('/')?'index.html':''));
  if(!file.startsWith(root)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return;}
  if(file===path.join(root,'index.html')){
   const html=fs.readFileSync(file,'utf8').replace('</body>','<aside style="position:fixed;z-index:200;top:8px;left:50%;transform:translateX(-50%);font:11px/1.5 system-ui;color:#194f60;background:#f6fffae8;padding:4px 12px;border-radius:12px;pointer-events:none;white-space:nowrap">本地预览 · 示例留言 · 尚未发布</aside></body>');res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(html);return;
  }
  const size=fs.statSync(file).size,headers={'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store','Accept-Ranges':'bytes'};let start=0,end=size-1,status=200;
  if(req.headers.range){const m=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range);start=Number(m?.[1]);end=m?.[2]?Math.min(Number(m[2]),size-1):size-1;if(!m||start>=size||end<start){res.writeHead(416,{'Content-Range':'bytes */'+size});res.end();return;}status=206;headers['Content-Range']=`bytes ${start}-${end}/${size}`;}
  res.writeHead(status,{...headers,'Content-Length':end-start+1});if(req.method==='HEAD'){res.end();return;}const stream=fs.createReadStream(file,{start,end});res.on('close',()=>stream.destroy());stream.pipe(res);
 }catch{if(!res.headersSent)res.writeHead(503,{'Content-Type':'application/json'});res.end(JSON.stringify({error:'本地预览服务暂时没有回应。'}));}
});
server.listen(port,'127.0.0.1',()=>console.log('Preview only: http://127.0.0.1:'+port+'/#guestbook'));
for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>{server.close();server.closeAllConnections();});

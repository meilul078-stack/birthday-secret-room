const json=(body,status=200,headers={})=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Vary':'Origin, Authorization',...headers}});
const hex=bytes=>[...new Uint8Array(bytes)].map(x=>x.toString(16).padStart(2,'0')).join('');
async function visitor(req){const key=req.headers.get('Authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];if(!key)throw Error('Missing visitor');return {owner:hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key))),cookie:null};}
const visible=(r,owner)=>r&&({id:r.id,name:r.name,body:r.body,color:r.color,page:r.page,slot:r.slot,version:r.version,owned:r.owner===owner,createdAt:r.created_at});
const NOTE_CAPACITY=2000,PAGE_SIZE=24,MAX_PAGES=Math.ceil(NOTE_CAPACITY/PAGE_SIZE);
const legacyAllocation=`WITH RECURSIVE pages(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM pages WHERE n<${MAX_PAGES}),slots(s) AS (SELECT 0 UNION ALL SELECT s+1 FROM slots WHERE s<${PAGE_SIZE-1}) SELECT n AS page,(SELECT s FROM slots WHERE (n-1)*${PAGE_SIZE}+s<${NOTE_CAPACITY} AND NOT EXISTS(SELECT 1 FROM notes WHERE page=n AND slot=s AND deleted_at IS NULL) ORDER BY s LIMIT 1) AS slot FROM pages WHERE (SELECT COUNT(*) FROM notes WHERE page=n AND deleted_at IS NULL)<MIN(${PAGE_SIZE},${NOTE_CAPACITY}-(n-1)*${PAGE_SIZE}) ORDER BY n LIMIT 1`;
const indexedAllocation=`WITH RECURSIVE slots(s) AS (SELECT 0 UNION ALL SELECT s+1 FROM slots WHERE s<${PAGE_SIZE-1}) SELECT page,(SELECT s FROM slots WHERE (page-1)*${PAGE_SIZE}+s<${NOTE_CAPACITY} AND NOT EXISTS(SELECT 1 FROM notes WHERE notes.page=guestbook_pages.page AND notes.slot=s AND deleted_at IS NULL) ORDER BY s LIMIT 1) AS slot FROM guestbook_pages WHERE count<${PAGE_SIZE} AND count<MIN(${PAGE_SIZE},${NOTE_CAPACITY}-(page-1)*${PAGE_SIZE}) AND page<=${MAX_PAGES} ORDER BY page LIMIT 1`;
const noteCursor=r=>btoa(JSON.stringify([r.created_at,r.id])).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
export async function api(req,env){
 if(!env.DB)return json({error:'留言板暂时未连接，请稍后再来。'},503);
 const url=new URL(req.url),method=req.method,counters=env.NOTES_COUNTERS_ENABLED==='true',allocation=counters?indexedAllocation:legacyAllocation;
 if(!['GET','HEAD'].includes(method)){
  if(!JSON.parse(env.ALLOWED_ORIGINS||'[]').includes(req.headers.get('Origin')))return json({error:'请从本站页面提交留言。'},403);
  if(!req.headers.get('Content-Type')?.startsWith('application/json'))return json({error:'留言格式有误。'},415);
  if(Number(req.headers.get('Content-Length'))>(url.pathname.startsWith('/api/cakes')?180000:5000))return json({error:'留言内容过长。'},413);
 }
 const {owner,cookie}=await visitor(req),headers=cookie?{'Set-Cookie':cookie}:{};
 const respond=(body,status=200)=>json(body,status,headers);
 if(url.pathname==='/api/cakes'||url.pathname.startsWith('/api/cakes/'))return cakeAPI(req,env,owner,respond);
 if(url.pathname==='/api/notes'&&method==='GET'){
  if(url.searchParams.get('feed')==='1'){
   let before;
   if(url.searchParams.has('cursor')){
    try{const c=url.searchParams.get('cursor');if(!/^[A-Za-z0-9_-]{1,256}$/.test(c))throw Error();before=JSON.parse(atob(c.replaceAll('-','+').replaceAll('_','/')));if(!Array.isArray(before)||before.length!==2||typeof before[0]!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(before[0])||!Number.isFinite(Date.parse(before[0]))||typeof before[1]!=='string'||!/^[A-Za-z0-9-]{1,50}$/.test(before[1]))throw Error();}catch{return respond({error:'浏览位置已失效，请重新打开水面。'},400);}
   }
   const sql='SELECT * FROM notes WHERE deleted_at IS NULL'+(before?' AND (created_at,id)<(?,?)':'')+' ORDER BY created_at DESC,id DESC LIMIT '+(PAGE_SIZE+1);
   const query=before?env.DB.prepare(sql).bind(before[0],before[1]):env.DB.prepare(sql);
   const [list,mine,count]=await env.DB.batch([query,env.DB.prepare('SELECT * FROM notes WHERE owner=? AND deleted_at IS NULL').bind(owner),env.DB.prepare(counters?'SELECT total FROM guestbook_totals WHERE id=1':'SELECT COUNT(*) AS total FROM notes WHERE deleted_at IS NULL')]);
   const hasMore=list.results.length>PAGE_SIZE,rows=list.results.slice(0,PAGE_SIZE);
   return respond({notes:rows.map(r=>visible(r,owner)),mine:visible(mine.results[0],owner)||null,total:count.results[0].total,totalCapacity:NOTE_CAPACITY,pageSize:PAGE_SIZE,hasMore,nextCursor:hasMore?noteCursor(rows[rows.length-1]):null});
  }
  const page=Math.max(1,Math.min(MAX_PAGES,Math.trunc(Number(url.searchParams.get('page')))||1));
  const [list,mine,counts]=await env.DB.batch([env.DB.prepare('SELECT * FROM notes WHERE page=? AND deleted_at IS NULL ORDER BY created_at,id').bind(page),env.DB.prepare('SELECT * FROM notes WHERE owner=? AND deleted_at IS NULL').bind(owner),env.DB.prepare(counters?'SELECT page,count FROM guestbook_pages WHERE count>0 ORDER BY page':'SELECT page,COUNT(*) AS count FROM notes WHERE deleted_at IS NULL GROUP BY page')]);
  return respond({page,notes:list.results.map(r=>visible(r,owner)),mine:visible(mine.results[0],owner)||null,counts:counts.results,maxPages:MAX_PAGES,capacity:PAGE_SIZE,totalCapacity:NOTE_CAPACITY});
 }
 if(method==='POST'&&url.pathname==='/api/notes'){
  let b;try{const text=await req.text();if(text.length>3000)return respond({error:'留言内容过长。'},413);b=JSON.parse(text);}catch{return respond({error:'请重新填写留言。'},400);}
  const body=String(b.body||'').trim(),name=String(b.name||'访客').trim(),color=['cream','pink','green','blue','lilac'].includes(b.color)?b.color:'cream';
  if(!body||body.length>500||!name||name.length>24)return respond({error:'名字限24字，留言需为1至500字。'},400);
  const existing=await env.DB.prepare('SELECT id,deleted_at FROM notes WHERE owner=?').bind(owner).first();
  if(existing&&!existing.deleted_at)return respond({error:'你已经留过一张便利贴，可以打开它修改。'},409);
  const id=existing?.id||crypto.randomUUID(),now=new Date().toISOString();
  // Selection and insert/update share one SQL statement: capacity and ownership remain atomic.
  try{
   const result=existing?await env.DB.prepare(`UPDATE notes SET name=?,body=?,color=?,page=(SELECT page FROM (${allocation})),slot=(SELECT slot FROM (${allocation})),deleted_at=NULL,created_at=?,version=version+1 WHERE id=? AND owner=? AND deleted_at IS NOT NULL AND EXISTS(SELECT 1 FROM (${allocation})) RETURNING *`).bind(name,body,color,now,id,owner).first():await env.DB.prepare(`INSERT INTO notes(id,owner,name,body,color,page,slot,created_at,version) SELECT ?,?,?,?,?,page,slot,?,1 FROM (${allocation}) RETURNING *`).bind(id,owner,name,body,color,now).first();
   if(!result)return respond({error:`${NOTE_CAPACITY}封信已经放满水面，暂时无法添加。`},409);
   return respond({note:visible(result,owner)},201);
  }catch(e){if(String(e).includes('UNIQUE'))return respond({error:'你已经留过一张便利贴，请刷新后查看。'},409);throw e;}
 }
 const match=url.pathname.match(/^\/api\/notes\/([a-zA-Z0-9-]{1,50})$/);
 if(match&&['PATCH','DELETE'].includes(method)){
  let b;try{b=await req.json();}catch{return respond({error:'留言格式有误。'},400);}
  const row=await env.DB.prepare('SELECT * FROM notes WHERE id=? AND owner=? AND deleted_at IS NULL').bind(match[1],owner).first();
  if(!row)return respond({error:'只能修改或删除自己的留言。'},403);
  if(!Number.isInteger(b.version)||b.version!==row.version)return respond({error:'这张便利贴刚刚有更新，请重新打开。'},409);
  let result;
  if(method==='DELETE')result=await env.DB.prepare('UPDATE notes SET deleted_at=?,version=version+1 WHERE id=? AND owner=? AND version=? AND deleted_at IS NULL RETURNING id').bind(new Date().toISOString(),row.id,owner,b.version).first();
  else {const body=String(b.body||'').trim(),name=String(b.name||'访客').trim();if(!body||body.length>500||!name||name.length>24)return respond({error:'名字限24字，留言需为1至500字。'},400);result=await env.DB.prepare('UPDATE notes SET body=?,name=?,version=version+1 WHERE id=? AND owner=? AND version=? AND deleted_at IS NULL RETURNING *').bind(body,name,row.id,owner,b.version).first();}
  if(!result)return respond({error:'留言已变化，请刷新后再试。'},409);
  return respond(method==='DELETE'?{deleted:true}:{note:visible(result,owner)});
 }
 return respond({error:'没有找到这个页面。'},404);
}
// Store validated normalized strokes; never accept executable SVG or uploaded markup.
function cakeDrawing(value){
 if(!value||value.version!==1||!Array.isArray(value.strokes)||!value.strokes.length||value.strokes.length>240)return null;
 let total=0;const strokes=[];
 for(const s of value.strokes){
  if(!s||!['#fff9e6','#f4bdd0','#f6df89','#b5d8ee','#c1d9a3'].includes(s.color)||!Number.isFinite(s.width)||s.width<.002||s.width>.04||!Array.isArray(s.points)||!s.points.length||(total+=s.points.length)>7000)return null;
  const points=[];for(const p of s.points){if(!Array.isArray(p)||p.length!==2||p.some(n=>!Number.isFinite(n)||n<0||n>1))return null;points.push(p.map(n=>Math.round(n*10000)/10000));}
  strokes.push({color:s.color,width:s.width,erase:s.erase===true,points});
 }
 return {version:1,strokes};
}
const cakeView=(r,owner)=>({id:r.id,drawing:JSON.parse(r.drawing),owned:r.owner===owner,version:r.version,createdAt:r.created_at});
async function cakeAPI(req,env,owner,respond){
 const path=new URL(req.url).pathname,method=req.method;
 if(path==='/api/cakes'&&method==='GET'){const rows=await env.DB.prepare('SELECT * FROM cakes WHERE deleted_at IS NULL ORDER BY created_at DESC,id').all();return respond({cakes:rows.results.map(r=>cakeView(r,owner)),capacity:50});}
 let text,b;try{text=await req.text();if(text.length>180000)return respond({error:'笔迹太多，请减少几笔后保存。'},413);b=JSON.parse(text);}catch{return respond({error:'画作格式有误。'},400);}
 const match=path.match(/^\/api\/cakes\/([a-zA-Z0-9-]{1,50})$/),now=new Date().toISOString();
 if(path==='/api/cakes'&&method==='POST'){
  const drawing=cakeDrawing(b.drawing);if(!drawing||!drawing.strokes.some(s=>!s.erase))return respond({error:'请先画一个蛋糕。'},400);
  const row=await env.DB.prepare(`WITH RECURSIVE slots(s) AS (SELECT 0 UNION ALL SELECT s+1 FROM slots WHERE s<49) INSERT INTO cakes(id,owner,drawing,slot,version,created_at,updated_at) SELECT ?,?,?,s,1,?,? FROM slots WHERE NOT EXISTS(SELECT 1 FROM cakes WHERE slot=s AND deleted_at IS NULL) ORDER BY s LIMIT 1 RETURNING *`).bind(crypto.randomUUID(),owner,JSON.stringify(drawing),now,now).first();
  return row?respond({cake:cakeView(row,owner)},201):respond({error:'50个蛋糕已经存满了。你仍可修改自己的作品。'},409);
 }
 if(match&&['PATCH','DELETE'].includes(method)){
  const row=await env.DB.prepare('SELECT * FROM cakes WHERE id=? AND owner=? AND deleted_at IS NULL').bind(match[1],owner).first();
  if(!row)return respond({error:'只能修改或删除自己的蛋糕。'},403);
  if(!Number.isInteger(b.version)||b.version!==row.version)return respond({error:'画作已更新，请重新打开后修改。'},409);
  let result;
  if(method==='DELETE')result=await env.DB.prepare('UPDATE cakes SET deleted_at=?,version=version+1 WHERE id=? AND owner=? AND version=? AND deleted_at IS NULL RETURNING id').bind(now,row.id,owner,b.version).first();
  else {const drawing=cakeDrawing(b.drawing);if(!drawing||!drawing.strokes.some(s=>!s.erase))return respond({error:'请先画一个蛋糕。'},400);result=await env.DB.prepare('UPDATE cakes SET drawing=?,updated_at=?,version=version+1 WHERE id=? AND owner=? AND version=? AND deleted_at IS NULL RETURNING *').bind(JSON.stringify(drawing),now,row.id,owner,b.version).first();}
  if(!result)return respond({error:'画作已变化，请重新打开。'},409);
  return respond(method==='DELETE'?{deleted:true}:{cake:cakeView(result,owner)});
 }
 return respond({error:'没有找到这个页面。'},404);
}

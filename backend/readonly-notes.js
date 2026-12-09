// Only public fields from a fresh private export, available until this reset.
const visible=n=>({id:n.id,name:n.name,body:n.body,color:n.color,page:n.page,slot:n.slot,version:n.version,createdAt:n.createdAt,owned:false});
const cursor=n=>btoa(JSON.stringify([n.createdAt,n.id])).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
export function readOnlyNotes(request,snapshot,now=Date.now()){
 const url=new URL(request.url),expires=Date.parse(snapshot?.expiresAt),captured=Date.parse(snapshot?.capturedAt);
 if(request.method!=='GET'||url.pathname!=='/api/notes'||!Array.isArray(snapshot?.notes)||!Number.isFinite(expires)||!Number.isFinite(captured)||captured>now+60000||now>=expires||expires-captured>86400000)return null;
 const notes=snapshot.notes,common={mine:null,total:notes.length,totalCapacity:2000,readOnly:true,readOnlyReason:'quota',code:'DATABASE_DAILY_LIMIT',retryAt:snapshot.expiresAt};
 if(url.searchParams.get('feed')==='1'){
  let before;
  if(url.searchParams.has('cursor')){
   try{const raw=url.searchParams.get('cursor');if(!/^[A-Za-z0-9_-]{1,256}$/.test(raw))throw Error();before=JSON.parse(atob(raw.replaceAll('-','+').replaceAll('_','/')));if(!Array.isArray(before)||before.length!==2||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(before[0])||!/^[A-Za-z0-9-]{1,50}$/.test(before[1]))throw Error();}catch{return Response.json({error:'浏览位置已失效，请重新打开水面。'},{status:400});}
  }
  let start=0;if(before){let low=0,high=notes.length;while(low<high){const mid=(low+high)>>1,n=notes[mid];if(n.createdAt>before[0]||n.createdAt===before[0]&&n.id>=before[1])low=mid+1;else high=mid;}start=low;}
  const batch=notes.slice(start,start+24),hasMore=start+batch.length<notes.length;
  return Response.json({...common,notes:batch.map(visible),pageSize:24,hasMore,nextCursor:hasMore?cursor(batch[batch.length-1]):null});
 }
 const page=Math.max(1,Math.min(84,Math.trunc(Number(url.searchParams.get('page')))||1)),counts=new Map();for(const n of notes)counts.set(n.page,(counts.get(n.page)||0)+1);
 return Response.json({...common,page,notes:notes.filter(n=>n.page===page).map(visible),maxPages:84,capacity:24,counts:[...counts].sort((a,b)=>a[0]-b[0]).map(([page,count])=>({page,count}))});
}

// Domain-only administrative helper. Credentials stay in private local files.
import fs from 'node:fs';
const domain='cfmcomjq.com',zone='f8260087a3dba848005005e024ade30f',repo='meilul078-stack/birthday-secret-room';
const authDir='/private/tmp/birthday-domain-auth';
function credential(file,key){
 const path=authDir+'/'+file;
 if(!fs.existsSync(path))throw Error('Missing local domain authorization: '+file);
 if(fs.statSync(path).mode&0o077)throw Error('Private authorization file permissions must be 600');
 const value=fs.readFileSync(path,'utf8').split(/\r?\n/).find(s=>s.startsWith(key+'='))?.slice(key.length+1);
 if(!value)throw Error('Missing domain authorization value');return value;
}
async function request(provider,path,method='GET',body){
 const cf=provider==='cloudflare',base=cf?'https://api.cloudflare.com/client/v4':'https://api.github.com';
 const key=cf?credential('cloudflare-dns.env','CLOUDFLARE_API_TOKEN'):credential('github-pages.env','GITHUB_TOKEN');
 if(cf&&!path.startsWith('/zones/'+zone))throw Error('Unexpected DNS scope');
 if(!cf&&!path.startsWith('/repos/'+repo+'/pages'))throw Error('Unexpected GitHub scope');
 const response=await fetch(base+path,{method,redirect:'error',headers:{Authorization:'Bearer '+key,Accept:cf?'application/json':'application/vnd.github+json','Content-Type':'application/json',...(cf?{}:{'X-GitHub-Api-Version':'2026-03-10'})},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(25000)});
 const text=await response.text();let data;try{data=text?JSON.parse(text):null;}catch{throw Error(provider+' returned an invalid response');}
 if(!response.ok||data?.success===false)throw Error(provider+' '+response.status+': '+(cf?data?.errors?.map(v=>v.message).join('; '):data?.message));
 return cf?data.result:data;
}
const path='/zones/'+zone+'/dns_records';
const summarize=records=>records.map(r=>({id:r.id,type:r.type,name:r.name,content:r.content,proxied:r.proxied,ttl:r.ttl}));
const command=process.argv[2];
const migrationPlan=new URL('../aliyun-cn/target.local.json',import.meta.url);
if(command!=='status'&&fs.existsSync(migrationPlan)&&JSON.parse(fs.readFileSync(migrationPlan,'utf8')).frontendOrigin==='https://cfmcomjq.com'){
 throw Error('Legacy GitHub root-domain writes disabled: the selected plan moves cfmcomjq.com to ECS and GitHub to global.cfmcomjq.com. Complete the reviewed migration before changing DNS or Pages.');
}
if(command==='status'){
 const records=await request('cloudflare',path);console.log(JSON.stringify({dns:summarize(records)},null,2));
 const site=await request('github','/repos/'+repo+'/pages');console.log(JSON.stringify({cname:site.cname,https:site.https_enforced,url:site.html_url,certificate:site.https_certificate}));
}else if(command==='fix-dns'){
 const expected=['185.199.108.153','185.199.109.153','185.199.110.153','185.199.111.153'];
 const records=await request('cloudflare',path+'?type=A&name='+domain);
 if(records.some(r=>r.name!==domain||r.type!=='A'||!expected.includes(r.content)))throw Error('Unexpected root DNS record; review before changes');
 for(const ip of expected){
  const matches=records.filter(r=>r.content===ip);if(matches.length>1)throw Error('Duplicate root record; review before changes');
  const current=matches[0];
  if(!current)await request('cloudflare',path,'POST',{type:'A',name:domain,content:ip,proxied:false,ttl:1});
  else if(current.proxied||current.ttl!==1)await request('cloudflare',path+'/'+current.id,'PATCH',{proxied:false,ttl:1});
 }
 const result=await request('cloudflare',path+'?type=A&name='+domain);
 if(result.length!==4||result.some(r=>r.proxied)||!expected.every(ip=>result.some(r=>r.content===ip)))throw Error('DNS verification did not match expected four records');
 console.log(JSON.stringify({dnsOnly:true,records:summarize(result)},null,2));
}else if(command==='requeue-certificate'){
 const endpoint='/repos/'+repo+'/pages',site=await request('github',endpoint);
 if(site.cname!==domain||site.https_enforced)throw Error('Unexpected Pages state; review before restarting certificate provisioning');
 // GitHub's documented certificate recovery: remove and immediately save the same domain.
 await request('github',endpoint,'PUT',{cname:null});
 try{await request('github',endpoint,'PUT',{cname:domain});}
 catch(error){await request('github',endpoint,'PUT',{cname:domain});throw error;}
 const result=await request('github',endpoint);
 if(result.cname!==domain)throw Error('Domain restoration did not verify');
 console.log(JSON.stringify({cname:result.cname,certificateProvisioningRestarted:true,https:result.https_enforced}));
}else if(command==='bind-github'||command==='enforce-https'){
 const site=await request('github','/repos/'+repo+'/pages');
 if(site.cname&&site.cname!==domain)throw Error('A different domain is already configured; review before changing it');
 if(command==='enforce-https'&&site.cname!==domain)throw Error('Bind the reviewed domain first');
 if(command==='enforce-https'){
  // Fail closed: never force visitors onto an endpoint with an untrusted certificate.
  const probe=await fetch('https://'+domain+'/',{redirect:'error',signal:AbortSignal.timeout(25000)});
  if(!probe.ok)throw Error('Public HTTPS is not ready: '+probe.status);
 }
 await request('github','/repos/'+repo+'/pages','PUT',command==='bind-github'?{cname:domain}:{https_enforced:true});
 const result=await request('github','/repos/'+repo+'/pages');console.log(JSON.stringify({cname:result.cname,https:result.https_enforced,url:result.html_url}));
}else throw Error('Use status, fix-dns, bind-github, requeue-certificate, or enforce-https');

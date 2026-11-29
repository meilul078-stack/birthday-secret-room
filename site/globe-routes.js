// A random connected network lifted above the sphere, in globe coordinates.
export function routeNetwork(count,random=Math.random){
 if(count<2)return[];const order=Array.from({length:count},(_,i)=>i),edges=[],seen=new Set();
 for(let i=count-1;i>0;i--){const j=Math.floor(random()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
 function add(a,b){if(a===b)return;const key=Math.min(a,b)+':'+Math.max(a,b);if(!seen.has(key)){seen.add(key);edges.push([a,b]);}}
 for(let i=0;i<count;i++)add(order[i],order[(i+1)%count]);
 const target=Math.min(count*(count-1)/2,count+Math.round(count*.7));let attempts=0;
 while(edges.length<target&&attempts++<count*count*2)add(Math.floor(random()*count),Math.floor(random()*count));return edges;
}
export function sphereVector(lon,lat){const a=lon*Math.PI/180,b=lat*Math.PI/180;return[Math.cos(b)*Math.sin(a),-Math.sin(b),Math.cos(b)*Math.cos(a)];}
export function liftedArc(a,b,height=.16,steps=64){
 const dot=Math.max(-1,Math.min(1,a.reduce((n,v,i)=>n+v*b[i],0))),omega=Math.acos(dot),sin=Math.sin(omega),points=[];
 let tangent;
 if(dot<-.9999){const axis=Math.abs(a[0])<.8?[1,0,0]:[0,1,0];tangent=[a[1]*axis[2]-a[2]*axis[1],a[2]*axis[0]-a[0]*axis[2],a[0]*axis[1]-a[1]*axis[0]];const length=Math.hypot(...tangent);tangent=tangent.map(v=>v/length);}
 for(let i=0;i<=steps;i++){const t=i/steps;let p;if(i===0)p=[...a];else if(i===steps)p=[...b];else if(tangent)p=a.map((v,j)=>v*Math.cos(Math.PI*t)+tangent[j]*Math.sin(Math.PI*t));else if(omega<.00001)p=a.map((v,j)=>v*(1-t)+b[j]*t);else p=a.map((v,j)=>(Math.sin((1-t)*omega)*v+Math.sin(t*omega)*b[j])/sin);const scale=(1+height*Math.sin(Math.PI*t))/Math.hypot(...p);points.push(p.map(v=>v*scale));}return points;
}
export function projectVector([x,y,z],yaw,pitch,radius){const sx=x*Math.cos(yaw)+z*Math.sin(yaw),sz=z*Math.cos(yaw)-x*Math.sin(yaw);return[sx*radius,(y*Math.cos(pitch)-sz*Math.sin(pitch))*radius,y*Math.sin(pitch)+sz*Math.cos(pitch)];}
